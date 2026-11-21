type RpcError = { message: string } | null;
export interface RpcClient {
  rpc(name: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: RpcError }>;
}
interface Job {
  id: string;
  lease: string;
  token: string;
  eventId: string;
  restaurantId: string;
  targetId: string;
  kind: string;
}
interface ReceiptJob { id: string; lease: string; ticket: string }
interface ExpoResult { status?: string; id?: string; message?: string; details?: { error?: string } }

export async function runPushWorker(client: RpcClient, fetcher: typeof fetch = fetch, accessToken = '') {
  async function rpc(name: string, args?: Record<string, unknown>) {
    const result = await client.rpc(name, args);
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }
  async function finish(job: { id: string; lease: string }, result: string, detail = '') {
    await rpc('finish_push_job', { p_id: job.id, p_lease: job.lease, p_result: result, p_detail: detail });
  }
  async function current(job: { id: string; lease: string }) {
    return await rpc('push_job_is_current', { p_id: job.id, p_lease: job.lease }) === true;
  }
  async function post(endpoint: string, body: unknown) {
    const response = await fetcher(`https://exp.host/--/api/v2/push/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Expo HTTP ${response.status}`);
    return await response.json() as { data?: unknown };
  }
  function failure(result: ExpoResult) {
    if (result.details?.error === 'DeviceNotRegistered') return 'unregistered';
    if (result.details?.error === 'MessageRateExceeded') return 'retry';
    return 'failed';
  }

  const claimed = await rpc('claim_push_jobs', { p_limit: 20 }) as Job[];
  const eligible = await Promise.all(claimed.map(async job => await current(job) ? job : null));
  const jobs = eligible.filter((job): job is Job => job !== null);
  if (jobs.length) {
    let results: ExpoResult[] | null = null;
    try {
      const response = await post('send', jobs.map(job => ({
        to: job.token,
        title: 'dekas',
        body: job.kind === 'ready' ? 'Servise hazır bir siparişiniz var.' : job.kind === 'call' ? 'Yeni bir garson çağrınız var.' : 'Yeni bir siparişiniz var.',
        sound: 'default',
        channelId: 'tasks',
        priority: 'high',
        ttl: 900,
        data: { eventId: job.eventId, restaurantId: job.restaurantId, targetId: job.targetId, kind: job.kind },
      })));
      if (!Array.isArray(response.data) || response.data.length !== jobs.length) throw new Error('Expo ticket yanıtı geçersiz.');
      results = response.data;
    } catch {
      await Promise.all(jobs.map(job => finish(job, 'retry', 'Expo gönderimi doğrulanamadı.')));
    }
    if (results) {
      await Promise.all(jobs.map((job, index) => {
        const result = results![index];
        if (result?.status === 'ok' && typeof result.id === 'string') return finish(job, 'ticket', result.id);
        return finish(job, failure(result ?? {}), result?.details?.error ?? 'Geçersiz Expo ticket yanıtı.');
      }));
    }
  }

  const receipts = await rpc('claim_push_receipts', { p_limit: 100 }) as ReceiptJob[];
  if (receipts.length) {
    let results: Record<string, ExpoResult> | null = null;
    try {
      const response = await post('getReceipts', { ids: receipts.map(job => job.ticket) });
      if (!response.data || typeof response.data !== 'object' || Array.isArray(response.data)) throw new Error('Expo receipt yanıtı geçersiz.');
      results = response.data as Record<string, ExpoResult>;
    } catch {
      await Promise.all(receipts.map(job => finish(job, 'retry', 'Receipt sorgulanamadı.')));
    }
    if (results) {
      await Promise.all(receipts.map(job => {
        const result = results![job.ticket];
        if (!result) return finish(job, 'retry', 'Receipt henüz hazır değil.');
        return finish(job, result.status === 'ok' ? 'accepted' : failure(result), result.details?.error ?? '');
      }));
    }
  }
  return { sent: jobs.length, receipts: receipts.length };
}

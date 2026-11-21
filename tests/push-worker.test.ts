import { expect, it } from 'vitest';
import { runPushWorker } from '../supabase/functions/push-dispatch/worker';

function fixture(current = true) {
  const finished: Record<string, unknown>[] = [];
  const job = { id: 'job-1', lease: 'lease-1', token: 'ExponentPushToken[test]', eventId: 'event-1', targetId: 'order-1', restaurantId: 'restaurant-1', kind: 'order' };
  const client = { async rpc(name: string, args?: Record<string, unknown>) {
    if (name === 'claim_push_jobs') return { data: [job], error: null };
    if (name === 'claim_push_receipts') return { data: [], error: null };
    if (name === 'push_job_is_current') return { data: current, error: null };
    if (name === 'finish_push_job') { finished.push(args!); return { data: null, error: null }; }
    throw new Error(`Unexpected RPC ${name}`);
  } };
  return { client, finished };
}

it('sends generic notification data and records the matching Expo ticket', async () => {
  const { client, finished } = fixture();
  let sent: any;
  await runPushWorker(client, async (_url, init) => {
    sent = JSON.parse(init!.body as string);
    return new Response(JSON.stringify({ data: [{ status: 'ok', id: 'expo-1' }] }));
  });
  expect(sent[0]).toMatchObject({ to: 'ExponentPushToken[test]', title: 'dekas', data: { eventId: 'event-1', targetId: 'order-1', restaurantId: 'restaurant-1' } });
  expect(sent[0].body).not.toContain('order-1');
  expect(finished[0]).toMatchObject({ p_id: 'job-1', p_lease: 'lease-1', p_result: 'ticket', p_detail: 'expo-1' });
});

it('retries transport failures without recording a successful ticket', async () => {
  const { client, finished } = fixture();
  await runPushWorker(client, async () => { throw new TypeError('connection lost'); });
  expect(finished[0].p_result).toBe('retry');
});

it('does not send a notification after device ownership changed', async () => {
  const { client, finished } = fixture(false);
  let requests = 0;
  await runPushWorker(client, async () => { requests++; return new Response('{}'); });
  expect(requests).toBe(0);
  expect(finished).toEqual([]);
});

it('DeviceNotRegistered produces a server-side token disable result', async () => {
  const { client, finished } = fixture();
  await runPushWorker(client, async () => new Response(JSON.stringify({ data: [{ status: 'error', details: { error: 'DeviceNotRegistered' } }] })));
  expect(finished[0].p_result).toBe('unregistered');
});

it('receipt polling maps Expo device errors to the original leased job', async () => {
  const finished: Record<string, unknown>[] = [];
  const client = { async rpc(name: string, args?: Record<string, unknown>) {
    if (name === 'claim_push_jobs') return { data: [], error: null };
    if (name === 'claim_push_receipts') return { data: [{ id: 'job-2', lease: 'lease-2', ticket: 'expo-2' }], error: null };
    if (name === 'finish_push_job') { finished.push(args!); return { data: null, error: null }; }
    throw new Error(`Unexpected RPC ${name}`);
  } };
  await runPushWorker(client, async (_url, init) => {
    expect(JSON.parse(init!.body as string)).toEqual({ ids: ['expo-2'] });
    return new Response(JSON.stringify({ data: { 'expo-2': { status: 'error', details: { error: 'DeviceNotRegistered' } } } }));
  });
  expect(finished[0]).toMatchObject({ p_id: 'job-2', p_lease: 'lease-2', p_result: 'unregistered' });
});

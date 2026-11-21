import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { runPushWorker } from './worker.ts';

Deno.serve(async (request: Request) => {
  const secret = Deno.env.get('PUSH_DISPATCH_SECRET');
  if (!secret || request.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const result = await runPushWorker(client, fetch, Deno.env.get('EXPO_ACCESS_TOKEN') ?? '');
    return Response.json(result);
  } catch {
    console.error('Push dispatch failed. Check database permissions and Expo configuration.');
    return new Response('Dispatch failed', { status: 500 });
  }
});

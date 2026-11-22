import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, afterEach, expect, it } from 'vitest';

let db: PGlite;
const restaurant = '10000000-0000-4000-8000-000000000001';
const staff = '20000000-0000-4000-8000-000000000001';
const ali = '20000000-0000-4000-8000-000000000002';
const can = '20000000-0000-4000-8000-000000000003';
let token: string;
let legacyAssignment: string | null;

async function rpc(name: string, args: unknown[] = []) {
  const placeholders = args.map((_, index) => `$${index + 1}`).join(',');
  await db.exec('savepoint rpc_call');
  try {
    const result = (await db.query<{ result: any }>(`select public.${name}(${placeholders}) as result`, args)).rows[0].result;
    await db.exec('release savepoint rpc_call');
    return result;
  } catch (error) {
    await db.exec('rollback to savepoint rpc_call; release savepoint rpc_call');
    throw error;
  }
}
async function asUser(user: string) {
  await db.exec('reset role');
  await db.query("select set_config('test.uid',$1,false)", [user]);
  await db.exec('set role authenticated');
}
async function order(tableToken = token) {
  return rpc('place_order', [tableToken, crypto.randomUUID(), JSON.stringify([{ productId: 'tea', quantity: 1 }])]);
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    insert into auth.users values ('${staff}'),('${ali}'),('${can}');`);
  await db.exec(readFileSync('supabase/migrations/202611120001_core.sql', 'utf8'));
  await db.exec(readFileSync('supabase/seed.sql', 'utf8'));
  // Existing staff membership must survive the new migration.
  await db.query('insert into public.memberships values ($1,$2)', [restaurant, staff]);
  const legacyToken = (await db.query<{ token: string }>('select token from public.dining_tables where restaurant_id=$1 and number=12', [restaurant])).rows[0].token;
  await db.query('select public.call_waiter($1)', [legacyToken]);
  await db.exec(readFileSync('supabase/migrations/202611210001_mobile.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/202611220001_waiter_management.sql', 'utf8'));
  legacyAssignment = (await db.query<{ waiter_id: string | null }>('select waiter_id from public.dining_tables where restaurant_id=$1 and number=12', [restaurant])).rows[0].waiter_id;
  await db.exec('delete from public.waiter_calls; update public.dining_tables set waiter_id=null');
  token = (await db.query<{ token: string }>('select token from public.dining_tables where restaurant_id=$1 and number=1', [restaurant])).rows[0].token;
}, 30000);
beforeEach(async () => {
  await db.exec('begin');
});
afterEach(async () => {
  await db.exec('rollback; reset role');
});
afterAll(async () => { await db?.close(); });

async function linkWaiters() {
  await db.query(`insert into public.memberships(restaurant_id,user_id,role,waiter_id)
    values ($1,$2,'waiter','ali'),($1,$3,'waiter','can')`, [restaurant, ali, can]);
}

it('migration assigns a call left open by the older server version', () => {
  expect(legacyAssignment).toBe('ali');
});

it('existing staff keeps its full API after migration', async () => {
  await asUser(staff);
  expect((await rpc('staff_snapshot', [restaurant])).tables).toHaveLength(12);
  await rpc('staff_command', [restaurant, JSON.stringify({ type: 'routing', value: 'approval' })]);
  expect((await rpc('staff_snapshot', [restaurant])).settings.routing).toBe('approval');
});

it('waiter profiles derive identity from auth and cannot use the broad staff API', async () => {
  await linkWaiters();
  await asUser(ali);
  expect((await rpc('waiter_profiles'))[0]).toMatchObject({ restaurantId: restaurant, waiterId: 'ali' });
  await expect(rpc('staff_snapshot', [restaurant])).rejects.toThrow(/yetki/);
  await expect(rpc('staff_command', [restaurant, JSON.stringify({ type: 'routing', value: 'approval' })])).rejects.toThrow(/yetki/);
});

it('waiter can approve only their pending order and cannot perform kitchen transitions', async () => {
  await linkWaiters();
  await db.query("update public.restaurants set routing='approval' where id=$1", [restaurant]);
  const placed = await order();
  await asUser(can);
  expect((await rpc('waiter_snapshot', [restaurant])).orders).toEqual([]);
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'approve', id: placed.id, expected: 'pending' })])).rejects.toThrow();
  await asUser(ali);
  const snapshot = await rpc('waiter_snapshot', [restaurant]);
  expect(snapshot.orders).toHaveLength(1);
  expect(snapshot.tables[0]).not.toHaveProperty('token');
  const approved = await rpc('waiter_command', [restaurant, JSON.stringify({ type: 'approve', id: placed.id, expected: 'pending' })]);
  expect(approved.orders[0].status).toBe('queued');
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'serve', id: placed.id, expected: 'queued' })])).rejects.toThrow();
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'advance', id: placed.id, expected: 'queued' })])).rejects.toThrow();
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'approve', id: placed.id, expected: 'pending' })])).rejects.toThrow();
});

it('calls before ordering get an assignment and keep it through the last service', async () => {
  await linkWaiters();
  const call = await rpc('call_waiter', [token]);
  await asUser(ali);
  expect((await rpc('waiter_snapshot', [restaurant])).calls[0].id).toBe(call.id);
  const placed = await order();
  await db.exec('reset role');
  await db.query("update public.orders set status='ready' where id=$1", [placed.id]);
  await asUser(ali);
  const served = await rpc('waiter_command', [restaurant, JSON.stringify({ type: 'serve', id: placed.id, expected: 'ready' })]);
  expect(served.orders).toEqual([]);
  expect(served.tables).toHaveLength(1);
  const resolved = await rpc('waiter_command', [restaurant, JSON.stringify({ type: 'resolveCall', id: call.id })]);
  expect(resolved.tables).toEqual([]);
});

it('staff service also preserves an assignment while a call is open', async () => {
  await linkWaiters();
  const call = await rpc('call_waiter', [token]);
  const placed = await order();
  await db.query("update public.orders set status='ready' where id=$1", [placed.id]);
  await asUser(staff);
  const state = await rpc('staff_command', [restaurant, JSON.stringify({ type: 'advance', id: placed.id, expected: 'ready' })]);
  expect(state.tables[0].waiterId).toBe('ali');
  const resolved = await rpc('staff_command', [restaurant, JSON.stringify({ type: 'resolveCall', id: call.id })]);
  expect(resolved.tables[0].waiterId).toBeNull();
});

it('activation assigns call-only tables and rejects inactive or foreign waiter profiles', async () => {
  await linkWaiters();
  await db.query('update public.waiters set active=false where restaurant_id=$1', [restaurant]);
  await rpc('call_waiter', [token]);
  await asUser(staff);
  await rpc('staff_command', [restaurant, JSON.stringify({ type: 'waiter', id: 'ali', active: true })]);
  await asUser(ali);
  expect((await rpc('waiter_snapshot', [restaurant])).calls).toHaveLength(1);
  await expect(rpc('waiter_snapshot', ['10000000-0000-4000-8000-000000000002'])).rejects.toThrow();
  await asUser(can);
  await expect(rpc('waiter_snapshot', [restaurant])).rejects.toThrow();
});

it('a new table assignee cannot see earlier served orders', async () => {
  await linkWaiters();
  const placed = await order();
  await db.query("update public.orders set status='served' where id=$1", [placed.id]);
  await db.query("update public.dining_tables set waiter_id='can' where restaurant_id=$1 and number=1", [restaurant]);
  await asUser(can);
  expect((await rpc('waiter_snapshot', [restaurant])).orders).toEqual([]);
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'serve', id: placed.id, expected: 'ready' })])).rejects.toThrow();
});

const installation = '40000000-0000-4000-8000-000000000001';
const pushToken = 'ExponentPushToken[test-device-token]';
async function register(user = ali) {
  await asUser(user);
  return rpc('register_waiter_device', [restaurant, installation, pushToken]);
}
async function claim() {
  await db.exec('reset role; set role service_role');
  return rpc('claim_push_jobs', [20]);
}

it('public callers cannot claim push jobs or read device tokens', async () => {
  await asUser(staff);
  await expect(rpc('claim_push_jobs', [20])).rejects.toThrow();
  await db.exec('savepoint token_read');
  await expect(db.query('select * from public.waiter_devices')).rejects.toThrow();
  await db.exec('rollback to savepoint token_read');
});

it('new order queues one leased notification per registered installation', async () => {
  await linkWaiters();
  await register();
  const placed = await order();
  const jobs = await claim();
  expect(jobs).toHaveLength(1);
  expect(jobs[0]).toMatchObject({ token: pushToken, kind: 'order', targetId: placed.id, restaurantId: restaurant });
  expect(await claim()).toEqual([]);
  await rpc('finish_push_job', [jobs[0].id, jobs[0].lease, 'ticket', 'expo-ticket-1']);
  expect(await claim()).toEqual([]);
});

it('token rotation and account rebinding invalidate old queued delivery', async () => {
  await linkWaiters();
  await register();
  await order();
  await register(can);
  expect(await claim()).toEqual([]);
});

it('resolved or reassigned tasks are discarded before push delivery', async () => {
  await linkWaiters();
  await register();
  const call = await rpc('call_waiter', [token]);
  await rpc('waiter_command', [restaurant, JSON.stringify({ type: 'resolveCall', id: call.id })]);
  expect(await claim()).toEqual([]);
});

it('logout disables the installation and stops queued notifications', async () => {
  await linkWaiters();
  await register();
  await order();
  await rpc('unregister_waiter_device', [installation]);
  expect(await claim()).toEqual([]);
});

it('ready state generates a second event and stale lease cannot finish another job', async () => {
  await linkWaiters();
  await register();
  const placed = await order();
  await db.exec('reset role');
  await db.query("update public.orders set status='ready' where id=$1", [placed.id]);
  const jobs = await claim();
  expect(jobs.map((job: any) => job.kind).sort()).toEqual(['order','ready']);
  await rpc('finish_push_job', [jobs[0].id, crypto.randomUUID(), 'ticket', 'wrong-lease']);
  await db.exec('reset role');
  const row = (await db.query<{ status: string }>('select status from public.push_jobs where id=$1', [jobs[0].id])).rows[0];
  expect(row.status).toBe('sending');
});

it('a completed task still checks the receipt without disabling a rebound device', async () => {
  await linkWaiters();
  await register();
  const placed = await order();
  const jobs = await claim();
  await rpc('finish_push_job', [jobs[0].id, jobs[0].lease, 'ticket', 'expo-ticket']);
  await db.exec('reset role');
  await db.query("update public.orders set status='served' where id=$1", [placed.id]);
  await db.query("update public.push_jobs set next_attempt=now()-interval '1 minute' where id=$1", [jobs[0].id]);
  await db.exec('set role service_role');
  const receipts = await rpc('claim_push_receipts', [20]);
  expect(receipts).toHaveLength(1);
  await db.exec('reset role');
  await register(can);
  await db.exec('reset role; set role service_role');
  await rpc('finish_push_job', [receipts[0].id, receipts[0].lease, 'unregistered', '']);
  await db.exec('reset role');
  expect((await db.query<{ enabled: boolean }>('select enabled from public.waiter_devices where installation_id=$1', [installation])).rows[0].enabled).toBe(true);
});

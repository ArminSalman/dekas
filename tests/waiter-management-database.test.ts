import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';

const restaurant = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const staff = '20000000-0000-4000-8000-000000000001';
const ali = '20000000-0000-4000-8000-000000000002';
const can = '20000000-0000-4000-8000-000000000003';
const installation = '30000000-0000-4000-8000-000000000001';
let db: PGlite;
let token: string;
async function owner() { await db.exec('reset role'); }
async function asUser(id: string) {
  await owner();
  await db.query("select set_config('test.uid',$1,false)", [id]);
  await db.exec('set role authenticated');
}
async function rpc(name: string, args: unknown[] = []) {
  await db.exec('savepoint call');
  try {
    const value = (await db.query<{ value: any }>(`select public.${name}(${args.map((_, i) => `$${i + 1}`).join(',')}) value`, args)).rows[0].value;
    await db.exec('release savepoint call');
    return value;
  } catch (error) {
    await db.exec('rollback to savepoint call; release savepoint call');
    throw error;
  }
}
async function command(value: Record<string, unknown>, target = restaurant) {
  return rpc('staff_command', [target, JSON.stringify(value)]);
}
async function assign(tableId: number, waiterId: string, expectedWaiterId: string | null) {
  const snapshot = await rpc('staff_snapshot', [restaurant]);
  const expectedAssignmentVersion = snapshot.tables.find((t: any) => t.id === tableId)?.assignmentVersion ?? 0;
  return command({ type: 'assignWaiter', tableId, waiterId, expectedWaiterId, expectedAssignmentVersion });
}
async function place() {
  return rpc('place_order', [token, crypto.randomUUID(), JSON.stringify([{ productId: 'tea', quantity: 1 }])]);
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    insert into auth.users values ('${staff}'),('${ali}'),('${can}');`);
  for (const path of ['supabase/migrations/202611120001_core.sql', 'supabase/seed.sql', 'supabase/migrations/202611210001_mobile.sql', 'supabase/migrations/202611220001_waiter_management.sql']) {
    await db.exec(readFileSync(path, 'utf8'));
  }
  await db.query(`insert into public.memberships(restaurant_id,user_id,role,waiter_id)
    values ($1,$2,'staff',null),($1,$3,'waiter','ali'),($1,$4,'waiter','can')`, [restaurant, staff, ali, can]);
  token = (await db.query<{ token: string }>('select token from public.dining_tables where restaurant_id=$1 and number=1', [restaurant])).rows[0].token;
}, 30000);
beforeEach(async () => { await db.exec('begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

it('assigns an empty table and transfers only active orders and calls', async () => {
  await asUser(staff);
  const first = await assign(1, 'ali', null);
  expect(first.tables[0].waiterId).toBe('ali');
  const history = await place();
  await owner();
  await db.query("update public.orders set status='served' where id=$1", [history.id]);
  const current = await place();
  const call = await rpc('call_waiter', [token]);
  await asUser(staff);
  await assign(1, 'can', 'ali');
  await asUser(ali);
  expect((await rpc('waiter_snapshot', [restaurant])).tables).toEqual([]);
  await expect(rpc('waiter_command', [restaurant, JSON.stringify({ type: 'resolveCall', id: call.id })])).rejects.toThrow();
  await asUser(can);
  const mine = await rpc('waiter_snapshot', [restaurant]);
  expect(mine.orders.map((o: any) => o.id)).toEqual([current.id]);
  expect(mine.calls[0].id).toBe(call.id);
  await owner();
  expect((await db.query<{ waiter_id: string }>('select waiter_id from public.orders where id=$1', [history.id])).rows[0].waiter_id).toBe('ali');
});

it('requires staff ownership, active targets and an unchanged previous assignment', async () => {
  await asUser(ali);
  await expect(command({ type: 'assignWaiter', tableId: 1, waiterId: 'can', expectedWaiterId: null, expectedAssignmentVersion: 0 })).rejects.toThrow(/yetki/);
  await asUser(staff);
  await expect(command({ type: 'deleteWaiter', id: 'ali' }, other)).rejects.toThrow(/yetki/);
  await assign(1, 'ali', null);
  await expect(assign(1, 'can', null)).rejects.toThrow(/değişti/);
  await expect(command({ type: 'assignWaiter', tableId: 2, waiterId: 'ali' })).rejects.toThrow();
  await expect(assign(99, 'ali', null)).rejects.toThrow();
  await expect(assign(2, 'foreign', null)).rejects.toThrow();
  await command({ type: 'waiter', id: 'can', active: false });
  await expect(assign(2, 'can', null)).rejects.toThrow();
});

it('rejects a stale assignment even after the table returns to the original waiter', async () => {
  await asUser(staff);
  await assign(1, 'ali', null);
  await assign(1, 'can', 'ali');
  await assign(1, 'ali', 'can');
  await expect(command({ type: 'assignWaiter', tableId: 1, waiterId: 'ece', expectedWaiterId: 'ali', expectedAssignmentVersion: 1 })).rejects.toThrow(/değişti/);
});

it('redistributes removed waiter tables fairly, preserves history and revokes only that restaurant access', async () => {
  await db.query('insert into public.restaurants(id,name) values ($1,$2)', [other, 'Other']);
  await db.query("insert into public.waiters(restaurant_id,id,name) values ($1,'ali','Other Ali')", [other]);
  await db.query("insert into public.memberships(restaurant_id,user_id,role,waiter_id) values ($1,$2,'waiter','ali')", [other, ali]);
  await asUser(ali);
  await rpc('register_waiter_device', [restaurant, installation, 'ExpoPushToken[ali_here]']);
  const otherInstallation = crypto.randomUUID();
  await rpc('register_waiter_device', [other, otherInstallation, 'ExpoPushToken[ali_elsewhere]']);
  await asUser(staff);
  for (const table of [1, 2, 3, 4]) await assign(table, 'ali', null);
  const served = await place();
  await owner();
  await db.query("update public.orders set status='served' where id=$1", [served.id]);
  const active = await place();
  await rpc('call_waiter', [token]);
  await asUser(staff);
  const result = await command({ type: 'deleteWaiter', id: 'ali' });
  expect(result.tables.slice(0, 4).map((t: any) => t.waiterId)).toEqual(['can', 'ece', 'mehmet', 'can']);
  expect(result.waiters.find((w: any) => w.id === 'ali')).toMatchObject({ active: false, deleted: true });
  expect(result.orders.find((o: any) => o.id === served.id).waiterId).toBe('ali');
  expect(result.orders.find((o: any) => o.id === active.id).waiterId).toBe('can');
  await expect(command({ type: 'waiter', id: 'ali', active: true })).rejects.toThrow();
  await expect(assign(5, 'ali', null)).rejects.toThrow();
  expect((await command({ type: 'deleteWaiter', id: 'ali' })).tables).toEqual(result.tables);
  await asUser(ali);
  expect((await rpc('waiter_profiles')).map((p: any) => p.restaurantId)).toEqual([other]);
  await expect(rpc('waiter_snapshot', [restaurant])).rejects.toThrow();
  await expect(rpc('register_waiter_device', [restaurant, installation, 'ExpoPushToken[ali_here]'])).rejects.toThrow();
  await owner();
  expect((await db.query<{ enabled: boolean; version: number }>('select enabled,version from public.waiter_devices where installation_id=$1', [installation])).rows[0]).toMatchObject({ enabled: false, version: 2 });
  expect((await db.query<{ enabled: boolean }>('select enabled from public.waiter_devices where installation_id=$1', [otherInstallation])).rows[0].enabled).toBe(true);
  expect((await db.query('select id from auth.users where id=$1', [ali])).rows).toHaveLength(1);
});

it('refuses removal without a recipient atomically and permits unused last waiter removal', async () => {
  await asUser(staff);
  for (const id of ['can', 'ece', 'mehmet']) await command({ type: 'waiter', id, active: false });
  await assign(1, 'ali', null);
  const before = await rpc('staff_snapshot', [restaurant]);
  await expect(command({ type: 'deleteWaiter', id: 'ali' })).rejects.toThrow(/aktif garson/);
  expect(await rpc('staff_snapshot', [restaurant])).toEqual(before);
  await owner();
  await db.exec('update public.dining_tables set waiter_id=null');
  await asUser(staff);
  expect((await command({ type: 'deleteWaiter', id: 'ali' })).waiters.find((w: any) => w.id === 'ali').deleted).toBe(true);
});

it('creates fresh notification generations on A to B to A and invalidates old jobs', async () => {
  await asUser(ali);
  await rpc('register_waiter_device', [restaurant, installation, 'ExpoPushToken[return_ali]']);
  await asUser(can);
  await rpc('register_waiter_device', [restaurant, crypto.randomUUID(), 'ExpoPushToken[return_can]']);
  const order = await place();
  await owner();
  await db.query("update public.orders set status='ready' where id=$1", [order.id]);
  await rpc('call_waiter', [token]);
  await db.exec('set role service_role');
  const old = await rpc('claim_push_jobs', [20]);
  expect(old).toHaveLength(3);
  await asUser(staff);
  await assign(1, 'can', 'ali');
  await assign(1, 'ali', 'can');
  // An unchanged assignment must not generate another batch.
  await assign(1, 'ali', 'ali');
  await owner();
  await db.exec('set role service_role');
  for (const job of old) expect(await rpc('push_job_is_current', [job.id, job.lease])).toBe(false);
  const fresh = await rpc('claim_push_jobs', [20]);
  expect(fresh).toHaveLength(3);
  expect(fresh.map((j: any) => j.kind).sort()).toEqual(['call', 'order', 'ready']);
  expect(fresh.every((j: any) => j.token === 'ExpoPushToken[return_ali]')).toBe(true);
});

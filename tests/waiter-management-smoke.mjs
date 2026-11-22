// Actual desktop UI and PostgreSQL RPCs, with hosted Auth/HTTP transport simulated.
import { chromium } from 'playwright';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, mkdirSync, createWriteStream } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const rid = '10000000-0000-4000-8000-000000000001';
const uid = '20000000-0000-4000-8000-000000000001';
const url = 'https://dekas-test.supabase.co';
let server, browser, db, queue = Promise.resolve(), conflict = false;
mkdirSync('artifacts', { recursive: true });
async function sql(fn, args, authenticated = true) {
  const run = queue.then(async () => {
    await db.exec('reset role');
    await db.query("select set_config('test.uid',$1,false)", [authenticated ? uid : '']);
    await db.exec(`set role ${authenticated ? 'authenticated' : 'anon'}`);
    try { return (await db.query(`select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(',')}) value`, args)).rows[0].value; }
    finally { await db.exec('reset role'); }
  });
  queue = run.catch(() => {});
  return run;
}
try {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    insert into auth.users values ('${uid}');`);
  for (const file of ['supabase/migrations/202611120001_core.sql', 'supabase/seed.sql', 'supabase/migrations/202611210001_mobile.sql', 'supabase/migrations/202611220001_waiter_management.sql']) await db.exec(readFileSync(file, 'utf8'));
  await db.query("insert into public.memberships(restaurant_id,user_id) values ($1,$2)", [rid, uid]);
  const token = (await db.query('select token from public.dining_tables where number=12')).rows[0].token;
  const log = createWriteStream('artifacts/waiter-management-server.log');
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5181', '--strictPort'], {
    env: { ...process.env, VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', VITE_RESTAURANT_ID: rid, VITE_CUSTOMER_BASE_URL: 'http://127.0.0.1:3000' },
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.pipe(log); server.stderr.pipe(log);
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error(`Vite stopped: ${server.exitCode}`);
    try { if ((await fetch('http://127.0.0.1:5181')).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route(`${url}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    const respond = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/auth/v1/token') {
      const jwt = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: uid, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'test'].join('.');
      return respond({ access_token: jwt, refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, user: { id: uid, email: 'staff@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } });
    }
    if (path.startsWith('/auth/')) return respond({});
    const name = path.split('/').pop();
    const body = route.request().postDataJSON();
    try {
      if (name === 'staff_command' && body.p_command.type === 'assignWaiter' && conflict) {
        conflict = false;
        await sql('staff_command', [rid, JSON.stringify({ type: 'assignWaiter', tableId: 12, waiterId: 'ece', expectedWaiterId: 'ali', expectedAssignmentVersion: body.p_command.expectedAssignmentVersion })]);
      }
      return respond(await sql(name, name === 'staff_snapshot' ? [body.p_restaurant] : [body.p_restaurant, JSON.stringify(body.p_command)]));
    } catch (error) { return respond({ message: error.message, code: error.code }, 400); }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:5181');
  await page.getByLabel('E-posta').fill('staff@example.test');
  await page.getByLabel('Parola').fill('test-password');
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
  await page.getByRole('button', { name: 'Masa 12', exact: true }).click();
  await page.getByLabel('Atanacak garson').selectOption('ali');
  await page.getByRole('button', { name: 'Garson ata', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Masa garsonu güncellendi.' }).waitFor();
  await page.screenshot({ path: 'artifacts/waiter-assignment-light.png' });
  await sql('place_order', [token, crypto.randomUUID(), JSON.stringify([{ productId: 'tea', quantity: 1 }])], false);
  await sql('call_waiter', [token], false);
  // Simulate another staff member changing assignment between read and write.
  conflict = true;
  await page.getByLabel('Atanacak garson').selectOption('can');
  await page.getByRole('button', { name: 'Garson değiştir', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Masa ataması değişti.' }).waitFor();
  await page.getByLabel('Atanacak garson').selectOption('can');
  await page.getByRole('button', { name: 'Garson değiştir', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Masa garsonu güncellendi.' }).waitFor();
  await page.getByRole('button', { name: 'Garsonlar', exact: true }).click();
  const card = page.locator('.waiter-card').filter({ has: page.getByRole('heading', { name: 'Can Aydın', exact: true }) });
  await card.getByRole('button', { name: 'Garson sil', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Vazgeç' }).click();
  assert.equal(await card.count(), 1);
  assert.equal(await card.getByRole('button', { name: 'Garson sil', exact: true }).evaluate(button => button === document.activeElement), true);
  await card.getByRole('button', { name: 'Garson sil', exact: true }).click();
  await page.getByRole('dialog').getByText(/otomatik dağıtılacak/).waitFor();
  await page.screenshot({ path: 'artifacts/waiter-delete-confirm.png' });
  await page.getByRole('dialog').getByRole('button', { name: 'Garsonu sil', exact: true }).click();
  await card.waitFor({ state: 'hidden' });
  const snapshot = await sql('staff_snapshot', [rid]);
  assert.equal(snapshot.tables.find(t => t.id === 12).waiterId, 'ali');
  assert.equal(snapshot.orders[0].waiterId, 'ali');
  assert.equal(snapshot.calls.length, 1);
  await page.screenshot({ path: 'artifacts/waiter-management-light.png' });
  await page.getByRole('button', { name: 'Koyu temaya geç' }).click();
  await page.waitForTimeout(250); // Let the existing background transition finish before visual QA.
  await page.screenshot({ path: 'artifacts/waiter-management-dark.png' });
  await page.getByRole('button', { name: 'Masalar', exact: true }).click();
  assert.equal(await page.getByLabel('Atanacak garson').locator('option[value="can"]').count(), 0);
  await context.setOffline(true);
  await page.getByText('Bağlantı kesildi.', { exact: false }).waitFor();
  assert.equal(await page.getByLabel('Atanacak garson').isDisabled(), true);
  await context.setOffline(false);
  await page.reload();
  await page.getByRole('button', { name: 'Garsonlar', exact: true }).click();
  assert.equal(await page.getByRole('heading', { name: 'Can Aydın', exact: true }).count(), 0);
  await page.setViewportSize({ width: 1024, height: 768 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('PASS: manual assignment, stale assignment rejection, deletion cancel/confirm, auto transfer, calls/history, archived exclusion, offline, reload and both themes. Hosted Auth/HTTP simulated.');
} finally {
  await browser?.close(); await queue; await db?.close();
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore', timeout: 5000 });
    else server.kill('SIGTERM');
  }
}

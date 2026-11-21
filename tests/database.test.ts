import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, afterEach, expect, it } from 'vitest';
let db: PGlite;
const rid = '10000000-0000-4000-8000-000000000001';
const uid = '20000000-0000-4000-8000-000000000001';
let token: string;
const request = '30000000-0000-4000-8000-000000000001';
async function rpc(name: string, args: unknown[] = []) { const r = await db.query<{result:any}>(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as result`, args); return r.rows[0].result; }
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$; insert into auth.users values ('${uid}');`);
  await db.exec(readFileSync('supabase/migrations/202611120001_core.sql','utf8'));
  await db.exec(readFileSync('supabase/seed.sql','utf8'));
  await db.query('insert into public.memberships values ($1,$2)', [rid,uid]);
  token = (await db.query<{token:string}>('select token from public.dining_tables where restaurant_id=$1 and number=1',[rid])).rows[0].token;
}, 30000);
afterAll(async () => { await db?.close(); });
afterEach(async () => { await db.exec('reset role'); });
it('QR menüsü yalnız halka açık ürünleri döndürür; personel durumu anonimlere kapalıdır', async () => {
  await db.exec('set role anon');
  const menu = await rpc('menu_for_table',[token]);
  expect(menu.tableNumber).toBe(1); expect(menu.products[0]).toHaveProperty('price');
  expect(menu).not.toHaveProperty('waiters');
  await expect(rpc('staff_snapshot',[rid])).rejects.toThrow();
  await expect(db.query('select * from public.orders')).rejects.toThrow();
  await db.exec('reset role');
});
it('fiyatı sunucudan alır, tekrar gönderimi tek sipariş tutar ve farklı içerikte aynı anahtarı reddeder', async () => {
  const items = JSON.stringify([{productId:'tea',quantity:2,unitPrice:1}]);
  const a = await rpc('place_order',[token,request,items]);
  expect(a.items[0].unitPrice).toBe(40); expect(a.status).toBe('queued');
  const b = await rpc('place_order',[token,request,items]); expect(b.id).toBe(a.id);
  expect((await db.query('select * from public.orders')).rows).toHaveLength(1);
  await expect(rpc('place_order',[token,request,JSON.stringify([{productId:'tea',quantity:3}])])).rejects.toThrow();
});
it('personel yalnız üye olduğu restorana ulaşır ve eski durumla aşama atlayamaz', async () => {
  await db.query("select set_config('test.uid',$1,false)",[uid]);
  await db.exec('set role authenticated');
  const s = await rpc('staff_snapshot',[rid]); expect(s.orders).toHaveLength(1); expect(s.tables[0].waiterId).toBeTruthy();
  await expect(rpc('staff_snapshot',['10000000-0000-4000-8000-000000000002'])).rejects.toThrow();
  await rpc('staff_command',[rid,JSON.stringify({type:'advance',id:request,expected:'queued'})]);
  await expect(rpc('staff_command',[rid,JSON.stringify({type:'advance',id:request,expected:'queued'})])).rejects.toThrow();
  await rpc('staff_command',[rid,JSON.stringify({type:'routing',value:'approval'})]);
  await db.exec('reset role');
  const a = await rpc('place_order',[token,'30000000-0000-4000-8000-000000000002',JSON.stringify([{productId:'tea',quantity:1}])]);
  expect(a.status).toBe('pending');
  const s2 = await rpc('staff_snapshot',[rid]); expect(s2.orders[0].status).toBe('preparing');
  expect(s2.orders[0].waiterId).toBe(s2.orders[1].waiterId);
});
it('başka masanın makbuzuna erişemez ve geçersiz sipariş oluşturamaz', async () => {
  const other = (await db.query<{token:string}>('select token from public.dining_tables where number=2 limit 1')).rows[0].token;
  await expect(rpc('order_receipt',[other,request])).rejects.toThrow();
  await expect(rpc('place_order',[token,crypto.randomUUID(),'[]'])).rejects.toThrow();
  await expect(rpc('place_order',[token,crypto.randomUUID(),JSON.stringify([{productId:'tea',quantity:-1}])])).rejects.toThrow();
  await expect(rpc('place_order',[token,crypto.randomUUID(),JSON.stringify([{productId:'missing',quantity:1}])])).rejects.toThrow();
});
it('garson çağrısını aynı masa için birleştirir ve personel tamamlayabilir', async () => {
  const a = await rpc('call_waiter',[token]); const b = await rpc('call_waiter',[token]); expect(a.id).toBe(b.id);
  const s = await rpc('staff_snapshot',[rid]); expect(s.calls).toHaveLength(1);
  await rpc('staff_command',[rid,JSON.stringify({type:'resolveCall',id:a.id})]);
  expect((await rpc('staff_snapshot',[rid])).calls).toHaveLength(0);
});
it('anon rolü sipariş oluşturabilir fakat doğrudan tabloya yazamaz', async () => {
  await db.exec('set role anon');
  const a = await rpc('place_order',[token,crypto.randomUUID(),JSON.stringify([{productId:'coffee',quantity:1}])]);
  expect(a.items[0].unitPrice).toBe(85);
  await expect(db.query("update public.restaurants set routing='direct'")).rejects.toThrow();
  await expect(db.query('delete from public.orders')).rejects.toThrow();
  await expect(rpc('staff_command',[rid,JSON.stringify({type:'routing',value:'direct'})])).rejects.toThrow();
});
it('var olan başka restoranın verisini ve komutlarını üyeliği olmayan personele açmaz', async () => {
  const otherRid = '10000000-0000-4000-8000-000000000002';
  await db.query('insert into public.restaurants(id,name) values ($1,$2)',[otherRid,'Diğer restoran']);
  await db.query("insert into public.dining_tables(restaurant_id,number,seats,area) values ($1,1,4,'Salon')",[otherRid]);
  await db.query("insert into public.products(restaurant_id,id,name,category,price) values ($1,'tea','Çay','İçecek',99)",[otherRid]);
  const otherToken = (await db.query<{token:string}>('select token from public.dining_tables where restaurant_id=$1',[otherRid])).rows[0].token;
  const id = crypto.randomUUID();
  await db.exec('set role anon');
  const order = await rpc('place_order',[otherToken,id,JSON.stringify([{productId:'tea',quantity:1}])]);
  expect(order.items[0].unitPrice).toBe(99);
  await expect(rpc('order_receipt',[token,id])).rejects.toThrow();
  await db.exec('reset role');
  await db.query("select set_config('test.uid',$1,false)",[uid]);
  await db.exec('set role authenticated');
  await expect(rpc('staff_snapshot',[otherRid])).rejects.toThrow();
  await expect(rpc('staff_command',[otherRid,JSON.stringify({type:'advance',id,expected:'queued'})])).rejects.toThrow();
  expect((await rpc('staff_snapshot',[rid])).orders.every((o:{id:string})=>o.id!==id)).toBe(true);
});
it('seed yeniden çalıştırılınca mevcut QR tokeni ve restoran ayarı korunur', async () => {
  const before = await rpc('staff_snapshot',[rid]);
  await db.exec(readFileSync('supabase/seed.sql','utf8'));
  const after = await rpc('staff_snapshot',[rid]);
  expect(after.tables).toEqual(before.tables);
  expect(after.settings).toEqual(before.settings);
  expect(after.waiters).toEqual(before.waiters);
});

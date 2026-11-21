// Real UI + real PostgreSQL RPCs. Only hosted Auth/PostgREST transport is simulated.
import { chromium } from 'playwright';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, mkdirSync, createWriteStream } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const rid='10000000-0000-4000-8000-000000000001';
const uid='20000000-0000-4000-8000-000000000001';
const url='https://dekas-test.supabase.co';const key='sb_publishable_test';
const children=[];let browser;let db;let queue=Promise.resolve();let loseResponse=true;let failSnapshot=false;
let failReceipt=false;let delayReceipt=false;const releaseReceipts=[];
mkdirSync('artifacts',{recursive:true});
function start(file,args,env,name){const log=createWriteStream(`artifacts/${name}.log`);const child=spawn(process.execPath,[file,...args],{env:{...process.env,...env},windowsHide:true,stdio:['ignore','pipe','pipe']});child.stdout.pipe(log);child.stderr.pipe(log);children.push(child);return child;}
async function wait(url,child){for(let i=0;i<90;i++){if(child.exitCode!==null)throw new Error(`Server stopped: ${child.exitCode}`);try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,500));}throw new Error(`Server timeout: ${url}`);}
async function sql(fn,args,staff){
  const run=queue.then(async()=>{
    await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[staff?uid:'']);await db.exec(`set role ${staff?'authenticated':'anon'}`);
    try{return(await db.query(`select public.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as result`,args)).rows[0].result;}
    finally{await db.exec('reset role');}
  });queue=run.catch(()=>{});return run;
}
async function route(route){
  const path=new URL(route.request().url()).pathname;
  const respond=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  if(path==='/auth/v1/token'){
    const payload=route.request().postDataJSON();
    if(payload.password!=='test-password')return respond({error:'invalid_grant',error_description:'Invalid credentials'},400);
    const jwt=['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({sub:uid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test'].join('.');
    return respond({access_token:jwt,refresh_token:'test-refresh',token_type:'bearer',expires_in:3600,user:{id:uid,email:'staff@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()}});
  }
  if(path.startsWith('/auth/'))return respond({});
  const name=path.split('/').pop();
  const signatures={menu_for_table:['p_token'],place_order:['p_token','p_id','p_items'],order_receipt:['p_token','p_id'],call_waiter:['p_token'],staff_snapshot:['p_restaurant'],staff_command:['p_restaurant','p_command']};
  if(!signatures[name])return respond({message:'Unknown RPC'},404);
  if(name==='staff_snapshot'&&failSnapshot)return respond({message:'Offline test'},503);
  if(name==='order_receipt'&&failReceipt){return respond({message:'Temporary receipt failure'},503);}
  try{
    const body=route.request().postDataJSON();const args=signatures[name].map(k=>typeof body[k]==='object'?JSON.stringify(body[k]):body[k]);
    const data=await sql(name,args,name.startsWith('staff_'));
    if(name==='order_receipt'&&delayReceipt&&data.status==='served'){await new Promise(resolve=>{releaseReceipts.push(resolve);});}
    if(name==='place_order'&&loseResponse){loseResponse=false;return route.abort('failed');}
    return respond(data);
  }catch(e){return respond({message:e.message,code:e.code??'P0001'},400);}
}
try{
  db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;insert into auth.users values ('${uid}');`);
  await db.exec(readFileSync('supabase/migrations/202611120001_core.sql','utf8'));await db.exec(readFileSync('supabase/seed.sql','utf8'));await db.query('insert into public.memberships values ($1,$2)',[rid,uid]);
  const token=(await db.query('select token from public.dining_tables where number=1')).rows[0].token;
  const desktop=start('node_modules/vite/bin/vite.js',['--host','127.0.0.1','--port','5179'],{VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key,VITE_RESTAURANT_ID:rid,VITE_CUSTOMER_BASE_URL:'http://127.0.0.1:3011'},'connected-desktop');
  const web=start('node_modules/next/dist/bin/next',['dev','web','--hostname','127.0.0.1','--port','3011'],{NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,NEXT_TELEMETRY_DISABLED:'1'},'connected-web');
  await Promise.all([wait('http://127.0.0.1:5179',desktop),wait('http://127.0.0.1:3011',web)]);
  browser=await chromium.launch({headless:true,channel:process.env.DEKAS_TEST_BROWSER||'chrome'});
  const staffContext=await browser.newContext({viewport:{width:1440,height:1000}});const customerContext=await browser.newContext({viewport:{width:390,height:844}});
  await staffContext.route(`${url}/**`,route);await customerContext.route(`${url}/**`,route);
  const staff=await staffContext.newPage();const customer=await customerContext.newPage();const errors=[];
  for(const page of [staff,customer]){page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));}
  await staff.goto('http://127.0.0.1:5179');await staff.getByLabel('E-posta').fill('staff@example.test');await staff.getByLabel('Parola').fill('test-password');await staff.getByRole('button',{name:'Giriş yap',exact:true}).click();await staff.getByRole('heading',{name:'Masa yönetimi'}).waitFor();
  assert.equal(await staff.getByRole('button',{name:'Deneme siparişi ekle'}).count(),0);
  await customer.goto(`http://127.0.0.1:3011/t/${token}`);await customer.getByRole('button',{name:'Çay ekle',exact:true}).click();await customer.getByRole('button',{name:'Siparişi gönder',exact:true}).click();
  await customer.getByText('Yanıt alınamadı.',{exact:false}).waitFor();await customer.reload();await customer.getByRole('button',{name:'Aynı siparişi tekrar gönder'}).click();await customer.getByRole('heading',{name:'Sipariş alındı',exact:true}).waitFor();
  await queue;assert.equal((await db.query('select count(*)::int as n from public.orders')).rows[0].n,1);
  await customer.getByRole('button',{name:'Garson çağır',exact:false}).click();await staff.getByText('Masa 01 · Garson çağrısı').waitFor();await staff.getByRole('button',{name:'Çağrıyı tamamla'}).click();await staff.getByText('Masa 01 · Garson çağrısı').waitFor({state:'hidden'});
  await staff.getByRole('button',{name:'Masa 01',exact:true}).click();await staff.getByRole('button',{name:'Seçili masanın QR kodu'}).click();await staff.getByRole('dialog').waitFor();assert.ok((await staff.getByRole('dialog').textContent()).includes(token));await staff.getByRole('button',{name:'Kapat',exact:true}).click();
  await staff.getByRole('button',{name:'Mutfak',exact:true}).click();await staff.getByRole('button',{name:'Hazırlamaya başla'}).click();await staff.getByRole('button',{name:'Hazır olarak işaretle'}).click();await customer.getByRole('heading',{name:'Servise hazır',exact:true}).waitFor();await staff.getByRole('button',{name:'Servis edildi',exact:true}).click();await customer.getByRole('heading',{name:'Servis edildi',exact:true}).waitFor();
  await staff.getByRole('button',{name:'Ayarlar',exact:true}).click();await staff.getByRole('button',{name:'Önce personel onayı',exact:true}).click();
  failReceipt=true;await customer.reload();await customer.getByRole('button',{name:'Klasik burger ekle',exact:true}).waitFor();await customer.waitForTimeout(500);failReceipt=false;await customer.getByRole('heading',{name:'Servis edildi',exact:true}).waitFor();
  delayReceipt=true;await customer.reload();await customer.getByRole('button',{name:'Klasik burger ekle',exact:true}).waitFor();
  for(let i=0;i<100&&!releaseReceipts.length;i++)await new Promise(r=>setTimeout(r,50));assert.ok(releaseReceipts.length,'Saved receipt request was not intercepted');
  await customer.getByRole('button',{name:'Klasik burger ekle',exact:true}).click();await customer.getByRole('button',{name:'Siparişi gönder',exact:true}).click();await customer.getByRole('heading',{name:'Onay bekliyor',exact:true}).waitFor();
  delayReceipt=false;releaseReceipts.splice(0).forEach(release=>release());await customer.waitForTimeout(500);assert.equal(await customer.getByRole('heading',{name:'Onay bekliyor',exact:true}).count(),1,'Old receipt must not replace the new order');
  await staff.getByRole('button',{name:'Siparişler',exact:true}).click();await staff.getByRole('button',{name:'Onayla ve mutfağa gönder'}).waitFor();
  failSnapshot=true;await staff.getByText('Sunucuya ulaşılamıyor.',{exact:false}).waitFor();assert.equal(await staff.getByRole('button',{name:'Onayla ve mutfağa gönder'}).isDisabled(),true);
  failSnapshot=false;await staff.getByText('Sunucuya bağlı',{exact:true}).waitFor();await staff.getByRole('button',{name:'Onayla ve mutfağa gönder'}).click();
  await customer.screenshot({path:'artifacts/qr-mobile-light.png',fullPage:true});await customer.getByRole('button',{name:'Temayı değiştir'}).click();await customer.screenshot({path:'artifacts/qr-mobile-dark.png',fullPage:true});
  assert.ok(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await staff.screenshot({path:'artifacts/desktop-connected.png'});
  await customerContext.setOffline(true);await customer.getByText('İnternet bağlantısı yok. İşlemler durduruldu.').waitFor();assert.equal(await customer.getByRole('button',{name:'Garson çağır',exact:false}).isDisabled(),true);
  await staff.getByRole('button',{name:'Çıkış yap'}).click();await staff.getByRole('button',{name:'Giriş yap',exact:true}).waitFor();
  assert.deepEqual(errors,[]);console.log('PASS: QR -> SQL -> desktop, response loss/retry, calls, QR, direct/approval, kitchen, offline, logout, mobile themes. Hosted Supabase transport not tested.');
}finally{
  releaseReceipts.splice(0).forEach(release=>release());
  await browser?.close();await queue;await db?.close();
  for(const child of children){if(process.platform==='win32')spawnSync('taskkill',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});else child.kill('SIGTERM');}
}

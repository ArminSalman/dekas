'use client';
import { useEffect, useRef, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { connectionConfig } from '../../shared/connection';
import { OrderAttempt, type Attempt } from '../../shared/order-attempt';
import { products, labels, money, type Product, type Status, type Item } from '../../src/domain';
type MenuData = {restaurantName:string;tableNumber:number;products:Product[]};
type Receipt = {id:string;status:Status;items:Item[];tableNumber:number};
export default function Menu({token,preview=false}:{token:string;preview?:boolean}) {
  const [menu,setMenu] = useState<MenuData|null>(preview?{restaurantName:'Dekas Demo Restoran',tableNumber:3,products}:null);
  const [cart,setCart] = useState<Record<string,number>>({});
  const [category,setCategory] = useState('Tümü');
  const [error,setError] = useState(''); const [message,setMessage] = useState('');
  const [receiptError,setReceiptError] = useState('');
  const [busy,setBusy] = useState(false); const [online,setOnline] = useState(true);
  const [pending,setPending] = useState<Attempt|null>(null); const [receipt,setReceipt] = useState<Receipt|null>(null);
  const [receiptId,setReceiptId] = useState<string|null>(null); const desiredReceipt=useRef<string|null>(null);
  const [dark,setDark] = useState(false); const [refresh,setRefresh] = useState(0);
  const client = useRef<SupabaseClient|null>(null); const attempts = useRef<OrderAttempt|null>(null); const lock = useRef(false);
  useEffect(()=>{setOnline(navigator.onLine);const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
  useEffect(()=>{
    if(preview)return;
    let alive=true;
    try {
      const config=connectionConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
      if(!config)throw new Error('Restoran bağlantısı henüz kurulmadı. Lütfen personelden yardım isteyin.');
      if(!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(token))throw new Error('Masa bağlantısı geçersiz. QR kodunu yeniden okutun.');
      client.current??=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})}});
      attempts.current=new OrderAttempt(sessionStorage,token);setPending(attempts.current.pending);
      const saved=sessionStorage.getItem(`dekas.receipt.${token}`);
      if(saved){desiredReceipt.current=saved;setReceiptId(saved);}
      client.current.rpc('menu_for_table',{p_token:token}).then(({data,error})=>{if(!alive)return;if(error)setError(error.message);else{setMenu(data);setError('');}});
    } catch(e){setError(e instanceof Error?e.message:'Menü yüklenemedi.');}
    return()=>{alive=false;};
  },[token,preview,refresh]);
  useEffect(()=>{
    if(!receiptId||!client.current)return;
    let alive=true;let running=false;
    async function refreshReceipt(){
      if(running||!navigator.onLine)return;running=true;
      try{const {data,error}=await client.current!.rpc('order_receipt',{p_token:token,p_id:receiptId});if(alive&&desiredReceipt.current===receiptId){if(error)setReceiptError('Sipariş durumu yenilenemedi. Yeniden bağlanınca tekrar kontrol edilecek.');else{setReceipt(data);setReceiptError('');}}}finally{running=false;}
    }
    void refreshReceipt();const timer=setInterval(refreshReceipt,3000);return()=>{alive=false;clearInterval(timer);};
  },[receiptId,token]);
  const selected=menu?.products.filter(p=>cart[p.id]>0)??[];
  const total=selected.reduce((sum,p)=>sum+p.price*cart[p.id],0);
  async function send() {
    if(lock.current||!navigator.onLine)return;
    if(preview){setMessage('Bu bir önizleme; gerçek sipariş gönderilmedi.');return;}
    lock.current=true;setBusy(true);setError('');
    try{
      if(!attempts.current||!client.current)throw new Error('Restoran bağlantısı hazır değil.');
      const attempt=attempts.current.begin(selected.map(p=>({productId:p.id,quantity:cart[p.id]})));setPending(attempt);
      const {data,error}=await client.current.rpc('place_order',{p_token:token,p_id:attempt.id,p_items:attempt.items});
      if(error){
        // P0001 is a database rejection: its transaction rolled back, so the cart may be edited.
        if(error.code==='P0001'){attempts.current.confirm();setPending(null);}
        throw new Error(error.code==='P0001'?error.message:'Yanıt alınamadı. Aynı siparişi güvenle tekrar gönderin; sepetiniz korunuyor.');
      }
      sessionStorage.setItem(`dekas.receipt.${token}`,data.id);
      attempts.current.confirm();setPending(null);desiredReceipt.current=data.id;setReceiptId(data.id);setReceipt(data);setCart({});setMessage('Siparişiniz restorana ulaştı.');
    }catch(e){setError(e instanceof Error?e.message:'Siparişin sonucu doğrulanamadı. Aynı isteği tekrar deneyin.');}
    finally{lock.current=false;setBusy(false);}
  }
  async function call() {
    if(lock.current||!navigator.onLine)return;
    if(preview){setMessage('Önizleme: garson çağrısı gönderilmedi.');return;}
    lock.current=true;setBusy(true);
    try{const result=await client.current!.rpc('call_waiter',{p_token:token});if(result.error)throw result.error;setMessage(result.data.message);}catch{setError('Çağrı doğrulanamadı. Yeniden deneyebilirsiniz.');}finally{lock.current=false;setBusy(false);}
  }
  return <main className={`customer ${dark?'dark':''}`}><header className="customer-header"><a className="wordmark" href="/"><img src="/dekas-mark.svg" alt=""/><span>dekas</span></a><button aria-label="Temayı değiştir" onClick={()=>setDark(!dark)}>{dark?'☀':'☾'}</button></header>
    <div className="menu-body">{preview&&<div className="notice">Önizleme · Gerçek sipariş alınmaz</div>}
    <section className="hero"><p className="eyebrow">{menu?.restaurantName??'DEKAS'}</p><div className="hero-title"><h1>İyi ki geldiniz</h1>{menu&&<span className="table-chip">Masa {String(menu.tableNumber).padStart(2,'0')}</span>}</div><p>Canınız ne çekiyor? Seçin, masanıza getirelim.</p></section>
    {!online&&<div className="notice" role="alert">İnternet bağlantısı yok. İşlemler durduruldu.</div>}
    {error&&<div className="notice" role="alert">{error} {!menu&&<button onClick={()=>setRefresh(v=>v+1)}>Yeniden dene</button>}</div>}
    {message&&<div className="notice" role="status">{message}</div>}
    {receiptError&&<div className="notice" role="status">{receiptError}</div>}
    {!menu&&!error&&<p>Menü yükleniyor…</p>}
    {receipt&&<section className="receipt"><span className="eyebrow">SON SİPARİŞİNİZ</span><h2>{labels[receipt.status]}</h2><p>{receipt.items.map(i=>`${i.quantity} × ${i.name}`).join(' · ')}</p><strong>{money(receipt.items.reduce((s,i)=>s+i.quantity*i.unitPrice,0))}</strong><small>#{receipt.id.slice(0,8)} · Durum otomatik güncellenir</small></section>}
    {menu&&<><nav className="categories" aria-label="Menü kategorileri">{['Tümü',...new Set(menu.products.map(p=>p.category))].map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</nav>
    <div className="menu-layout"><section><div className="section-title"><h2>{category==='Tümü'?'Menüyü keşfedin':category}</h2><span>Taze hazırlanır, keyifle sunulur.</span></div><div className="product-list">{menu.products.filter(p=>category==='Tümü'||p.category===category).map(p=><article className="product" key={p.id}><div className="product-symbol" aria-hidden="true">{p.category==='İçecek'?'☕':p.category==='Başlangıç'?'✳':'♨'}</div><div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><strong>{money(p.price)}</strong></div><div className="quantity"><button aria-label={`${p.name} azalt`} disabled={busy||!!pending||!cart[p.id]} onClick={()=>setCart({...cart,[p.id]:Math.max(0,(cart[p.id]??0)-1)})}>−</button><span>{cart[p.id]??0}</span><button aria-label={`${p.name} ekle`} disabled={busy||!!pending||(cart[p.id]??0)>=99} onClick={()=>setCart({...cart,[p.id]:(cart[p.id]??0)+1})}>+</button></div></article>)}</div></section>
    <aside className="cart"><span className="eyebrow">MASANIZ İÇİN</span><h2>Sepetiniz</h2>{pending?<p>Gönderilen siparişin yanıtı bekleniyor. Tekrar denemede aynı ürünler gönderilecek.</p>:selected.length?selected.map(p=><div className="cart-row" key={p.id}><span>{cart[p.id]} × {p.name}</span><strong>{money(p.price*cart[p.id])}</strong></div>):<p>Menüden beğendiğiniz lezzetleri ekleyin.</p>}<div className="cart-total"><span>{pending?'Gönderilen sipariş':'Toplam'}</span><strong>{pending?`${pending.items.reduce((s,i)=>s+i.quantity,0)} ürün`:money(total)}</strong></div><button className="primary" disabled={!online||busy||(!pending&&!selected.length)} onClick={send}>{busy?'İletiliyor…':pending?'Aynı siparişi tekrar gönder':'Siparişi gönder'}</button><small>Fiyat ve uygunluk sipariş sırasında restoran tarafından doğrulanır.</small><button className="call" disabled={!online||busy} onClick={call}>♧ Garson çağır</button></aside></div></>}
    <footer>dekas · Sofrada daha çok zaman</footer></div></main>;
}

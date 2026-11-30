import { useEffect, useRef, useState } from 'react';
import { createClient, type Session } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { connectionConfig } from '../shared/connection';
import { staffReadFailure } from '../shared/staff-error';
import type { State } from './domain';
import App from './App';
export type RemoteState = Omit<State,'tables'> & {restaurantName:string;calls:{id:string;tableId:number;createdAt:number}[];tables:(State['tables'][number]&{token:string})[]};
export type RemoteProps = {data:RemoteState;busy:boolean;command:(value:Record<string,unknown>)=>Promise<void>;logout:()=>void;qr:(tableId:number)=>void;error:string};
const env = import.meta.env;
let config:ReturnType<typeof connectionConfig>=null;
let configError='';
try{
  config=connectionConfig(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_PUBLISHABLE_KEY);
  if((config||env.VITE_RESTAURANT_ID)&&!(/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(env.VITE_RESTAURANT_ID??'')))throw new Error('Geçerli restoran UUID değeri gerekli.');
  if(!config&&env.VITE_RESTAURANT_ID)throw new Error('Restoran seçildi ancak Supabase bağlantısı eksik.');
}catch(e){configError=e instanceof Error?e.message:'Bağlantı ayarları geçersiz.';}
const client=config&&!configError?createClient(config.url,config.key,{auth:{detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})}}):null;

export default function ConnectedApp(){
  const [session,setSession]=useState<Session|null>(null); const [loaded,setLoaded]=useState(!client);
  const [data,setData]=useState<RemoteState|null>(null);const [error,setError]=useState('');
  const [accessDenied,setAccessDenied]=useState(false);
  const [busy,setBusy]=useState(false);const [email,setEmail]=useState('');const [password,setPassword]=useState('');
  const [qr,setQr]=useState<{image:string;url:string;tableId:number}|null>(null);
  const generation=useRef(0);const writing=useRef(false);const hasSnapshot=useRef(false);
  useEffect(()=>{
    if(!client)return;
    let alive=true;
    const apply=(s:Session|null)=>{if(!alive)return;generation.current++;hasSnapshot.current=false;setSession(s);setLoaded(true);setData(null);setError('');setAccessDenied(false);};
    client.auth.getSession().then(({data,error})=>{if(alive){if(error){setError(error.message);setLoaded(true);}else apply(data.session);}});
    const {data:listener}=client.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT')apply(s);});
    return()=>{alive=false;generation.current++;listener.subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    if(!session||!client)return;
    let alive=true;let polling=false;
    async function refresh(){
      if(polling||writing.current)return;polling=true;const version=generation.current;
      try{
        if(!navigator.onLine)throw new Error('İnternet bağlantısı yok.');
        const {data,error}=await client!.rpc('staff_snapshot',{p_restaurant:env.VITE_RESTAURANT_ID});
        if(!alive||version!==generation.current)return;
        if(error)throw error;hasSnapshot.current=true;setData(data);setError('');setAccessDenied(false);
      }catch(e){if(alive&&version===generation.current){
        const failure=staffReadFailure(e,hasSnapshot.current);
        setError(failure.message);setAccessDenied(failure.accessDenied);
        setData(s=>failure.accessDenied?null:s?{...s,online:false}:null);
        if(failure.accessDenied){hasSnapshot.current=false;setQr(null);}
      }}
      finally{polling=false;}
    }
    void refresh();const timer=setInterval(refresh,3000);
    const offline=()=>{generation.current++;setData(s=>s?{...s,online:false}:null);setError('İnternet bağlantısı yok.');};
    window.addEventListener('offline',offline);window.addEventListener('online',refresh);
    return()=>{alive=false;clearInterval(timer);window.removeEventListener('offline',offline);window.removeEventListener('online',refresh);};
  },[session]);
  async function command(value:Record<string,unknown>){
    if(!client||writing.current||!navigator.onLine||!data?.online)throw new Error('Bağlantı yok veya başka işlem sürüyor.');
    writing.current=true;setBusy(true);const version=++generation.current;
    try{
      const {data:next,error}=await client.rpc('staff_command',{p_restaurant:env.VITE_RESTAURANT_ID,p_command:value});
      if(error)throw new Error(error.message);
      if(version===generation.current){setData(next);setError('');}
    }catch(e){if(version===generation.current){setData(s=>s?{...s,online:false}:null);setError('İşlem doğrulanamadı; sunucudaki durum yeniden okunuyor.');}throw e;}
    finally{writing.current=false;setBusy(false);}
  }
  async function showQr(tableId:number){
    try{
      const token=data?.tables.find(t=>t.id===tableId)?.token;
      const network=(window as Window & {dekasNetwork?: {resolveCustomerBase:(value:string)=>Promise<string>}}).dekasNetwork;
      const configured=env.VITE_CUSTOMER_BASE_URL??'';
      const base=new URL(network?await network.resolveCustomerBase(configured):configured);
      if(!token||!['http:','https:'].includes(base.protocol)||base.username||base.password)throw new Error('Ayar dosyasında geçerli müşteri web adresi gerekli.');
      const url=new URL(`/t/${token}`,base).href;
      setQr({tableId,url,image:await QRCode.toDataURL(url,{width:280,margin:2})});
    }catch(e){setError(e instanceof Error?e.message:'QR oluşturulamadı.');}
  }
  async function logout(){generation.current++;setData(null);setSession(null);setQr(null);await client?.auth.signOut({scope:'local'});}
  if(!client&&!configError)return <App/>;
  if(data&&session)return <><App remote={{data,busy,command,logout,qr:showQr,error}}/>{qr&&<div className="remote-overlay"><section role="dialog" aria-modal="true" aria-label="Masa QR kodu" className="remote-card"><h2>Masa {qr.tableId} · QR kodu</h2><img src={qr.image} alt={`Masa ${qr.tableId} QR kodu`}/><p className="qr-url">{qr.url}</p><p>Telefon için web adresi erişilebilir olmalı. localhost yalnız bu bilgisayarda çalışır.</p><button className="button primary" autoFocus onClick={()=>setQr(null)}>Kapat</button></section></div>}</>;
  return <div className="remote-login"><form className="remote-card" onSubmit={async e=>{
    e.preventDefault();if(!client||busy)return;setBusy(true);setError('');
    try{const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;setPassword('');}catch{setError('Giriş yapılamadı. E-posta, parola ve bağlantıyı kontrol edin.');}finally{setBusy(false);}
  }}><div className="brand"><img className="dekas-brand-mark" src="./dekas-mark.svg" alt=""/><span>dekas</span></div><h1>{configError?'Bağlantı ayarları eksik':session?(accessDenied?'Restorana erişilemiyor':'Restoran yükleniyor'):'Restoranınıza giriş yapın'}</h1><p>Ortak siparişler ve mutfak ekranı</p>{(configError||error)&&<p role="alert" className="alert">{configError||error}</p>}{!configError&&loaded&&!session&&<><label>E-posta<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Parola<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="button primary full" disabled={busy}>{busy?'Giriş yapılıyor…':'Giriş yap'}</button></>}{!loaded&&<p>Oturum kontrol ediliyor…</p>}{session&&<><p>{accessDenied?'Bu hesabın restoran üyeliğini yöneticinizden kontrol etmesini isteyin.':'Bağlantı üç saniyede bir yeniden kontrol edilir.'}</p><button type="button" className="button secondary" onClick={logout}>Çıkış yap</button></>}<small>Hesabınızın restoran üyeliği Supabase üzerinden tanımlanmalıdır.</small></form></div>;
}

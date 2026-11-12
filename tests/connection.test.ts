import { expect, it, vi } from 'vitest';
import { connectionConfig } from '../shared/connection';
import { OrderAttempt } from '../shared/order-attempt';

it('eksik bağlantı ayarları sessizce demoya düşmez ve gizli anahtarı kabul etmez', () => {
  expect(connectionConfig('', '')).toBeNull();
  expect(() => connectionConfig('https://demo.supabase.co','')).toThrow();
  expect(() => connectionConfig('https://demo.supabase.co','sb_secret_bad')).toThrow();
  expect(connectionConfig('https://demo.supabase.co','sb_publishable_test')?.url).toBe('https://demo.supabase.co');
});
it('yanıt kaybolduğunda yeniden açılan sayfa aynı sipariş kimliği ve içeriğiyle tekrarlar', () => {
  const map = new Map<string,string>();
  const storage = {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  const first = new OrderAttempt(storage,'table-a');
  const request = first.begin([{productId:'tea',quantity:2}]);
  const reopened = new OrderAttempt(storage,'table-a');
  expect(reopened.begin([{productId:'coffee',quantity:1}])).toEqual(request);
  expect(new OrderAttempt(storage,'table-b').pending).toBeNull();
  reopened.confirm();
  expect(new OrderAttempt(storage,'table-a').begin([{productId:'tea',quantity:2}]).id).not.toBe(request.id);
});
it('kalıcı kayıt yazılamıyorsa belirsiz tekrar riskiyle sipariş başlatmaz', () => {
  const store = {getItem:()=>null,setItem:()=>{throw new Error('storage blocked');},removeItem:()=>{}};
  expect(()=>new OrderAttempt(store,'table').begin([{productId:'tea',quantity:1}])).toThrow('storage blocked');
});
it('telefondaki HTTP yerel ağ önizlemesinde randomUUID olmadan geçerli sipariş kimliği oluşturur',()=>{
  const getRandomValues=crypto.getRandomValues.bind(crypto);
  vi.stubGlobal('crypto',{getRandomValues});
  try{
    const store={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
    expect(new OrderAttempt(store,'table').begin([{productId:'tea',quantity:1}]).id).toMatch(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/);
  }finally{vi.unstubAllGlobals();}
});

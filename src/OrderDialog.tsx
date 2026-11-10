import { useEffect, useRef, useState } from 'react';
import { Plus, Minus, X, ShoppingBag } from 'lucide-react';
import { money, products, tableName, type State } from './domain';
export default function OrderDialog({ state, tableId, close, submit }: {state: State; tableId: number; close: () => void; submit: (items: {productId: string; quantity: number}[]) => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [category, setCategory] = useState('Tümü');
  const items = Object.entries(cart).filter(([, q]) => q > 0).map(([productId, quantity]) => ({ productId, quantity }));
  const total = items.reduce((sum, i) => sum + products.find(p => p.id === i.productId)!.price * i.quantity, 0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  function change(id: string, amount: number) { setCart(c => ({ ...c, [id]: Math.max(0, Math.min(99, (c[id] ?? 0) + amount)) })); }
  return <dialog ref={dialog} onCancel={close} className="order-dialog" aria-labelledby="dialog-title">
    <header><div><span className="eyebrow">DENEME SİPARİŞİ</span><h2 id="dialog-title">{tableName(tableId)} için sipariş</h2><p>QR bağlantısı yerine örnek sipariş oluşturun.</p></div><button className="icon-button" onClick={close} aria-label="Sipariş penceresini kapat"><X/></button></header>
    <div className="tabs">{['Tümü', 'Ana yemek', 'Başlangıç', 'İçecek'].map(c => <button key={c} onClick={() => setCategory(c)} className={category === c ? 'active' : ''}>{c}</button>)}</div>
    <div className="product-list">{products.filter(p => category === 'Tümü' || p.category === category).map(p => <div className="product" key={p.id}><div className="product-icon"><ShoppingBag size={20}/></div><div className="product-name"><strong>{p.name}</strong><small>{p.category} · {money(p.price)}</small></div><div className="quantity"><button aria-label={`${p.name} azalt`} disabled={!cart[p.id]} onClick={() => change(p.id, -1)}><Minus size={16}/></button><b>{cart[p.id] || 0}</b><button aria-label={`${p.name} ekle`} disabled={cart[p.id] === 99} onClick={() => change(p.id, 1)}><Plus size={16}/></button></div></div>)}</div>
    <footer><div><small>Toplam · {items.reduce((a, i) => a + i.quantity, 0)} ürün</small><strong>{money(total)}</strong></div><button className="button primary" disabled={!items.length || !state.online} onClick={() => submit(items)}>Siparişi oluştur <Plus size={18}/></button></footer>
    <p className="dialog-note">{state.online ? state.settings.routing === 'direct' ? 'Sipariş doğrudan mutfak kuyruğuna eklenecek.' : 'Sipariş, personel onayından sonra mutfağa gönderilecek.' : 'Bağlantı yok. Sipariş gönderilemez.'}</p>
  </dialog>;
}

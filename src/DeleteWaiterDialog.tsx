import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { State, Waiter } from './domain';

export default function DeleteWaiterDialog({ state, waiter, close, confirm }: {
  state: State; waiter: Waiter; close: () => void; confirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const count = state.tables.filter(t => t.waiterId === waiter.id).length;
  const blocked = count > 0 && !state.waiters.some(w => w.id !== waiter.id && w.active && !w.deleted);
  useEffect(() => { dialog.current?.showModal(); }, []);
  function dismiss() { dialog.current?.close(); close(); }
  return <dialog ref={dialog} className="order-dialog delete-waiter-dialog" aria-labelledby="delete-waiter-title" onCancel={e => { e.preventDefault(); dismiss(); }}>
    <header><div><h2 id="delete-waiter-title">Garsonu sil</h2><p>{waiter.name} ekipten çıkarılacak.</p></div><button className="icon-button" aria-label="Silme penceresini kapat" onClick={dismiss}><X/></button></header>
    <div className="delete-waiter-copy">
      <p>{count ? `${count} masa kalan aktif garsonlara otomatik dağıtılacak. Açık siparişler ve çağrılar da aktarılacak.` : 'Bu garsona atanmış masa bulunmuyor.'}</p>
      <p>Geçmiş sipariş kayıtları korunur. Garsonun bu restorandaki mobil erişimi kapatılır.</p>
      {blocked && <p role="alert" className="alert">Masaları devretmek için en az bir başka aktif garson gerekli.</p>}
    </div>
    <footer><button className="button secondary" onClick={dismiss}>Vazgeç</button><button className="button danger" disabled={!state.online || blocked} onClick={() => { dialog.current?.close(); confirm(); }}>Garsonu sil</button></footer>
  </dialog>;
}

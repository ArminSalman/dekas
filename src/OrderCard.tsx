import { Clock3, UserRound, ArrowRight, CheckCheck } from 'lucide-react';
import { actions, labels, money, orderTotal, tableName, type Order, type State } from './domain';
export default function OrderCard({ order, state, advance, now }: {order: Order; state: State; advance: (id: string) => void; now: number}) {
  const waiter = state.waiters.find(w => w.id === order.waiterId);
  const minutes = Math.max(0, Math.floor((now - order.createdAt) / 60000));
  return <article className={`order-card order-${order.status}`} data-order-card>
    <div className="order-top"><div><small>SİPARİŞ · {order.id.startsWith('demo-') ? order.id.replace('demo-', 'D0') : order.id.slice(-5).toUpperCase()}</small><h3>{tableName(order.tableId)}</h3></div><span className="time"><Clock3 size={14}/>{minutes} dk</span></div>
    <span className={`badge ${order.status}`}>{labels[order.status]}</span>
    <ul className="order-items">{order.items.map((item, i) => <li key={i}><span><b>{item.quantity}×</b> {item.name}</span><span>{money(item.unitPrice * item.quantity)}</span></li>)}</ul>
    <div className="order-meta"><span><UserRound size={14}/>{waiter?.name.split(' ')[0] ?? 'Atama bekliyor'}</span><strong>{money(orderTotal(order))}</strong></div>
    {order.status !== 'served' ? <button className={`button ${order.status === 'ready' ? 'success' : 'primary'} full`} disabled={!state.online} onClick={() => advance(order.id)}>{actions[order.status]}<ArrowRight size={16}/></button> : <div className="served-note"><CheckCheck size={16}/> Sipariş tamamlandı</div>}
  </article>;
}

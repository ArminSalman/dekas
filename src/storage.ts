import { initialState, type State } from './domain';
export const storageKey = 'dekas.demo.v1';
export function restore(raw: string | null): {state: State; recovered: boolean} {
  if (!raw) return { state: initialState(), recovered: false };
  try {
    const s: State = JSON.parse(raw);
    if (s.version !== 1 || !['direct', 'approval'].includes(s.settings.routing) || s.tables.length !== 12 || !Array.isArray(s.waiters) || !Array.isArray(s.orders)) throw new Error();
    const waiterIds = s.waiters.map(w => w.id);
    if (new Set(waiterIds).size !== waiterIds.length || s.waiters.some(w => typeof w.id !== 'string' || typeof w.name !== 'string' || typeof w.active !== 'boolean' || typeof w.color !== 'string' || (w.deleted !== undefined && typeof w.deleted !== 'boolean') || (w.deleted && w.active))) throw new Error();
    if (new Set(s.tables.map(t => t.id)).size !== 12 || s.tables.some(t => !Number.isInteger(t.id) || t.id < 1 || t.id > 12 || !Number.isInteger(t.seats) || t.seats < 1 || typeof t.area !== 'string' || (t.waiterId !== null && !waiterIds.includes(t.waiterId)))) throw new Error();
    if (new Set(s.orders.map(o => o.id)).size !== s.orders.length || s.orders.some(o => typeof o.id !== 'string' || !o.id || !s.tables.some(t => t.id === o.tableId) || !['pending','queued','preparing','ready','served'].includes(o.status) || !Number.isFinite(o.createdAt) || (o.waiterId !== null && !waiterIds.includes(o.waiterId)) || !Array.isArray(o.items) || !o.items.length || o.items.some(i => typeof i.name !== 'string' || typeof i.productId !== 'string' || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99 || !Number.isFinite(i.unitPrice) || i.unitPrice < 0))) throw new Error();
    for (const table of s.tables) {
      const orders = s.orders.filter(o => o.tableId === table.id && o.status !== 'served');
      if (orders.some(o => o.waiterId !== table.waiterId)) throw new Error();
      if (table.waiterId && !s.waiters.some(w => w.id === table.waiterId && w.active && !w.deleted)) throw new Error();
    }
    return { state: { ...s, online: true }, recovered: false };
  } catch { return { state: initialState(), recovered: true }; }
}

export type Status = 'pending' | 'queued' | 'preparing' | 'ready' | 'served';
export type Routing = 'direct' | 'approval';
export interface Product { id: string; name: string; price: number; category: string }
export interface Item { productId: string; quantity: number; name: string; unitPrice: number }
export interface Order { id: string; tableId: number; waiterId: string | null; status: Status; items: Item[]; createdAt: number }
export interface Table { id: number; seats: number; area: string; waiterId: string | null; assignmentVersion?: number }
export interface Waiter { id: string; name: string; active: boolean; color: string; deleted?: boolean }
export interface State { version: 1; tables: Table[]; waiters: Waiter[]; orders: Order[]; settings: { routing: Routing }; online: boolean }
export const products: Product[] = [
  { id: 'chicken', name: 'Izgara tavuk', price: 280, category: 'Ana yemek' },
  { id: 'burger', name: 'Klasik burger', price: 320, category: 'Ana yemek' },
  { id: 'pasta', name: 'Mantarlı makarna', price: 240, category: 'Ana yemek' },
  { id: 'salad', name: 'Akdeniz salata', price: 180, category: 'Başlangıç' },
  { id: 'fries', name: 'Patates kızartması', price: 110, category: 'Başlangıç' },
  { id: 'ayran', name: 'Ayran', price: 50, category: 'İçecek' },
  { id: 'tea', name: 'Çay', price: 40, category: 'İçecek' },
  { id: 'coffee', name: 'Türk kahvesi', price: 85, category: 'İçecek' },
];
export const labels: Record<Status, string> = { pending: 'Onay bekliyor', queued: 'Sipariş alındı', preparing: 'Hazırlanıyor', ready: 'Servise hazır', served: 'Servis edildi' };
export const actions: Record<Exclude<Status, 'served'>, string> = { pending: 'Onayla ve mutfağa gönder', queued: 'Hazırlamaya başla', preparing: 'Hazır olarak işaretle', ready: 'Servis edildi' };
export const money = (amount: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(amount);
export const tableName = (id: number) => `Masa ${String(id).padStart(2, '0')}`;
export const activeOrders = (s: State, tableId?: number) => s.orders.filter(o => o.status !== 'served' && (tableId === undefined || o.tableId === tableId));
export const orderTotal = (order: Order) => order.items.reduce((a, i) => a + i.unitPrice * i.quantity, 0);
function guard(s: State) { if (!s.online) throw new Error('Bağlantı yok. İşlem yapmak için bağlantıyı yeniden açın.'); }
function chooseWaiter(s: State): string | null {
  return s.waiters.filter(w => w.active && !w.deleted).sort((a, b) => s.tables.filter(t => t.waiterId === a.id).length - s.tables.filter(t => t.waiterId === b.id).length)[0]?.id ?? null;
}
function updateAssignment(table: Table, waiterId: string | null) {
  if (table.waiterId !== waiterId) table.assignmentVersion = (table.assignmentVersion ?? 0) + 1;
  table.waiterId = waiterId;
}
export function initialState(seed = true): State {
  let s: State = {
    version: 1, online: true, settings: { routing: 'direct' }, orders: [],
    tables: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, seats: i % 3 === 0 ? 2 : 4, area: i < 8 ? 'İç salon' : 'Teras', waiterId: null })),
    waiters: [{ id: 'ece', name: 'Ece Yılmaz', active: true, color: 'peach' }, { id: 'ali', name: 'Ali Demir', active: true, color: 'blue' }, { id: 'mehmet', name: 'Mehmet Kaya', active: true, color: 'purple' }, { id: 'can', name: 'Can Aydın', active: true, color: 'green' }],
  };
  if (seed) {
    const fixture: [number, string, Status][] = [[2, 'burger', 'queued'], [3, 'chicken', 'preparing'], [5, 'pasta', 'ready'], [6, 'salad', 'queued'], [9, 'coffee', 'preparing']];
    fixture.forEach(([table, productId, status], i) => {
      s = createOrder(s, table, [{ productId, quantity: 2 }, { productId: 'ayran', quantity: 1 }], `demo-${i + 1}`, Date.now() - (i + 2) * 60000);
      s.orders[s.orders.length - 1].status = status;
    });
  }
  return s;
}
export function createOrder(state: State, tableId: number, items: {productId: string; quantity: number}[], id: string, now: number): State {
  guard(state);
  if (!state.tables.some(t => t.id === tableId) || !items.length || !id || state.orders.some(o => o.id === id) || !Number.isFinite(now)) throw new Error('Sipariş veya masa bilgisi geçersiz.');
  const mapped = items.map(i => {
    const p = products.find(p => p.id === i.productId);
    if (!p || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99) throw new Error('Ürün adedi 1–99 arasında olmalı.');
    return { ...i, name: p.name, unitPrice: p.price };
  });
  const s = structuredClone(state); const table = s.tables.find(t => t.id === tableId)!;
  if (table.waiterId === null) updateAssignment(table, chooseWaiter(s));
  s.orders.push({ id, tableId, waiterId: table.waiterId, status: s.settings.routing === 'direct' ? 'queued' : 'pending', items: mapped, createdAt: now });
  return s;
}
export function transitionOrder(state: State, id: string): State {
  guard(state); const s = structuredClone(state); const order = s.orders.find(o => o.id === id);
  if (!order || order.status === 'served') throw new Error('Bu sipariş ilerletilemiyor.');
  const next: Record<Exclude<Status, 'served'>, Status> = { pending: 'queued', queued: 'preparing', preparing: 'ready', ready: 'served' };
  order.status = next[order.status];
  if (!activeOrders(s, order.tableId).length) updateAssignment(s.tables.find(t => t.id === order.tableId)!, null);
  return s;
}
export function setWaiterActive(state: State, id: string, active: boolean): State {
  guard(state); const s = structuredClone(state); const waiter = s.waiters.find(w => w.id === id);
  if (!waiter || waiter.deleted) throw new Error('Garson bulunamadı.');
  if (!active && s.tables.some(t => t.waiterId === id)) throw new Error('Aktif masaları olan garson pasife alınamaz. Önce siparişleri tamamlayın.');
  waiter.active = active;
  if (active) for (const table of s.tables.filter(t => !t.waiterId && activeOrders(s, t.id).length)) {
    updateAssignment(table, chooseWaiter(s));
    for (const order of activeOrders(s, table.id)) order.waiterId = table.waiterId;
  }
  return s;
}

export function assignWaiter(state: State, tableId: number, waiterId: string, expectedAssignmentVersion?: number): State {
  guard(state);
  const s = structuredClone(state);
  const table = s.tables.find(t => t.id === tableId);
  if (!table) throw new Error('Masa bulunamadı.');
  if (expectedAssignmentVersion !== undefined && (table.assignmentVersion ?? 0) !== expectedAssignmentVersion) throw new Error('Masa ataması değişti. Listeyi yenileyin.');
  if (!s.waiters.some(w => w.id === waiterId && w.active && !w.deleted)) throw new Error('Aktif garson seçin.');
  updateAssignment(table, waiterId);
  for (const order of activeOrders(s, tableId)) order.waiterId = waiterId;
  return s;
}

export function deleteWaiter(state: State, id: string): State {
  guard(state);
  const s = structuredClone(state);
  const waiter = s.waiters.find(w => w.id === id);
  if (!waiter) throw new Error('Garson bulunamadı.');
  if (waiter.deleted) return s;
  const tables = s.tables.filter(t => t.waiterId === id).sort((a, b) => a.id - b.id);
  if (tables.length && !s.waiters.some(w => w.id !== id && w.active && !w.deleted)) {
    throw new Error('Masaları devretmek için en az bir başka aktif garson gerekli.');
  }
  waiter.active = false;
  waiter.deleted = true;
  for (const table of tables) {
    updateAssignment(table, chooseWaiter(s));
    for (const order of activeOrders(s, table.id)) order.waiterId = table.waiterId;
  }
  return s;
}

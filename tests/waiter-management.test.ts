import { expect, it } from 'vitest';
import { assignWaiter, createOrder, deleteWaiter, initialState, setWaiterActive } from '../src/domain';
import { restore } from '../src/storage';

it('manually assigns an empty table, survives restore and preserves its first order assignment', () => {
  const assigned = assignWaiter(initialState(false), 1, 'can');
  expect(assigned.tables[0].waiterId).toBe('can');
  const saved = restore(JSON.stringify(assigned));
  expect(saved.recovered).toBe(false);
  expect(createOrder(saved.state, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100).orders[0].waiterId).toBe('can');
});

it('transfers active orders but keeps served order history and the input state', () => {
  let s = createOrder(initialState(false), 1, [{ productId: 'tea', quantity: 1 }], 'history', 100);
  s.orders[0].status = 'served';
  s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'current', 101);
  const next = assignWaiter(s, 1, 'ali');
  expect(next.orders.map(o => o.waiterId)).toEqual(['ece', 'ali']);
  expect(s.orders[1].waiterId).toBe('ece');
});

it('archives a removed waiter and distributes all tables by current workload', () => {
  let s = initialState(false);
  for (const t of [1, 2, 3]) s = assignWaiter(s, t, 'ece');
  s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'served', 100);
  s.orders[0].status = 'served';
  s = createOrder(s, 2, [{ productId: 'tea', quantity: 1 }], 'active', 101);
  const next = deleteWaiter(s, 'ece');
  expect(next.tables.slice(0, 3).map(t => t.waiterId)).toEqual(['ali', 'mehmet', 'can']);
  expect(next.orders.map(o => o.waiterId)).toEqual(['ece', 'mehmet']);
  expect(next.waiters[0]).toMatchObject({ deleted: true, active: false, name: 'Ece Yılmaz' });
  expect(restore(JSON.stringify(next)).recovered).toBe(false);
  expect(() => setWaiterActive(next, 'ece', true)).toThrow();
  expect(() => assignWaiter(next, 4, 'ece')).toThrow();
  expect(deleteWaiter(next, 'ece')).toEqual(next);
});

it('rejects removal of the last recipient atomically, but allows an unused last waiter to be removed', () => {
  const s = initialState(false);
  s.waiters.forEach(w => { w.active = w.id === 'ece'; });
  const assigned = assignWaiter(s, 1, 'ece');
  expect(() => deleteWaiter(assigned, 'ece')).toThrow(/aktif garson/);
  expect(assigned.waiters[0].active).toBe(true);
  expect(deleteWaiter(s, 'ece').waiters[0].deleted).toBe(true);
  let all = initialState(false);
  for (const w of all.waiters) all = deleteWaiter(all, w.id);
  expect(restore(JSON.stringify(all)).recovered).toBe(false);
});

it('rejects missing/inactive targets, missing tables and offline mutations', () => {
  const s = initialState(false);
  s.waiters[0].active = false;
  expect(() => assignWaiter(s, 1, 'ece')).toThrow();
  expect(() => assignWaiter(s, 99, 'ali')).toThrow();
  expect(() => assignWaiter(s, 1, 'missing')).toThrow();
  expect(() => deleteWaiter(s, 'missing')).toThrow();
  s.online = false;
  expect(() => assignWaiter(s, 1, 'ali')).toThrow(/Bağlantı/);
  expect(() => deleteWaiter(s, 'ali')).toThrow(/Bağlantı/);
});

it('rejects an old generation after a table returns to the previous waiter', () => {
  let s = assignWaiter(initialState(false), 1, 'ece');
  const version = s.tables[0].assignmentVersion;
  s = assignWaiter(s, 1, 'ali');
  s = assignWaiter(s, 1, 'ece');
  expect(() => assignWaiter(s, 1, 'can', version)).toThrow(/değişti/);
});

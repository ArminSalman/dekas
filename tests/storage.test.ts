import { expect, it } from 'vitest';
import { restore } from '../src/storage';
import { initialState } from '../src/domain';
it('bozuk veya tutarsız kaydı güvenle reddeder', () => {
  expect(restore('{bad').recovered).toBe(true);
  expect(restore(JSON.stringify({ version: 1, orders: [], tables: [], waiters: [] })).recovered).toBe(true);
  const s = initialState(); s.orders[0].tableId = 999;
  expect(restore(JSON.stringify(s)).recovered).toBe(true);
});
it('demo siparişlerini korur ama eski bağlantı durumunu yeniden kullanmaz', () => {
  const s = initialState(); s.online = false;
  const r = restore(JSON.stringify(s));
  expect(r.recovered).toBe(false); expect(r.state.orders.length).toBe(5); expect(r.state.online).toBe(true);
});

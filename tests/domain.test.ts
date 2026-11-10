import { describe, expect, it } from 'vitest';
import { createOrder, initialState, transitionOrder, setWaiterActive } from '../src/domain';

describe('sipariş ve masa akışı', () => {
  it('doğrudan mutfak siparişini kuyruğa alır ve en az masalı garsonu seçer', () => {
    let s = initialState(false);
    s = createOrder(s, 1, [{ productId: 'tea', quantity: 2 }], 'a', 100);
    s = createOrder(s, 2, [{ productId: 'tea', quantity: 1 }], 'b', 101);
    expect(s.orders.map(o => [o.status, o.waiterId])).toEqual([['queued', 'ece'], ['queued', 'ali']]);
    expect(s.orders[0].items[0].unitPrice).toBe(40);
  });
  it('onay bekleyen siparişi ayar değişse bile onaylanana kadar mutfağa sokmaz', () => {
    let s = initialState(false); s.settings.routing = 'approval';
    s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    s.settings.routing = 'direct';
    expect(s.orders[0].status).toBe('pending');
    s = transitionOrder(s, 'a'); expect(s.orders[0].status).toBe('queued');
  });
  it('aynı masanın aktif atamasını korur; bütün siparişler servis edilmeden masayı boşaltmaz', () => {
    let s = initialState(false);
    s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'b', 101);
    expect(s.orders.map(o => o.waiterId)).toEqual(['ece', 'ece']);
    for (let i = 0; i < 3; i++) s = transitionOrder(s, 'a');
    expect(s.tables[0].waiterId).toBe('ece');
    for (let i = 0; i < 3; i++) s = transitionOrder(s, 'b');
    expect(s.tables[0].waiterId).toBeNull();
  });
  it('çevrimdışıyken sipariş ve durum değişikliğini reddeder', () => {
    let s = createOrder(initialState(false), 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    s.online = false;
    expect(() => createOrder(s, 2, [{ productId: 'tea', quantity: 1 }], 'b', 101)).toThrow();
    expect(() => transitionOrder(s, 'a')).toThrow();
    expect(() => setWaiterActive(s, 'ece', false)).toThrow();
  });
  it('boş/geçersiz ürün, masa, adet ve tekrar sipariş kimliğini reddeder', () => {
    const s = initialState(false);
    expect(() => createOrder(s, 1, [], 'a', 100)).toThrow();
    expect(() => createOrder(s, 99, [{ productId: 'tea', quantity: 1 }], 'a', 100)).toThrow();
    for (const quantity of [0, -1, 0.5, NaN, 100]) expect(() => createOrder(s, 1, [{ productId: 'tea', quantity }], 'a', 100)).toThrow();
    expect(() => createOrder(s, 1, [{ productId: 'invalid', quantity: 1 }], 'a', 100)).toThrow();
    const t = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    expect(() => createOrder(t, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100)).toThrow();
  });
  it('aktif garson yokken siparişi kaybetmez; atama bekletir', () => {
    let s = initialState(false); s.waiters.forEach(w => w.active = false);
    s = createOrder(s, 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    expect(s.orders[0].waiterId).toBeNull();
    s = setWaiterActive(s, 'ali', true);
    expect(s.orders[0].waiterId).toBe('ali');
  });
  it('aktif masası olan garsonu pasife almaz ve tamamlanan siparişi tekrar ilerletmez', () => {
    let s = createOrder(initialState(false), 1, [{ productId: 'tea', quantity: 1 }], 'a', 100);
    expect(() => setWaiterActive(s, 'ece', false)).toThrow();
    for (let i = 0; i < 3; i++) s = transitionOrder(s, 'a');
    expect(() => transitionOrder(s, 'a')).toThrow();
    expect(() => transitionOrder(s, 'missing')).toThrow();
    expect(setWaiterActive(s, 'ece', false).waiters[0].active).toBe(false);
  });
});

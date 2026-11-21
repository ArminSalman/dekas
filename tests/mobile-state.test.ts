import { expect, it } from 'vitest';
import { WaiterFeed } from '../mobile/src/feed';

const snapshot = { restaurantId: 'a', restaurantName: 'A', waiter: { id: 'ali', name: 'Ali' }, tables: [], orders: [], calls: [] };

it('a late response after logout cannot restore restaurant data', async () => {
  let resolve!: (value: any) => void;
  const feed = new WaiterFeed({ snapshot: () => new Promise(done => { resolve = done; }), command: async () => snapshot });
  feed.selectProfile('a');
  const pending = feed.refresh();
  feed.selectProfile(null);
  resolve(snapshot);
  await pending;
  expect(feed.getState().data).toBeNull();
  expect(feed.getState().online).toBe(false);
});

it('offline signal invalidates a pending read and blocks commands', async () => {
  let resolve!: (value: any) => void;
  let writes = 0;
  const feed = new WaiterFeed({ snapshot: () => new Promise(done => { resolve = done; }), command: async () => { writes++; return snapshot; } });
  feed.selectProfile('a');
  const pending = feed.refresh();
  feed.setConnected(false);
  resolve(snapshot);
  await pending;
  await expect(feed.command({ type: 'approve', id: 'order', expected: 'pending' })).rejects.toThrow();
  expect(feed.getState().online).toBe(false);
  expect(writes).toBe(0);
});

it('authorization denial clears a previous snapshot while network failure preserves read-only data', async () => {
  let failure: unknown;
  const feed = new WaiterFeed({ snapshot: async () => { if (failure) throw failure; return snapshot; }, command: async () => snapshot });
  feed.selectProfile('a');
  await feed.refresh();
  failure = new TypeError('network error');
  await feed.refresh();
  expect(feed.getState().data?.restaurantName).toBe('A');
  expect(feed.getState().online).toBe(false);
  failure = { code: 'P0001', message: 'Garson erişim yetkiniz yok veya hesabınız aktif değil.' };
  await feed.refresh();
  expect(feed.getState().data).toBeNull();
});

it('a lost command response refreshes the server state without repeating the mutation', async () => {
  let writes = 0;
  const changed = { ...snapshot, restaurantName: 'Updated' };
  const feed = new WaiterFeed({ snapshot: async () => writes ? changed : snapshot, command: async () => { writes++; throw new TypeError('lost reply'); } });
  feed.selectProfile('a');
  await feed.refresh();
  await expect(feed.command({ type: 'approve', id: 'order', expected: 'pending' })).rejects.toThrow();
  expect(writes).toBe(1);
  expect(feed.getState().data?.restaurantName).toBe('Updated');
});

it.each([{ code: 'PGRST301' }, { code: 'PGRST303' }, { code: '42501' }, { status: 401 }, { status: 403 }])('server access denial %j clears cached orders', async error => {
  let failure: unknown;
  const feed = new WaiterFeed({ snapshot: async () => { if (failure) throw failure; return snapshot; }, command: async () => snapshot });
  feed.selectProfile('a');
  await feed.refresh();
  failure = error;
  await feed.refresh();
  expect(feed.getState().data).toBeNull();
});

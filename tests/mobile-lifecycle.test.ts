import { expect, it } from 'vitest';
import { closeWaiterSession, recoverWaiterConnection, notificationDestination } from '../mobile/src/lifecycle';

it('logout invalidates access immediately and clears storage even if unregister fails', async () => {
  const events: string[] = [];
  let finish!: () => void;
  const pending = closeWaiterSession({
    invalidate: () => { events.push('invalidated'); },
    unregister: () => new Promise<void>(resolve => { finish = resolve; }),
    signOut: async () => { events.push('signedOut'); throw new Error('offline'); },
    clearStorage: async () => { events.push('storageCleared'); },
  });
  expect(events).toEqual(['invalidated']);
  finish();
  await pending;
  expect(events).toEqual(['invalidated','signedOut','storageCleared']);
});

it('unregister failure still signs out locally', async () => {
  let cleared = false;
  const result = await closeWaiterSession({ invalidate() {}, unregister: async () => { throw new Error('offline'); },
    signOut: async () => {}, clearStorage: async () => { cleared = true; } });
  expect(cleared).toBe(true);
  expect(result).toBe(false);
});

it('reconnect loads profiles before refreshing tasks and re-registering push', async () => {
  const events: string[] = [];
  await recoverWaiterConnection({
    loadProfiles: async () => { events.push('profiles'); }, refresh: async () => { events.push('tasks'); },
    registerPush: async () => { events.push('push'); }, isCurrent: () => true,
  });
  expect(events).toEqual(['profiles','tasks','push']);
});

it('logout during profile recovery stops further requests', async () => {
  let current = true;
  let writes = 0;
  await recoverWaiterConnection({ loadProfiles: async () => { current = false; }, refresh: async () => { writes++; },
    registerPush: async () => { writes++; }, isCurrent: () => current });
  expect(writes).toBe(0);
});

it('notification targets are resolved only from the current authorized snapshot', () => {
  const snapshot = { restaurantId: 'a', restaurantName: 'A', waiter: { id: 'ali', name: 'Ali' }, tables: [], calls: [{ id: 'call', tableId: 2, createdAt: 0 }], orders: [] };
  expect(notificationDestination({ restaurantId: 'a', targetId: 'call', kind: 'call' }, snapshot)).toEqual({ type: 'task', tableId: 2 });
  expect(notificationDestination({ restaurantId: 'a', targetId: 'served', kind: 'order' }, snapshot)).toEqual({ type: 'inactive' });
  expect(notificationDestination({ restaurantId: 'b', targetId: 'call', kind: 'call' }, snapshot)).toEqual({ type: 'otherRestaurant' });
});

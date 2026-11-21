import type { WaiterSnapshot } from './types';

export async function closeWaiterSession(actions: {
  invalidate(): void;
  unregister(): Promise<void>;
  signOut(): Promise<void>;
  clearStorage(): Promise<void>;
}) {
  actions.invalidate();
  let clean = true;
  try { await actions.unregister(); } catch { clean = false; }
  try { await actions.signOut(); } catch { clean = false; }
  await actions.clearStorage();
  return clean;
}

export async function recoverWaiterConnection(actions: {
  loadProfiles(): Promise<void>;
  refresh(): Promise<unknown>;
  registerPush(): Promise<unknown>;
  isCurrent(): boolean;
}) {
  await actions.loadProfiles();
  if (!actions.isCurrent()) return;
  await actions.refresh();
  if (actions.isCurrent()) await actions.registerPush();
}

export function notificationDestination(data: Record<string, unknown>, snapshot: WaiterSnapshot | null):
  { type: 'otherRestaurant' | 'inactive' } | { type: 'task'; tableId: number } {
  if (!snapshot) return { type: 'inactive' };
  if (data.restaurantId !== snapshot.restaurantId) return { type: 'otherRestaurant' };
  const tasks = data.kind === 'call' ? snapshot.calls : snapshot.orders;
  const task = tasks.find(item => item.id === data.targetId);
  return task ? { type: 'task', tableId: task.tableId } : { type: 'inactive' };
}

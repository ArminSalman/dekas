import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { connectionConfig } from '../../shared/connection';
import type { WaiterCommand, WaiterProfile, WaiterSnapshot } from './types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
let config: ReturnType<typeof connectionConfig> = null;
export let configError = '';
try {
  config = connectionConfig(url, key);
  if (!config) configError = 'Supabase bağlantı ayarlarını mobile/.env.local dosyasında hazırlayın.';
} catch (error) { configError = error instanceof Error ? error.message : 'Supabase ayarları geçersiz.'; }
export const authStorageKey = 'dekas.waiter.auth';
export const client = config ? createClient(config.url, config.key, {
  auth: { storage: AsyncStorage, storageKey: authStorageKey, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, lock: processLock },
  global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) }) },
}) : null;

export async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  if (!client) throw new Error(configError);
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data as T;
}
export const waiterApi = {
  profiles: () => rpc<WaiterProfile[]>('waiter_profiles'),
  snapshot: (restaurant: string) => rpc<WaiterSnapshot>('waiter_snapshot', { p_restaurant: restaurant }),
  command: (restaurant: string, command: WaiterCommand) => rpc<WaiterSnapshot>('waiter_command', { p_restaurant: restaurant, p_command: command }),
};

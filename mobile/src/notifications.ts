import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { rpc } from './api';
import type { NotificationResult } from './notification-state';

Notifications.setNotificationHandler({ handleNotification: async () => ({
  shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true,
}) });

let deviceWrites: Promise<unknown> = Promise.resolve();
function serializeDeviceWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = deviceWrites.then(operation, operation);
  deviceWrites = next.catch(() => undefined);
  return next;
}

async function installationId() {
  let id = await AsyncStorage.getItem('dekas.installation');
  if (!id) { id = Crypto.randomUUID(); await AsyncStorage.setItem('dekas.installation', id); }
  return id;
}
async function unregisterInstallation() {
  const id = await AsyncStorage.getItem('dekas.installation');
  if (id) await rpc('unregister_waiter_device', { p_installation: id });
  await Notifications.dismissAllNotificationsAsync();
}
export function disableNotifications(isCurrent = () => true) {
  return serializeDeviceWrite(async () => { if (isCurrent()) await unregisterInstallation(); });
}
export async function enableNotifications(restaurantId: string, requestPermission: boolean, isCurrent = () => true): Promise<NotificationResult> {
  if (Platform.OS !== 'android' || !Device.isDevice) return { kind: 'error', message: 'Push testi için fiziksel Android telefon gerekli.' };
  await Notifications.setNotificationChannelAsync('tasks', {
    name: 'Siparişler ve çağrılar', importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250], lightColor: '#EC6B32',
  });
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && requestPermission) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) {
    await disableNotifications(isCurrent);
    return { kind: 'disabled', message: 'Bildirim izni kapalı. Görevleri uygulamadan takip edebilirsiniz.' };
  }
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return { kind: 'error', message: 'Push kurulumu için Expo proje kimliği gerekli.' };
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  const registered = await serializeDeviceWrite(async () => {
    const id = await installationId();
    if (!isCurrent()) return false;
    await rpc('register_waiter_device', { p_restaurant: restaurantId, p_installation: id, p_token: token.data });
    return isCurrent();
  });
  return registered ? { kind: 'enabled', message: 'Sipariş ve çağrı bildirimleri açık.' } : { kind: 'disabled', message: 'Bildirim kaydı iptal edildi.' };
}

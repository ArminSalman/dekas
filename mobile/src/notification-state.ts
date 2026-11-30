export type NotificationResult = { kind: 'enabled' | 'disabled' | 'error'; message: string };
export type NotificationState = NotificationResult | { kind: 'checking'; message: string };
export const checkingNotification: NotificationState = { kind: 'checking', message: 'Bildirim izni kontrol ediliyor.' };
export function notificationAction(state: NotificationState): string {
  if (state.kind === 'checking') return 'Kontrol ediliyor…';
  if (state.kind === 'error') return 'Tekrar dene';
  if (state.kind === 'enabled') return 'Bildirimler etkin';
  return 'Bildirimleri etkinleştir';
}

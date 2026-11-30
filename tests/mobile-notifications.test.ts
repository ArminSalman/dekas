import { describe, expect, it } from 'vitest';
import { checkingNotification, notificationAction } from '../mobile/src/notification-state';
describe('notification account status', () => {
  it('shows enabled only after a successful permission and registration result', () => {
    expect(notificationAction({ kind: 'enabled', message: 'registered' })).toBe('Bildirimler etkin');
    expect(notificationAction({ kind: 'disabled', message: 'denied' })).toBe('Bildirimleri etkinleştir');
  });
  it('distinguishes a pending check from a failed registration', () => {
    expect(notificationAction(checkingNotification)).toBe('Kontrol ediliyor…');
    expect(notificationAction({ kind: 'error', message: 'network error' })).toBe('Tekrar dene');
  });
});

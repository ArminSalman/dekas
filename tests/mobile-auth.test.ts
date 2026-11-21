import { expect, it } from 'vitest';
import { loginFailureMessage } from '../mobile/src/auth-error';

it('distinguishes invalid credentials from an unconfirmed account', () => {
  expect(loginFailureMessage({ code: 'invalid_credentials', status: 400 })).toContain('E-posta veya parola hatalı');
  expect(loginFailureMessage({ code: 'email_not_confirmed', status: 400 })).toContain('doğrulanmamış');
});

it('shows network and rate-limit failures without blaming credentials', () => {
  expect(loginFailureMessage({ name: 'AuthRetryableFetchError', status: 0 })).toContain('Sunucuya bağlanılamadı');
  expect(loginFailureMessage({ code: 'over_request_rate_limit', status: 429 })).toContain('bekleyip');
});

it('unknown auth failures expose a bounded code without raw server details', () => {
  expect(loginFailureMessage({ code: 'unexpected_failure', message: 'private server details' })).toBe('Giriş tamamlanamadı (unexpected_failure).');
  expect(loginFailureMessage(new TypeError('Network request failed'))).toContain('Sunucuya bağlanılamadı');
});

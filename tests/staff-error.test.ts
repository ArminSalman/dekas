import { expect, it } from 'vitest';
import { staffReadFailure } from '../shared/staff-error';

it('normalizes the plain PostgREST membership rejection as access denied', () => {
  expect(staffReadFailure({ code: 'P0001', message: 'Bu restorana erişim yetkiniz yok.', details: '', hint: '' }, false))
    .toEqual({ accessDenied: true, message: 'Bu restorana erişim yetkiniz yok.' });
});

it('discards the stale-data message when access is revoked after loading', () => {
  expect(staffReadFailure({ code: 'P0001', message: 'Bu restorana erişim yetkiniz yok.' }, true).accessDenied).toBe(true);
});

it('does not label other database errors as membership rejection', () => {
  expect(staffReadFailure({ code: 'P0001', message: 'Başka bir hata' }, false).accessDenied).toBe(false);
});

it('only says previous data is shown when there is previous data', () => {
  const error = { code: '', message: 'TypeError: Failed to fetch' };
  expect(staffReadFailure(error, false)).toEqual({ accessDenied: false, message: 'Sunucuya ulaşılamıyor. Bağlantınızı kontrol edin.' });
  expect(staffReadFailure(error, true).message).toBe('Sunucuya ulaşılamıyor. Son bilinen veriler gösteriliyor.');
});

it('preserves the explicit offline warning for browser offline events', () => {
  expect(staffReadFailure(new Error('İnternet bağlantısı yok.'), true))
    .toEqual({ accessDenied: false, message: 'İnternet bağlantısı yok.' });
});

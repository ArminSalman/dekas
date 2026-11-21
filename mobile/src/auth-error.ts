export function loginFailureMessage(error: unknown): string {
  const value = error as { code?: string; status?: number; name?: string; message?: string } | null;
  if (value?.code === 'invalid_credentials') return 'E-posta veya parola hatalı. Garson hesabınızın bilgilerini kontrol edin.';
  if (value?.code === 'email_not_confirmed') return 'Bu hesabın e-posta adresi doğrulanmamış. Restoran sorumlusu hesap doğrulamasını kontrol etmeli.';
  if (value?.status === 429) return 'Çok fazla giriş denemesi yapıldı. Bir süre bekleyip tekrar deneyin.';
  if (value?.name === 'AuthRetryableFetchError' || value?.status === 0 || /network request failed|failed to fetch|networkerror/i.test(value?.message ?? '')) {
    return 'Sunucuya bağlanılamadı. Telefonun internet bağlantısını kontrol edin.';
  }
  const code = value?.code ?? value?.name ?? 'unknown';
  const safeCode = /^[a-zA-Z0-9_]{1,60}$/.test(code) ? code : 'unknown';
  return `Giriş tamamlanamadı (${safeCode}).`;
}

export function staffReadFailure(error: unknown, hasData: boolean) {
  const rpc = error && typeof error === 'object' ? error as { code?: unknown; message?: unknown } : null;
  const accessDenied = rpc?.code === 'P0001' && rpc.message === 'Bu restorana erişim yetkiniz yok.';
  if (accessDenied) return { accessDenied: true, message: 'Bu restorana erişim yetkiniz yok.' };
  if (error instanceof Error && error.message === 'İnternet bağlantısı yok.') {
    return { accessDenied: false, message: error.message };
  }
  return { accessDenied: false, message: hasData
    ? 'Sunucuya ulaşılamıyor. Son bilinen veriler gösteriliyor.'
    : 'Sunucuya ulaşılamıyor. Bağlantınızı kontrol edin.' };
}

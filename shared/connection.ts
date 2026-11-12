export function connectionConfig(url = '', key = '') {
  if (!url && !key) return null;
  if (!url || !key) throw new Error('Supabase URL ve publishable key birlikte girilmeli.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) throw new Error('Supabase için geçerli bir HTTPS proje adresi girin.');
  let publicKey = key.startsWith('sb_publishable_');
  if (key.split('.').length === 3) {
    try { publicKey = JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role === 'anon'; } catch { publicKey = false; }
  }
  if (!publicKey) throw new Error('Yalnız publishable veya anon anahtarı kullanılabilir; gizli anahtar kullanmayın.');
  return { url: parsed.origin, key };
}

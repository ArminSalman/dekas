const os = require('node:os');
function isPrivateIPv4(address) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address) && require('node:net').isIPv4(address);
}
function lanAddresses(interfaces = os.networkInterfaces()) {
  return Object.entries(interfaces).flatMap(([name, entries]) =>
    (entries || []).filter(e => !e.internal && e.family === 'IPv4' && isPrivateIPv4(e.address))
      .map(e => ({ name, address: e.address })));
}
function resolveCustomerBase(value, interfaces = os.networkInterfaces()) {
  const url = new URL(value);
  if (url.protocol !== 'http:' || !(isPrivateIPv4(url.hostname) || ['localhost', '127.0.0.1'].includes(url.hostname))) return url.href;
  const candidates = lanAddresses(interfaces).filter(e => !/virtual|vethernet|vmware|virtualbox|wsl|bluetooth|vpn|tap|tun/i.test(e.name));
  const wifi = candidates.filter(e => /wi-fi|wifi|wireless|wlan/i.test(e.name));
  const pool = wifi.length ? wifi : candidates;
  const matching = pool.find(e => e.address === url.hostname);
  if (!matching && pool.length !== 1) throw new Error('Yerel ağ adresi belirlenemedi; ağ bağlantısını kontrol edin.');
  url.hostname = matching ? matching.address : pool[0].address;
  return url.href;
}
module.exports = { isPrivateIPv4, lanAddresses, resolveCustomerBase };

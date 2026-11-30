import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
const { resolveCustomerBase, lanAddresses } = createRequire(import.meta.url)('../electron/lan.cjs');
const entry = (address: string, internal = false) => ({ address, family: 'IPv4', internal });
const network = { 'Wi-Fi': [entry('192.168.1.107')], 'VirtualBox': [entry('192.168.56.1')], Loopback: [entry('127.0.0.1', true)] };
describe('customer LAN address', () => {
  it('uses current Wi-Fi IP instead of a stale packaged address', () => {
    expect(resolveCustomerBase('http://192.168.1.169:3000', network)).toBe('http://192.168.1.107:3000/');
  });
  it('keeps published HTTPS addresses unchanged', () => {
    expect(resolveCustomerBase('https://menu.example.com', network)).toBe('https://menu.example.com/');
  });
  it('does not silently select virtual or ambiguous interfaces', () => {
    expect(() => resolveCustomerBase('http://localhost:3000', { VirtualBox: network.VirtualBox })).toThrow();
    expect(() => resolveCustomerBase('http://localhost:3000', { Ethernet: [entry('10.0.0.2')], Other: [entry('10.0.0.3')] })).toThrow();
  });
  it('lists only private non-loopback IPv4 addresses', () => {
    expect(lanAddresses({ WiFi: [entry('192.168.1.107'), entry('8.8.8.8'), entry('127.0.0.1', true)] })).toEqual([{ name: 'WiFi', address: '192.168.1.107' }]);
  });
});

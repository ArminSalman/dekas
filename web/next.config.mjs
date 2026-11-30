import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lan from '../electron/lan.cjs';
export default {
  allowedDevOrigins: [...new Set([...lan.lanAddresses().map(e => e.address), ...(process.env.DEKAS_DEV_HOST ? [process.env.DEKAS_DEV_HOST] : [])])],
  turbopack: { root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') },
  poweredByHeader: false,
};

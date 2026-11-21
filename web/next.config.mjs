import path from 'node:path';
import { fileURLToPath } from 'node:url';
export default {
  allowedDevOrigins: process.env.DEKAS_DEV_HOST ? [process.env.DEKAS_DEV_HOST] : [],
  turbopack: { root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') },
  poweredByHeader: false,
};

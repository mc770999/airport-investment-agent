import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (text: string) => createHash('sha256').update(text).digest();

export function isRefreshSecret(given: string) {
  const secret = process.env.DATA_REFRESH_SECRET;
  return Boolean(secret) && timingSafeEqual(digest(given), digest(secret ?? ''));
}

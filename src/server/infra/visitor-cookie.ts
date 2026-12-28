import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { visitorSettings } from './config';

const VISITOR_COOKIE = 'visitor-id';

export async function readVisitorId() {
  return z.uuid().safeParse((await cookies()).get(VISITOR_COOKIE)?.value).data;
}

export async function ensureVisitorId() {
  const visitorId = (await readVisitorId()) ?? crypto.randomUUID();
  (await cookies()).set(VISITOR_COOKIE, visitorId, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: visitorSettings.cookie.lifetimeSeconds,
  });
  return visitorId;
}

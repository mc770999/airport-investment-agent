import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';

const VISITOR_COOKIE = 'visitor-id';
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function readVisitorId() {
  return z.uuid().safeParse((await cookies()).get(VISITOR_COOKIE)?.value).data;
}

export async function ensureVisitorId() {
  const visitorId = (await readVisitorId()) ?? crypto.randomUUID();
  (await cookies()).set(VISITOR_COOKIE, visitorId, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: ONE_YEAR,
  });
  return visitorId;
}

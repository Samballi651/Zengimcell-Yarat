import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'mz_session';
const TTL_SECONDS = 60 * 60 * 12; // 12h

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === 'production' && process.env.MOCK_OTP !== 'true') {
    throw new Error('SESSION_SECRET must be set (16+ chars) in production');
  }
  return 'dev-only-insecure-session-secret';
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function encodeSession(msisdn: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ m: msisdn, e: Math.floor(now / 1000) + TTL_SECONDS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { m, e } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (typeof m !== 'string' || typeof e !== 'number' || e * 1000 < now) return null;
    return m;
  } catch {
    return null;
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production',
    path: (process.env.NEXT_PUBLIC_BASE_PATH ?? '/my') || '/',
    maxAge: TTL_SECONDS,
  };
}

/** The MSISDN bound to the current request's session, or null. */
export async function currentMsisdn(): Promise<string | null> {
  const jar = await cookies();
  return decodeSession(jar.get(SESSION_COOKIE)?.value);
}

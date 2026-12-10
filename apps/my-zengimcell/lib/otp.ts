// OTP for login and for confirming a ZəngimCELL AI connection. In production the code goes out through the
// Azercell SMS gateway; here it is kept in memory and (with MOCK_OTP=true) returned to the client.
import { randomInt } from 'node:crypto';

export type OtpPurpose = 'login' | 'connect';

interface OtpEntry { code: string; expiresAt: number; attempts: number; }

const WINDOW_MS = 15 * 60_000;
const MAX_SENDS_PER_WINDOW = 3;   // docs/08: max 3 codes per 15 minutes
const MAX_WRONG = 5;              // block after 5 wrong entries
const TTL_MS = 5 * 60_000;

const g = globalThis as unknown as { __mzOtp?: { codes: Map<string, OtpEntry>; sends: Map<string, number[]>; blockedUntil: Map<string, number> } };
const st = (g.__mzOtp ??= { codes: new Map(), sends: new Map(), blockedUntil: new Map() });

const key = (msisdn: string, purpose: OtpPurpose, ref = '') => `${purpose}:${msisdn}:${ref}`;

export const mockOtpEnabled = () => process.env.MOCK_OTP === 'true' || process.env.NODE_ENV !== 'production';

export type SendResult = { ok: true; devCode?: string } | { ok: false; error: 'rate_limited' | 'blocked'; retryAfterSec: number };

export function sendOtp(msisdn: string, purpose: OtpPurpose, ref = '', now = Date.now()): SendResult {
  const blocked = st.blockedUntil.get(msisdn) ?? 0;
  if (blocked > now) return { ok: false, error: 'blocked', retryAfterSec: Math.ceil((blocked - now) / 1000) };
  const sends = (st.sends.get(msisdn) ?? []).filter((t: number) => t > now - WINDOW_MS);
  if (sends.length >= MAX_SENDS_PER_WINDOW) {
    return { ok: false, error: 'rate_limited', retryAfterSec: Math.ceil((sends[0] + WINDOW_MS - now) / 1000) };
  }
  sends.push(now);
  st.sends.set(msisdn, sends);
  const code = String(randomInt(0, 10_000)).padStart(4, '0');
  st.codes.set(key(msisdn, purpose, ref), { code, expiresAt: now + TTL_MS, attempts: 0 });
  // TODO(prod): smsGateway.send(msisdn, `ZəngimCELL kodu: ${code}`)
  return mockOtpEnabled() ? { ok: true, devCode: code } : { ok: true };
}

export type VerifyResult = { ok: true } | { ok: false; error: 'invalid' | 'expired' | 'blocked' };

export function verifyOtp(msisdn: string, purpose: OtpPurpose, code: string, ref = '', now = Date.now()): VerifyResult {
  if ((st.blockedUntil.get(msisdn) ?? 0) > now) return { ok: false, error: 'blocked' };
  const k = key(msisdn, purpose, ref);
  const e = st.codes.get(k);
  if (!e || e.expiresAt < now) return { ok: false, error: 'expired' };
  if (e.code !== String(code).trim()) {
    e.attempts += 1;
    if (e.attempts >= MAX_WRONG) {
      st.codes.delete(k);
      st.blockedUntil.set(msisdn, now + WINDOW_MS);
      return { ok: false, error: 'blocked' };
    }
    return { ok: false, error: 'invalid' };
  }
  st.codes.delete(k);
  return { ok: true };
}

/** Test helper. */
export function _resetOtp() { st.codes.clear(); st.sends.clear(); st.blockedUntil.clear(); }

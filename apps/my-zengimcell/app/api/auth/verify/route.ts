import { NextResponse } from 'next/server';
import { parseMsisdn } from '@/lib/msisdn';
import { verifyOtp } from '@/lib/otp';
import { cookieOptions, encodeSession, SESSION_COOKIE } from '@/lib/session';
import { getOrCreateSubscriber } from '@/lib/store';
import { body, fail } from '@/lib/api';
import { formatMsisdn } from '@/lib/msisdn';
import { nextCreationPrice } from '@/lib/pricing';

export async function POST(req: Request) {
  const { phone, code } = await body<{ phone: string; code: string }>(req);
  const p = parseMsisdn(String(phone ?? ''));
  if (!p.ok) return fail('bad_format');
  const r = verifyOtp(p.msisdn, 'login', String(code ?? ''));
  if (!r.ok) return fail(r.error, r.error === 'blocked' ? 429 : 400);
  // TODO(prod): check ZəngimCELL subscription on the RBT platform instead of the mock store.
  const sub = getOrCreateSubscriber(p.msisdn);
  const price = nextCreationPrice(p.msisdn, sub.subscribed);
  const res = NextResponse.json({ ok: true, phone: formatMsisdn(p.msisdn), subscribed: sub.subscribed, free: price.free, priceAzn: price.amountAzn });
  res.cookies.set(SESSION_COOKIE, encodeSession(p.msisdn), cookieOptions());
  return res;
}

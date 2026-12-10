import { parseMsisdn } from '@/lib/msisdn';
import { sendOtp } from '@/lib/otp';
import { body, fail, json } from '@/lib/api';

export async function POST(req: Request) {
  const { phone } = await body<{ phone: string }>(req);
  const p = parseMsisdn(String(phone ?? ''));
  if (!p.ok) return fail(p.reason === 'operator' ? 'not_azercell' : 'bad_format');
  const r = sendOtp(p.msisdn, 'login');
  if (!r.ok) return fail(r.error, 429, { retryAfterSec: r.retryAfterSec });
  return json({ sent: true, msisdn: p.msisdn, devCode: r.devCode });
}

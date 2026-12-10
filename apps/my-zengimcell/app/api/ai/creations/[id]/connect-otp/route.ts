import { fail, json, requireMsisdn } from '@/lib/api';
import { sendOtp } from '@/lib/otp';
import { ownedCreation, withStatus } from '@/lib/creations';

/** Second code, always to the number the creation was made with. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  if (withStatus(c).status !== 'ready') return fail('not_ready', 409);
  if (c.review === 'pending') return fail('review_pending', 409, { reason: c.reviewReason });
  const r = sendOtp(c.msisdn, 'connect', c.id);
  if (!r.ok) return fail(r.error, 429, { retryAfterSec: r.retryAfterSec });
  return json({ sent: true, msisdn: c.msisdn, devCode: r.devCode });
}

import { fail, json, requireMsisdn } from '@/lib/api';
import { mockOtpEnabled } from '@/lib/otp';
import { ownedCreation, withStatus } from '@/lib/creations';

/** Test build only: stands in for the moderator who approves a text the AI marked as borderline. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!mockOtpEnabled()) return fail('not_found', 404);
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  if (c.review === 'pending') c.review = 'approved';
  return json({ creation: withStatus(c) });
}

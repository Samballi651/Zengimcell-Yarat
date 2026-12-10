import { randomInt } from 'node:crypto';
import { fail, json, requireMsisdn } from '@/lib/api';
import { moderateFull } from '@/lib/moderation';
import { newId } from '@/lib/store';
import { ownedCreation, startGeneration, withStatus } from '@/lib/creations';

/** Only moderation-approved lyrics go to generation. Two variants (spec 06, step 6). */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  if (c.status !== 'lyrics' && c.status !== 'failed') return fail('locked', 409);
  const r = await moderateFull(c.lyrics, 'lyrics', c.mode);
  if (!r.ok) return fail('moderation', 422, { moderation: r });
  if (r.risk === 'medium') { c.review = 'pending'; c.reviewReason = r.reason; }
  const base = randomInt(1, 2_000_000_000);
  c.variants = [{ id: newId(), seed: base, status: 'pending' }, { id: newId(), seed: base + 1, status: 'pending' }];
  startGeneration(c);
  return json({ creation: withStatus(c) });
}

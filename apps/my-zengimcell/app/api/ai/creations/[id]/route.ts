import { fail, json, requireMsisdn } from '@/lib/api';
import { db } from '@/lib/store';
import { ownedCreation, withStatus } from '@/lib/creations';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  return json({ creation: withStatus(c) });
}

/**
 * Deletes a creation. If it is connected, it is also taken off the number's ringback:
 * callers then hear the standard signal. The free monthly melody is not returned (spec 06).
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  if (c.status === 'generating') return fail('busy', 409);
  const tone = db.tones.get(c.id);
  const wasActive = !!tone?.active;
  if (tone) db.tones.delete(c.id); // TODO(prod): RBT platform — remove the personal content from this number.
  for (const v of c.variants) db.audio.delete(v.id);
  c.deletedAt = new Date().toISOString();
  return json({ ok: true, removedFromRingback: wasActive });
}

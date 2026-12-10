import { fail, json, requireMsisdn } from '@/lib/api';
import { db, newId } from '@/lib/store';
import type { Creation } from '@/lib/types';
import { ownedCreation, withStatus } from '@/lib/creations';

/**
 * Edit a melody that is already made: generated audio cannot be changed in place, so this starts a
 * new version with the same words, settings and number, at the lyrics step. The original stays
 * (and stays connected) until the new version is connected in its place.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const src = ownedCreation((await ctx.params).id, m);
  if (!src) return fail('not_found', 404);
  if (src.status === 'lyrics') return json({ creation: withStatus(src) }); // a draft is edited as it is
  const c: Creation = {
    id: newId(), msisdn: m, mode: src.mode, inputs: { ...src.inputs }, lyrics: src.lyrics, lyricsSource: src.lyricsSource,
    voice: src.voice, status: 'lyrics', variants: [], createdAt: new Date().toISOString(), editedFrom: src.id,
    ...(src.review ? { review: src.review, reviewReason: src.reviewReason } : {}),
  };
  db.creations.set(c.id, c);
  return json({ creation: withStatus(c) }, 201);
}

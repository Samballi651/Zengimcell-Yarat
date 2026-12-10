import { body, fail, json, requireMsisdn } from '@/lib/api';
import { writeChecked } from '@/lib/write';
import { moderateFull } from '@/lib/moderation';
import type { Voice } from '@/lib/types';
import { ownedCreation, withStatus } from '@/lib/creations';

/** Save edited lyrics (re-moderated on every edit) or ask for a new version. */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  if (c.status !== 'lyrics') return fail('locked', 409);
  const b = await body<{ lyrics: string; voice: Voice; regenerate: boolean; attempt: number }>(req);
  if (b.voice) c.voice = b.voice === 'ai_male' ? 'ai_male' : 'ai_female';
  if (b.regenerate) {
    const w = await writeChecked({ mode: c.mode, ...c.inputs, description: c.inputs.description ?? '' }, Math.min(5, Number(b.attempt ?? 1)), c.lyrics);
    c.lyrics = w.lyrics;
    c.lyricsSource = w.source;
    if (w.reviewReason) { c.review = 'pending'; c.reviewReason = w.reviewReason; }
    return json({ creation: withStatus(c) });
  }
  if (typeof b.lyrics === 'string') {
    const text = b.lyrics.slice(0, 1500);
    const r = await moderateFull(text, 'lyrics', c.mode);
    if (!r.ok) return fail('moderation', 422, { moderation: r });
    c.lyrics = text;
    if (r.risk === 'medium') { c.review = 'pending'; c.reviewReason = r.reason; }
  }
  return json({ creation: withStatus(c) });
}

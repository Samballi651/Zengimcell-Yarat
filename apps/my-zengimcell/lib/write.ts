import { composeLyrics } from './ai-lyrics';
import { asLang, writeLyrics, type LyricsInput } from './lyrics';
import { moderateFull } from './moderation';

/**
 * Writes lyrics and checks them like user text: AI-written words go through the same L1 + L2 moderation.
 * A blocked AI draft falls back to the template; a borderline one is sent to a moderator before connection.
 */
export async function writeChecked(i: LyricsInput, attempt = 0, previous?: string): Promise<{ lyrics: string; source: 'ai' | 'template'; reviewReason?: string }> {
  const w = await composeLyrics(i, attempt, previous);
  if (w.source === 'template') return w;
  const r = await moderateFull(w.lyrics, 'lyrics', i.mode);
  if (!r.ok) {
    console.warn('[ai-lyrics] generated text did not pass moderation, using template');
    return { lyrics: writeLyrics({ ...i, lang: asLang(i.lang) }, attempt), source: 'template' };
  }
  return { ...w, ...(r.risk === 'medium' ? { reviewReason: r.reason } : {}) };
}

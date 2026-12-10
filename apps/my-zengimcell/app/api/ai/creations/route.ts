import { body, fail, json, requireMsisdn } from '@/lib/api';
import { asLang } from '@/lib/lyrics';
import { writeChecked } from '@/lib/write';
import { moderateFull } from '@/lib/moderation';
import { db, newId } from '@/lib/store';
import type { Creation, Mode, Voice } from '@/lib/types';
import { titleOf } from '@/lib/title';
import { withStatus } from '@/lib/creations';

const MODES: Mode[] = ['musiqi', 'seir', 'assistent'];

/** The current number's creations, newest first, so the user can come back to any of them. */
export async function GET() {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const list = [...db.creations.values()]
    .filter((c) => c.msisdn === m && !c.deletedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
    .map((c) => { const s = withStatus(c); return { id: s.id, mode: s.mode, status: s.status, title: titleOf(c.mode, c.inputs), lang: c.inputs.lang ?? 'az', createdAt: s.createdAt, variants: s.variants }; });
  return json({ creations: list });
}

/** Starts a creation bound to the session's verified number and writes the first lyrics. */
export async function POST(req: Request) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const b = await body<{ mode: Mode; inputs: Record<string, string>; voice: Voice }>(req);
  if (!b.mode || !MODES.includes(b.mode)) return fail('bad_mode');
  const inputs = Object.fromEntries(Object.entries(b.inputs ?? {}).map(([k, v]) => [k, String(v).slice(0, 500)]));
  inputs.lang = asLang(inputs.lang);
  const description = inputs.description ?? '';
  if (b.mode !== 'assistent' && description.trim().length < 3) return fail('description_required');
  const [check, nameCheck] = await Promise.all([
    moderateFull(description, 'description', b.mode),
    inputs.name ? moderateFull(inputs.name, 'name', b.mode) : null,
  ]);
  if (!check.ok) return fail('moderation', 422, { moderation: check });
  if (nameCheck && !nameCheck.ok) return fail('moderation', 422, { moderation: { ...nameCheck, hits: [] }, field: 'name' });
  const medium = [check, nameCheck].find((x) => x?.risk === 'medium');

  const written = await writeChecked({ mode: b.mode, ...inputs, description });
  const lyrics = written.lyrics;
  const reviewReason = medium?.reason ?? written.reviewReason;
  const c: Creation = {
    id: newId(), msisdn: m, mode: b.mode, inputs, lyrics,
    voice: b.voice === 'ai_male' ? 'ai_male' : 'ai_female',
    status: 'lyrics', variants: [], createdAt: new Date().toISOString(),
    lyricsSource: written.source,
    ...(reviewReason ? { review: 'pending' as const, reviewReason } : {}),
  };
  db.creations.set(c.id, c);
  return json({ creation: withStatus(c) }, 201);
}

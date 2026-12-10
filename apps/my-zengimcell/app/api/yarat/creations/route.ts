import { body, fail, json, requireMsisdn } from '@/lib/api';
import { writeLyrics } from '@/lib/lyrics';
import { moderateFull } from '@/lib/moderation';
import { db, newId } from '@/lib/store';
import type { Creation, Mode, Voice } from '@/lib/types';
import { withStatus } from '@/lib/yarat';

const MODES: Mode[] = ['musiqi', 'seir', 'assistent'];

/** Starts a creation bound to the session's verified number and writes the first lyrics. */
export async function POST(req: Request) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const b = await body<{ mode: Mode; inputs: Record<string, string>; voice: Voice }>(req);
  if (!b.mode || !MODES.includes(b.mode)) return fail('bad_mode');
  const inputs = Object.fromEntries(Object.entries(b.inputs ?? {}).map(([k, v]) => [k, String(v).slice(0, 500)]));
  const description = inputs.description ?? '';
  if (b.mode !== 'assistent' && description.trim().length < 3) return fail('description_required');
  const [check, nameCheck] = await Promise.all([
    moderateFull(description, 'description', b.mode),
    inputs.name ? moderateFull(inputs.name, 'name', b.mode) : null,
  ]);
  if (!check.ok) return fail('moderation', 422, { moderation: check });
  if (nameCheck && !nameCheck.ok) return fail('moderation', 422, { moderation: { ...nameCheck, hits: [] }, field: 'name' });
  const medium = [check, nameCheck].find((x) => x?.risk === 'medium');

  const lyrics = writeLyrics({ mode: b.mode, ...inputs, description });
  const c: Creation = {
    id: newId(), msisdn: m, mode: b.mode, inputs, lyrics,
    voice: b.voice === 'ai_male' ? 'ai_male' : 'ai_female',
    status: 'lyrics', variants: [], createdAt: new Date().toISOString(),
    ...(medium ? { review: 'pending' as const, reviewReason: medium.reason } : {}),
  };
  db.creations.set(c.id, c);
  return json({ creation: withStatus(c) }, 201);
}

import { body, fail, json, requireMsisdn } from '@/lib/api';
import { writeLyrics } from '@/lib/lyrics';
import { moderate } from '@/lib/moderation';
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
  const check = moderate([description, inputs.name ?? ''].join(' '));
  if (!check.ok) return fail('moderation', 422, { moderation: check });

  const lyrics = writeLyrics({ mode: b.mode, ...inputs, description });
  const c: Creation = {
    id: newId(), msisdn: m, mode: b.mode, inputs, lyrics,
    voice: b.voice === 'ai_male' ? 'ai_male' : 'ai_female',
    status: 'lyrics', variants: [], createdAt: new Date().toISOString(),
  };
  db.creations.set(c.id, c);
  return json({ creation: withStatus(c) }, 201);
}

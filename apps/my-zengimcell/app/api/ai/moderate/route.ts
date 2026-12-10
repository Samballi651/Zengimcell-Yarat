import { body, fail, json } from '@/lib/api';
import { moderate, moderateFull, stripHits } from '@/lib/moderation';
import type { Mode } from '@/lib/types';

// The AI check costs money per call and this route needs no login, so cap it per client.
const FULL_PER_MINUTE = 30;
const g = globalThis as unknown as { __mzModLimit?: Map<string, number[]> };
const hitsByClient = (g.__mzModLimit ??= new Map());
function allowFull(req: Request): boolean {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
  const now = Date.now();
  const recent = (hitsByClient.get(ip) ?? []).filter((t: number) => now - t < 60_000);
  if (recent.length >= FULL_PER_MINUTE) { hitsByClient.set(ip, recent); return false; }
  recent.push(now);
  hitsByClient.set(ip, recent);
  if (hitsByClient.size > 5000) hitsByClient.clear();
  return true;
}

/** Live moderation while the user types; needs no login (spec 06, step 1). */
export async function POST(req: Request) {
  const b = await body<{ text: string; full: boolean; kind: 'description' | 'name' | 'lyrics'; mode: Mode }>(req);
  const t = String(b.text ?? '').slice(0, 2000);
  const kind = b.kind === 'lyrics' || b.kind === 'name' ? b.kind : 'description';
  // fast = L1 dictionary on every keystroke; full = L1 + AI classifier after the user pauses.
  if (b.full && !allowFull(req)) return fail('too_many_checks', 429);
  const r = b.full ? await moderateFull(t, kind, b.mode) : moderate(t);
  return json({ ...r, cleaned: r.ok ? t : stripHits(t, r.hits) });
}

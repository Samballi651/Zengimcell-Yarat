import { body, json } from '@/lib/api';
import { moderate, stripHits } from '@/lib/moderation';

/** Live moderation for the describe step; needs no login (spec 06, step 1). */
export async function POST(req: Request) {
  const { text } = await body<{ text: string }>(req);
  const t = String(text ?? '').slice(0, 2000);
  const r = moderate(t);
  return json({ ...r, cleaned: r.ok ? t : stripHits(t, r.hits) });
}

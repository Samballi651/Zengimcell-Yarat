import { fail, requireMsisdn } from '@/lib/api';
import { db } from '@/lib/store';

/** Audio for a variant of a creation owned by the current number. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const { id } = await ctx.params;
  const owner = [...db.creations.values()].find((c) => c.variants.some((v) => v.id === id));
  const audio = db.audio.get(id);
  if (!owner || owner.msisdn !== m || !audio) return fail('not_found', 404);
  return new Response(new Uint8Array(audio.data), {
    headers: { 'Content-Type': audio.contentType, 'Content-Length': String(audio.data.length), 'Cache-Control': 'private, max-age=3600', 'Accept-Ranges': 'none' },
  });
}

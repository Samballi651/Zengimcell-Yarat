import { fail, requireMsisdn } from '@/lib/api';
import { db } from '@/lib/store';
import { fileName, titleOf } from '@/lib/title';

/** Audio for a variant of a creation owned by the current number. */
/** `?download=1` sends it as a file to save on the phone. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const { id } = await ctx.params;
  const owner = [...db.creations.values()].find((c) => c.variants.some((v) => v.id === id));
  const audio = db.audio.get(id);
  if (!owner || owner.msisdn !== m || owner.deletedAt || !audio) return fail('not_found', 404);
  const headers: Record<string, string> = { 'Content-Type': audio.contentType, 'Content-Length': String(audio.data.length), 'Cache-Control': 'private, max-age=3600', 'Accept-Ranges': 'none' };
  if (new URL(req.url).searchParams.get('download')) {
    const ext = audio.contentType.includes('wav') ? 'wav' : 'mp3';
    headers['Content-Disposition'] = `attachment; filename="${fileName(titleOf(owner.mode, owner.inputs), 'tam', ext)}"`;
  }
  return new Response(new Uint8Array(audio.data), { headers });
}

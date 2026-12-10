import { fail, json, requireMsisdn } from '@/lib/api';
import { ownedCreation, withStatus } from '@/lib/yarat';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const c = ownedCreation((await ctx.params).id, m);
  if (!c) return fail('not_found', 404);
  return json({ creation: withStatus(c) });
}

import { body, fail, json, requireMsisdn } from '@/lib/api';
import { parseMsisdn } from '@/lib/msisdn';
import { verifyOtp } from '@/lib/otp';
import { formatAzn, nextCreationPrice } from '@/lib/pricing';
import { db, getOrCreateSubscriber, newId, setActiveTone } from '@/lib/store';
import type { Tone } from '@/lib/types';
import { FRAGMENT_SECONDS, ownedCreation, VARIANT_SECONDS, withStatus } from '@/lib/creations';

const MODE_TITLE = { musiqi: 'Mahnı', seir: 'Şeir', assistent: 'Salamlama' } as const;

/**
 * Connects the chosen variant as the number's ringback tone.
 * Key rule (spec 06): the connection number must equal the creation number. The server enforces
 * it even if the UI is tampered with: a different `msisdn` in the body, or a session for another
 * number, is rejected.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireMsisdn();
  if (typeof m !== 'string') return m;
  const { id } = await ctx.params;
  const b = await body<{ code: string; variantId: string; fragmentStart: number; msisdn: string; idempotencyKey: string }>(req);

  const any = db.creations.get(id);
  if (!any || any.deletedAt) return fail('not_found', 404);
  if (any.msisdn !== m) return fail('number_mismatch', 403);
  if (b.msisdn) {
    const p = parseMsisdn(String(b.msisdn));
    if (!p.ok || p.msisdn !== any.msisdn) return fail('number_mismatch', 403);
  }
  const c = ownedCreation(id, m)!;

  // Idempotency: a repeated request returns the same result and never charges twice.
  const key = String(b.idempotencyKey ?? '');
  const prev = key && db.charges.find((x) => x.idempotencyKey === key && x.creationId === c.id);
  if (c.status === 'connected') {
    const tone = [...db.tones.values()].find((t) => t.msisdn === m && t.source === 'ai' && t.id === c.id);
    if (tone || prev) return json({ ok: true, tone, alreadyConnected: true });
    return fail('already_connected', 409);
  }
  if (withStatus(c).status !== 'ready') return fail('not_ready', 409);
  if (c.review === 'pending') return fail('review_pending', 409);
  const variant = c.variants.find((v) => v.id === b.variantId && v.status === 'ready');
  if (!variant) return fail('bad_variant');

  const v = verifyOtp(c.msisdn, 'connect', String(b.code ?? ''), c.id);
  if (!v.ok) return fail(v.error, v.error === 'blocked' ? 429 : 400);

  const sub = getOrCreateSubscriber(m);
  const price = nextCreationPrice(m, sub.subscribed);
  // Charge at connection, not at generation (docs/08 §7). TODO(prod): DCB billing call.
  if (price.amountAzn > 0) {
    db.charges.push({ id: newId(), msisdn: m, creationId: c.id, amountAzn: price.amountAzn, idempotencyKey: key || newId(), createdAt: new Date().toISOString() });
  }
  const tone: Tone = {
    id: c.id, msisdn: m, source: 'ai', code: null,
    title: `${MODE_TITLE[c.mode]}: ${(c.inputs.description || c.lyrics).split('\n')[0].slice(0, 40)}`,
    active: true, seed: variant.seed, mode: c.mode, lyrics: c.lyrics,
    fragmentStart: c.mode === 'assistent' ? 0 : Math.min(VARIANT_SECONDS - FRAGMENT_SECONDS, Math.max(0, Number(b.fragmentStart) || 0)), priceAzn: price.amountAzn,
    createdAt: new Date().toISOString(),
  };
  db.tones.set(tone.id, tone);
  setActiveTone(m, tone.id); // TODO(prod): RBT platform — upload personal content and assign to this number.
  c.status = 'connected';
  c.connectedAt = tone.createdAt;
  return json({ ok: true, tone, charged: price.amountAzn > 0 ? formatAzn(price.amountAzn) : null });
}

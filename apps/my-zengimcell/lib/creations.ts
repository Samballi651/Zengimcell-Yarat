import { generateAudio, providerMode } from './provider';
import { db } from './store';
import type { Creation } from './types';

/** Full generated track length; the user picks a 30s window from it. Assistent: short greeting, no fragment step. */
export const VARIANT_SECONDS = Number(process.env.AI_TRACK_SECONDS ?? process.env.YARAT_TRACK_SECONDS ?? 45);
export const FRAGMENT_SECONDS = 30;
export const ASSISTENT_SECONDS = 20;
/** Expected generation time, used only to draw the progress bar. */
const EXPECTED_MS = () => (providerMode() === 'live' ? 75_000 : 8_000);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs both variants in the background; the client polls the creation for status. */
export function startGeneration(c: Creation) {
  c.status = 'generating';
  c.generationStartedAt = Date.now();
  for (const v of c.variants) {
    void (async () => {
      try {
        if (providerMode() === 'mock') await sleep(EXPECTED_MS() + Math.random() * 1500);
        const audio = await generateAudio({
          mode: c.mode, lyrics: c.lyrics, voice: c.voice, inputs: c.inputs, seed: v.seed,
          seconds: c.mode === 'assistent' ? ASSISTENT_SECONDS : VARIANT_SECONDS,
        });
        // TODO(prod): L3 audio check (speech recognition vs approved lyrics) before marking ready.
        db.audio.set(v.id, audio);
        v.status = 'ready';
      } catch (e) {
        console.error('[ai] variant failed', c.id, (e as Error).message);
        v.status = 'failed';
      }
    })();
  }
}

export function withStatus(c: Creation, now = Date.now()) {
  if (c.status === 'generating' && c.variants.every((v) => v.status !== 'pending')) {
    c.status = c.variants.some((v) => v.status === 'ready') ? 'ready' : 'failed';
  }
  const progress = c.status === 'generating' && c.generationStartedAt
    ? Math.min(0.95, (now - c.generationStartedAt) / EXPECTED_MS())
    : c.status === 'ready' || c.status === 'connected' ? 1 : 0;
  // Neutral stage labels — the provider is never named (spec 06).
  const stage = c.status !== 'generating' ? null
    : c.mode === 'assistent' ? 'Səs yaradılır'
    : progress < 0.45 ? 'Musiqi bəstələnir' : progress < 0.8 ? 'Səs yaradılır' : 'Səsin musiqiyə salınır';
  const { inputs, msisdn, ...pub } = c;
  return { ...pub, inputs, variants: c.variants.filter((v) => v.status === 'ready').map((v) => ({ id: v.id })), progress, stage, provider: providerMode() };
}

export function ownedCreation(id: string, msisdn: string): Creation | null {
  const c = db.creations.get(id);
  return c && c.msisdn === msisdn && !c.deletedAt ? c : null;
}

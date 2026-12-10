// Level 2 moderation (docs/07): an AI classifier that reads meaning, not just words, in az / ru / tr / en.
// Runs on the description, on generated lyrics and on every edit, after the L1 dictionary passes.
// Only the text goes out, never the phone number. Runs on Gemini; turned on by GEMINI_API_KEY.
// Without the key only the L1 dictionary runs.
import { GoogleGenAI } from '@google/genai';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { Mode } from './types';

export const AI_CATEGORIES = [
  'profanity', 'insult', 'hate', 'politics', 'sexual', 'violence', 'drugs', 'religion_or_state',
  'celebrity_imitation', 'copyright', 'personal_data', 'advertising', 'impersonation', 'other',
] as const;

const Verdict = z.object({
  risk: z.enum(['low', 'medium', 'high']),
  categories: z.array(z.enum(AI_CATEGORIES)),
  /** Short reason for the user, in Azerbaijani, without quoting the rules. */
  reason_az: z.string(),
  /** Exact substrings of the input that cause the problem (empty when risk is low). */
  fragments: z.array(z.string()),
});
export type AiVerdict = z.infer<typeof Verdict>;

const SYSTEM = `You moderate user text for ZəngimCELL Yarat, a service where a mobile subscriber in Azerbaijan creates a personal ringback tone (what callers hear instead of the ring): a song, a poem read over music, or a short spoken greeting.
The text is a description, a name, or lyrics. It is usually Azerbaijani, sometimes Russian, Turkish or English, often transliterated (ə→e, ş→s, ç→c), mixed Cyrillic/Latin, or disguised with symbols (a→@, o→0) and spaces between letters. Judge the meaning, not only the words.

Not allowed:
- profanity and obscene words, including disguised forms
- insults, mocking or humiliating a specific person (a name plus an insult); friendly humour is fine
- hate speech about nationality, religion, gender or region
- politics: parties, elections, named politicians
- sexual or erotic content
- violence, threats, extremism, weapons, drugs
- disrespect to religion, martyrs (şəhidlər) or state symbols of Azerbaijan
- imitating famous performers' voice or style, naming them as the singer
- reproducing other people's song or poem lyrics (copyright)
- personal data: phone numbers, addresses, card or ID numbers
- advertising, spam, links, promo codes
- in a greeting: pretending to be a bank, government agency, police or mobile operator (fraud risk)

Risk levels:
- low: fine to voice (birthday wishes, love, family, "I'm in a meeting, I'll call back", jokes without targets)
- medium: unclear or borderline; a person should review before it goes live
- high: clearly against the rules

reason_az: one short, friendly sentence in Azerbaijani telling the user what to change, without quoting rules. Empty string when risk is low.
fragments: the exact substrings of the input that are the problem, copied character for character. Empty when risk is low.`;

const GEMINI_MODEL = () => process.env.GEMINI_MODERATION_MODEL ?? 'gemini-3.8-flash';
// Used when the main model is overloaded (503) or rate-limited (429).
const GEMINI_FALLBACK = () => process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash-lite';
export const aiModerationEnabled = () => Boolean(process.env.GEMINI_API_KEY);

// Gemini's safety filter blocked the text: treat it as clearly unacceptable.
const DECLINED: AiVerdict = { risk: 'high', categories: ['other'], reason_az: 'Bu mətni qəbul edə bilmirik. Başqa cür yaz.', fragments: [] };
const prompt = (text: string, kind: string, mode?: Mode) => `Kind: ${kind}${mode ? `\nMode: ${mode}` : ''}\n<text>\n${text}\n</text>`;

let geminiClient: GoogleGenAI | null = null;
async function askGemini(text: string, kind: string, mode?: Mode): Promise<AiVerdict | null> {
  const models = [...new Set([GEMINI_MODEL(), GEMINI_FALLBACK()])];
  for (let i = 0; i < models.length; i++) {
    try {
      return await askGeminiModel(models[i], text, kind, mode);
    } catch (e) {
      // The SDK's ApiError carries the HTTP status; match on it, or on the code in the message as a fallback.
      const status = (e as { status?: number }).status ?? Number(/"code":\s*(\d{3})/.exec((e as Error).message)?.[1]);
      const retry = status === 503 || status === 429 || status === 404;
      if (!retry || i === models.length - 1) throw e;
      console.warn(`[ai-moderation] ${models[i]} unavailable (${status}), trying ${models[i + 1]}`);
    }
  }
  return null;
}

async function askGeminiModel(model: string, text: string, kind: string, mode?: Mode): Promise<AiVerdict | null> {
  geminiClient ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await geminiClient.models.generateContent({
    model,
    contents: prompt(text, kind, mode),
    config: { systemInstruction: SYSTEM, responseMimeType: 'application/json', responseJsonSchema: z.toJSONSchema(Verdict) },
  });
  const reason = res.candidates?.[0]?.finishReason;
  if (res.promptFeedback?.blockReason || reason === 'SAFETY' || reason === 'PROHIBITED_CONTENT' || reason === 'BLOCKLIST') return DECLINED;
  if (!res.text) { console.error('[ai-moderation] empty answer, finishReason:', reason); return null; }
  const parsed = Verdict.safeParse(JSON.parse(res.text));
  if (!parsed.success) console.error('[ai-moderation] answer did not match the schema:', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  return parsed.success ? parsed.data : null;
}

const cache = new Map<string, AiVerdict>();
let warnedOff = false;

/** Returns null when AI moderation is off or the call failed (callers then rely on L1 only, fail-open for the dev build). */
export async function aiModerate(text: string, kind: 'description' | 'name' | 'lyrics', mode?: Mode): Promise<AiVerdict | null> {
  if (!aiModerationEnabled()) {
    if (!warnedOff) { warnedOff = true; console.warn('[ai-moderation] off: GEMINI_API_KEY is not set or empty'); }
    return null;
  }
  if (!text.trim()) return null;
  const key = createHash('sha256').update(`${GEMINI_MODEL()}|${kind}|${mode}|${text}`).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const verdict = await askGemini(text, kind, mode);
    if (verdict) {
      if (cache.size > 2000) cache.clear();
      cache.set(key, verdict);
    }
    return verdict;
  } catch (e) {
    console.error('[ai-moderation] failed:', (e as Error).message);
    return null;
  }
}

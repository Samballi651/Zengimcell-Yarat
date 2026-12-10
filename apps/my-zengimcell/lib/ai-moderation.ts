// Level 2 moderation (docs/07): an AI classifier that reads meaning, not just words, in az / ru / tr / en.
// Runs on the description, on generated lyrics and on every edit, after the L1 dictionary passes.
// Only the text goes out, never the phone number. Turned on by ANTHROPIC_API_KEY; without it only L1 runs.
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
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

const MODEL = () => process.env.ANTHROPIC_MODERATION_MODEL ?? 'claude-opus-5-5';
export const aiModerationEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;
const cache = new Map<string, AiVerdict>();

/** Returns null when AI moderation is off or the call failed (callers then rely on L1 only, fail-open for the dev build). */
export async function aiModerate(text: string, kind: 'description' | 'name' | 'lyrics', mode?: Mode): Promise<AiVerdict | null> {
  if (!aiModerationEnabled() || !text.trim()) return null;
  const key = createHash('sha256').update(`${MODEL()}|${kind}|${mode}|${text}`).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  client ??= new Anthropic({ timeout: 30_000, maxRetries: 1 });
  try {
    const res = await client.messages.parse({
      model: MODEL(),
      max_tokens: 1024,
      output_config: { effort: 'low', format: zodOutputFormat(Verdict) },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Kind: ${kind}${mode ? `\nMode: ${mode}` : ''}\n<text>\n${text}\n</text>` }],
    });
    let verdict: AiVerdict | null;
    if (res.stop_reason === 'refusal') {
      // The model declined to process the text at all: treat it as clearly unacceptable.
      verdict = { risk: 'high', categories: ['other'], reason_az: 'Bu mətni qəbul edə bilmirik. Başqa cür yaz.', fragments: [] };
    } else {
      verdict = res.parsed_output ?? null;
    }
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

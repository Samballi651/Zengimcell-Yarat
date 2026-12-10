// Level 1 moderation (docs/07): normalisation + dictionary. Runs on the description, on generated
// lyrics and on every edit. L2 (semantic classifier) and L3 (audio check) plug in behind `moderate()`.
// The word list here is a short placeholder; the real dictionary is owned by ops and loaded from the CMS.

export type ModerationCategory = 'profanity' | 'insult' | 'drugs' | 'violence' | 'brand_or_celebrity';

export interface ModerationHit { category: ModerationCategory; fragment: string; start: number; end: number; }
export interface ModerationResult { ok: boolean; hits: ModerationHit[]; reason?: string; }

const DICTIONARY: Record<ModerationCategory, string[]> = {
  profanity: ['blyat', 'bljad', 'fuck', 'shit', 'sik', 'qəhbə', 'qehbe'],
  insult: ['axmaq', 'gerizekali', 'idiot', 'durak', 'debil', 'eşşək', 'essek'],
  drugs: ['narkotik', 'heroin', 'kokain', 'marixuana', 'наркотик'],
  violence: ['öldürərəm', 'olduraram', 'bomba', 'partlat'],
  brand_or_celebrity: ['tarkan', 'rihanna', 'beyonce', 'coca-cola', 'cocacola'],
};

export const REASONS: Record<ModerationCategory, string> = {
  profanity: 'Söyüş və kobud sözlər olmaz',
  insult: 'Təhqiredici sözlər olmaz',
  drugs: 'Narkotik mövzusu olmaz',
  violence: 'Zorakılıq və hədə olmaz',
  brand_or_celebrity: 'Tanınmış şəxslərin və brendlərin adları olmaz',
};

// Cyrillic look-alikes and symbol swaps people use to get past filters.
const CHAR_MAP: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', м: 'm', т: 't', в: 'b', н: 'h', и: 'i', л: 'l', д: 'd', б: 'b', я: 'ya', ы: 'y', з: 'z', ш: 'sh', ч: 'ch', ж: 'j', г: 'g', ь: '', й: 'y',
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i',
};

/** Lowercases, maps look-alikes and folds Azerbaijani letters, keeping a map back to source offsets. */
export function normalise(text: string): { norm: string; map: number[] } {
  const fold: Record<string, string> = { ə: 'e', ı: 'i', ğ: 'g', ş: 's', ç: 'c', ö: 'o', ü: 'u', q: 'q' };
  let norm = '';
  const map: number[] = [];
  const lower = text.toLocaleLowerCase('az');
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    let out = CHAR_MAP[ch] ?? ch;
    out = out.split('').map((c) => fold[c] ?? c).join('');
    if (!/[a-z]/.test(out)) continue; // drop separators: "a.x.m.a.q" → "axmaq"; repeats are squeezed later
    for (const c of out) {
      norm += c;
      map.push(i);
    }
  }
  return { norm, map };
}

function squeeze(s: string) { return s.replace(/(.)\1+/g, '$1'); }

export function moderate(text: string): ModerationResult {
  const { norm, map } = normalise(text);
  const sq = squeeze(norm);
  // map squeezed index → norm index
  const sqMap: number[] = [];
  for (let i = 0; i < norm.length; i++) if (i === 0 || norm[i] !== norm[i - 1]) sqMap.push(i);
  const hits: ModerationHit[] = [];
  for (const [category, words] of Object.entries(DICTIONARY) as [ModerationCategory, string[]][]) {
    for (const w of words) {
      const needle = squeeze(normalise(w).norm);
      if (!needle) continue;
      let from = 0;
      for (;;) {
        const at = sq.indexOf(needle, from);
        if (at < 0) break;
        // Short roots only match as whole words to avoid false positives ("sik" in "musiqi").
        const startSrc = map[sqMap[at]];
        const endNorm = sqMap[at + needle.length - 1];
        const endSrc = map[endNorm] + 1;
        const before = text[startSrc - 1] ?? ' ';
        const after = text[endSrc] ?? ' ';
        const wordish = /[\p{L}]/u;
        const whole = !wordish.test(before) && !wordish.test(after);
        if (needle.length >= 5 || whole) {
          if (!hits.some((h) => h.start === startSrc)) hits.push({ category, fragment: text.slice(startSrc, endSrc), start: startSrc, end: endSrc });
        }
        from = at + 1;
      }
    }
  }
  hits.sort((a, b) => a.start - b.start);
  return hits.length ? { ok: false, hits, reason: REASONS[hits[0].category] } : { ok: true, hits };
}

/** "Problemli hissələri sil": removes flagged fragments and tidies spaces. */
export function stripHits(text: string, hits: ModerationHit[]): string {
  let out = text;
  for (const h of [...hits].sort((a, b) => b.start - a.start)) out = out.slice(0, h.start) + out.slice(h.end);
  return out.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?])/g, '$1').trim();
}

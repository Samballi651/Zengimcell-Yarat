// Level 1 moderation (docs/07): normalisation + dictionary. Runs on the description, on generated
// lyrics and on every edit. L2 (semantic classifier) and L3 (audio check) plug in behind `moderate()`.
// The word list here is a short placeholder; the real dictionary is owned by ops and loaded from the CMS.

export type ModerationCategory = 'profanity' | 'insult' | 'drugs' | 'violence' | 'brand_or_celebrity' | 'ai';

export interface ModerationHit { category: ModerationCategory; fragment: string; start: number; end: number; }
export interface ModerationResult {
  ok: boolean;
  hits: ModerationHit[];
  reason?: string;
  /** low = passes, medium = needs a person before going live, high = blocked. */
  risk?: 'low' | 'medium' | 'high';
  /** Which levels ran: 'l1' dictionary, 'l2' AI classifier. */
  checked?: ('l1' | 'l2')[];
  /** Short labels of what is wrong, for the chips under the text (Azerbaijani). */
  tags?: string[];
}

const DICTIONARY: Record<Exclude<ModerationCategory, 'ai'>, string[]> = {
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
  ai: 'Bu mətni qəbul edə bilmirik',
};

export const TAGS: Record<string, string> = {
  profanity: 'Söyüş', insult: 'Təhqiramiz söz', drugs: 'Narkotik', violence: 'Zorakılıq', brand_or_celebrity: 'Məşhur ad və ya brend',
  hate: 'Nifrət nitqi', politics: 'Siyasi məzmun', sexual: 'Erotik məzmun', religion_or_state: 'Din və dövlət rəmzləri',
  celebrity_imitation: 'Məşhur ifaçının səsini təqlid', copyright: 'Başqasının mahnısı', personal_data: 'Şəxsi məlumat',
  advertising: 'Reklam', impersonation: 'Təşkilat adından danışmaq', other: 'Qaydalara uyğun deyil',
};
const tagsOf = (cats: string[]) => [...new Set(cats.map((c) => TAGS[c] ?? TAGS.other))];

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
  for (const [category, words] of Object.entries(DICTIONARY) as [Exclude<ModerationCategory, 'ai'>, string[]][]) {
    for (const w of words) {
      const needle = squeeze(normalise(w).norm);
      if (!needle) continue;
      let from = 0;
      for (;;) {
        const at = sq.indexOf(needle, from);
        if (at < 0) break;
        // Short roots only match as whole words to avoid false positives ("sik" in "musiqi").
        // A squeezed run can join the end of one word to the start of the next ("qonşuma axmaq"):
        // start the hit at the last letter of the run that begins a word.
        const runEnd = (sqMap[at + 1] ?? norm.length) - 1;
        let startNorm = sqMap[at];
        for (let k = runEnd; k > sqMap[at]; k--) if (!/\p{L}/u.test(text[map[k] - 1] ?? ' ')) { startNorm = k; break; }
        const startSrc = map[startNorm];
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
  return hits.length
    ? { ok: false, hits, reason: REASONS[hits[0].category], risk: 'high', checked: ['l1'], tags: tagsOf(hits.map((h) => h.category)) }
    : { ok: true, hits, risk: 'low', checked: ['l1'] };
}

/** "Problemli hissələri sil": removes flagged fragments and tidies spaces. */
export function stripHits(text: string, hits: ModerationHit[]): string {
  let out = text;
  for (const h of [...hits].sort((a, b) => b.start - a.start)) out = out.slice(0, h.start) + out.slice(h.end);
  return out.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?])/g, '$1').trim();
}

/** L1 then, if it passes, L2 (AI). Medium AI risk passes generation but is flagged for review. */
export async function moderateFull(text: string, kind: 'description' | 'name' | 'lyrics', mode?: import('./types').Mode): Promise<ModerationResult> {
  const l1 = moderate(text);
  if (!l1.ok) return l1;
  const { aiModerate } = await import('./ai-moderation');
  const v = await aiModerate(text, kind, mode);
  if (!v) return l1;
  const hits: ModerationHit[] = [];
  for (const f of v.fragments) {
    if (!f) continue;
    const at = text.indexOf(f);
    if (at >= 0 && !hits.some((h) => h.start === at)) hits.push({ category: 'ai', fragment: f, start: at, end: at + f.length });
  }
  hits.sort((a, b) => a.start - b.start);
  const reason = v.reason_az || REASONS.ai;
  const tags = tagsOf(v.categories.length ? v.categories : ['other']);
  if (v.risk === 'high') return { ok: false, hits, reason, risk: 'high', checked: ['l1', 'l2'], tags };
  if (v.risk === 'medium') return { ok: true, hits, reason, risk: 'medium', checked: ['l1', 'l2'], tags };
  return { ok: true, hits: [], risk: 'low', checked: ['l1', 'l2'] };
}

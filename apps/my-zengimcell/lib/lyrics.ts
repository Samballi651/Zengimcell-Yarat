// Mock lyrics writer. In production this is the LLM service behind an adapter (docs/08 §4):
// only the description goes out, never the number. Templates keep the dev build offline.
import type { Mode } from './types';

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** Azerbaijani dative case with vowel harmony: Elvin → Elvinə, Aynur → Aynura, Leyla → Leylaya. */
export function dative(name: string): string {
  const vowels = name.toLocaleLowerCase('az').match(/[aıouəeiöü]/g);
  const last = vowels?.at(-1) ?? 'ə';
  const back = 'aıou'.includes(last);
  const endsVowel = /[aıouəeiöü]$/i.test(name);
  return name + (endsVowel ? (back ? 'ya' : 'yə') : back ? 'a' : 'ə');
}

export interface LyricsInput {
  mode: Mode;
  description: string;
  name?: string;
  genre?: string;
  mood?: string;
  style?: string;
  situation?: string;
  tone?: string;
}

export function writeLyrics(i: LyricsInput, attempt = 0): string {
  const seed = hash(JSON.stringify(i)) + attempt * 7919;
  const name = (i.name || '').trim();
  const topic = i.description.trim().replace(/[.!?]+$/, '');

  if (i.mode === 'assistent') {
    const who = name || 'mən';
    const lines: Record<string, string[]> = {
      is: [
        `Salam! Siz ${name ? dative(name) : 'mənə'} zəng etmisiniz. Hazırda iclasdayam, bir az sonra özüm geri zəng edəcəyəm.`,
        `Salam! Zənginiz üçün təşəkkürlər. ${name ? name + ' hazırda' : 'Hazırda'} məşğuldur, tezliklə sizinlə əlaqə saxlanılacaq.`,
      ],
      aile: [`Salam, əzizim! ${name ? name + ' telefona' : 'Telefona'} gəlir, bir az gözlə. Səni çox sevirik!`],
      dostlar: [`Ay salam! ${who === 'mən' ? 'Mən' : who} indi bir az məşğulam, amma sənin zənginə həmişə şadam. Bir az gözlə!`],
      bayram: [`Salam! Bayramınız mübarək! ${name ? name + ' sizə' : 'Sizə'} cansağlığı və sevinc arzulayır. Bir az gözləyin, indi cavab veriləcək.`],
    };
    return pick(lines[i.situation || 'is'] ?? lines.is, seed);
  }

  if (i.mode === 'seir') {
    const openers = ['Səhər açılır, günəş doğur yenə,', 'Bir xatirə gəlir qəlbimə dinə,', 'Küləklər əsir Xəzər üstündə,'];
    const middles = [`${topic || 'Sevgi'} haqqında söz deyim sənə,`, `Ürəyimdə ${topic ? topic.toLocaleLowerCase('az') : 'bir nəğmə'} yaşayır hələ,`];
    const closers = ['Zəngin gəlsin, səsin gəlsin mənə,', 'Hər zəng bir sevinc gətirsin evə.'];
    return [pick(openers, seed), pick(middles, seed >> 3), pick(closers, seed >> 5), name ? `Bu şeir ${name} üçün, ürəkdən, yenə.` : pick(closers, seed >> 7)].join('\n');
  }

  // musiqi
  const verse1 = [
    `${topic || 'Bu gün'} — ürəyim deyir,`,
    name ? `${name}, sənin üçün oxuyuram,` : 'Hər zəngdə bir mahnı oxuyuram,',
    'Telefonu götür, gözləmə çox,',
    'Səsini eşitmək mənə xoşdur.',
  ];
  const chorus = pick(
    [
      ['Zəng elə, zəng elə, mən buradayam,', 'Bir gülüşünə həmişə hazıram!'],
      ['Ay can, ay can, cavab ver mənə,', 'Bu mahnı gəlsin sənin könlünə!'],
    ],
    seed,
  );
  return ['[Bənd]', ...verse1, '', '[Nəqərat]', ...chorus].join('\n');
}

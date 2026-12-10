// Mock lyrics writer. In production this is the LLM service behind an adapter (docs/08 §4):
// only the description goes out, never the number. Templates keep the dev build offline.
//
// Product rule (Nadir, 2026-12-10): the words are the subscriber's message to whoever calls,
// a way to express themselves (love, a joke, motivation, a greeting), not a song about phones or ringing.
import type { Lang, Mode } from './types';

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export const LANGS: Lang[] = ['az', 'ru', 'tr'];
export const asLang = (v: unknown): Lang => (LANGS.includes(v as Lang) ? (v as Lang) : 'az');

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
  lang?: string;
  name?: string;
  genre?: string;
  mood?: string;
  style?: string;
  situation?: string;
  tone?: string;
}

/** Section headers per language; the provider maps them to English tags. */
export const SECTIONS: Record<Lang, { verse: string; chorus: string }> = {
  az: { verse: 'Bənd', chorus: 'Nəqərat' },
  ru: { verse: 'Куплет', chorus: 'Припев' },
  tr: { verse: 'Kıta', chorus: 'Nakarat' },
};

type Bank = {
  verse: (topic: string, name: string) => string[][];
  chorus: string[][];
  poem: { open: string[]; mid: (topic: string) => string[]; close: string[]; sign: (name: string) => string };
  greet: Record<string, ((name: string) => string)[]>;
};

const BANK: Record<Lang, Bank> = {
  az: {
    verse: (t, n) => [
      [t ? `${t} — budur sözüm,` : 'Bu gün sənə deyirəm,', n ? `${n}, bu mahnı sənindir,` : 'Gülümsə, dünya səninlə gözəldir,', 'Nə olsa da, yanındayam,', 'Ürəyim açıq, sözüm düzdür.'],
      [t ? `${t}, ürəyimdən gəlir,` : 'Həyat qısadır, gəl sevinək,', n ? `${n}, səni düşünürəm,` : 'Hər günün öz işığı var,', 'Kədəri burax bir kənara,', 'Bu an bizimdir, bu an var.'],
    ],
    chorus: [
      ['Gülümsə, gülümsə, sevinc səninlə,', 'Ən gözəl günlər hələ qabaqda!'],
      ['Sən varsan deyə dünya işıqlı,', 'Bu sözlər sənə, ürəkdən, yaxından!'],
    ],
    poem: {
      open: ['Səhər açılır, günəş doğur yenə,', 'Bir xatirə gəlir qəlbimə dinə,', 'Küləklər əsir Xəzər üstündə,'],
      mid: (t) => [`${t || 'Sevgi'} haqqında söz deyim sənə,`, `Ürəyimdə ${t ? t.toLocaleLowerCase('az') : 'bir nəğmə'} yaşayır hələ,`],
      close: ['Hər gün bir ümid gətirsin sənə,', 'Qəlbin isti olsun, yolun aydın, yenə.'],
      sign: (n) => `Bu şeir ${n} üçün, ürəkdən, yenə.`,
    },
    greet: {
      is: [
        (n) => `Salam! Siz ${n ? dative(n) : 'mənə'} zəng etmisiniz. Hazırda iclasdayam, bir az sonra özüm geri zəng edəcəyəm.`,
        (n) => `Salam! Zənginiz üçün təşəkkürlər. ${n ? n + ' hazırda' : 'Hazırda'} məşğuldur, tezliklə sizinlə əlaqə saxlanılacaq.`,
      ],
      aile: [(n) => `Salam, əzizim! ${n ? n + ' telefona' : 'Telefona'} gəlir, bir az gözlə. Səni çox sevirik!`],
      dostlar: [(n) => `Ay salam! ${n || 'Mən'} indi bir az məşğulam, amma səni eşitməyə həmişə şadam. Bir az gözlə!`],
      bayram: [(n) => `Salam! Bayramınız mübarək! ${n ? n + ' sizə' : 'Sizə'} cansağlığı və sevinc arzulayır. Bir az gözləyin.`],
    },
  },
  ru: {
    verse: (t, n) => [
      [t ? `${t} — вот мои слова,` : 'Сегодня я скажу тебе,', n ? `${n}, эта песня для тебя,` : 'Улыбнись, мир с тобой светлей,', 'Что бы ни было, я рядом,', 'Сердце открыто, слово честно.'],
      [t ? `${t} — от всего сердца,` : 'Жизнь коротка, давай радоваться,', n ? `${n}, я думаю о тебе,` : 'У каждого дня свой свет,', 'Оставь печали в стороне,', 'Этот миг наш, и он прекрасен.'],
    ],
    chorus: [
      ['Улыбнись, улыбнись, радость с тобой,', 'Лучшие дни ещё впереди!'],
      ['Ты есть — и мир становится светлей,', 'Эти слова тебе, от души!'],
    ],
    poem: {
      open: ['Рассвет встаёт, и солнце вновь со мной,', 'Мне вспоминается тот тихий час,', 'Над Каспием гуляют ветра,'],
      mid: (t) => [t ? `${t} — вот что хочу сказать,` : 'О любви скажу тебе слова,', t ? `${t} — в душе моей живёт,` : 'В душе моей мелодия живёт,'],
      close: ['Пусть каждый день несёт тебе надежду,', 'Пусть сердце греет, путь твой будет светел.'],
      sign: (n) => `${n}, эти строки — тебе, от сердца.`,
    },
    greet: {
      is: [
        (n) => `Здравствуйте! ${n ? 'Это ' + n + '. ' : ''}Сейчас я на встрече и скоро перезвоню.`,
        (n) => `Здравствуйте! Спасибо за звонок. ${n ? n + ' сейчас' : 'Сейчас'} занят, с вами скоро свяжутся.`,
      ],
      aile: [(n) => `Привет, родной! ${n ? n + ' уже' : 'Уже'} подходит к телефону, подожди немного. Мы тебя очень любим!`],
      dostlar: [(n) => `Привет! ${n || 'Я'} сейчас немного занят, но всегда рад тебя слышать. Подожди чуть-чуть!`],
      bayram: [(n) => `Здравствуйте! С праздником! ${n ? n + ' желает' : 'Желаем'} вам здоровья и радости. Подождите немного.`],
    },
  },
  tr: {
    verse: (t, n) => [
      [t ? `${t} — işte sözüm,` : 'Bugün sana diyorum,', n ? `${n}, bu şarkı senin,` : 'Gülümse, dünya seninle güzel,', 'Ne olursa olsun yanındayım,', 'Kalbim açık, sözüm doğru.'],
      [t ? `${t}, kalbimden geliyor,` : 'Hayat kısa, gel sevinelim,', n ? `${n}, seni düşünüyorum,` : 'Her günün kendi ışığı var,', 'Hüznü bırak bir kenara,', 'Bu an bizim, bu an var.'],
    ],
    chorus: [
      ['Gülümse, gülümse, neşe seninle,', 'En güzel günler daha önümüzde!'],
      ['Sen varsın diye dünya aydınlık,', 'Bu sözler sana, yürekten, içten!'],
    ],
    poem: {
      open: ['Sabah olur, güneş doğar yine,', 'Bir hatıra gelir gönlüme,', 'Rüzgârlar eser Hazar üstünde,'],
      mid: (t) => [`${t || 'Sevgi'} üzerine söz söyleyeyim sana,`, `Kalbimde ${t ? t.toLocaleLowerCase('tr') : 'bir türkü'} yaşıyor hâlâ,`],
      close: ['Her gün bir umut getirsin sana,', 'Gönlün sıcak, yolun aydınlık olsun yine.'],
      sign: (n) => `Bu şiir ${n} için, yürekten, yine.`,
    },
    greet: {
      is: [
        (n) => `Merhaba! ${n ? n + ' şu anda' : 'Şu anda'} toplantıda, birazdan sizi geri arayacak.`,
        (n) => `Merhaba! Aradığınız için teşekkürler. ${n ? n + ' şu an' : 'Şu an'} meşgul, en kısa sürede dönüş yapılacak.`,
      ],
      aile: [(n) => `Merhaba canım! ${n ? n + ' telefona' : 'Telefona'} geliyor, biraz bekle. Seni çok seviyoruz!`],
      dostlar: [(n) => `Selam! ${n || 'Ben'} şu an biraz meşgulüm ama seni duymak her zaman güzel. Biraz bekle!`],
      bayram: [(n) => `Merhaba! Bayramınız kutlu olsun! ${n ? n + ' size' : 'Size'} sağlık ve mutluluk diliyor. Biraz bekleyin.`],
    },
  },
};

export function writeLyrics(i: LyricsInput, attempt = 0): string {
  const seed = hash(JSON.stringify(i)) + attempt * 7919;
  const lang = asLang(i.lang);
  const b = BANK[lang];
  const name = (i.name || '').trim();
  const raw = i.description.trim().replace(/[.!?]+$/, '');
  // The offline writer cannot translate, so it only quotes the description when it is already in the target language.
  const fits = lang === 'ru' ? /[а-яё]/i.test(raw) : lang === 'tr' ? !/[əƏ]/.test(raw) && !/[а-яё]/i.test(raw) : !/[а-яё]/i.test(raw);
  const topic = fits ? raw : '';

  if (i.mode === 'assistent') {
    const set = b.greet[i.situation || 'is'] ?? b.greet.is;
    return pick(set, seed)(name);
  }

  if (i.mode === 'seir') {
    const p = b.poem;
    return [pick(p.open, seed), pick(p.mid(topic), seed >> 3), pick(p.close, seed >> 5), name ? p.sign(name) : pick(p.close, seed >> 7)].join('\n');
  }

  const s = SECTIONS[lang];
  return [`[${s.verse}]`, ...pick(b.verse(topic, name), seed >> 2), '', `[${s.chorus}]`, ...pick(b.chorus, seed)].join('\n');
}

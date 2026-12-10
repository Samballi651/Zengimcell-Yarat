// Music / voice provider adapter (docs/08 §6). The provider is never named in the UI.
// With ELEVENLABS_API_KEY set, audio comes from ElevenLabs; without it a local synth stands in so
// the flow can be tested end to end for free.
import { synthWav } from './audio';
import { asLang } from './lyrics';
import type { Lang, Mode, Voice } from './types';

export interface Audio { data: Buffer; contentType: string; }

export interface GenerateRequest {
  mode: Mode;
  lyrics: string;
  voice: Voice;
  inputs: Record<string, string>;
  seconds: number;
  seed: number;
}

const API = process.env.ELEVENLABS_API_BASE ?? 'https://api.elevenlabs.io';
const KEY = () => process.env.ELEVENLABS_API_KEY;
export const providerMode = () => (KEY() ? 'live' : 'mock');

// Styles must be English tags; lyrics can be any language. No artist names (rejected by the API too).
const GENRE: Record<string, string[]> = {
  Pop: ['pop', 'catchy', 'modern production'],
  Muğam: ['azerbaijani mugham', 'tar', 'kamancha', 'ethnic'],
  Rep: ['hip hop', 'rap', 'punchy drums'],
  Ballada: ['ballad', 'piano', 'emotional'],
  Meyxana: ['azerbaijani meykhana', 'rhythmic spoken rap', 'folk percussion'],
  Uşaq: ['children song', 'playful', 'simple melody'],
};
const MOOD: Record<string, string[]> = { Şən: ['upbeat', 'happy'], Romantik: ['romantic', 'warm'], Sakit: ['calm', 'gentle'], Enerjili: ['energetic', 'driving'] };
const POEM_MUSIC: Record<string, string[]> = { Fortepiano: ['soft piano'], Tar: ['azerbaijani tar'], Saz: ['saz', 'folk strings'], Musiqisiz: ['minimal ambient pad'] };
const POEM_STYLE: Record<string, string[]> = { Klassik: ['classical poetry recitation'], Müasir: ['modern spoken word'], Uşaq: ['gentle storytelling for children'] };

function splitSections(lyrics: string): { name: string; lines: string[] }[] {
  const out: { name: string; lines: string[] }[] = [];
  let cur: { name: string; lines: string[] } | null = null;
  for (const raw of lyrics.split('\n')) {
    const line = raw.trim();
    const head = line.match(/^\[(.+)\]$/);
    if (head) { cur = { name: head[1], lines: [] }; out.push(cur); continue; }
    if (!line) continue;
    if (!cur) { cur = { name: 'Bənd', lines: [] }; out.push(cur); }
    cur.lines.push(line.slice(0, 200));
  }
  return out.filter((s) => s.lines.length);
}

const SECTION_EN: Record<string, string> = {
  'Bənd': 'Verse', 'Nəqərat': 'Chorus', 'Giriş': 'Intro', 'Körpü': 'Bridge',
  'Куплет': 'Verse', 'Припев': 'Chorus', 'Вступление': 'Intro', 'Бридж': 'Bridge',
  'Kıta': 'Verse', 'Nakarat': 'Chorus', 'Köprü': 'Bridge',
};
const LANG_TAG: Record<Lang, string> = { az: 'azerbaijani language', ru: 'russian language', tr: 'turkish language' };
const POP_TAG: Record<Lang, string> = { az: 'azerbaijani pop', ru: 'russian pop', tr: 'turkish pop' };

/** ElevenLabs Music compose with a composition plan (music_v2_5 chunks): exact, approved lyrics only. */
export function compositionPlan(r: GenerateRequest) {
  const voiceTag = r.voice === 'ai_male' ? 'male vocals' : 'female vocals';
  const sections = splitSections(r.lyrics);
  const total = r.seconds * 1000;
  const lang = asLang(r.inputs.lang);
  let base: string[];
  if (r.mode === 'seir') {
    base = [...(POEM_STYLE[r.inputs.style] ?? POEM_STYLE.Müasir), ...(POEM_MUSIC[r.inputs.music] ?? POEM_MUSIC.Tar), r.voice === 'ai_male' ? 'male narrator' : 'female narrator', 'spoken, not sung', LANG_TAG[lang]];
  } else {
    const genre = r.inputs.genre ?? 'Pop';
    base = [...(genre === 'Pop' ? [POP_TAG[lang]] : []), ...(GENRE[genre] ?? GENRE.Pop), ...(MOOD[r.inputs.mood] ?? []), voiceTag, LANG_TAG[lang], 'clear vocals'];
  }
  const weights = sections.map((s) => Math.max(1, s.lines.length));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let used = 0;
  const chunks = sections.map((s, i) => {
    const last = i === sections.length - 1;
    const d = last ? total - used : Math.max(3000, Math.min(120000, Math.round((total * weights[i]) / sum / 1000) * 1000));
    used += d;
    return {
      text: `[${SECTION_EN[s.name] ?? s.name}]\n${s.lines.join('\n')}`,
      duration_ms: Math.max(3000, Math.min(120000, d)),
      positive_styles: base,
      negative_styles: ['explicit', 'distorted vocals'],
    };
  });
  return { chunks };
}

async function eleven(path: string, body: unknown): Promise<Audio> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY()!, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(240_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    // Never forward provider details to the user; log for ops.
    console.error(`[provider] ${path} → ${res.status}: ${text.slice(0, 500)}`);
    throw new Error(`provider_${res.status}`);
  }
  return { data: Buffer.from(await res.arrayBuffer()), contentType: res.headers.get('content-type') ?? 'audio/mpeg' };
}

const VOICE_IDS: Record<Voice, string | undefined> = {
  ai_female: process.env.ELEVENLABS_VOICE_FEMALE,
  ai_male: process.env.ELEVENLABS_VOICE_MALE,
};

let voiceCache: Promise<Record<Voice, string | undefined>> | null = null;

/** Voice ids from env, else the first female / male voice on the account (cached). */
async function voiceId(v: Voice): Promise<string | undefined> {
  if (VOICE_IDS[v]) return VOICE_IDS[v];
  voiceCache ??= (async () => {
    const res = await fetch(`${API}/v1/voices`, { headers: { 'xi-api-key': KEY()! }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) { console.error(`[provider] /v1/voices → ${res.status}`); voiceCache = null; return { ai_female: undefined, ai_male: undefined }; }
    const { voices = [] } = (await res.json()) as { voices?: { voice_id: string; labels?: Record<string, string> }[] };
    const by = (g: string) => voices.find((x) => x.labels?.gender?.toLowerCase() === g)?.voice_id ?? voices[0]?.voice_id;
    return { ai_female: by('female'), ai_male: by('male') };
  })();
  return (await voiceCache)[v];
}

export async function generateAudio(r: GenerateRequest): Promise<Audio> {
  if (!KEY()) return { data: synthWav(r.seed, r.seconds), contentType: 'audio/wav' };

  if (r.mode === 'assistent') {
    // Eleven v3 TTS supports Azerbaijani, Russian and Turkish.
    const id = await voiceId(r.voice);
    if (!id) throw new Error('voice_not_configured');
    return eleven(`/v1/text-to-speech/${encodeURIComponent(id)}?output_format=mp3_44100_128`, {
      text: r.lyrics,
      model_id: process.env.ELEVENLABS_TTS_MODEL ?? 'eleven_v3',
      language_code: asLang(r.inputs.lang),
      seed: r.seed % 4294967295,
    });
  }
  return eleven(`/v1/music?output_format=mp3_44100_128`, {
    model_id: process.env.ELEVENLABS_MUSIC_MODEL ?? 'music_v2_5',
    composition_plan: compositionPlan(r),
    seed: r.seed % 2147483647,
  });
}

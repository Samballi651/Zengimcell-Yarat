'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { OtpInput } from '@/components/OtpInput';
import { useAudio } from '@/components/useAudio';
import { BASE, api, errText } from '@/lib/client';
import { cutFragment, saveBlob } from '@/lib/ringtone';
import { LANG_LABEL, MODE_TITLE, fileName, titleOf } from '@/lib/title';
import type { Lang, Mode, Voice } from '@/lib/types';

// Layout follows the design canvas: Main (desktop) and MobileScreens (390 px).
type Step = 'describe' | 'number' | 'lyrics' | 'generating' | 'choose' | 'connect' | 'done';
interface Hit { category: string; fragment: string; start: number; end: number; }
interface Mod { ok: boolean; hits: Hit[]; reason?: string; cleaned?: string; risk?: 'low' | 'medium' | 'high'; tags?: string[]; checked?: string[]; }
type ModStatus = 'idle' | 'checking' | 'ok' | 'warn' | 'blocked';
interface Creation {
  id: string; mode: Mode; lyrics: string; voice: Voice; status: string; progress: number; stage: string | null;
  variants: { id: string }[]; review?: 'pending' | 'approved'; reviewReason?: string; inputs?: Record<string, string>; lyricsSource?: 'ai' | 'template';
}
interface Saved { id: string; mode: Mode; status: string; title: string; lang: Lang; createdAt: string; variants: { id: string }[]; }
/** Everything needed to come back to the same place after closing the page. */
interface Draft { v: 1; step: Step; mode: Mode; inputs: Record<string, string>; creationId?: string; lyrics: string; voice: Voice; attempt: number; variant?: string; fragment: Record<string, number>; }
const DRAFT_KEY = 'zcai:draft:v1';
const DEFAULT_INPUTS: Record<string, string> = { description: '', name: '', lang: 'az', genre: 'Pop', mood: 'Şən', style: 'Müasir', music: 'Tar', situation: 'is', tone: 'Səmimi' };
const STATUS_LABEL: Record<string, string> = { lyrics: 'Qaralama', generating: 'Hazırlanır', ready: 'Hazırdır', failed: 'Alınmadı', connected: 'Qoşulub' };

const VARIANT_SECONDS = Number(process.env.NEXT_PUBLIC_AI_TRACK_SECONDS ?? process.env.NEXT_PUBLIC_YARAT_TRACK_SECONDS ?? 45);
const ASSISTENT_SECONDS = 20;
const FRAGMENT_SECONDS = 30;
const DESC_MAX = 300;

const MODES: { id: Mode; title: string; text: string; glyph: string }[] = [
  { id: 'musiqi', title: 'Musiqi', text: 'Mesajın mahnı olsun', glyph: '♪' },
  { id: 'seir', title: 'Şeir', text: 'Mesajın şeir olsun', glyph: 'Ş' },
  { id: 'assistent', title: 'Assistent', text: 'Zəng edənlərə salamlama', glyph: 'A' },
];
const IDEAS: Record<Lang, Record<Mode, string[]>> = {
  az: {
    musiqi: ['Həyat gözəldir, gülümsə', 'Sevdiyim insana: sən mənim hər şeyimsən', 'Dostlara: biz bir komandayıq', 'Bu gün əhvalım əladır', 'Anama minnətdarlıq'],
    seir: ['Hər gün yeni bir başlanğıcdır', 'Anaya sevgi', 'Dostluq haqqında', 'Bahar və Bakı'],
    assistent: ['İclasdayam, geri zəng edəcəm', 'Sükan arxasındayam', 'Məzuniyyətdəyəm'],
  },
  ru: {
    musiqi: ['Жизнь прекрасна, улыбайся', 'Любимому человеку: ты мое всё', 'Друзьям: мы одна команда', 'Сегодня отличное настроение', 'Спасибо, мама'],
    seir: ['Каждый день — новое начало', 'Любовь к маме', 'О дружбе', 'Весна и Баку'],
    assistent: ['Я на встрече, перезвоню', 'Я за рулём', 'Я в отпуске'],
  },
  tr: {
    musiqi: ['Hayat güzel, gülümse', 'Sevdiğime: sen benim her şeyimsin', 'Dostlara: biz bir takımız', 'Bugün keyfim yerinde', 'Anneme teşekkür'],
    seir: ['Her gün yeni bir başlangıç', 'Anneye sevgi', 'Dostluk üzerine', 'Bahar ve Bakü'],
    assistent: ['Toplantıdayım, geri arayacağım', 'Direksiyondayım', 'Tatildeyim'],
  },
};
const OPTIONS = {
  genre: ['Pop', 'Muğam', 'Rep', 'Ballada', 'Meyxana', 'Uşaq'],
  mood: ['Şən', 'Romantik', 'Sakit', 'Enerjili'],
  style: ['Klassik', 'Müasir', 'Uşaq'],
  music: ['Fortepiano', 'Tar', 'Saz', 'Musiqisiz'],
  situation: [['is', 'İş'], ['aile', 'Ailə'], ['dostlar', 'Dostlar'], ['bayram', 'Bayram']] as [string, string][],
  tone: ['Rəsmi', 'Səmimi', 'Zarafatlı'],
};
const STAGES = ['Mesaj', 'Sözlər və səs', 'Dinlə və yüklə', 'Qoşulma'];
const LANGS: { id: Lang; label: string }[] = (['az', 'ru', 'tr'] as Lang[]).map((id) => ({ id, label: LANG_LABEL[id] }));
const STAGE_OF: Record<Step, number> = { describe: 0, number: 0, lyrics: 1, generating: 2, choose: 2, connect: 3, done: 3 };
const TIPS: Record<Step, string> = {
  describe: 'Sözlər zəng haqqında olmayacaq. Bu sənin zəng edənə mesajındır: sevgi, zarafat, motivasiya, təbrik. Nə qədər konkret olsa, o qədər şəxsi alınar.',
  number: 'Melodiya yalnız təsdiqlənmiş nömrəyə qoşula bilər. Bu, başqasının nömrəsinə melodiya qoyulmasının qarşısını alır.',
  lyrics: 'Adlar və tarixlər düz yazılıbmı, yoxla. Səs məhz bu mətni oxuyacaq.',
  generating: 'Bu səhifədən çıxa bilərsən. Qayıdanda qaldığın yerdən davam edəcəksən.',
  choose: 'Hər iki variantı dinlə. Bəyəndiyin hissəni telefona yüklə və ya gözləmə melodiyası et: zəng edən seçdiyin 30 saniyəni eşidəcək.',
  connect: 'Kod yalnız qoşulmanı təsdiqləyir. Pul yalnız uğurlu qoşulmadan sonra tutulur.',
  done: 'Bir dostundan zəng etməsini xahiş et və nəticəni yoxla. Melodiya «Mənim melodiyalarım» bölməsində qalır.',
};
const azn = (v: number) => `${v.toFixed(2).replace('.', ',')} AZN`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Fast dictionary check while typing, then the full check (dictionary + AI) once the user pauses. */
function useModeration(text: string, kind: 'description' | 'name' | 'lyrics', mode: Mode, active = true) {
  const [st, setSt] = useState<{ status: ModStatus; r?: Mod; text?: string }>({ status: 'idle' });
  useEffect(() => {
    if (!active) return;
    if (!text.trim()) { setSt({ status: 'idle' }); return; }
    let live = true;
    setSt((s) => ({ status: s.status === 'blocked' ? 'blocked' : 'checking', r: s.r, text: s.text }));
    const fast = setTimeout(async () => {
      const r = await api<Mod>('/ai/moderate', { body: { text } });
      if (live && r.ok && !r.data.ok) setSt({ status: 'blocked', r: r.data, text });
    }, 300);
    const full = setTimeout(async () => {
      const r = await api<Mod>('/ai/moderate', { body: { text, full: true, kind, mode } });
      if (!live) return;
      if (!r.ok) { setSt({ status: 'ok', text }); return; } // the server checks again on submit
      setSt({ status: !r.data.ok ? 'blocked' : r.data.risk === 'medium' ? 'warn' : 'ok', r: r.data, text });
    }, 900);
    return () => { live = false; clearTimeout(fast); clearTimeout(full); };
  }, [text, kind, mode, active]);
  return st;
}

/** Product name with the "AI" part on brand green (dark purple text on green keeps contrast). */
function Brand() {
  return <>ZəngimCELL <span className="mz-ai-mark">AI</span></>;
}

function Highlighted({ text, hits }: { text: string; hits: Hit[] }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  hits.forEach((h, i) => { if (h.start < at) return; parts.push(text.slice(at, h.start)); parts.push(<mark key={i}>{text.slice(h.start, h.end)}</mark>); at = h.end; });
  parts.push(text.slice(at));
  return <>{parts}</>;
}

function Pills({ label, value, options, onChange }: { label: string; value: string; options: (string | [string, string])[]; onChange: (v: string) => void }) {
  return (
    <div className="mz-field" role="group" aria-label={label}>
      <span className="mz-label">{label} <span className="mz-optional">· istəyə görə</span></span>
      <div className="mz-chips">
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <button type="button" key={v} className="mz-chipbtn" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>;
        })}
      </div>
    </div>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void }) {
  return (
    <div className="mz-seg" role="tablist" aria-label={label} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} disabled={o.disabled} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

function Wave({ seed, from, len, total }: { seed: string; from: number; len: number; total: number }) {
  const bars = useMemo(() => {
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({ length: 48 }, (_, i) => 18 + ((Math.sin(i * 0.55 + h) * 0.6 + Math.sin(i * 1.7 + h / 7) * 0.4) * 0.5 + 0.5) * 82);
  }, [seed]);
  return (
    <div className="mz-wave" aria-hidden="true">
      {bars.map((b, i) => { const t = (i / bars.length) * total; return <i key={i} className={t >= from && t < from + len ? 'in' : ''} style={{ height: `${b}%` }} />; })}
      <span className="mz-wave__window" style={{ left: `${(from / total) * 100}%`, width: `${(Math.min(len, total) / total) * 100}%` }} />
    </div>
  );
}

/** Moderation status line and block, shared by the description and the lyrics. */
function ModBox({ st, text, onClean, okText, debug }: { st: { status: ModStatus; r?: Mod; text?: string }; text: string; onClean: (v: string) => void; okText: string; debug?: boolean }) {
  const via = debug && st.r?.checked ? <span className="mz-small"> · test: {st.r.checked.includes('l2') ? 'lüğət + AI' : 'yalnız lüğət'}{st.r.risk ? `, risk ${st.r.risk}` : ''}</span> : null;
  if (st.status === 'blocked' && st.r) {
    return (
      <div className="mz-modbox" role="alert" id="mod-box">
        <strong>Bunu qəbul edə bilmirik</strong>
        {st.r.tags && st.r.tags.length > 0 && <div className="mz-modbox__tags">{st.r.tags.map((t) => <span key={t}>{t}</span>)}</div>}
        {st.r.reason && <span>{st.r.reason}</span>}
        {st.r.hits.length > 0 && st.text === text && <span className="mz-modbox__text"><Highlighted text={text} hits={st.r.hits} /></span>}
        <span className="mz-modbox__help">Mətni dəyiş, düymə yenidən aktiv olacaq.{via}</span>
        {st.r.hits.length > 0 && st.r.cleaned !== undefined && st.text === text && (
          <div><button type="button" className="mz-btn mz-btn--primary mz-btn--sm mz-btn--round" onClick={() => onClean(st.r!.cleaned!)}>Problemli hissələri sil</button></div>
        )}
      </div>
    );
  }
  if (st.status === 'warn' && st.r) {
    return (
      <div className="mz-modwarn" role="status">
        <Icon name="info" size={18} />
        <span><strong>Əlavə yoxlama lazım ola bilər.</strong> {st.r.reason} Davam edə bilərsən, amma qoşulmadan əvvəl moderator baxacaq.</span>
      </div>
    );
  }
  if (st.status === 'checking') return <div className="mz-modstate" aria-live="polite"><span className="mz-spinner" aria-hidden="true" />Yoxlanılır…</div>;
  if (st.status === 'ok') return <div className="mz-modstate is-ok" aria-live="polite"><Icon name="check" size={16} />{okText}{via}</div>;
  return null;
}

export function AiWizard({ initialPhone, initialSubscribed, initialFree, initialPriceAzn, testMode = false }: { initialPhone: string | null; initialSubscribed: boolean; initialFree: boolean; initialPriceAzn: number; testMode?: boolean }) {
  const [phone, setPhone] = useState<string | null>(initialPhone);
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [free, setFree] = useState(initialFree);
  const [priceAzn, setPriceAzn] = useState(initialPriceAzn);
  const [phoneInput, setPhoneInput] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [creationStatus, setCreationStatus] = useState<string>();
  const audio = useAudio();
  const [step, setStep] = useState<Step>('describe');
  const [mode, setMode] = useState<Mode>('musiqi');
  const [inputs, setInputs] = useState<Record<string, string>>(DEFAULT_INPUTS);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [resumed, setResumed] = useState(false);
  const [restored, setRestored] = useState(false);
  const [saving, setSaving] = useState<string>();
  const [menu, setMenu] = useState<string>();
  const [confirmDel, setConfirmDel] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const router = useRouter();
  const [creation, setCreation] = useState<Creation>();
  const [lyrics, setLyrics] = useState('');
  const [voice, setVoice] = useState<Voice>('ai_female');
  const [attempt, setAttempt] = useState(0);
  const [variant, setVariant] = useState<string>();
  const [fragment, setFragment] = useState<Record<string, number>>({});
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [smsLater, setSmsLater] = useState(false);
  const [serverMod, setServerMod] = useState<{ field: 'description' | 'lyrics'; r: Mod; text: string }>();
  const idem = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()));
  const topRef = useRef<HTMLDivElement>(null);

  const set = (k: string, v: string) => setInputs((s) => ({ ...s, [k]: v }));
  const descMod = useModeration(inputs.description, 'description', mode, step === 'describe');
  const nameMod = useModeration(inputs.name, 'name', mode, step === 'describe');
  const lyricsMod = useModeration(lyrics, 'lyrics', mode, step === 'lyrics');

  // A block from the server (on submit) wins until the text changes.
  const descShown = serverMod?.field === 'description' && serverMod.text === inputs.description ? { status: 'blocked' as const, r: serverMod.r, text: serverMod.text } : descMod;
  const lyricsShown = serverMod?.field === 'lyrics' && serverMod.text === lyrics ? { status: 'blocked' as const, r: serverMod.r, text: serverMod.text } : lyricsMod;
  const descBlocked = descShown.status === 'blocked' || nameMod.status === 'blocked';
  const lyricsBlocked = lyricsShown.status === 'blocked';

  useEffect(() => { if (restored) topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); setError(undefined); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // Come back to where the user left off (any step), even after closing the browser.
  useEffect(() => {
    let d: Draft | null = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null'); } catch { /* ignore */ }
    if (!d || d.v !== 1) { setRestored(true); return; }
    setMode(d.mode); setInputs({ ...DEFAULT_INPUTS, ...d.inputs }); setLyrics(d.lyrics); setVoice(d.voice); setAttempt(d.attempt); setFragment(d.fragment ?? {});
    if (!d.creationId || !initialPhone) { setRestored(true); if (d.inputs.description || d.inputs.name) setResumed(true); return; }
    void openCreation(d.creationId, d).finally(() => setRestored(true));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!restored) return;
    const d: Draft = { v: 1, step, mode, inputs, creationId: creation?.id, lyrics, voice, attempt, variant, fragment };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }, [restored, step, mode, inputs, creation?.id, lyrics, voice, attempt, variant, fragment]);

  useEffect(() => { if (phone) void loadSaved(); }, [phone, step]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadSaved() {
    const r = await api<{ creations: Saved[] }>('/ai/creations');
    if (r.ok) setSaved(r.data.creations);
  }

  /** Opens a saved creation at the step its status allows. */
  async function openCreation(id: string, d?: Draft) {
    audio.stop();
    const r = await api<{ creation: Creation }>(`/ai/creations/${id}`);
    if (!r.ok) {
      if (d) { setStep('describe'); setResumed(!!(d.inputs.description || d.inputs.name)); }
      else setError('Bu melodiya artıq mövcud deyil.');
      return;
    }
    const c = r.data.creation;
    setCreation(c); setMode(c.mode); setVoice(c.voice); setCreationStatus(undefined); setResumed(true);
    if (c.inputs) setInputs({ ...DEFAULT_INPUTS, ...c.inputs });
    if (!d || c.status !== 'lyrics') setLyrics(c.lyrics);
    const v = d?.variant && c.variants.some((x) => x.id === d.variant) ? d.variant : c.variants[0]?.id;
    setVariant(v);
    const next: Step = c.status === 'lyrics' ? 'lyrics' : c.status === 'generating' ? 'generating' : c.status === 'ready' ? 'choose' : c.status === 'connected' ? 'done' : 'lyrics';
    if (c.status === 'failed') setCreationStatus('failed');
    setStep(d?.step === 'connect' && next === 'choose' ? 'choose' : next);
  }

  /** Back to the first screen with a clean form. Nothing is lost: earlier creations stay in the list. */
  function restart() {
    audio.stop();
    setCreation(undefined); setLyrics(''); setVariant(undefined); setFragment({}); setAttempt(0); setCreationStatus(undefined);
    setInputs(DEFAULT_INPUTS); setMode('musiqi'); setVoice('ai_female'); setServerMod(undefined); setResumed(false); setCode(''); setDevCode(undefined); setSmsLater(false);
    idem.current = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random());
    setStep('describe');
    setNotice(undefined);
  }

  /** Edit a finished melody: a new version with the same words opens at the lyrics step. */
  async function editCreation(id: string) {
    setMenu(undefined); setBusy(true); setError(undefined);
    const r = await api<{ creation: Creation }>(`/ai/creations/${id}/edit`, { method: 'POST' });
    setBusy(false);
    if (!r.ok) return setError(errText((r.data as { error?: string }).error));
    const src = saved.find((x) => x.id === id);
    await openCreation(r.data.creation.id);
    if (src && src.status !== 'lyrics') setNotice(`«${src.title}» üçün yeni versiya. Sözləri, səsi və ya təsviri dəyiş, sonra yenidən yarat. Köhnə versiya siyahıda qalır${src.status === 'connected' ? ' və yenisini qoşana qədər işləyir' : ''}.`);
    void loadSaved();
  }

  async function deleteCreation(id: string) {
    setBusy(true); setError(undefined);
    const r = await api<{ removedFromRingback: boolean }>(`/ai/creations/${id}`, { method: 'DELETE' });
    setBusy(false); setConfirmDel(undefined); setMenu(undefined);
    if (!r.ok) return setError(errText((r.data as { error?: string }).error));
    const title = saved.find((x) => x.id === id)?.title ?? 'Melodiya';
    if (creation?.id === id) restart();
    setNotice(r.data.removedFromRingback ? `«${title}» silindi və gözləmə siqnalından çıxarıldı. Zəng edənlər standart siqnalı eşidəcək.` : `«${title}» silindi.`);
    void loadSaved();
  }

  async function download(kind: 'fragment' | 'full', variantId = variant, start = from, meta?: { mode: Mode; title: string }) {
    if (!variantId) return;
    const t = meta?.title ?? title;
    const src = `${BASE}/api/audio/${variantId}`;
    setSaving(kind + variantId); setError(undefined);
    try {
      if (kind === 'full') { window.location.href = `${src}?download=1`; return; }
      const isAssist = (meta?.mode ?? mode) === 'assistent';
      saveBlob(await cutFragment(src, isAssist ? 0 : start, isAssist ? ASSISTENT_SECONDS : FRAGMENT_SECONDS), fileName(t, isAssist ? '' : '30s', 'wav'));
    } catch {
      setError('Faylı hazırlamaq alınmadı. «Tam versiya» ilə yükləməyə cəhd et.');
    } finally { setTimeout(() => setSaving(undefined), 600); }
  }

  // Poll generation status.
  useEffect(() => {
    if (step !== 'generating' || !creation) return;
    const t = setInterval(async () => {
      const r = await api<{ creation: Creation }>(`/ai/creations/${creation.id}`);
      if (!r.ok) return;
      setCreation(r.data.creation);
      if (r.data.creation.status === 'ready') { setStep('choose'); setVariant(r.data.creation.variants[0]?.id); }
      if (r.data.creation.status === 'failed') { setCreationStatus('failed'); setStep('lyrics'); setError('Melodiyanı hazırlamaq alınmadı. Bir az sonra yenidən cəhd et, bu pulsuzdur.'); }
    }, 1000);
    return () => clearInterval(t);
  }, [step, creation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function requestLoginCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setError(undefined);
    const r = await api('/auth/otp', { body: { phone: phoneInput } });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setDevCode(r.data.devCode); setCodeSent(true); setCode('');
  }

  async function verifyLogin(c = code) {
    if (busy || c.length < 4) return;
    setBusy(true); setError(undefined);
    const r = await api('/auth/verify', { body: { phone: phoneInput, code: c } });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setPhone(r.data.phone); setSubscribed(r.data.subscribed); setFree(r.data.free); setPriceAzn(r.data.priceAzn);
    setDevCode(undefined); setCodeSent(false);
    router.refresh(); // shows the number (and its log-out menu) in the header
    await loadSaved();
    await writeLyrics(true);
  }

  async function writeLyrics(verified = false) {
    // The number is verified on the first "Sözləri yarat" (spec 06, step 2); browsing needs no login.
    if (!phone && !verified) { setStep('number'); return; }
    setBusy(true); setError(undefined);
    const r = await api('/ai/creations', { body: { mode, inputs, voice } });
    setBusy(false);
    if (!r.ok) {
      if (r.status === 401) { setPhone(null); setStep('number'); return; }
      setStep('describe');
      if (r.data.error === 'moderation') {
        if (r.data.field === 'name') return setError(`Ad: ${r.data.moderation.reason}`);
        return setServerMod({ field: 'description', r: r.data.moderation, text: inputs.description });
      }
      return setError(errText(r.data.error));
    }
    setCreation(r.data.creation); setLyrics(r.data.creation.lyrics); setCreationStatus(undefined); setStep('lyrics');
  }

  async function regenerate() {
    if (!creation) return;
    setBusy(true);
    const r = await api(`/ai/creations/${creation.id}/lyrics`, { method: 'PUT', body: { regenerate: true, attempt: attempt + 1 } });
    setBusy(false);
    if (r.ok) { setAttempt((a) => a + 1); setLyrics(r.data.creation.lyrics); setCreation(r.data.creation); }
    else setError(errText(r.data.error));
  }

  async function generate() {
    if (!creation) return;
    setBusy(true); setError(undefined);
    const s = await api(`/ai/creations/${creation.id}/lyrics`, { method: 'PUT', body: { lyrics, voice } });
    if (!s.ok) {
      setBusy(false);
      if (s.data.moderation) return setServerMod({ field: 'lyrics', r: s.data.moderation, text: lyrics });
      return setError(errText(s.data.error));
    }
    const g = await api(`/ai/creations/${creation.id}/generate`, { method: 'POST' });
    setBusy(false);
    if (!g.ok) {
      if (g.data.moderation) return setServerMod({ field: 'lyrics', r: g.data.moderation, text: lyrics });
      return setError(errText(g.data.error));
    }
    setCreation(g.data.creation); setStep('generating');
  }

  async function startConnect() {
    if (!creation) return;
    audio.stop();
    setBusy(true); setError(undefined);
    const r = await api(`/ai/creations/${creation.id}/connect-otp`, { method: 'POST' });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setDevCode(r.data.devCode); setCode(''); setStep('connect');
  }

  async function connect(c = code) {
    if (!creation || busy || c.length < 4) return;
    setBusy(true); setError(undefined);
    const r = await api(`/ai/creations/${creation.id}/connect`, { body: { code: c, variantId: variant, fragmentStart: fragment[variant!] ?? 0, idempotencyKey: idem.current } });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setStep('done');
  }

  async function approveForTest() {
    if (!creation) return;
    const r = await api(`/ai/creations/${creation.id}/review`, { method: 'POST' });
    if (r.ok) setCreation(r.data.creation);
  }

  const stage = STAGE_OF[step];
  const modeInfo = MODES.find((m) => m.id === mode)!;
  const priceLabel = free ? 'Pulsuz' : azn(priceAzn);
  const priceHint = free ? 'Ayda 1 melodiya pulsuz · sonra 1,80 AZN' : 'Bu ayın pulsuz melodiyası istifadə olunub · 1,80 AZN';
  const canDescribe = mode === 'assistent' || inputs.description.trim().length >= 3;
  const total = mode === 'assistent' ? ASSISTENT_SECONDS : VARIANT_SECONDS;
  const fragLen = mode === 'assistent' ? total : FRAGMENT_SECONDS;
  const from = variant ? fragment[variant] ?? 0 : 0;
  const variantNo = creation ? creation.variants.findIndex((v) => v.id === variant) + 1 : 0;
  const title = titleOf(mode, inputs);
  const lang = (inputs.lang as Lang) || 'az';
  const reviewPending = creation?.review === 'pending';
  const lyricsTitle = mode === 'musiqi' ? 'Mahnının sözləri' : mode === 'seir' ? 'Şeirin sözləri' : 'Salamlamanın mətni';
  const head: Record<Step, { title: React.ReactNode; back?: () => void; count?: boolean }> = {
    describe: { title: <Brand />, count: true },
    number: { title: 'Nömrəni təsdiqlə', back: () => (codeSent ? setCodeSent(false) : setStep('describe')) },
    lyrics: { title: lyricsTitle, back: () => setStep('describe'), count: true },
    generating: { title: 'Hazırlanır', count: true },
    choose: { title: 'Hazırdır!', count: true },
    connect: { title: 'Gözləmə siqnalına qoşaq?', back: () => setStep('choose') },
    done: { title: 'Qoşuldu' },
  };
  const h = head[step];

  // Main action bar: sticky at the bottom on phones, under the card on desktop.
  let bar: { label: string; act: () => void; ok: boolean; sec?: string; secAct?: () => void; hint?: string } | null = null;
  if (step === 'describe') bar = { label: busy ? 'Yazılır…' : 'Sözləri yarat', act: () => writeLyrics(), ok: !busy && !descBlocked && canDescribe, hint: !canDescribe ? 'Bir cümlə yaz və ya ideyalardan birini seç' : priceHint };
  if (step === 'number' && !codeSent) bar = { label: 'SMS kodu göndər', act: () => requestLoginCode(), ok: !busy && phoneInput.replace(/\D/g, '').length >= 9, sec: 'Geri', secAct: () => setStep('describe') };
  if (step === 'number' && codeSent) bar = { label: busy ? 'Yoxlanılır…' : 'Təsdiqlə', act: () => verifyLogin(), ok: !busy && code.length === 4 };
  if (step === 'lyrics') bar = { label: busy ? 'Göndərilir…' : creationStatus === 'failed' ? 'Yenidən cəhd et' : 'Melodiyanı yarat', act: generate, ok: !busy && !lyricsBlocked && lyrics.trim().length >= 5, sec: busy ? 'Yazılır…' : 'Yenidən yaz', secAct: regenerate };
  if (step === 'choose') bar = { label: `Gözləmə melodiyası et · ${priceLabel}`, act: startConnect, ok: !!variant && !busy && !reviewPending, hint: reviewPending ? 'Moderator təsdiqindən sonra' : free ? 'Bu ayın pulsuz melodiyası' : undefined };
  if (step === 'connect') bar = { label: busy ? 'Qoşulur…' : 'Qoşulmanı təsdiqlə', act: () => connect(), ok: !busy && code.length === 4 };
  if (step === 'done') bar = { label: 'Yenisini yarat', act: restart, ok: true };

  return (
    <div className="mz-ai" data-step={step} ref={topRef}>
      <section className="mz-hero2">
        <svg className="mz-hero2__rings" aria-hidden="true" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice"><g fill="none" transform="rotate(-8 800 130)"><ellipse cx="860" cy="150" rx="520" ry="120" stroke="#7C6EB0" strokeWidth="2" /><ellipse cx="880" cy="160" rx="430" ry="90" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth="1.5" strokeDasharray="380 120 60 220 520 160" /></g></svg>
        <div className="mz-hero2__copy">
          <span className="mz-new">YENİ</span>
          <h1 className="mz-hero2__title"><Brand /></h1>
          <p className="mz-hero2__lead">Zəng edənlər siqnal əvəzinə sənin mesajını eşitsin: mahnı, şeir və ya salamlama. Azərbaycanca, rusca və ya türkcə.</p>
        </div>
        <div className="mz-hero2__side">
          <div className="mz-hero2__chips"><span className="is-on">Ayda 1 melodiya pulsuz</span><span>Hər növbəti — 1,80 AZN</span></div>
          <span className="mz-hero2__note">Yarat, telefona yüklə, gözləmə melodiyası et · istənilən vaxt qayıdıb yenidən başlaya bilərsən</span>
        </div>
      </section>

      <header className="mz-stephead">
        {h.back ? <button type="button" className="mz-stephead__back" aria-label="Geri" onClick={h.back}><Icon name="back" size={22} /></button> : <span className="mz-stephead__pad" />}
        <span className="mz-stephead__title">{h.title}</span>
        {h.count && <span className="mz-stephead__count">{stage + 1} / 4</span>}
      </header>

      <ol className="mz-stepper" aria-label={`Addım ${stage + 1} / 4: ${STAGES[stage]}`}>
        {STAGES.map((s, i) => (
          <li key={s} data-state={i < stage || step === 'done' ? 'done' : i === stage ? 'current' : undefined} aria-current={i === stage ? 'step' : undefined}>
            <span className="mz-stepper__bar" />
            <span className="mz-stepper__label"><span className="mz-stepper__dot">{i < stage || step === 'done' ? '✓' : i + 1}</span>{s}</span>
          </li>
        ))}
      </ol>

      {(resumed || step !== 'describe' || saved.length > 0) && (
        <div className="mz-flowtools">
          {resumed && step !== 'done' ? <span className="mz-flowtools__note"><Icon name="check" size={16} />Qaldığın yerdən davam edirsən</span> : <span />}
          <div className="mz-flowtools__acts">
            {saved.length > 0 && <a className="mz-link" href="#my-melodies">Mənim melodiyalarım ({saved.length})</a>}
            {(step !== 'describe' || inputs.description || inputs.name) && (
              <button type="button" className="mz-btn mz-btn--outline mz-btn--sm mz-btn--round" onClick={restart} disabled={busy}>
                <Icon name="refresh" size={16} />Yenidən başla
              </button>
            )}
          </div>
        </div>
      )}

      {notice && (
        <div className="mz-note mz-notice" role="status">
          <Icon name="info" size={20} /><span>{notice}</span>
          <button type="button" className="mz-notice__close" aria-label="Bağla" onClick={() => setNotice(undefined)}><Icon name="close" size={18} /></button>
        </div>
      )}

      <div className="mz-wizard">
        <section className="mz-stepcard" aria-live="polite">
          {step === 'describe' && (
            <>
              <div className="mz-modes" role="radiogroup" aria-label="Nə yaradaq?">
                {MODES.map((m) => (
                  <button key={m.id} type="button" role="radio" className="mz-mode" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>
                    <span className="mz-mode__glyph" aria-hidden="true">{m.glyph}</span>
                    <span className="mz-mode__text"><strong>{m.title}</strong><span>{m.text}</span></span>
                  </button>
                ))}
              </div>
              <div className="mz-mobile-seg">
                <Segmented label="Rejim" value={mode} options={MODES.map((m) => ({ id: m.id, label: m.title }))} onChange={setMode} />
              </div>

              <div className="mz-field">
                <span className="mz-label">{mode === 'assistent' ? 'Salamlamanın dili' : 'Sözlərin dili'}</span>
                <Segmented label="Dil" value={lang} onChange={(v) => set('lang', v)} options={LANGS} />
                {lang !== 'az' && <span className="mz-small">Təsviri istənilən dildə yaza bilərsən, sözlər {lang === 'ru' ? 'rus' : 'türk'} dilində yazılacaq.</span>}
              </div>

              {mode === 'assistent' && <Pills label="Kim zəng edir?" value={inputs.situation} options={OPTIONS.situation} onChange={(v) => set('situation', v)} />}

              <div className="mz-field">
                <label className="mz-composer__title" htmlFor="desc">{mode === 'assistent' ? 'Nə demək istəyirsən?' : 'Zəng edənə hansı mesajı çatdırmaq istəyirsən?'}</label>
                <textarea id="desc" className={`mz-textarea mz-composer${descShown.status === 'blocked' ? ' is-error' : ''}`} rows={3} maxLength={DESC_MAX} value={inputs.description}
                  placeholder={mode === 'musiqi' ? 'Məsələn: həyat gözəldir, hər gün gülümsə' : mode === 'seir' ? 'Məsələn: dostluq hər şeydən dəyərlidir' : 'Məsələn: iclasdayam, bir saata geri zəng edəcəm'}
                  onChange={(e) => set('description', e.target.value)} aria-invalid={descShown.status === 'blocked'} aria-describedby="desc-help mod-box" />
                <div id="desc-help" className="mz-composer__help"><span>{mode === 'assistent' ? 'Qısa və aydın' : 'Zəng haqqında olmaq məcburi deyil: sevgi, zarafat, motivasiya'}</span><span>{inputs.description.length} / {DESC_MAX}</span></div>
              </div>

              <ModBox st={descShown} text={inputs.description} onClean={(v) => set('description', v)} okText="Təsvir qaydalara uyğundur" debug={testMode} />
              {nameMod.status === 'blocked' && nameMod.r && (
                <div className="mz-modbox" role="alert"><strong>Bu adı qəbul edə bilmirik</strong><span>{nameMod.r.reason}</span></div>
              )}

              <div className="mz-field">
                <span className="mz-caption">Mesaj ideyaları: kliklə, doldurulsun</span>
                <div className="mz-chips">
                  {IDEAS[lang][mode].map((i) => <button type="button" key={i} className="mz-chipbtn" onClick={() => set('description', i)}>{i}</button>)}
                </div>
              </div>

              <div className="mz-optgrid">
                <div className="mz-field">
                  <label className="mz-label" htmlFor="name">{mode === 'assistent' ? 'Adın (salamlamada səslənəcək)' : 'Kimə ünvanlanır? Ad'} <span className="mz-optional">· istəyə görə</span></label>
                  <input id="name" className={`mz-input${nameMod.status === 'blocked' ? ' is-error' : ''}`} maxLength={40} value={inputs.name} onChange={(e) => set('name', e.target.value)} placeholder="Məsələn: Elvin" />
                </div>
                {mode === 'musiqi' && <><Pills label="Janr" value={inputs.genre} options={OPTIONS.genre} onChange={(v) => set('genre', v)} /><Pills label="Əhval" value={inputs.mood} options={OPTIONS.mood} onChange={(v) => set('mood', v)} /></>}
                {mode === 'seir' && <><Pills label="Üslub" value={inputs.style} options={OPTIONS.style} onChange={(v) => set('style', v)} /><Pills label="Fon musiqisi" value={inputs.music} options={OPTIONS.music} onChange={(v) => set('music', v)} /></>}
                {mode === 'assistent' && <Pills label="Ton" value={inputs.tone} options={OPTIONS.tone} onChange={(v) => set('tone', v)} />}
              </div>
            </>
          )}

          {step === 'number' && (
            <>
              <h2 className="mz-h2 mz-h2--lg">Melodiya hansı nömrə üçündür?</h2>
              <p className="mz-text">Yaratdığın melodiya yalnız bu nömrənin gözləmə siqnalına qoşulacaq. Sonra nömrəni dəyişmək olmaz.</p>
              {!codeSent ? (
                <form className="mz-field" onSubmit={requestLoginCode} noValidate>
                  <label className="mz-label" htmlFor="phone">Azercell nömrən</label>
                  <div className="mz-phone">
                    <span className="mz-phone__cc">+994</span>
                    <input id="phone" className={`mz-input${error ? ' is-error' : ''}`} inputMode="tel" autoComplete="tel-national" placeholder="50 123 45 67" value={phoneInput}
                      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').replace(/^994/, '').replace(/^0/, '').slice(0, 9); setPhoneInput([d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ')); }} />
                  </div>
                  <span className="mz-small">Yalnız 050, 051, 010. Kod hər zaman tələb olunur.</span>
                </form>
              ) : (
                <>
                  <span className="mz-sent"><Icon name="check" size={16} />SMS kodu göndərildi: +994 {phoneInput}</span>
                  <OtpInput label="SMS kodu" onComplete={verifyLogin} onChange={setCode} disabled={busy} invalid={!!error} />
                  {devCode && <p className="mz-devnote">Test rejimi: SMS göndərilmir, kod <strong>{devCode}</strong></p>}
                  <div className="mz-linkrow">
                    <button type="button" className="mz-link" onClick={() => requestLoginCode()} disabled={busy}>Kodu yenidən göndər</button>
                    <button type="button" className="mz-link" onClick={() => { setCodeSent(false); setError(undefined); }}>Nömrəni dəyiş</button>
                  </div>
                </>
              )}
            </>
          )}

          {step === 'lyrics' && creation && (
            <>
              <ModBox st={lyricsShown} text={lyrics} onClean={setLyrics} okText="Sözlər moderasiyadan keçdi" debug={testMode} />
              <div className="mz-field">
                <label className="mz-label" htmlFor="lyrics">Sözləri oxu və istəsən düzəlt · {LANG_LABEL[lang]}</label>
                <button type="button" className="mz-link mz-lyrics-back" onClick={() => setStep('describe')}>Təsviri, dili və ya janrı dəyiş</button>
                <textarea id="lyrics" className={`mz-textarea mz-lyricsbox${lyricsBlocked ? ' is-error' : ''}`} value={lyrics} maxLength={1500} onChange={(e) => setLyrics(e.target.value)} />
                <span className="mz-small">İstənilən sözü dəyişə bilərsən, hər düzəliş yenidən yoxlanılır. Bəyənmədin? «Yenidən yaz» başqa variant yazacaq.{testMode && creation.lyricsSource && <> · test: {creation.lyricsSource === 'ai' ? 'AI yazıb' : 'şablon'}</>}</span>
              </div>
              <div className="mz-field">
                <span className="mz-label">{mode === 'assistent' ? 'Kim desin?' : 'Kim oxusun?'}</span>
                <Segmented label="Səs" value={voice} onChange={setVoice} options={[{ id: 'ai_female', label: 'Qadın səsi' }, { id: 'ai_male', label: 'Kişi səsi' }]} />
                <span className="mz-small">Öz səsinlə yazmaq tezliklə əlavə olunacaq.</span>
              </div>
            </>
          )}

          {step === 'generating' && creation && (
            <>
              <div className="mz-genbox" aria-live="polite">
                <div className="mz-eq" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 90}ms` }} />)}</div>
                <strong>{creation.stage ?? 'Hazırlanır'}…</strong>
                <div className="mz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(creation.progress * 100)}>
                  <span style={{ width: `${Math.round(creation.progress * 100)}%` }} />
                </div>
                <span className="mz-small">Adətən ~2 dəqiqə çəkir.</span>
              </div>
              <pre className="mz-lyrics">{lyrics}</pre>
              {smsLater
                ? <div className="mz-note"><Icon name="check" size={20} /><span>Hazır olanda {phone} nömrəsinə SMS göndərəcəyik. Səhifəni bağlaya bilərsən: qayıdanda melodiya burada olacaq. (Test versiyasında SMS getmir.)</span></div>
                : <button type="button" className="mz-btn mz-btn--outline mz-btn--block" onClick={() => setSmsLater(true)}>Gözləmirəm, hazır olanda SMS göndər</button>}
            </>
          )}

          {step === 'choose' && creation && variant && (
            <>
              {creation.variants.length > 1 && (
                <Segmented label="Variantlar" value={variant} onChange={(v) => { audio.stop(); setVariant(v); }} options={creation.variants.map((v, i) => ({ id: v.id, label: `Variant ${i + 1}` }))} />
              )}
              <div className="mz-player">
                <svg aria-hidden="true" viewBox="0 0 360 180" preserveAspectRatio="none" className="mz-player__rings"><g fill="none" stroke="#FFFFFF"><ellipse cx="250" cy="130" rx="190" ry="56" strokeOpacity=".45" strokeWidth="1.5" transform="rotate(-12 250 130)" /><ellipse cx="250" cy="136" rx="140" ry="38" strokeOpacity=".7" strokeWidth="6" strokeDasharray="90 700" transform="rotate(-12 250 130)" /></g></svg>
                <span className="mz-player__meta">{voice === 'ai_male' ? 'KİŞİ SƏSİ' : 'QADIN SƏSİ'} · {(mode === 'musiqi' ? inputs.genre : mode === 'seir' ? 'ŞEİR' : 'SALAMLAMA').toLocaleUpperCase('az')} · {mmss(total)}</span>
                <span className="mz-player__title">{title}</span>
                <button type="button" className="mz-player__play" onClick={() => audio.toggle(variant)} aria-label={audio.playingId === variant ? 'Pauza' : `Variant ${variantNo}: tam dinlə`}>
                  <Icon name={audio.playingId === variant ? 'pause' : 'play'} size={22} />
                </button>
              </div>
              {reviewPending ? (
                <div className="mz-modwarn" role="status">
                  <Icon name="info" size={18} />
                  <span><strong>Mətn moderator yoxlamasındadır.</strong> {creation.reviewReason} Təsdiqdən sonra qoşula biləcəksən, SMS ilə xəbər verəcəyik.
                    {testMode && <> <button type="button" className="mz-link" onClick={approveForTest}>Test rejimi: təsdiqlə</button></>}</span>
                </div>
              ) : (
                <div className="mz-modstate is-ok mz-modstate--box"><Icon name="check" size={16} />Sözlər moderasiyadan keçdi</div>
              )}
              <div className="mz-trim">
                <div className="mz-trim__head">
                  <span>{mode === 'assistent' ? 'Zəngdə tam səslənəcək' : 'Zəngdə səslənəcək hissə'}</span>
                  <strong>{mmss(mode === 'assistent' ? 0 : from)} – {mmss(mode === 'assistent' ? total : from + fragLen)}</strong>
                </div>
                <Wave seed={variant} from={mode === 'assistent' ? 0 : from} len={fragLen} total={total} />
                {mode !== 'assistent' && (
                  <div className="mz-trim__ctrl">
                    <button type="button" className="mz-iconbtn mz-iconbtn--light" aria-label="5 saniyə geri" onClick={() => setFragment((f) => ({ ...f, [variant]: Math.max(0, from - 5) }))}>‹</button>
                    <input type="range" className="mz-range" min={0} max={Math.max(0, total - fragLen)} step={1} value={from}
                      onChange={(e) => setFragment((f) => ({ ...f, [variant]: Number(e.target.value) }))} aria-label="Hissənin başlanğıcı" />
                    <button type="button" className="mz-iconbtn mz-iconbtn--light" aria-label="5 saniyə irəli" onClick={() => setFragment((f) => ({ ...f, [variant]: Math.min(total - fragLen, from + 5) }))}>›</button>
                  </div>
                )}
                <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" onClick={() => audio.play(variant, mode === 'assistent' ? 0 : from, mode === 'assistent' ? undefined : from + fragLen)}>
                  <Icon name="phone" size={18} />Zəngdə necə səslənir
                </button>
              </div>

              <div className="mz-download">
                <div className="mz-download__head"><Icon name="download" size={20} /><strong>Telefona yüklə</strong></div>
                <div className="mz-download__btns">
                  <button type="button" className="mz-btn mz-btn--primary mz-btn--sm" onClick={() => download('fragment')} disabled={!!saving || reviewPending}>
                    {saving === 'fragment' + variant ? 'Hazırlanır…' : mode === 'assistent' ? 'Salamlama · WAV' : `Zəng hissəsi · ${mmss(from)}–${mmss(from + fragLen)} · WAV`}
                  </button>
                  {mode !== 'assistent' && <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" onClick={() => download('full')} disabled={!!saving || reviewPending}>Tam versiya</button>}
                </div>
                <span className="mz-small">{reviewPending ? 'Yükləmək moderator təsdiqindən sonra mümkün olacaq.' : 'Android: Parametrlər → Səs → Zəng melodiyası. iPhone: fayl «Fayllar»da saxlanır.'}</span>
              </div>
            </>
          )}

          {step === 'connect' && creation && (
            <>
              <div className="mz-sumcard">
                <div><span>Melodiya</span><b>{title} · V{variantNo}</b></div>
                {mode !== 'assistent' && <div><span>Hissə</span><b>{mmss(from)} – {mmss(from + fragLen)}</b></div>}
                <div><span>Nömrə</span><b className="is-lock"><Icon name="lock" size={14} />{phone}</b></div>
                <small>Melodiya bu nömrə ilə yaradılıb və yalnız ona qoşula bilər</small>
                <div><span>Qiymət</span><b>{free ? 'Pulsuz · bu ayın melodiyası' : `${azn(priceAzn)} · balansdan`}</b></div>
              </div>
              {!subscribed && <div className="mz-note"><Icon name="info" size={20} /><span>ZəngimCELL abunəçisi deyilsən. Zəng edənlərin melodiyanı eşitməsi üçün ZəngimCELL-ə qoşulmaq lazımdır.</span></div>}
              <span className="mz-text">Təsdiq kodu <b>{phone}</b> nömrəsinə göndərildi</span>
              <OtpInput label="Qoşulma kodu" onComplete={connect} onChange={setCode} disabled={busy} invalid={!!error} />
              {devCode && <p className="mz-devnote">Test rejimi: SMS göndərilmir, kod <strong>{devCode}</strong></p>}
              <div className="mz-linkrow"><button type="button" className="mz-link" onClick={startConnect} disabled={busy}>Kodu yenidən göndər</button></div>
            </>
          )}

          {step === 'done' && (
            <div className="mz-done">
              <div className="mz-done__mark"><Icon name="check" size={36} /></div>
              <h2 className="mz-done__title">Hazırdır!</h2>
              <p className="mz-text"><b>{phone}</b> nömrəsinə zəng edənlər siqnal əvəzinə «{title}» eşidəcək.</p>
              <div className="mz-note"><Icon name="info" size={20} /><span><strong>Yalnız şəxsi istifadə üçün.</strong> Yoxlamaq üçün dostundan sənə zəng etməsini xahiş et. (Test versiyası: melodiya hələ real gözləmə siqnalına qoşulmur.)</span></div>
              <button type="button" className="mz-btn mz-btn--outline" onClick={() => audio.toggle(variant!, mode === 'assistent' ? 0 : from, mode === 'assistent' ? undefined : from + fragLen)}>
                <Icon name={audio.playingId ? 'pause' : 'play'} size={18} />Melodiyanı dinlə
              </button>
              <button type="button" className="mz-btn mz-btn--outline" onClick={() => download('fragment')} disabled={!!saving}>
                <Icon name="download" size={18} />{saving ? 'Hazırlanır…' : 'Telefona yüklə'}
              </button>
            </div>
          )}

          {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}

          {bar && (
            <div className="mz-bar">
              <button type="button" className="mz-btn mz-btn--cta" onClick={bar.act} disabled={!bar.ok}>{bar.label}</button>
              {bar.sec && <button type="button" className="mz-btn mz-btn--outline mz-bar__sec" onClick={bar.secAct} disabled={busy}>{bar.sec}</button>}
              {bar.hint && <span className="mz-bar__hint">{bar.hint}</span>}
            </div>
          )}
        </section>

        <aside className="mz-aside" aria-label="Sənin melodiyan">
          <div className="mz-summary">
            <span className="mz-caption">Sənin melodiyan</span>
            <dl>
              <dt>Növ</dt><dd>{modeInfo.title}</dd>
              <dt>Səs</dt><dd>{step === 'describe' || step === 'number' ? '—' : voice === 'ai_male' ? 'Kişi səsi' : 'Qadın səsi'}</dd>
              <dt>Hissə</dt><dd>{variant && mode !== 'assistent' ? `${mmss(from)} – ${mmss(from + fragLen)}` : '—'}</dd>
              <dt>Nömrə</dt><dd className={phone ? 'is-lock' : 'is-muted'}>{phone ? <><Icon name="lock" size={14} />{phone}</> : 'SMS ilə təsdiqlənəcək'}</dd>
            </dl>
            <div className="mz-summary__price"><span>Qoşulma</span><strong>{step === 'done' ? 'Qoşulub' : priceLabel}</strong></div>
            <span className="mz-small">{free ? 'Bu ayın pulsuz melodiyası. Hər növbəti 1,80 AZN.' : 'Bu ayın pulsuz melodiyası istifadə olunub.'} Generasiya cəhdləri pulsuzdur.</span>
          </div>
          <div className="mz-summary">
            <span className="mz-caption">Məsləhət</span>
            <span className="mz-text">{TIPS[step]}</span>
          </div>
        </aside>
      </div>

      {phone && saved.length > 0 && (
        <section className="mz-mylist" id="my-melodies" aria-labelledby="my-melodies-title">
          <h2 className="mz-h2" id="my-melodies-title">Mənim melodiyalarım</h2>
          <p className="mz-small">İstənilən vaxt qayıdıb davam et, telefona yüklə, düzəliş et, sil və ya gözləmə melodiyası et.</p>
          <ul>
            {saved.map((c) => {
              const ready = c.status === 'ready' || c.status === 'connected';
              const current = creation?.id === c.id;
              const open = menu === c.id;
              return (
                <li key={c.id} className={current ? 'is-current' : undefined}>
                  <div className="mz-mylist__row">
                    <span className="mz-mylist__glyph" aria-hidden="true">{MODES.find((m) => m.id === c.mode)?.glyph}</span>
                    <span className="mz-mylist__text">
                      <strong>{c.title}</strong>
                      <span>{MODE_TITLE[c.mode]} · {LANG_LABEL[c.lang] ?? c.lang} · <span className={`mz-status mz-status--${c.status}`}>{STATUS_LABEL[c.status] ?? c.status}</span></span>
                    </span>
                    <span className="mz-mylist__acts">
                      {current ? <span className="mz-small">Açıqdır</span>
                        : <button type="button" className="mz-btn mz-btn--outline mz-btn--sm mz-btn--round" onClick={() => { setMenu(undefined); void openCreation(c.id); }} disabled={busy}>{c.status === 'connected' ? 'Bax' : ready ? 'Aç' : 'Davam et'}</button>}
                      <button type="button" className="mz-iconbtn mz-iconbtn--light" aria-label={`${c.title}: digər əməliyyatlar`} aria-expanded={open} aria-controls={`mm-${c.id}`}
                        onClick={() => { setMenu(open ? undefined : c.id); setConfirmDel(undefined); }}>
                        <Icon name="more" size={20} />
                      </button>
                    </span>
                  </div>
                  {open && (
                    <div className="mz-mylist__more" id={`mm-${c.id}`}>
                      {confirmDel === c.id ? (
                        <div className="mz-confirm" role="alertdialog" aria-labelledby={`del-${c.id}`}>
                          <span id={`del-${c.id}`}><strong>«{c.title}» silinsin?</strong> {c.status === 'connected' ? 'Gözləmə siqnalından da çıxarılacaq, zəng edənlər standart siqnalı eşidəcək. ' : ''}Bunu geri qaytarmaq olmaz.</span>
                          <div className="mz-confirm__btns">
                            <button type="button" className="mz-btn mz-btn--danger mz-btn--sm" onClick={() => deleteCreation(c.id)} disabled={busy}>{busy ? 'Silinir…' : 'Bəli, sil'}</button>
                            <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" onClick={() => setConfirmDel(undefined)} disabled={busy} autoFocus>Ləğv et</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {ready && c.variants[0] && (
                            <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" disabled={!!saving}
                              onClick={() => download('fragment', c.variants[0].id, current ? from : 0, { mode: c.mode, title: c.title })}>
                              <Icon name="download" size={18} />{saving ? 'Hazırlanır…' : 'Telefona yüklə'}
                            </button>
                          )}
                          {c.status !== 'generating' && (
                            <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" onClick={() => editCreation(c.id)} disabled={busy}>
                              <Icon name="edit" size={18} />Düzəliş et
                            </button>
                          )}
                          {c.status !== 'generating' && (
                            <button type="button" className="mz-btn mz-btn--outline mz-btn--sm mz-btn--danger-outline" onClick={() => setConfirmDel(c.id)} disabled={busy}>
                              <Icon name="trash" size={18} />Sil
                            </button>
                          )}
                          {c.status === 'generating' && <span className="mz-small">Hazırlanır. Hazır olandan sonra düzəliş edə və ya silə bilərsən.</span>}
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

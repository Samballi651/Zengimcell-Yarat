'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { OtpInput } from '@/components/OtpInput';
import { useAudio } from '@/components/useAudio';
import { api, errText } from '@/lib/client';
import type { Mode, Voice } from '@/lib/types';

type Step = 'describe' | 'number' | 'lyrics' | 'generating' | 'choose' | 'connect' | 'done';
interface Hit { category: string; fragment: string; start: number; end: number; }
interface Mod { ok: boolean; hits: Hit[]; reason?: string; cleaned?: string; }
interface Creation { id: string; mode: Mode; lyrics: string; voice: Voice; status: string; progress: number; stage: string | null; variants: { id: string }[]; }

const VARIANT_SECONDS = Number(process.env.NEXT_PUBLIC_YARAT_TRACK_SECONDS ?? 45);
const FRAGMENT_SECONDS = 30;

const MODES: { id: Mode; title: string; text: string }[] = [
  { id: 'musiqi', title: 'Musiqi', text: 'Sənin sözlərinlə mahnı' },
  { id: 'seir', title: 'Şeir', text: 'Musiqi fonunda şeir' },
  { id: 'assistent', title: 'Assistent', text: 'Zəng edənlər üçün salamlama' },
];
const IDEAS: Record<Mode, string[]> = {
  musiqi: ['Anamın ad gününə təbrik', 'Sevdiyim insana mahnı', 'Zəng edənə zarafatla salam', 'Uşaqlar üçün şən mahnı'],
  seir: ['Bahar və Bakı haqqında', 'Anaya sevgi', 'Dostluq haqqında'],
  assistent: ['İclasdayam, geri zəng edəcəm', 'Sükan arxasındayam', 'Məzuniyyətdəyəm'],
};
const OPTIONS = {
  genre: ['Pop', 'Muğam', 'Rep', 'Ballada', 'Meyxana', 'Uşaq'],
  mood: ['Şən', 'Romantik', 'Sakit', 'Enerjili'],
  style: ['Klassik', 'Müasir', 'Uşaq'],
  music: ['Fortepiano', 'Tar', 'Saz', 'Musiqisiz'],
  situation: [['is', 'İş'], ['aile', 'Ailə'], ['dostlar', 'Dostlar'], ['bayram', 'Bayram']] as [string, string][],
  tone: ['Rəsmi', 'Səmimi', 'Zarafatlı'],
};
const STEPS: { id: Step[]; label: string }[] = [
  { id: ['describe', 'number'], label: 'Təsvir' },
  { id: ['lyrics'], label: 'Sözlər və səs' },
  { id: ['generating', 'choose'], label: 'Dinlə və seç' },
  { id: ['connect', 'done'], label: 'Qoşulma' },
];
const azn = (v: number) => `${v.toFixed(2).replace('.', ',')} AZN`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Highlighted({ text, hits }: { text: string; hits: Hit[] }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  hits.forEach((h, i) => { parts.push(text.slice(at, h.start)); parts.push(<mark key={i}>{text.slice(h.start, h.end)}</mark>); at = h.end; });
  parts.push(text.slice(at));
  return <>{parts}</>;
}

function Pills({ label, value, options, onChange }: { label: string; value: string; options: (string | [string, string])[]; onChange: (v: string) => void }) {
  return (
    <div className="mz-field" role="group" aria-label={label}>
      <span className="mz-label">{label}</span>
      <div className="mz-chips">
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <button type="button" key={v} className="mz-chipbtn" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>;
        })}
      </div>
    </div>
  );
}

function Wave({ seed, from, len, total }: { seed: string; from: number; len: number; total: number }) {
  const bars = useMemo(() => {
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({ length: 60 }, (_, i) => 25 + ((Math.sin(i * 0.7 + h) + Math.sin(i * 0.23 + h / 7)) * 0.5 + 0.5) * 70);
  }, [seed]);
  return (
    <div className="mz-wave" aria-hidden="true">
      {bars.map((b, i) => { const t = (i / bars.length) * total; return <i key={i} className={t >= from && t < from + len ? 'in' : ''} style={{ height: `${b}%` }} />; })}
    </div>
  );
}

export function YaratWizard({ initialPhone, initialSubscribed, initialFree, initialPriceAzn }: { initialPhone: string | null; initialSubscribed: boolean; initialFree: boolean; initialPriceAzn: number }) {
  const [phone, setPhone] = useState<string | null>(initialPhone);
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [free, setFree] = useState(initialFree);
  const [priceAzn, setPriceAzn] = useState(initialPriceAzn);
  const [phoneInput, setPhoneInput] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [creationStatus, setCreationStatus] = useState<string>();
  const audio = useAudio();
  const [step, setStep] = useState<Step>('describe');
  const [mode, setMode] = useState<Mode>('musiqi');
  const [inputs, setInputs] = useState<Record<string, string>>({ description: '', name: '', genre: 'Pop', mood: 'Şən', style: 'Müasir', music: 'Tar', situation: 'is', tone: 'Səmimi' });
  const [mod, setMod] = useState<Mod>({ ok: true, hits: [] });
  const [creation, setCreation] = useState<Creation>();
  const [lyrics, setLyrics] = useState('');
  const [lyricsMod, setLyricsMod] = useState<Mod>({ ok: true, hits: [] });
  const [voice, setVoice] = useState<Voice>('ai_female');
  const [attempt, setAttempt] = useState(0);
  const [variant, setVariant] = useState<string>();
  const [fragment, setFragment] = useState<Record<string, number>>({});
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [smsLater, setSmsLater] = useState(false);
  const idem = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()));

  const set = (k: string, v: string) => setInputs((s) => ({ ...s, [k]: v }));
  const descText = mode === 'assistent' ? `${inputs.description} ${inputs.name}` : `${inputs.description} ${inputs.name}`;

  // Live moderation of the description (spec 06, step 1).
  useEffect(() => {
    const text = descText.trim();
    if (!text) { setMod({ ok: true, hits: [] }); return; }
    const t = setTimeout(async () => {
      const r = await api<Mod>('/yarat/moderate', { body: { text: inputs.description } });
      const rn = inputs.name ? await api<Mod>('/yarat/moderate', { body: { text: inputs.name } }) : null;
      if (r.ok) setMod(rn && !rn.data.ok ? { ...rn.data, hits: [], cleaned: r.data.cleaned, ok: false, reason: rn.data.reason } : r.data);
    }, 350);
    return () => clearTimeout(t);
  }, [descText]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-moderate edited lyrics.
  useEffect(() => {
    if (step !== 'lyrics' || !lyrics) return;
    const t = setTimeout(async () => { const r = await api<Mod>('/yarat/moderate', { body: { text: lyrics } }); if (r.ok) setLyricsMod(r.data); }, 350);
    return () => clearTimeout(t);
  }, [lyrics, step]);

  // Poll generation status.
  useEffect(() => {
    if (step !== 'generating' || !creation) return;
    const t = setInterval(async () => {
      const r = await api<{ creation: Creation }>(`/yarat/creations/${creation.id}`);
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
    setDevCode(r.data.devCode); setCodeSent(true);
  }

  async function verifyLogin(code: string) {
    setBusy(true); setError(undefined);
    const r = await api('/auth/verify', { body: { phone: phoneInput, code } });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setPhone(r.data.phone); setSubscribed(r.data.subscribed); setFree(r.data.free); setPriceAzn(r.data.priceAzn);
    setDevCode(undefined); setCodeSent(false);
    await writeLyrics(true);
  }

  async function writeLyrics(verified = false) {
    // The number is verified on the first "Sözləri yarat" (spec 06, step 2); browsing needs no login.
    if (!phone && !verified) { setError(undefined); setStep('number'); return; }
    setBusy(true); setError(undefined);
    const r = await api('/yarat/creations', { body: { mode, inputs, voice } });
    setBusy(false);
    if (!r.ok) {
      if (r.status === 401) { setPhone(null); setStep('number'); return; }
      setStep('describe');
      if (r.data.moderation) setMod(r.data.moderation);
      return setError(r.data.error === 'moderation' ? r.data.moderation.reason : errText(r.data.error));
    }
    setCreation(r.data.creation); setLyrics(r.data.creation.lyrics); setCreationStatus(undefined); setStep('lyrics');
  }

  async function regenerate() {
    if (!creation) return;
    setBusy(true);
    const r = await api(`/yarat/creations/${creation.id}/lyrics`, { method: 'PUT', body: { regenerate: true, attempt: attempt + 1 } });
    setBusy(false);
    if (r.ok) { setAttempt((a) => a + 1); setLyrics(r.data.creation.lyrics); }
  }

  async function generate() {
    if (!creation) return;
    setBusy(true); setError(undefined);
    const s = await api(`/yarat/creations/${creation.id}/lyrics`, { method: 'PUT', body: { lyrics, voice } });
    if (!s.ok) { setBusy(false); if (s.data.moderation) setLyricsMod(s.data.moderation); return setError(s.data.moderation?.reason ?? errText(s.data.error)); }
    const g = await api(`/yarat/creations/${creation.id}/generate`, { method: 'POST' });
    setBusy(false);
    if (!g.ok) return setError(g.data.moderation?.reason ?? errText(g.data.error));
    setCreation(g.data.creation); setStep('generating');
  }

  async function startConnect() {
    if (!creation) return;
    audio.stop();
    setBusy(true); setError(undefined);
    const r = await api(`/yarat/creations/${creation.id}/connect-otp`, { method: 'POST' });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setDevCode(r.data.devCode); setStep('connect');
  }

  async function connect(code: string) {
    if (!creation) return;
    setBusy(true); setError(undefined);
    const r = await api(`/yarat/creations/${creation.id}/connect`, { body: { code, variantId: variant, fragmentStart: fragment[variant!] ?? 0, idempotencyKey: idem.current } });
    setBusy(false);
    if (!r.ok) return setError(errText(r.data.error));
    setStep('done');
  }

  const stepIndex = STEPS.findIndex((s) => s.id.includes(step));
  const modeTitle = MODES.find((m) => m.id === mode)!.title;
  const priceLabel = free ? 'Pulsuz' : azn(priceAzn);
  const canDescribe = mode === 'assistent' || inputs.description.trim().length >= 3;

  return (
    <div className="mz-wizard">
      <div className="mz-card" style={{ gap: 24 }}>
        <ol className="mz-steps" aria-label="Addımlar">
          {STEPS.map((s, i) => (
            <li key={s.label} aria-current={i === stepIndex ? 'step' : undefined} data-state={i < stepIndex ? 'done' : undefined}>{s.label}</li>
          ))}
        </ol>

        {step === 'describe' && (
          <>
            <div className="mz-modes" role="group" aria-label="Rejim">
              {MODES.map((m) => (
                <button key={m.id} type="button" className="mz-mode" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
                  <strong>{m.title}</strong><span>{m.text}</span>
                </button>
              ))}
            </div>

            {mode === 'assistent' && <Pills label="Kim zəng edir?" value={inputs.situation} options={OPTIONS.situation} onChange={(v) => set('situation', v)} />}

            <div className="mz-field">
              <label className="mz-label" htmlFor="desc">{mode === 'musiqi' ? 'Mahnı nə haqqında olsun?' : mode === 'seir' ? 'Şeirin mövzusu' : 'Nə demək istəyirsən? (istəyə görə)'}</label>
              <textarea id="desc" className={`mz-textarea${!mod.ok ? ' is-error' : ''}`} maxLength={500} value={inputs.description}
                placeholder={mode === 'musiqi' ? 'Məsələn: anamın 60 yaşı var, ona şən təbrik mahnısı' : mode === 'seir' ? 'Məsələn: bahar, Xəzər və evə dönüş' : 'Məsələn: iclasdayam, bir saata geri zəng edəcəm'}
                onChange={(e) => set('description', e.target.value)} aria-invalid={!mod.ok} aria-describedby="desc-mod" />
              <div className="mz-chips" aria-label="İdeyalar">
                {IDEAS[mode].map((i) => <button type="button" key={i} className="mz-chipbtn" onClick={() => set('description', i)}>{i}</button>)}
              </div>
            </div>

            <div className="mz-field">
              <label className="mz-label" htmlFor="name">{mode === 'assistent' ? 'Adın (salamlamada səslənəcək)' : 'Kimin adı səslənsin? (istəyə görə)'}</label>
              <input id="name" className="mz-input" maxLength={40} value={inputs.name} onChange={(e) => set('name', e.target.value)} placeholder="Məsələn: Elvin" />
            </div>

            {!mod.ok && (
              <div className="mz-mod" id="desc-mod" role="alert">
                <strong>{mod.reason}</strong>
                {mod.hits.length > 0 && <span><Highlighted text={inputs.description} hits={mod.hits} /></span>}
                {mod.hits.length > 0 && (
                  <div><button type="button" className="mz-btn mz-btn--sm" onClick={() => set('description', mod.cleaned ?? '')}>Problemli hissələri sil</button></div>
                )}
              </div>
            )}

            <details>
              <summary className="mz-label" style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>
                {mode === 'musiqi' && `Janr və əhval: ${inputs.genre} · ${inputs.mood}`}
                {mode === 'seir' && `Üslub və musiqi: ${inputs.style} · ${inputs.music}`}
                {mode === 'assistent' && `Ton: ${inputs.tone}`}
              </summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
                {mode === 'musiqi' && <><Pills label="Janr" value={inputs.genre} options={OPTIONS.genre} onChange={(v) => set('genre', v)} /><Pills label="Əhval" value={inputs.mood} options={OPTIONS.mood} onChange={(v) => set('mood', v)} /></>}
                {mode === 'seir' && <><Pills label="Üslub" value={inputs.style} options={OPTIONS.style} onChange={(v) => set('style', v)} /><Pills label="Fon musiqisi" value={inputs.music} options={OPTIONS.music} onChange={(v) => set('music', v)} /></>}
                {mode === 'assistent' && <Pills label="Ton" value={inputs.tone} options={OPTIONS.tone} onChange={(v) => set('tone', v)} />}
              </div>
            </details>

            {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
            <div className="mz-actions">
              <button className="mz-btn mz-btn--primary" onClick={() => writeLyrics()} disabled={busy || !mod.ok || !canDescribe}>{busy ? 'Yazılır…' : 'Sözləri yarat'}</button>
              <span className="mz-hint">Yaratmaq pulsuzdur, yalnız qoşulma ödənişlidir.</span>
            </div>
          </>
        )}

        {step === 'number' && (
          <>
            <h2 className="mz-h2">Melodiya hansı nömrə üçündür?</h2>
            <p className="mz-muted" style={{ margin: 0 }}>Melodiya yalnız bu nömrəyə qoşula bilər. ZəngimCELL abunəçisi deyilsənsə, təsdiqdən sonra qoşulmağı təklif edəcəyik.</p>
            {!codeSent ? (
              <form className="mz-field" onSubmit={requestLoginCode} noValidate>
                <label className="mz-label" htmlFor="phone">Azercell nömrən</label>
                <div className="mz-phone">
                  <span className="mz-phone__cc">+994</span>
                  <input id="phone" className={`mz-input${error ? ' is-error' : ''}`} inputMode="tel" autoComplete="tel-national" placeholder="50 123 45 67" value={phoneInput}
                    onChange={(e) => { const d = e.target.value.replace(/\D/g, '').replace(/^994/, '').replace(/^0/, '').slice(0, 9); setPhoneInput([d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ')); }} />
                </div>
                {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
                <div className="mz-actions">
                  <button className="mz-btn mz-btn--primary" disabled={busy || phoneInput.replace(/\D/g, '').length < 9}>Kod göndər</button>
                  <button type="button" className="mz-btn mz-btn--ghost" onClick={() => { setStep('describe'); setError(undefined); }}><Icon name="back" size={18} />Geri</button>
                </div>
              </form>
            ) : (
              <>
                <p className="mz-lead">Kodu <strong>+994 {phoneInput}</strong> nömrəsinə göndərdik.</p>
                <OtpInput label="SMS kodu" onComplete={verifyLogin} disabled={busy} invalid={!!error} />
                {devCode && <p className="mz-devnote">Test rejimi: SMS göndərilmir, kod <strong>{devCode}</strong></p>}
                {busy && <p className="mz-hint" aria-live="polite">Sözlər yazılır…</p>}
                {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
                <div className="mz-actions">
                  <button className="mz-btn mz-btn--ghost mz-btn--sm" onClick={() => { setCodeSent(false); setError(undefined); }}><Icon name="back" size={18} />Nömrəni dəyiş</button>
                  <button className="mz-btn mz-btn--ghost mz-btn--sm" onClick={() => requestLoginCode()} disabled={busy}>Kodu yenidən göndər</button>
                </div>
              </>
            )}
          </>
        )}

        {step === 'lyrics' && creation && (
          <>
            <div className="mz-field">
              <label className="mz-label" htmlFor="lyrics">Sözləri oxu və istəsən düzəlt</label>
              <textarea id="lyrics" className={`mz-textarea${!lyricsMod.ok ? ' is-error' : ''}`} style={{ minHeight: 220 }} value={lyrics} maxLength={1500} onChange={(e) => setLyrics(e.target.value)} />
              <span className="mz-hint">Hər dəyişiklik yoxlanılır. Yalnız təsdiqlənmiş sözlər melodiyaya çevrilir.</span>
            </div>
            {!lyricsMod.ok && (
              <div className="mz-mod" role="alert">
                <strong>{lyricsMod.reason}</strong>
                <span style={{ whiteSpace: 'pre-wrap' }}><Highlighted text={lyrics} hits={lyricsMod.hits} /></span>
                <div><button type="button" className="mz-btn mz-btn--sm" onClick={() => setLyrics(lyricsMod.cleaned ?? lyrics)}>Problemli hissələri sil</button></div>
              </div>
            )}
            <div className="mz-field" role="radiogroup" aria-label="Kim oxusun?">
              <span className="mz-label">{mode === 'assistent' ? 'Kim desin?' : 'Kim oxusun?'}</span>
              <div className="mz-chips">
                <button type="button" className="mz-chipbtn" aria-pressed={voice === 'ai_female'} onClick={() => setVoice('ai_female')}>Süni intellekt səsi · qadın</button>
                <button type="button" className="mz-chipbtn" aria-pressed={voice === 'ai_male'} onClick={() => setVoice('ai_male')}>Süni intellekt səsi · kişi</button>
                <button type="button" className="mz-chipbtn" disabled title="Tezliklə">Öz səsim · tezliklə</button>
              </div>
            </div>
            {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
            <div className="mz-actions">
              <button className="mz-btn mz-btn--primary" onClick={generate} disabled={busy || !lyricsMod.ok || lyrics.trim().length < 5}>{creationStatus === 'failed' ? 'Yenidən cəhd et' : 'Melodiyanı yarat'}</button>
              <button className="mz-btn mz-btn--ghost" onClick={regenerate} disabled={busy}><Icon name="refresh" size={18} />Başqa variant yaz</button>
              <button className="mz-btn mz-btn--ghost" onClick={() => setStep('describe')}><Icon name="back" size={18} />Təsvirə qayıt</button>
            </div>
          </>
        )}

        {step === 'generating' && creation && (
          <>
            <div className="mz-field" aria-live="polite">
              <span className="mz-label">{creation.stage ?? 'Hazırlanır'}…</span>
              <div className="mz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(creation.progress * 100)}>
                <span style={{ width: `${Math.round(creation.progress * 100)}%` }} />
              </div>
              <span className="mz-hint">Adətən ~2 dəq çəkir.</span>
            </div>
            <pre className="mz-lyrics">{lyrics}</pre>
            {smsLater ? (
              <div className="mz-note"><Icon name="check" size={20} /><span>Hazır olanda {phone} nömrəsinə SMS göndərəcəyik. (Test versiyasında SMS getmir, bu səhifəni açıq saxla.)</span></div>
            ) : (
              <div className="mz-actions"><button className="mz-btn mz-btn--ghost" onClick={() => setSmsLater(true)}>Gözləməyə ehtiyac yoxdur — hazır olanda SMS göndər</button></div>
            )}
          </>
        )}

        {step === 'choose' && creation && (
          <>
            <p className="mz-lead">İki variant hazırdır. Dinlə və birini seç.{mode !== 'assistent' && ' Zəngdə səslənəcək 30 saniyəni sürüşdürərək seçə bilərsən.'}</p>
            <div className="mz-variants" role="listbox" aria-label="Variantlar">
              {creation.variants.map((v, i) => {
                const from = fragment[v.id] ?? 0;
                const playing = audio.playingId === v.id;
                const total = mode === 'assistent' ? 20 : VARIANT_SECONDS;
                return (
                  <div key={v.id} className="mz-variant" role="option" aria-selected={variant === v.id}>
                    <div className="mz-card__row">
                      <button className={`mz-iconbtn${playing ? ' is-playing' : ''}`} onClick={() => audio.toggle(v.id)} aria-label={playing ? 'Pauza' : `Variant ${i + 1}: dinlə`}>
                        <Icon name={playing ? 'pause' : 'play'} />
                      </button>
                      <strong className="mz-h2">Variant {i + 1}</strong>
                    </div>
                    <Wave seed={v.id} from={mode === 'assistent' ? 0 : from} len={mode === 'assistent' ? total : FRAGMENT_SECONDS} total={total} />
                    {mode !== 'assistent' && (
                      <label className="mz-field">
                        <span className="mz-hint">Fraqment: {mmss(from)} – {mmss(from + FRAGMENT_SECONDS)}</span>
                        <input type="range" className="mz-range" min={0} max={VARIANT_SECONDS - FRAGMENT_SECONDS} step={1} value={from}
                          onChange={(e) => setFragment((f) => ({ ...f, [v.id]: Number(e.target.value) }))} aria-label={`Variant ${i + 1}: fraqmentin başlanğıcı`} />
                      </label>
                    )}
                    <div className="mz-actions">
                      <button className="mz-btn mz-btn--sm" onClick={() => audio.play(v.id, mode === 'assistent' ? 0 : from, mode === 'assistent' ? undefined : from + FRAGMENT_SECONDS)}>
                        <Icon name="phone" size={18} />Zəngdə necə səslənir
                      </button>
                      <button className={`mz-btn mz-btn--sm${variant === v.id ? ' mz-btn--primary' : ''}`} onClick={() => setVariant(v.id)} aria-pressed={variant === v.id}>
                        {variant === v.id ? <><Icon name="check" size={18} />Seçildi</> : 'Bunu seç'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
            <div className="mz-actions">
              <button className="mz-btn mz-btn--cta" onClick={startConnect} disabled={!variant || busy}>Gözləmə melodiyası et · {priceLabel}</button>
              {free && <span className="mz-badge mz-badge--price">Bu ayın pulsuz melodiyası</span>}
            </div>
          </>
        )}

        {step === 'connect' && creation && (
          <>
            <div className="mz-note"><Icon name="lock" size={20} /><span><strong>{phone}</strong> · Melodiya bu nömrə ilə yaradılıb və yalnız ona qoşula bilər.</span></div>
            <dl className="mz-summary" style={{ position: 'static', padding: 0 }}>
              <dl>
                <dt>Melodiya</dt><dd>{modeTitle} · Variant {creation.variants.findIndex((v) => v.id === variant) + 1}</dd>
                {mode !== 'assistent' && <><dt>Fraqment</dt><dd>{mmss(fragment[variant!] ?? 0)} – {mmss((fragment[variant!] ?? 0) + FRAGMENT_SECONDS)}</dd></>}
                <dt>Qiymət</dt><dd>{free ? 'Pulsuz · bu ayın melodiyası' : `${azn(priceAzn)} · balansdan`}</dd>
              </dl>
            </dl>
            {!subscribed && <div className="mz-note"><Icon name="info" size={20} /><span>ZəngimCELL abunəçisi deyilsən. Zəng edənlərin melodiyanı eşitməsi üçün ZəngimCELL-ə qoşulmaq lazımdır.</span></div>}
            <OtpInput label="Qoşulmanı təsdiqləmək üçün kod" onComplete={connect} disabled={busy} invalid={!!error} />
            {devCode && <p className="mz-devnote">Test rejimi: SMS göndərilmir, kod <strong>{devCode}</strong></p>}
            {busy && <p className="mz-hint" aria-live="polite">Gözləmə siqnalına qoşulur…</p>}
            {error && <p className="mz-error" role="alert"><Icon name="info" size={18} />{error}</p>}
            <div className="mz-actions">
              <button className="mz-btn mz-btn--ghost mz-btn--sm" onClick={() => setStep('choose')}><Icon name="back" size={18} />Variantlara qayıt</button>
              <button className="mz-btn mz-btn--ghost mz-btn--sm" onClick={startConnect} disabled={busy}>Kodu yenidən göndər</button>
            </div>
          </>
        )}

        {step === 'done' && (
          <div className="mz-card mz-done" style={{ padding: 0 }}>
            <div className="mz-done__mark"><Icon name="check" size={36} /></div>
            <h2 className="mz-h2" style={{ fontSize: 26 }}>Hazırdır!</h2>
            <p className="mz-lead" style={{ textAlign: 'center' }}>{phone} nömrəsinə zəng edənlər indi sənin melodiyanı eşidəcək.</p>
            <div className="mz-note" style={{ textAlign: 'left' }}><Icon name="info" size={20} /><span><strong>Yalnız şəxsi istifadə üçün.</strong> Yoxlamaq üçün dostundan sənə zəng etməsini xahiş et. (Test versiyası: melodiya hələ real gözləmə siqnalına qoşulmur.)</span></div>
            <div className="mz-actions" style={{ justifyContent: 'center' }}>
              <button className="mz-btn mz-btn--primary" onClick={() => audio.toggle(variant!, fragment[variant!] ?? 0, mode === 'assistent' ? undefined : (fragment[variant!] ?? 0) + FRAGMENT_SECONDS)}>
                <Icon name={audio.playingId ? 'pause' : 'play'} size={18} />Melodiyanı dinlə
              </button>
              <button className="mz-btn" onClick={() => window.location.reload()}>Yenisini yarat</button>
            </div>
          </div>
        )}
      </div>

      <aside className="mz-summary" aria-label="Sənin melodiyan">
        <p className="mz-h2">Sənin melodiyan</p>
        <dl>
          <dt>Rejim</dt><dd>{modeTitle}</dd>
          <dt>Nömrə</dt><dd>{phone ? <><Icon name="lock" size={14} /> {phone} · təsdiqlənib</> : 'Sözləri yaradanda təsdiqlənəcək'}</dd>
          {mode === 'musiqi' && <><dt>Janr</dt><dd>{inputs.genre} · {inputs.mood}</dd></>}
          {mode === 'seir' && <><dt>Üslub</dt><dd>{inputs.style} · {inputs.music}</dd></>}
          {step !== 'describe' && <><dt>Səs</dt><dd>{voice === 'ai_male' ? 'Kişi səsi' : 'Qadın səsi'}</dd></>}
          <dt>Qiymət</dt><dd>{priceLabel}</dd>
        </dl>
        <p className="mz-hint" style={{ margin: 0 }}>Ayda 1 melodiya pulsuz, hər növbəti 1,80 AZN. Generasiya cəhdləri pulsuzdur.</p>
      </aside>
    </div>
  );
}

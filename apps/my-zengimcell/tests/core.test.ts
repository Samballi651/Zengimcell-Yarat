import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMsisdn, parseMsisdn } from '../lib/msisdn';
import { moderate, stripHits } from '../lib/moderation';
import { compositionPlan } from '../lib/provider';
import { dative, writeLyrics } from '../lib/lyrics';
import { sendOtp, verifyOtp, _resetOtp } from '../lib/otp';
import { decodeSession, encodeSession } from '../lib/session';

test('msisdn: Azercell only', () => {
  assert.deepEqual(parseMsisdn('050 123 45 67'), { ok: true, msisdn: '994501234567' });
  assert.deepEqual(parseMsisdn('+994 10 123 45 67'), { ok: true, msisdn: '994101234567' });
  assert.deepEqual(parseMsisdn('055 123 45 67'), { ok: false, reason: 'operator' });
  assert.deepEqual(parseMsisdn('12345'), { ok: false, reason: 'format' });
  assert.equal(formatMsisdn('994501234567'), '+994 50 123 45 67');
});

test('moderation: catches evasion, keeps clean text', () => {
  assert.equal(moderate('Anama ad günü mahnısı, musiqi şən olsun').ok, true);
  for (const bad of ['sən axmaqsan', 'a.x.m.a.q', 'AXXXMAQ', 'ахмаq', 'narkotik haqqında']) {
    assert.equal(moderate(bad).ok, false, bad);
  }
  const r = moderate('Salam axmaq dost');
  assert.equal(stripHits('Salam axmaq dost', r.hits), 'Salam dost');
});

test('lyrics: Azerbaijani dative', () => {
  assert.equal(dative('Elvin'), 'Elvinə');
  assert.equal(dative('Aynur'), 'Aynura');
  assert.equal(dative('Leyla'), 'Leylaya');
  assert.match(writeLyrics({ mode: 'assistent', description: '', name: 'Elvin', situation: 'is' }), /Elvin/);
});

test('composition plan: exact lyrics, total length, English styles', () => {
  const lyrics = writeLyrics({ mode: 'musiqi', description: 'Anama təbrik', name: 'Leyla', genre: 'Pop', mood: 'Şən' });
  const plan = compositionPlan({ mode: 'musiqi', lyrics, voice: 'ai_female', inputs: { genre: 'Pop', mood: 'Şən' }, seconds: 45, seed: 1 });
  assert.equal(plan.chunks.reduce((a, c) => a + c.duration_ms, 0), 45000);
  assert.ok(plan.chunks.every((c) => c.duration_ms >= 3000 && c.duration_ms <= 120000));
  assert.match(plan.chunks[0].text, /^\[Verse\]/);
  assert.ok(plan.chunks.some((c) => c.text.includes('Leyla')));
  assert.ok(plan.chunks[0].positive_styles.includes('female vocals'));
});

test('otp: rate limit and block', () => {
  _resetOtp();
  const m = '994501112233';
  const s = sendOtp(m, 'login');
  assert.ok(s.ok && s.devCode);
  assert.deepEqual(verifyOtp(m, 'login', s.ok ? s.devCode! : ''), { ok: true });
  sendOtp(m, 'login'); sendOtp(m, 'login');
  assert.equal(sendOtp(m, 'login').ok, false);
  _resetOtp();
  sendOtp(m, 'connect', 'c1');
  for (let i = 0; i < 4; i++) assert.deepEqual(verifyOtp(m, 'connect', 'xxxx', 'c1'), { ok: false, error: 'invalid' });
  assert.deepEqual(verifyOtp(m, 'connect', 'xxxx', 'c1'), { ok: false, error: 'blocked' });
});

test('session: signed and tamper-proof', () => {
  const t = encodeSession('994501234567');
  assert.equal(decodeSession(t), '994501234567');
  const [p, sig] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ m: '994509999999', e: 9999999999 })).toString('base64url');
  assert.equal(decodeSession(`${forged}.${sig}`), null);
  assert.equal(decodeSession(`${p}.x${sig.slice(1)}`), null);
});

test('moderateFull without an AI key falls back to the dictionary and labels the problem', async () => {
  const { moderateFull } = await import('../lib/moderation');
  delete process.env.GEMINI_API_KEY;
  const bad = await moderateFull('qonşuma a x m a q de', 'description', 'musiqi');
  assert.equal(bad.ok, false);
  assert.equal(bad.risk, 'high');
  assert.deepEqual(bad.tags, ['Təhqiramiz söz']);
  const good = await moderateFull('Anamın ad gününə şən mahnı', 'description', 'musiqi');
  assert.equal(good.ok, true);
  assert.deepEqual(good.checked, ['l1']);
});

test('lyrics: a message in az / ru / tr, not a song about ringing', () => {
  const base = { mode: 'musiqi' as const, description: '', genre: 'Pop', mood: 'Şən' };
  const az = writeLyrics({ ...base, lang: 'az' });
  const ru = writeLyrics({ ...base, lang: 'ru' });
  const tr = writeLyrics({ ...base, lang: 'tr' });
  assert.match(az, /^\[Bənd\]/); assert.match(ru, /^\[Куплет\]/); assert.match(tr, /^\[Kıta\]/);
  assert.match(ru, /[а-я]/);
  for (const l of [az, ru, tr]) assert.doesNotMatch(l, /zəng elə|telefonu götür|позвони|ara beni/i);
  const plan = compositionPlan({ mode: 'musiqi', lyrics: ru, voice: 'ai_male', inputs: { genre: 'Pop', lang: 'ru' }, seconds: 45, seed: 2 });
  assert.match(plan.chunks[0].text, /^\[Verse\]/);
  assert.ok(plan.chunks[0].positive_styles.includes('russian language'));
  assert.ok(plan.chunks[0].positive_styles.includes('russian pop'));
  assert.match(writeLyrics({ mode: 'assistent', description: '', name: 'Ali', situation: 'is', lang: 'tr' }), /Merhaba/);
});

test('file names are safe ASCII', async () => {
  const { fileName } = await import('../lib/title');
  assert.equal(fileName('Həyat gözəldir, gülümsə', '30s', 'wav'), 'zengimcell-heyat-gozeldir-gulumse-30s.wav');
  assert.equal(fileName('Привет мир', '', 'mp3'), 'zengimcell-privet-mir.mp3');
});

test('ai lyrics: sections are formatted per language and mode', async () => {
  const { formatSections } = await import('../lib/ai-lyrics');
  const song = formatSections([{ type: 'verse', lines: ['Строка один', '[Припев]', '«Строка два»'] }, { type: 'chorus', lines: ['Улыбнись'] }], 'musiqi', 'ru');
  assert.equal(song, '[Куплет]\nСтрока один\nСтрока два\n\n[Припев]\nУлыбнись');
  assert.equal(formatSections([{ type: 'greeting', lines: ['Merhaba!', 'Birazdan döneceğim.'] }], 'assistent', 'tr'), 'Merhaba! Birazdan döneceğim.');
  assert.throws(() => formatSections([{ type: 'poem', lines: [' '] }], 'seir', 'az'));
});

test('ai lyrics: templates when no key', async () => {
  const prev = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY;
  const { composeLyrics } = await import('../lib/ai-lyrics');
  const w = await composeLyrics({ mode: 'musiqi', description: 'Hayat güzel', lang: 'tr' });
  assert.equal(w.source, 'template');
  assert.match(w.lyrics, /^\[Kıta\]/);
  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('delete keeps billing: a deleted connected melody still uses the free one', async () => {
  const { db } = await import('../lib/store');
  const { nextCreationPrice } = await import('../lib/pricing');
  const { ownedCreation } = await import('../lib/creations');
  const m = '994509998877';
  const now = new Date().toISOString();
  db.creations.set('del-1', { id: 'del-1', msisdn: m, mode: 'musiqi', inputs: {}, lyrics: 'x', voice: 'ai_female', status: 'connected', variants: [], createdAt: now, connectedAt: now, deletedAt: now });
  assert.equal(ownedCreation('del-1', m), null);
  assert.equal(nextCreationPrice(m, true).free, false);
});

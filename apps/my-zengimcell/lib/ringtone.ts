'use client';
// Cuts the chosen window out of a generated track in the browser and saves it as a WAV ringtone.
// WAV plays everywhere (Android ringtone picker, iPhone Files/GarageBand); no server work needed.

function encodeWav(ch: Float32Array, rate: number): Blob {
  const n = ch.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ch[i])) * 0x7fff, true);
  return new Blob([buf], { type: 'audio/wav' });
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Mono mix of [from, from+len) with short fades so the loop does not click. */
export async function cutFragment(src: string, from: number, len: number): Promise<Blob> {
  const res = await fetch(src, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`audio_${res.status}`);
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(await res.arrayBuffer());
    const rate = audio.sampleRate;
    const start = Math.floor(from * rate);
    const end = Math.min(audio.length, start + Math.floor(len * rate));
    const out = new Float32Array(Math.max(0, end - start));
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const d = audio.getChannelData(c);
      for (let i = 0; i < out.length; i++) out[i] += d[start + i] / audio.numberOfChannels;
    }
    const fadeIn = Math.floor(0.3 * rate), fadeOut = Math.floor(1.2 * rate);
    for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / fadeIn, (out.length - i) / fadeOut);
    return encodeWav(out, rate);
  } finally { void ctx.close(); }
}

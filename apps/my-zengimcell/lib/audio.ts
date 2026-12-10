// Placeholder audio for the dev build: a deterministic synthesised melody as 16-bit mono WAV.
// In production the music/voice provider (ElevenLabs, never named in the UI) returns the audio and
// ffmpeg cuts 30s and converts it to the ringback format (docs/08 §6).

const SCALES = [
  [0, 2, 4, 5, 7, 9, 11, 12], // major
  [0, 2, 3, 5, 7, 8, 10, 12], // minor
  [0, 1, 4, 5, 7, 8, 11, 12], // hijaz-flavoured (Şur/Segah feel)
];

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296;
}

/** `offset` lets us cut a window (e.g. the chosen 30s fragment) from the same deterministic track. */
export function synthWav(seed: number, seconds = 30, offset = 0, sampleRate = 16000): Buffer {
  const r = rng(seed);
  const scale = SCALES[seed % SCALES.length];
  const root = 220 * Math.pow(2, (seed % 7) / 12);
  const bpm = 92 + (seed % 5) * 8;
  const beat = 60 / bpm;
  const motif = Array.from({ length: 8 }, () => scale[Math.floor(r() * scale.length)]);
  const n = Math.floor(seconds * sampleRate);
  const data = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const lt = i / sampleRate;
    const t = offset + lt;
    const step = Math.floor(t / (beat / 2));
    const bar = Math.floor(step / 8);
    const deg = motif[step % 8] + (bar % 4 === 3 ? 2 : 0);
    const f = root * Math.pow(2, deg / 12);
    const local = (t % (beat / 2)) / (beat / 2);
    const env = Math.min(1, local * 20) * Math.exp(-local * 3);
    const bass = root / 2 * Math.pow(2, scale[(bar * 3) % scale.length] / 12);
    let v = 0.42 * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t));
    v += 0.18 * Math.sin(2 * Math.PI * bass * t);
    const fade = Math.min(1, lt / 0.5, (seconds - lt) / 1.5);
    data[i] = Math.max(-1, Math.min(1, v * fade)) * 32767 * 0.8;
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + n * 2, 4); header.write('WAVE', 8);
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24); header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write('data', 36); header.writeUInt32LE(n * 2, 40);
  return Buffer.concat([header, Buffer.from(data.buffer)]);
}

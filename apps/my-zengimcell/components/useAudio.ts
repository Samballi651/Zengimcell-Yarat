'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE } from '@/lib/client';

/** One <audio> at a time: starting another track stops the previous one. */
export function useAudio() {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [time, setTime] = useState(0);

  useEffect(() => () => { ref.current?.pause(); }, []);

  function ensure() {
    if (!ref.current) {
      const a = new Audio();
      a.addEventListener('ended', () => setPlayingId(null));
      a.addEventListener('timeupdate', () => setTime(a.currentTime));
      ref.current = a;
    }
    return ref.current;
  }

  function play(id: string, from = 0, until?: number) {
    const a = ensure();
    const src = `${BASE}/api/audio/${id}`;
    if (!a.src.endsWith(src)) a.src = src;
    a.currentTime = from;
    a.ontimeupdate = until ? () => { if (a.currentTime >= until) { a.pause(); setPlayingId(null); } } : null;
    void a.play();
    setPlayingId(id);
  }
  function stop() { ref.current?.pause(); setPlayingId(null); }
  function toggle(id: string, from = 0, until?: number) { if (playingId === id) stop(); else play(id, from, until); }

  return { playingId, time, play, stop, toggle };
}

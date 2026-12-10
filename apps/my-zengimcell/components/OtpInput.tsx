'use client';
import { useEffect, useRef, useState } from 'react';

/** 4-digit code. Calls onComplete as soon as the 4th digit is entered (spec 06). */
export function OtpInput({ onComplete, onChange, disabled, invalid, label }: { onComplete: (code: string) => void; onChange?: (code: string) => void; disabled?: boolean; invalid?: boolean; label: string }) {
  const [digits, setDigits] = useState(['', '', '', '']);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { refs.current[0]?.focus(); }, []);
  useEffect(() => { if (invalid) { setDigits(['', '', '', '']); onChange?.(''); refs.current[0]?.focus(); } }, [invalid]); // eslint-disable-line react-hooks/exhaustive-deps

  function set(i: number, raw: string) {
    const v = raw.replace(/\D/g, '');
    const next = [...digits];
    if (v.length > 1) { // paste
      v.slice(0, 4).split('').forEach((c, k) => { if (i + k < 4) next[i + k] = c; });
    } else next[i] = v;
    setDigits(next);
    onChange?.(next.join(''));
    const firstEmpty = next.findIndex((d) => !d);
    if (firstEmpty === -1) onComplete(next.join(''));
    else if (v) refs.current[Math.min(firstEmpty, 3)]?.focus();
  }

  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="mz-label" style={{ marginBottom: 8 }}>{label}</legend>
      <div className="mz-otp">
        {digits.map((d, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`${i + 1}-ci rəqəm`} maxLength={i === 0 ? 4 : 1}
            onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus(); }} />
        ))}
      </div>
    </fieldset>
  );
}

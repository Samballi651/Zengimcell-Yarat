'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { api } from '@/lib/client';

/** The number in the header: tap to see it and log out. */
export function PhoneMenu({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  async function logout() {
    setBusy(true);
    await api('/auth/logout', { method: 'POST' });
    try { localStorage.removeItem('yarat:draft:v1'); } catch { /* ignore */ }
    window.location.reload();
  }

  return (
    <div className="mz-phonemenu" ref={ref}>
      <button type="button" className="mz-chip mz-topbar__phone mz-phonemenu__btn" aria-haspopup="true" aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpen((o) => !o)}>
        {phone}<Icon name="chevron" size={16} />
      </button>
      {open && (
        <div className="mz-phonemenu__pop" id="phone-menu">
          <span className="mz-small">Daxil olmusan</span>
          <strong>{phone}</strong>
          <span className="mz-small">Melodiyaların bu nömrədə saxlanılır. Yenidən daxil olanda onları görəcəksən.</span>
          <button type="button" className="mz-btn mz-btn--outline mz-btn--sm" onClick={logout} disabled={busy}>
            <Icon name="logout" size={18} />{busy ? 'Çıxılır…' : 'Çıxış'}
          </button>
        </div>
      )}
    </div>
  );
}

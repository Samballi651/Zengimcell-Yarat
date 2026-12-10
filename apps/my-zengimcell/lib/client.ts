// Browser helpers. Everything is prefixed with the base path so the app works both at
// zengim.az/my and at the root of a standalone host.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '/my';
export const asset = (p: string) => `${BASE}${p}`;

export async function api<T = any>(path: string, init?: { method?: string; body?: unknown }): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${BASE}/api${path}`, {
    method: init?.method ?? (init?.body ? 'POST' : 'GET'),
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const ERRORS: Record<string, string> = {
  bad_format: 'Nömrəni tam yaz: 50 123 45 67',
  not_azercell: 'Yalnız Azercell nömrələri (050, 051, 010). ZəngimCELL Azercell xidmətidir.',
  rate_limited: 'Çox kod istədin. Bir az sonra yenidən cəhd et.',
  blocked: 'Çox səhv kod daxil edildi. 15 dəqiqə sonra yenidən cəhd et.',
  invalid: 'Kod səhvdir. Yenidən yoxla.',
  expired: 'Kodun vaxtı bitib. Yeni kod istə.',
  number_mismatch: 'Melodiya başqa nömrə ilə yaradılıb və yalnız ona qoşula bilər.',
  description_required: 'Bir-iki sözlə nə istədiyini yaz.',
  not_ready: 'Melodiya hələ hazır deyil.',
  review_pending: 'Mətn operator tərəfindən yoxlanılır. Təsdiqdən sonra SMS ilə xəbər verəcəyik.',
  too_many_checks: 'Çox tez-tez yoxlama. Bir dəqiqə gözlə.',
  unauthorized: 'Sessiyanın vaxtı bitib. Yenidən daxil ol.',
};
export const errText = (code?: string) => (code && ERRORS[code]) || 'Nəsə alınmadı. Yenidən cəhd et.';
ERRORS.busy = 'Melodiya hələ hazırlanır. Hazır olandan sonra silə bilərsən.';

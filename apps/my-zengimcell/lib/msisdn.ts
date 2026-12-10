// Azercell numbers: prefixes 050, 051, 010 (spec 06: other operators are rejected).
export const AZERCELL_PREFIXES = ['50', '51', '10'] as const;

export type MsisdnCheck =
  | { ok: true; msisdn: string }
  | { ok: false; reason: 'format' | 'operator' };

/** Normalises user input to E.164 without "+", e.g. "994501234567". */
export function parseMsisdn(input: string): MsisdnCheck {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.startsWith('994')) d = d.slice(3);
  else if (d.startsWith('0')) d = d.slice(1);
  if (!/^\d{9}$/.test(d)) return { ok: false, reason: 'format' };
  if (!AZERCELL_PREFIXES.includes(d.slice(0, 2) as (typeof AZERCELL_PREFIXES)[number])) {
    return { ok: false, reason: 'operator' };
  }
  return { ok: true, msisdn: `994${d}` };
}

/** "994501234567" → "+994 50 123 45 67" */
export function formatMsisdn(msisdn: string): string {
  const d = msisdn.replace(/\D/g, '').replace(/^994/, '');
  return `+994 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
}

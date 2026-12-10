import type { Lang, Mode } from './types';

export const MODE_TITLE: Record<Mode, string> = { musiqi: 'Musiqi', seir: 'Şeir', assistent: 'Salamlama' };
export const LANG_LABEL: Record<Lang, string> = { az: 'Azərbaycanca', ru: 'Русский', tr: 'Türkçe' };

/** Short human title for a creation, used in the list, the player and file names. */
export function titleOf(mode: Mode, inputs: Record<string, string | undefined>): string {
  if (mode === 'assistent') return inputs.name ? `${inputs.name}: salamlama` : 'Salamlama';
  const d = (inputs.description ?? '').trim();
  return d ? d.charAt(0).toUpperCase() + d.slice(1, 42) + (d.length > 42 ? '…' : '') : MODE_TITLE[mode];
}

/** Safe ASCII file name: "zengimcell-anama-tebrik-30s.wav". */
export function fileName(title: string, suffix: string, ext: string): string {
  const map: Record<string, string> = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g', İ: 'i' };
  const ru = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.split('');
  const ruL = ['a','b','v','g','d','e','e','zh','z','i','y','k','l','m','n','o','p','r','s','t','u','f','h','ts','ch','sh','sch','','y','','e','yu','ya'];
  const slug = title.toLocaleLowerCase('az').split('').map((c) => map[c] ?? (ru.includes(c) ? ruL[ru.indexOf(c)] : c)).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'melodiya';
  return `zengimcell-${slug}${suffix ? '-' + suffix : ''}.${ext}`;
}

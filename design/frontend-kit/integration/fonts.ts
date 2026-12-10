// app/fonts.ts — подключение шрифтов через next/font (Next.js 13+ App Router)
// Временная замена Lota Grotesque. Когда будут woff2-файлы Lota — см. блок ниже.
import { Inter, Inter_Tight } from 'next/font/google';

export const fontText = Inter({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-text',
  display: 'swap',
});

export const fontDisplay = Inter_Tight({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  weight: ['700', '800', '900'],
  variable: '--font-display',
  display: 'swap',
});

// app/layout.tsx:
//   import { fontText, fontDisplay } from './fonts';
//   <html lang="az" className={`${fontText.variable} ${fontDisplay.variable}`}>

/* ---- Когда появится лицензия Lota Grotesque ----
import localFont from 'next/font/local';
export const fontLota = localFont({
  src: [
    { path: '../public/fonts/LotaGrotesque-Regular.woff2', weight: '400' },
    { path: '../public/fonts/LotaGrotesque-Bold.woff2',    weight: '700' },
    { path: '../public/fonts/LotaGrotesque-Black.woff2',   weight: '900' },
  ],
  variable: '--font-display',   // и --font-text, если Regular покрывает азербайджанские буквы
  display: 'swap',
});
*/

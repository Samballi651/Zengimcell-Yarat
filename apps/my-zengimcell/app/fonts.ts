// From design/frontend-kit/integration/fonts.ts — Inter / Inter Tight until the Lota Grotesque web licence arrives.
import { Inter, Inter_Tight } from 'next/font/google';

export const fontText = Inter({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['400', '500', '600', '700', '800'], variable: '--font-text', display: 'swap' });
export const fontDisplay = Inter_Tight({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: ['700', '800', '900'], variable: '--font-display', display: 'swap' });

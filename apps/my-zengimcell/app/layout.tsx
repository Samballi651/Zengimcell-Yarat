import type { Metadata, Viewport } from 'next';
import { fontDisplay, fontText } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'ZəngimCELL AI', template: '%s · ZəngimCELL AI' },
  description: 'ZəngimCELL AI: öz gözləmə melodiyanı yarat. Mahnı, şeir və ya salamlama, Azərbaycanca, rusca və ya türkcə.',
  robots: { index: false, follow: false }, // dev/test build
};
export const viewport: Viewport = { themeColor: '#5C2483', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={`${fontText.variable} ${fontDisplay.variable}`}>
      <body>{children}</body>
    </html>
  );
}

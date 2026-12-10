import type { Metadata, Viewport } from 'next';
import { fontDisplay, fontText } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'MyZəngimCELL', template: '%s · MyZəngimCELL' },
  description: 'ZəngimCELL şəxsi kabineti: melodiyaların, abunəlik və ZəngimCELL Yarat.',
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

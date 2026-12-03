import type { Metadata } from 'next';
import localFont from 'next/font/local';
import 'katex/dist/katex.min.css';
import './globals.css';
import { Kerangka } from '@/components/Kerangka';

const jakarta = localFont({ src: './fonts/plus-jakarta-sans.woff2', weight: '200 800', display: 'swap', variable: '--font-jakarta' });

export const metadata: Metadata = {
  title: 'TPA Generator',
  description: 'Generator paket tryout dan latol TPA Bappenas 2026 untuk JagoTPA.',
  icons: { icon: '/logo-jagotpa.png' },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body><Kerangka>{children}</Kerangka></body>
    </html>
  );
}

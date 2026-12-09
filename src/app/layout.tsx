import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Cormorant_Garamond } from 'next/font/google';
import { Toast } from '@/components/Chrome';
import './globals.css';

const serif = Cormorant_Garamond({ subsets: ['latin', 'vietnamese'], weight: ['300', '400', '600'], variable: '--font-serif', display: 'swap' });
const sans = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100'),
  title: { default: 'Hũ Thương – Hũ quà tự gói kèm thiệp hạt giống', template: '%s · Hũ Thương' },
  description: 'Hũ quà bánh kẹo và thiệp hạt giống. Dùng hết quà thì gieo thiệp, hũ thành chậu cây. Tự ghép hũ và xem thử bằng AR.',
  openGraph: { siteName: 'Hũ Thương', locale: 'vi_VN', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#EDE6DA', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {children}
        <Toast />
      </body>
    </html>
  );
}

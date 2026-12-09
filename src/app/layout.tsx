import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Fraunces, Patrick_Hand } from 'next/font/google';
import { Toast } from '@/components/Chrome';
import './globals.css';

// Tiêu đề: Fraunces (có trục SOFT cho nét tròn mềm); chữ viết tay: Patrick Hand (thiệp, sticker); nội dung: Be Vietnam Pro
const serif = Fraunces({ subsets: ['latin', 'vietnamese'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--font-serif', display: 'swap' });
const hand = Patrick_Hand({ subsets: ['latin', 'vietnamese'], weight: '400', variable: '--font-hand', display: 'swap' });
const sans = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100'),
  title: { default: 'Hũ Thương – Hũ quà tự gói kèm thiệp hạt giống', template: '%s · Hũ Thương' },
  description: 'Hũ quà bánh kẹo và thiệp hạt giống. Dùng hết quà thì gieo thiệp, hũ thành chậu cây. Tự ghép hũ và xem thử bằng AR.',
  openGraph: { siteName: 'Hũ Thương', locale: 'vi_VN', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#F3EBDD', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${serif.variable} ${sans.variable} ${hand.variable}`}>
      <body>
        {children}
        <Toast />
      </body>
    </html>
  );
}

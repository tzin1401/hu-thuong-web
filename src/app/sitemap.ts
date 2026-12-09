import type { MetadataRoute } from 'next';
import { PRODUCTS } from '@/lib/catalog';

const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100';
const PAGES = ['/', '/tu-ghep-hu', '/huong-dan', '/gui-lai-hu', '/hoi-dap', '/ve-chung-toi',
  '/chinh-sach/giao-hang', '/chinh-sach/doi-tra', '/chinh-sach/thanh-toan', '/chinh-sach/bao-mat'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...PRODUCTS.map((p) => `/san-pham/${p.slug}`)].map((path) => ({ url: base + path }));
}

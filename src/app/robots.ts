import type { MetadataRoute } from 'next';

const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/don-hang', '/dat-hang', '/gio-hang', '/tra-cuu-don'] },
    sitemap: `${base}/sitemap.xml`,
  };
}

import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';

// Phụ lục L.2. 'unsafe-inline' cho script vì trang dựng sẵn (không dùng nonce); blob: cho model-viewer/three.js.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  'frame-src https://www.tiktok.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), xr-spatial-tracking=(self), microphone=(), geolocation=()' },
        ],
      },
      // Đường dẫn đơn có token xem đơn: không gửi referrer ra ngoài
      { source: '/don-hang/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/models/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ];
  },
  async redirects() {
    return [
      { source: '/cua-hang', destination: '/#hu-co-san', permanent: true },
      { source: '/cua-hang/:slug', destination: '/san-pham/:slug', permanent: true },
      { source: '/lien-he', destination: '/hoi-dap#lien-he', permanent: true },
    ];
  },
};

export default nextConfig;

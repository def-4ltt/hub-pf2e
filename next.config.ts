import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Site 100% estático (Cloudflare Pages): as fichas ficam no navegador de cada jogador
  output: 'export',
  images: { unoptimized: true },
};

export default nextConfig;

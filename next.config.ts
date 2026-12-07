import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // URLs com barra no fim, iguais às do site estático (/fotos/, /membros/, /checkin/)
  trailingSlash: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
    ];
  },
  async redirects() {
    // rundept.com.br -> www.rundept.com.br (canonical único)
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'rundept.com.br' }],
        destination: 'https://www.rundept.com.br/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

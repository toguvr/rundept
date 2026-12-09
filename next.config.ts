import type { NextConfig } from 'next';

// Com banco (DATABASE_URL), os formulários e o painel usam a API do próprio site (/api/rd/).
// NEXT_PUBLIC_RD_API ainda pode apontar para outro backend, se um dia for preciso.
const temBanco = !!(process.env.DATABASE_URL || process.env.POSTGRES_URL);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_RD_API: (process.env.NEXT_PUBLIC_RD_API || '').trim() || (temBanco ? '/api/rd/' : '') },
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
      // o check-out agora fica na área do membro (QR codes antigos continuam valendo)
      { source: '/checkin', destination: '/area/#checkout', permanent: false },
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

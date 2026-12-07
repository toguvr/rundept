import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Run Dept. · Crew de corrida de rua',
    short_name: 'Run Dept.',
    description: 'Crew de corrida de rua de Volta Redonda (RJ). Tenda de apoio todo domingo, às 07h00, no Barreira Cravo.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B0B0B',
    theme_color: '#0B0B0B',
    lang: 'pt-BR',
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}

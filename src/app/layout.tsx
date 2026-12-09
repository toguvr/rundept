import type { Metadata, Viewport } from 'next';
import { bricolage, geistMono, contorno } from './fonts';
import { SITE } from '@/config/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: { default: 'Run Dept. · Crew de corrida de rua em Volta Redonda (RJ)', template: '%s · Run Dept.' },
  description:
    'Run Dept. é um crew de corrida de rua de Volta Redonda (RJ). Tenda de apoio ao atleta todo domingo, às 07h00, no Barreira Cravo.',
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico', sizes: '32x32' }],
    apple: '/apple-touch-icon.png',
  },
  formatDetection: { telephone: false },
  other: { 'geo.region': 'BR-RJ', 'geo.placename': 'Volta Redonda' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0B0B0B',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${geistMono.variable} ${contorno.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');try{if((JSON.parse(localStorage.getItem('rd-sessao')||'null')||{}).token)document.documentElement.classList.add('logado')}catch(e){}" }} />
        {children}
      </body>
    </html>
  );
}

import { Bricolage_Grotesque, Geist_Mono } from 'next/font/google';
import localFont from 'next/font/local';

// Fontes auto-hospedadas pelo Next (sem chamada ao Google no navegador), com display: swap.
export const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-bricolage',
  display: 'swap',
});

export const geistMono = Geist_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-geist-mono',
  display: 'swap',
});

// Bricolage 200 só com as letras de "run dept hard miles", para o texto que passa por trás do vidro.
export const contorno = localFont({
  src: '../fonts/bricolage-200-contorno.woff2',
  weight: '200',
  variable: '--font-contorno',
  display: 'swap',
  preload: true,
});

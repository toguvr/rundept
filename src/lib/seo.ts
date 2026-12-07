import type { Metadata } from 'next';
import { SITE } from '@/config/site';

type PageSeo = { title: string; description: string; path: string; image?: string; imageAlt?: string; ogTitle?: string; ogDescription?: string };

/** Metadata padrão de uma página: canonical, Open Graph e Twitter. */
export function pageMetadata(p: PageSeo): Metadata {
  const image = p.image ?? '/og-image.jpg';
  return {
    title: { absolute: p.title },
    description: p.description,
    alternates: { canonical: p.path },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: SITE.name,
      url: p.path,
      title: p.ogTitle ?? p.title,
      description: p.ogDescription ?? p.description,
      images: [{ url: image, width: 1200, height: 630, alt: p.imageAlt ?? 'O crew da Run Dept. correndo numa avenida de Volta Redonda' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: p.ogTitle ?? p.title,
      description: p.ogDescription ?? p.description,
      images: [image],
    },
  };
}

export const ORG_ID = `${SITE.url}/#org`;

export const PLACE_BARREIRA = {
  '@type': 'Place',
  name: 'Barreira Cravo',
  address: { '@type': 'PostalAddress', addressLocality: 'Volta Redonda', addressRegion: 'RJ', addressCountry: 'BR' },
};

export function breadcrumb(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Início', path: '/' }, ...items].map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name, item: SITE.url + it.path,
    })),
  };
}

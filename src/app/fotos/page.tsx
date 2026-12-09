import type { Metadata } from 'next';
import { SITE } from '@/config/site';
import { getLinks } from '@/lib/config';
import { pageMetadata, breadcrumb } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Checker from '@/components/Checker';

export const metadata: Metadata = pageMetadata({
  title: 'Fotos de hoje · Run Dept. · Corrida de rua em Volta Redonda',
  description: 'Correu com a Run Dept. ou passou na tenda do Barreira Cravo, em Volta Redonda? Encontre e compre suas fotos de hoje no Foco Radical.',
  path: '/fotos/',
  image: '/og-fotos.jpg',
  imageAlt: 'Fotos de hoje · Run Dept. · Busque sua foto de hoje',
  ogTitle: 'Fotos de hoje · Run Dept.',
  ogDescription: 'Busque sua foto de hoje: corrida, tenda e sessões da Run Dept.',
});

/* Página que vai para os clientes (rundept.com.br/fotos): um botão só, que leva ao evento no Foco Radical. */
// o link do evento vem do painel /admin e muda a cada evento
export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export default async function Fotos() {
  const L = await getLinks();
  const link = L.fotos;
  return (
    <div className="fotos-page">
      <JsonLd data={breadcrumb([{ name: 'Fotos', path: '/fotos/' }])} />
      <main className="gate">
        <div className="gcard">
          <header className="gtop">
            <a href="/" aria-label="Run Dept., início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
            </a>
            <a className="back" href="/">← Voltar ao site</a>
          </header>
          <div className="gbody">
            <div>
              <p className="k">Fotos</p>
              <h1 className="gtitle">Fotos de <span style={{ whiteSpace: 'nowrap' }}>hoje<i className="dot" /></span></h1>
              {L.fotosEvento && <p className="ev"><i aria-hidden="true" /><span>{L.fotosEvento}</span></p>}
              <p className="lead">As fotos da tenda e das sessões da Run Dept. ficam no Foco Radical. O botão abaixo leva direto pro evento certo: é só achar as suas e comprar por lá.</p>
              {link
                ? <a className="buy" href={link} target="_blank" rel="noopener">Buscar minha foto de hoje <i aria-hidden="true">↗</i></a>
                : <a className="buy" aria-disabled="true">Buscar minha foto de hoje <i aria-hidden="true">↗</i></a>}
              {!link && <p className="small">As fotos de hoje ainda estão sendo publicadas. Volta mais tarde ou acompanha o aviso no {SITE.instagramHandle}.</p>}
              <ol className="steps">
                <li><b>01</b>Toca no botão e abre o evento no Foco Radical.</li>
                <li><b>02</b>Procura suas fotos (dá pra buscar com uma selfie).</li>
                <li><b>03</b>Compra, baixa e posta marcando {SITE.instagramHandle}.</li>
              </ol>
            </div>
            <figure className="photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/img/hero-tenda-sm.webp" alt="Corredores passando em frente à tenda Run Dept. no Barreira Cravo" width={880} height={1100} fetchPriority="high" />
            </figure>
          </div>
          <footer className="gfoot"><span>Run Dept. · Department of Hard Miles</span><a href={SITE.instagram} target="_blank" rel="noopener">{SITE.instagramHandle}</a></footer>
        </div>
      </main>
      <Checker />
    </div>
  );
}

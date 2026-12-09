import type { Metadata } from 'next';
import { SITE } from '@/config/site';
import { getLinks } from '@/lib/config';
import { pageMetadata, breadcrumb } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Checker from '@/components/Checker';
import CadastroForm from '@/components/CadastroForm';

export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export const metadata: Metadata = pageMetadata({
  title: 'Fazer cadastro · Run Dept. · Crew de corrida em Volta Redonda',
  description: 'Faça seu cadastro na Run Dept., crew de corrida de rua de Volta Redonda: ganhe seu número no crew, seu card com foto em Conhecer membros e acesso à área do membro para somar seus km.',
  path: '/cadastro/',
  ogTitle: 'Fazer cadastro · Run Dept.',
  ogDescription: 'Seu número no crew, seu card com foto e a área do membro para somar seus km.',
});

export default async function Cadastro() {
  const L = await getLinks();
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Fazer cadastro', path: '/cadastro/' }])} />
      <main className="shell cad">
        <div className="scard">
          <header className="stop">
            <a href="/" aria-label="Run Dept., início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
            </a>
            <a className="back" href="/">← Voltar ao site</a>
          </header>
          <div className="sbody cadgrid">
            <CadastroForm whatsapp={L.whatsappGrupo || L.instagram} />
          </div>
          <footer className="sfoot"><span>Run Dept. · Department of Hard Miles</span><a href={SITE.instagram} target="_blank" rel="noopener">{SITE.instagramHandle}</a></footer>
        </div>
      </main>
      <Checker />
    </>
  );
}

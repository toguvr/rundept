import type { Metadata } from 'next';
import { SITE } from '@/config/site';
import { getLinks } from '@/lib/config';
import { pageMetadata, breadcrumb } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Checker from '@/components/Checker';
import CadastroForm from '@/components/CadastroForm';

export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export const metadata: Metadata = pageMetadata({
  title: 'Monte seu card de membro · Run Dept. · Crew de corrida em Volta Redonda',
  description: 'Já está no grupo ou acabou de chegar? Monte seu card de membro da Run Dept., crew de corrida de rua de Volta Redonda, com foto, nome e Instagram e ganhe seu número no crew.',
  path: '/cadastro/',
  ogTitle: 'Monte seu card de membro · Run Dept.',
  ogDescription: 'Foto, nome, Instagram e seu número no crew. Pra quem já está no grupo e pra quem está chegando.',
});

export default async function Cadastro() {
  const L = await getLinks();
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Membros', path: '/membros/' }, { name: 'Monte seu card', path: '/cadastro/' }])} />
      <main className="shell cad">
        <div className="scard">
          <header className="stop">
            <a href="/" aria-label="Run Dept., início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
            </a>
            <a className="back" href="/membros/">← Ver membros</a>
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

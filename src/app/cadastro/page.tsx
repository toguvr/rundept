import type { Metadata } from 'next';
import { SITE } from '@/config/site';
import { pageMetadata, breadcrumb } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import SubShell from '@/components/SubShell';
import CadastroForm from '@/components/CadastroForm';

export const metadata: Metadata = pageMetadata({
  title: 'Monte seu card de membro · Run Dept.',
  description: 'Já está no grupo ou acabou de chegar? Monte seu card de membro da Run Dept. com foto, nome e Instagram e ganhe seu número no crew.',
  path: '/cadastro/',
  ogTitle: 'Monte seu card de membro · Run Dept.',
  ogDescription: 'Foto, nome, Instagram e seu número no crew. Pra quem já está no grupo e pra quem está chegando.',
});

export default function Cadastro() {
  return (
    <SubShell bodyClass="sbody cgrid cad" back={{ href: '/membros/', label: '← Ver membros' }}>
      <JsonLd data={breadcrumb([{ name: 'Monte seu card', path: '/cadastro/' }])} />
      <CadastroForm whatsapp={SITE.whatsappGrupo || SITE.instagram} />
    </SubShell>
  );
}

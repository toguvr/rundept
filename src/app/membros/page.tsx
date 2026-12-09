import type { Metadata } from 'next';
import { getMembros } from '@/lib/crew';
import { pageMetadata, breadcrumb, ORG_ID } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import SubShell from '@/components/SubShell';
import MembersGrid from '@/components/MembersGrid';

export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export const metadata: Metadata = pageMetadata({
  title: 'Membros · Run Dept. · Crew de corrida de rua de Volta Redonda',
  description: 'Quem corre com a Run Dept.: foto, nome, Instagram e km de cada membro do crew de corrida de rua de Volta Redonda (RJ).',
  path: '/membros/',
  ogTitle: 'Membros · Run Dept.',
  ogDescription: 'Quem corre com a Run Dept.: os membros do crew de Volta Redonda.',
});

export default async function Membros() {
  const { membros, exemplo } = await getMembros();
  const reais = membros.filter(m => m.nome && !/^nome do membro$/i.test(m.nome));
  const ld = [
    breadcrumb([{ name: 'Membros', path: '/membros/' }]),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Membros da Run Dept.',
      itemListElement: reais.map((m, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Person',
          name: m.nome,
          memberOf: { '@id': ORG_ID },
          ...(m.instagram ? { sameAs: `https://www.instagram.com/${String(m.instagram).replace(/^@/, '')}/` } : {}),
          ...(m.funcao ? { jobTitle: m.funcao } : {}),
        },
      })),
    },
  ];
  return (
    <SubShell>
      <JsonLd data={ld} />
      <MembersGrid
        membros={membros}
        intro={
          <div>
            <p className="k">Membros</p>
            <h1 className="ttl">Quem corre com a <span className="nw">gente<i className="dot" /></span></h1>
            <p className="lead2">{membros.length} {membros.length === 1 ? 'corredor' : 'corredores'} no crew. Cada um no seu ritmo, todo mundo junto.</p>
            {exemplo && <span className="sample">Exemplo de estrutura: as fotos e os nomes reais entram pelo painel.</span>}
          </div>
        }
      />
      <div className="join"><p>Quer aparecer aqui<i className="dot" style={{ background: 'var(--paper)' }} /></p><a className="go" href="/cadastro/">Monte seu card <i aria-hidden="true">→</i></a></div>
    </SubShell>
  );
}

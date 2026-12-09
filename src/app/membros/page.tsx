import type { Metadata } from 'next';
import SubShell from '@/components/SubShell';
import MembersGrid from '@/components/MembersGrid';

/* Conhecer membros: só para quem está logado. A lista vem do cliente com o token da sessão. */
export const metadata: Metadata = {
  title: 'Conhecer membros · Run Dept.',
  description: 'Área dos membros da Run Dept.: conheça quem corre com o crew.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/membros/' },
};

export default function Membros() {
  return (
    <SubShell back={{ href: '/#membros', label: '← Site' }}>
      <MembersGrid />
    </SubShell>
  );
}

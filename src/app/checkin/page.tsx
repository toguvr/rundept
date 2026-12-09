import type { Metadata } from 'next';
import { getStats } from '@/lib/crew';
import { pageMetadata, breadcrumb } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import SubShell from '@/components/SubShell';
import KmCounter from '@/components/KmCounter';
import CheckinForm from '@/components/CheckinForm';

export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export const metadata: Metadata = pageMetadata({
  title: 'Check-out do treino · Run Dept. · Corrida de rua em Volta Redonda',
  description: 'Check-out do treino da Run Dept.: coloca o km que você fez e soma no seu card e na conta do crew de corrida de rua de Volta Redonda.',
  path: '/checkin/',
  ogTitle: 'Check-out do treino · Run Dept.',
  ogDescription: 'Check-out do treino da Run Dept.: coloca o km que você fez e soma no seu card e na conta do crew.',
});

export default async function Checkin() {
  const stats = await getStats();
  return (
    <SubShell bodyClass="sbody cgrid">
      <JsonLd data={breadcrumb([{ name: 'Check-out do treino', path: '/checkin/' }])} />
      <div>
        <p className="k">Check-out do treino</p>
        <h1 className="ttl">Soma teu <span className="nw">km<i className="dot" /></span></h1>
        <p className="lead2">Terminou o treino? Coloca quantos quilômetros você fez. Todo mundo começa do zero: o km soma no seu card de membro e na conta do crew.</p>
        <KmCounter stats={stats} variant="checkin" />
      </div>
      <CheckinForm />
    </SubShell>
  );
}

import SubShell from '@/components/SubShell';

export const metadata = { title: 'Página não encontrada', robots: { index: false } };

export default function NotFound() {
  return (
    <SubShell>
      <p className="k">404</p>
      <h1 className="ttl">Saiu do <span className="nw">percurso<i className="dot" /></span></h1>
      <p className="lead2" style={{ marginBottom: 28 }}>Essa página não existe. Volta pro início e corre com a gente.</p>
      <a className="go" href="/">Voltar ao início <i aria-hidden="true">→</i></a>
    </SubShell>
  );
}

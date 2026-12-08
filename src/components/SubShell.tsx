import { SITE } from '@/config/site';
import Checker from './Checker';

/* Moldura das páginas internas (/membros, /checkin e /cadastro): card escuro com logo e "voltar". */
export default function SubShell({ children, bodyClass = 'sbody', back = { href: '/#membros', label: '← Voltar ao site' } }: { children: React.ReactNode; bodyClass?: string; back?: { href: string; label: string } }) {
  return (
    <>
      <main className="shell">
        <div className="scard">
          <header className="stop">
            <a href="/" aria-label="Run Dept., início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
            </a>
            <a className="back" href={back.href}>{back.label}</a>
          </header>
          <div className={bodyClass}>{children}</div>
          <footer className="sfoot"><span>Run Dept. · Department of Hard Miles</span><a href={SITE.instagram} target="_blank" rel="noopener">{SITE.instagramHandle}</a></footer>
        </div>
      </main>
      <Checker />
    </>
  );
}

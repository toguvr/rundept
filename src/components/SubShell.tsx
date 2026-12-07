import { SITE } from '@/config/site';
import Checker from './Checker';

/* Moldura das páginas internas (/membros e /checkin): card escuro com logo e "voltar". */
export default function SubShell({ children, bodyClass = 'sbody' }: { children: React.ReactNode; bodyClass?: string }) {
  return (
    <>
      <main className="shell">
        <div className="scard">
          <header className="stop">
            <a href="/" aria-label="Run Dept., início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
            </a>
            <a className="back" href="/#membros">← Voltar ao site</a>
          </header>
          <div className={bodyClass}>{children}</div>
          <footer className="sfoot"><span>Run Dept. · Department of Hard Miles</span><a href={SITE.instagram} target="_blank" rel="noopener">{SITE.instagramHandle}</a></footer>
        </div>
      </main>
      <Checker />
    </>
  );
}

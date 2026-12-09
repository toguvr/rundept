import { SITE } from '@/config/site';

export default function Footer() {
  return (
    <footer className="foot">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={120} height={30} loading="lazy" />
        <p>© {new Date().getFullYear()} Run Dept. · Crew de corrida de rua · Barreira Cravo, Volta Redonda, RJ</p>
      </div>
      <nav aria-label="Rodapé">
        <ul>
          <li><a href="/#quem-somos">Quem somos</a></li>
          <li><a href="/#a-tenda">A tenda</a></li>
          <li><a href="/#agenda">Agenda</a></li>
          <li><a href="/#acoes">Ações</a></li>
          <li><a href="/fotos/">Fotos</a></li>
          <li><a href="/#membros">Membros</a></li>
          <li><a href="/cadastro/">Fazer cadastro</a></li>
          <li><a href="/area/">Área do membro</a></li>
          <li><a href={SITE.instagram} target="_blank" rel="noopener me">Instagram</a></li>
        </ul>
      </nav>
    </footer>
  );
}

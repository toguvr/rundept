'use client';
import { useEffect, useRef } from 'react';

export type CardHome = { numero: number | null; nome: string; foto: string; funcao?: string };

const cod = (n: unknown) => String(Number(n)).padStart(2, '0');
const ini = (n: string) => String(n || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
// fotos do site têm versão pequena (-sm.webp); as enviadas pelo membro já vêm no tamanho do card
function src(f: string) {
  if (!f) return '';
  if (/^(https?:)?\/\//.test(f)) return f;
  const u = f.startsWith('/') ? f : '/' + f;
  return u.replace(/\.webp$/, '-sm.webp');
}

function Card({ m, logado, copia }: { m: CardHome; logado: boolean; copia?: boolean }) {
  const s = src(m.foto);
  return (
    <li aria-hidden={copia || undefined}>
      <a className="cc" href={logado ? `/membros/#n${cod(m.numero)}` : undefined} tabIndex={copia ? -1 : undefined}>
        <span className="cph">
          <span className="n">Nº {cod(m.numero)}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s ? <img src={s} alt={copia ? '' : m.nome} width={416} height={520} loading="lazy" /> : <span className="ini">{ini(m.nome)}</span>}
        </span>
        <span className="ci"><b>{m.nome}</b>{m.funcao ? <span className="fn">{m.funcao}</span> : null}</span>
      </a>
    </li>
  );
}

/* Cards do crew passando (pausa com o dedo ou o mouse em cima). Os cards vêm renderizados do servidor. */
export default function CrewMarquee({ membros, logado = false }: { membros: CardHome[]; logado?: boolean }) {
  const mq = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);

  // poucos membros: repete até encher a faixa
  let lista = membros;
  while (lista.length && lista.length < 8) lista = lista.concat(membros);

  useEffect(() => {
    const box = mq.current, tr = track.current;
    if (!box || !tr) return;
    // logado neste aparelho: o card leva para Conhecer membros
    if (document.documentElement.classList.contains('logado'))
      tr.querySelectorAll<HTMLAnchorElement>('a.cc').forEach((a, i) => { a.href = `/membros/#n${cod(lista[i % lista.length]?.numero)}`; });
    // com "reduzir movimento" ligado (padrão em muitos Windows) a faixa anda, só que mais devagar
    const vel = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.025 : 0.04;
    let x = 0, half = tr.scrollWidth / 2, pausa = false, ate = 0, last = 0, visivel = true, raf = 0;
    const ro = new ResizeObserver(() => { half = tr.scrollWidth / 2; }); ro.observe(tr);
    const on = () => { pausa = true; }, off = () => { pausa = false; }, toque = () => { ate = performance.now() + 2500; };
    box.addEventListener('mouseenter', on); box.addEventListener('mouseleave', off);
    box.addEventListener('focusin', on); box.addEventListener('focusout', off);
    box.addEventListener('touchstart', toque, { passive: true });
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }); io.observe(box);
    const anda = (t: number) => {
      const dt = Math.min(64, t - (last || t)); last = t;
      if (visivel && !pausa && t > ate && half) { x -= dt * vel; if (-x >= half) x += half; tr.style.transform = `translate3d(${x}px,0,0)`; }
      raf = requestAnimationFrame(anda);
    };
    raf = requestAnimationFrame(anda);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [lista]);

  if (!membros.length) return null;
  return (
    <div className="crew-mq" ref={mq} aria-label="Membros do crew">
      <ul ref={track}>
        {lista.map((m, i) => <Card key={'a' + i} m={m} logado={logado} />)}
        {lista.map((m, i) => <Card key={'b' + i} m={m} logado={logado} copia />)}
      </ul>
    </div>
  );
}

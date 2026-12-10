'use client';
import { useEffect, useRef } from 'react';

export type CardHome = { numero: number | null; nome: string; foto: string; presencas?: number };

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
      <a className="cc" draggable={false} href={logado ? `/membros/#n${cod(m.numero)}` : undefined} tabIndex={copia ? -1 : undefined}>
        <span className="cph">
          <span className="n">Nº {cod(m.numero)}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s ? <img src={s} alt={copia ? '' : m.nome} width={416} height={520} loading="lazy" draggable={false} /> : <span className="ini">{ini(m.nome)}</span>}
        </span>
        <span className="ci"><b>{m.nome}</b><small>{m.presencas ? `${m.presencas} ${m.presencas === 1 ? 'presença' : 'presenças'} no mês` : 'Sem presença no mês ainda'}</small></span>
      </a>
    </li>
  );
}

/* Cards do crew passando, na ordem de quem marcou mais presença no mês. Dá pra arrastar pro lado (dedo, mouse ou
   trackpad) para achar alguém mais rápido; solto, a faixa continua andando sozinha. Os cards vêm renderizados do servidor. */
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
    // mantém x dentro de uma volta da faixa (ela é a lista duas vezes), pros dois lados
    const volta = () => { if (!half) return; while (x > 0) x -= half; while (-x >= half) x += half; };
    const pinta = () => { volta(); tr.style.transform = `translate3d(${x}px,0,0)`; };
    const on = () => { pausa = true; }, off = () => { pausa = false; }, segura = () => { ate = performance.now() + 2500; };
    box.addEventListener('mouseenter', on); box.addEventListener('mouseleave', off);
    box.addEventListener('focusin', on); box.addEventListener('focusout', off);
    // arrastar com o dedo ou o mouse; ao soltar, a faixa desliza um pouco (inércia) e depois volta a andar sozinha
    let arr: { id: number; x0: number; xi: number; mexeu: boolean; px: number; pt: number } | null = null, inercia = 0;
    const desce = (e: PointerEvent) => { if (e.button > 0) return; arr = { id: e.pointerId, x0: e.clientX, xi: x, mexeu: false, px: e.clientX, pt: e.timeStamp }; inercia = 0; segura(); };
    const move = (e: PointerEvent) => {
      if (!arr || e.pointerId !== arr.id) return;
      const dx = e.clientX - arr.x0;
      if (!arr.mexeu && Math.abs(dx) > 6) { arr.mexeu = true; try { box.setPointerCapture(e.pointerId); } catch { /* ok */ } box.classList.add('arrastando'); }
      if (!arr.mexeu) return;
      const dt = Math.max(1, e.timeStamp - arr.pt); inercia = (e.clientX - arr.px) / dt; arr.px = e.clientX; arr.pt = e.timeStamp;
      x = arr.xi + dx; pinta(); segura();
    };
    const sobe = (e: PointerEvent) => {
      if (!arr || e.pointerId !== arr.id) return;
      const mexeu = arr.mexeu; arr = null; box.classList.remove('arrastando'); segura();
      if (mexeu) { const trava = (ev: MouseEvent) => { ev.preventDefault(); ev.stopPropagation(); }; box.addEventListener('click', trava, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', trava, { capture: true }), 50); }
      else inercia = 0;
    };
    const cancela = () => { arr = null; inercia = 0; box.classList.remove('arrastando'); };
    box.addEventListener('pointerdown', desce); box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', sobe); box.addEventListener('pointercancel', cancela);
    // trackpad ou shift + rodinha: rola a faixa de lado
    const roda = (e: WheelEvent) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (!d) return; e.preventDefault(); x -= d; inercia = 0; pinta(); segura(); };
    box.addEventListener('wheel', roda, { passive: false });
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }); io.observe(box);
    const anda = (t: number) => {
      const dt = Math.min(64, t - (last || t)); last = t;
      if (!arr && Math.abs(inercia) > 0.02) { x += inercia * dt; inercia *= Math.pow(0.95, dt / 16); pinta(); segura(); }
      else if (visivel && !pausa && !arr && t > ate && half) { x -= dt * vel; pinta(); }
      raf = requestAnimationFrame(anda);
    };
    raf = requestAnimationFrame(anda);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      box.removeEventListener('pointerdown', desce); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', sobe);
      box.removeEventListener('pointercancel', cancela); box.removeEventListener('wheel', roda);
      box.removeEventListener('mouseenter', on); box.removeEventListener('mouseleave', off); box.removeEventListener('focusin', on); box.removeEventListener('focusout', off);
    };
  }, [lista]);

  if (!membros.length) return null;
  return (
    <>
      <div className="crew-mq" ref={mq} aria-label="Membros do crew, na ordem de quem marcou mais presença no mês">
      <ul ref={track}>
        {lista.map((m, i) => <Card key={'a' + i} m={m} logado={logado} />)}
        {lista.map((m, i) => <Card key={'b' + i} m={m} logado={logado} copia />)}
      </ul>
      </div>
      <p className="mq-dica">Na frente, quem marcou mais presença no mês. Arrasta pro lado pra se achar.</p>
    </>
  );
}

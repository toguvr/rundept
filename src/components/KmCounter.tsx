'use client';
import { useEffect, useRef } from 'react';
import { countUp, fmt } from '@/lib/crew-client';
import type { Stats } from '@/lib/types';

/* Contador "km corridos juntos". O número vem renderizado do servidor (bom para o Google)
   e anima subindo quando entra na tela. */
export default function KmCounter({ stats, variant }: { stats: Stats | null; variant: 'home' | 'checkin' }) {
  const num = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = num.current, b = box.current;
    if (!el || !b || !stats || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.textContent = fmt(0);
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { countUp(el, stats.km); io.disconnect(); } });
    io.observe(b);
    // o check-out avisa quando o total muda
    const onUpdate = (e: Event) => {
      const s = (e as CustomEvent<Stats>).detail;
      countUp(el, s.km, 900);
      b.querySelector('[data-km-checkins]')!.textContent = fmt(s.checkins);
      b.querySelector('[data-km-corredores]')!.textContent = fmt(s.corredores);
    };
    if (variant === 'checkin') window.addEventListener('rd:stats', onUpdate);
    return () => { io.disconnect(); window.removeEventListener('rd:stats', onUpdate); };
  }, [stats, variant]);

  const value = stats ? fmt(stats.km) : '—';

  if (variant === 'home') {
    return (
      <div className="kmc" ref={box}>
        <p className="num" style={{ margin: 0 }}><span ref={num}>{value}</span><small>km</small></p>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '.18em', textTransform: 'uppercase', color: '#f1d6d6' }}>corridos juntos pelo crew</p>
        {stats?.exemplo && <span className="sample" style={{ color: '#e7c9c9' }}>Número de exemplo.</span>}
      </div>
    );
  }
  return (
    <div className="kmc" ref={box} style={{ marginTop: 34 }}>
      <p className="k">Km corridos juntos</p>
      <p className="num" style={{ margin: 0 }}><span ref={num}>{value}</span><small>km</small></p>
      <div className="meta">
        <span><b data-km-checkins>{stats ? fmt(stats.checkins) : '—'}</b> treinos</span>
        <span><b data-km-corredores>{stats ? fmt(stats.corredores) : '—'}</b> corredores</span>
      </div>
      {stats?.exemplo && <span className="sample">Começa do zero quando a planilha for ligada.</span>}
    </div>
  );
}

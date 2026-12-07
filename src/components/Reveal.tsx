'use client';
import { useEffect } from 'react';

/** Faz os blocos .rv aparecerem ao rolar (sem JS, eles já ficam visíveis: ver .js-rv no CSS). */
export default function Reveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.rv:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(
      es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    );
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

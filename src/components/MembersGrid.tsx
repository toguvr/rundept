'use client';
import { useEffect, useMemo, useState } from 'react';
import { fmt } from '@/lib/crew-client';
import type { Membro } from '@/lib/types';

const cod = (n: unknown) => String(Number(n)).padStart(2, '0');
const ini = (n: string) => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const temNum = (m: Membro) => m.numero !== null && m.numero !== undefined && (m.numero as unknown) !== '' && !isNaN(Number(m.numero));

function Foto({ m }: { m: Membro }) {
  const src = String(m.foto || '').trim();
  if (!src) return <span className="ini" aria-hidden="true">{ini(m.nome)}<i /></span>;
  const external = /^(https?:)?\/\//.test(src);
  const url = external || src.startsWith('/') ? src : '/' + src;
  const sm = !external && url.endsWith('.webp') ? url.replace(/\.webp$/, '-sm.webp') : '';
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={sm || url} srcSet={sm ? `${sm} 416w, ${url} 800w` : undefined} sizes={sm ? '(min-width:700px) 240px, 48vw' : undefined} alt={m.nome} width={416} height={520} loading="lazy" />;
}

/* Grade de membros: vem renderizada do servidor; aqui só entram a busca e o destaque do "meu card" (#n24). */
export default function MembersGrid({ membros, intro }: { membros: Membro[]; intro: React.ReactNode }) {
  const [q, setQ] = useState('');
  const [mine, setMine] = useState('');

  useEffect(() => {
    const pick = () => {
      let code = (location.hash.match(/^#n(\d{1,4})$/) || [])[1] || '';
      if (!code) { try { code = JSON.parse(localStorage.getItem('rd-membro') || '{}').codigo || ''; } catch { /* ignora */ } }
      if (!code) return;
      setMine(cod(code));
      if (location.hash) requestAnimationFrame(() => document.getElementById('n' + cod(code))?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    };
    pick();
    addEventListener('hashchange', pick);
    return () => removeEventListener('hashchange', pick);
  }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return membros;
    const tn0 = t.replace(/^n[ºo°]?\s*/, ''); const tn = /^\d+$/.test(tn0) ? String(Number(tn0)) : '';
    return membros.filter(m => String(m.nome).toLowerCase().includes(t) || String(m.instagram).toLowerCase().includes(t) || (tn !== '' && String(m.numero) === tn));
  }, [q, membros]);

  return (
    <>
      <div className="mtop">
        {intro}
        <label className="field search">Buscar<input type="search" placeholder="Nome, @instagram ou Nº" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} /></label>
      </div>
      <ul className="grid" aria-live="polite">
        {!list.length && <li className="empty">{membros.length ? 'Ninguém encontrado com esse nome ou número.' : 'Os membros aparecem aqui em breve.'}</li>}
        {list.map((m, i) => {
          const nn = temNum(m) ? cod(m.numero) : '';
          const ig = String(m.instagram || '').replace(/^@/, '');
          return (
            <li key={nn || i} id={nn ? 'n' + nn : undefined} className={`mcard${m.destaque ? ' pro' : ''}${nn && nn === mine ? ' me' : ''}`}>
              <div className="mph">{nn && <span className="mnum">Nº {nn}</span>}<Foto m={m} /></div>
              <div className="minfo">
                <b>{m.nome}</b>
                {ig && <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noopener">@{ig}</a>}
                {m.funcao && <span className="fn">{m.funcao}</span>}
                {m.destaque && <span className="hl">{m.destaque}</span>}
                {m.desde && !m.destaque && <small>No crew desde {m.desde}</small>}
                <span className="mkm"><b>{fmt(Number(m.km) || 0)}</b> km com o crew</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

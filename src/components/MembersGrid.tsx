'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SITE } from '@/config/site';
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

type Estado = 'carregando' | 'fora' | 'dentro';

type RdAvatar = { ler: (c: string) => unknown; cena: (c: string) => HTMLElement; revezar: (el: HTMLElement, o?: Record<string, number>) => () => void };
let avatarJs: Promise<RdAvatar | null> | null = null;
function carregaAvatar(): Promise<RdAvatar | null> {
  const w = window as unknown as { RD_AVATAR?: RdAvatar };
  if (w.RD_AVATAR) return Promise.resolve(w.RD_AVATAR);
  return avatarJs || (avatarJs = new Promise(ok => {
    const sc = document.createElement('script'); sc.src = '/assets/js/avatar.js?v=20261211';
    sc.onload = () => ok(w.RD_AVATAR || null); sc.onerror = () => ok(null);
    document.head.appendChild(sc);
  }));
}

function sessao(): { token?: string } {
  try { return JSON.parse(localStorage.getItem('rd-sessao') || 'null') || {}; } catch { return {}; }
}

/* Conhecer membros: só para quem está logado. A lista vem de POST /api/rd {action:'membros', token}. */
export default function MembersGrid() {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [membros, setMembros] = useState<Membro[]>([]);
  const [erro, setErro] = useState('');
  const [q, setQ] = useState('');
  const [mine, setMine] = useState('');
  const [hash, setHash] = useState('');

  useEffect(() => {
    setHash(location.hash);
    const token = sessao().token;
    if (!token || !SITE.api) { setEstado('fora'); return; }
    setEstado('dentro');
    fetch(SITE.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'membros', token }) })
      .then(r => r.json())
      .then(d => {
        if (d && d.sair) {
          try { localStorage.removeItem('rd-sessao'); } catch { /* ignora */ }
          document.documentElement.classList.remove('logado');
          setEstado('fora');
          return;
        }
        if (!d || d.ok === false) { setErro((d && d.erro) || 'Não deu para carregar os membros agora.'); return; }
        const lista: Membro[] = Array.isArray(d) ? d : Array.isArray(d.membros) ? d.membros : [];
        setMembros(lista.slice().sort((a, b) => (Number(a.numero ?? 9999)) - (Number(b.numero ?? 9999))));
      })
      .catch(() => setErro('Não deu para carregar os membros agora.'));
  }, []);

  useEffect(() => {
    if (estado !== 'dentro' || !membros.length) return;
    const pick = () => {
      setHash(location.hash);
      let code = (location.hash.match(/^#n(\d{1,4})$/) || [])[1] || '';
      if (!code) { try { code = String(JSON.parse(localStorage.getItem('rd-sessao') || '{}').codigo || ''); } catch { /* ignora */ } }
      if (!code) return;
      setMine(cod(code));
      if (location.hash) requestAnimationFrame(() => document.getElementById('n' + cod(code))?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    };
    pick();
    addEventListener('hashchange', pick);
    return () => removeEventListener('hashchange', pick);
  }, [estado, membros]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return membros;
    const tn0 = t.replace(/^n[ºo°]?\s*/, ''); const tn = /^\d+$/.test(tn0) ? String(Number(tn0)) : '';
    return membros.filter(m => String(m.nome).toLowerCase().includes(t) || String(m.instagram || '').toLowerCase().includes(t) || (tn !== '' && String(m.numero) === tn));
  }, [q, membros]);

  // personagem: no card, a foto e o personagem (num cenário de Volta Redonda) se revezam
  const gridRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = gridRef.current;
    if (!ul || !list.some(m => m.avatar)) return;
    let vivo = true; const paras: (() => void)[] = [];
    carregaAvatar().then(AV => {
      if (!AV || !vivo) return;
      ul.querySelectorAll<HTMLElement>('.mph[data-av]').forEach((d, i) => {
        const c = d.dataset.av || ''; if (!AV.ler(c)) return;
        d.querySelectorAll('.rd-cena').forEach(x => x.remove());
        d.appendChild(AV.cena(c));
        paras.push(AV.revezar(d, { atraso: (i % 4) * 1100 }));
      });
    });
    return () => { vivo = false; paras.forEach(f => f()); ul.querySelectorAll('.rd-cena').forEach(x => x.remove()); };
  }, [list]);

  if (estado === 'carregando') return <p className="empty">Carregando…</p>;

  if (estado === 'fora') return (
    <>
      <div className="mgate">
        <p className="k">Conhecer membros</p>
        <h1 className="ttl">Só pra quem é do <span className="nw">crew<i className="dot" /></span></h1>
        <p className="lead2">Entra na sua área para conhecer todo mundo que corre com a gente. Ainda não tem cadastro? Leva um minuto.</p>
        <div className="gbtn"><a className="go" href={'/area/?volta=membros' + hash}>Entrar <i aria-hidden="true">→</i></a><a className="pill" href="/cadastro/">Fazer cadastro</a></div>
        <ul className="gfake" aria-hidden="true"><li /><li /><li /><li /></ul>
      </div>
      <div className="join"><p>Quer aparecer aqui<i className="dot" style={{ background: 'var(--paper)' }} /></p><span style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><a className="go" href="/cadastro/">Fazer cadastro <i aria-hidden="true">→</i></a><a className="pill" href="/area/">Entrar</a></span></div>
    </>
  );

  return (
    <>
      <div className="mtop">
        <div>
          <p className="k">Membros</p>
          <h1 className="ttl">Quem corre com a <span className="nw">gente<i className="dot" /></span></h1>
          <p className="lead2">{membros.length ? `${membros.length} ${membros.length === 1 ? 'corredor' : 'corredores'}` : '—'} no crew. Cada um no seu ritmo, todo mundo junto.</p>
        </div>
        <label className="field search">Buscar<input type="search" placeholder="Nome, @instagram ou Nº" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} /></label>
      </div>
      <ul className="grid" aria-live="polite" ref={gridRef}>
        {erro && <li className="empty">{erro}</li>}
        {!erro && !list.length && <li className="empty">{membros.length ? 'Ninguém encontrado com esse nome ou número.' : 'Carregando…'}</li>}
        {list.map((m, i) => {
          const nn = temNum(m) ? cod(m.numero) : '';
          const ig = String(m.instagram || '').replace(/^@/, '');
          return (
            <li key={nn || i} id={nn ? 'n' + nn : undefined} className={`mcard${nn && nn === mine ? ' me' : ''}`}>
              <div className="mph" data-av={m.avatar || undefined}>{nn && <span className="mnum">Nº {nn}</span>}<Foto m={m} /></div>
              <div className="minfo">
                <b>{m.nome}</b>
                {ig && <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noopener">@{ig}</a>}
                {m.desde && <small>No crew desde {m.desde}</small>}
                <span className="mkm"><b>{fmt(Number(m.km) || 0)}</b> km pela tenda</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

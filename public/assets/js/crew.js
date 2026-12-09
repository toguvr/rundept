/* Run Dept. — dados do crew: km somados, check-in e membros.
   Fonte: o app da planilha (RD_CONFIG.api). Sem ele, usa os arquivos de exemplo em assets/data/. */
window.RD_CREW = (() => {
  const C = window.RD_CONFIG || {};
  const base = document.currentScript ? new URL('../data/', document.currentScript.src).href : 'assets/data/';
  const api = C.api || '';
  const getJSON = async url => (await fetch(url, { cache: 'no-store' })).json();

  async function stats() {
    try { return api ? await getJSON(api + '?action=stats') : await getJSON(base + 'stats.json'); }
    catch (e) { return null; }
  }
  async function membros() {
    try { return api ? await getJSON(api + '?action=membros') : await getJSON(base + 'membros.json'); }
    catch (e) { return []; }
  }
  // POST como text/plain: não dispara preflight e o Apps Script devolve JSON legível
  async function send(data) {
    if (!api) return { ok: false, semApi: true };
    try {
      const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      return await r.json();
    } catch (e) {
      try { await fetch(api, { method: 'POST', mode: 'no-cors', body: JSON.stringify(data) }); } catch (e2) {}
      return { ok: true, semResposta: true };
    }
  }
  const fmt = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

  // anima um número subindo
  function countUp(el, to, ms = 1400) {
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // preenche qualquer bloco [data-km] da página
  async function fillStats() {
    const blocks = document.querySelectorAll('[data-km]');
    if (!blocks.length) return;
    const s = await stats();
    blocks.forEach(b => {
      const num = b.querySelector('[data-km-num]');
      if (!s) { if (num) num.textContent = '—'; return; }
      const run = () => countUp(num, s.km);
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { run(); io.disconnect(); } });
        io.observe(b);
      } else run();
      const set = (k, v) => { const el = b.querySelector(`[data-km-${k}]`); if (el) el.textContent = v; };
      set('checkins', fmt(s.checkins));
      set('corredores', fmt(s.corredores));
      const ex = b.querySelector('[data-km-exemplo]'); if (ex) ex.hidden = !s.exemplo;
    });
  }
  document.addEventListener('DOMContentLoaded', fillStats);

  // login da área do membro: fica salvo no aparelho (o servidor renova a cada uso)
  const KEY = 'rd-sessao';
  const sessao = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} },
    clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
  if ((sessao.get() || {}).token) document.documentElement.classList.add('logado');
  // quem já está logado vê "Minha área" no lugar de "Entrar"
  document.addEventListener('DOMContentLoaded', () => {
    const s = sessao.get(); if (!s || !s.token) return;
    document.querySelectorAll('[data-entrar]').forEach(a => { const l = a.querySelector('.lbl') || a; l.textContent = 'Minha área'; });
  });

  return { stats, membros, send, fmt, countUp, sessao };
})();

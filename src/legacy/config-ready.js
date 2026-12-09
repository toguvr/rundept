/* Links do painel /admin: busca na planilha e sobrescreve os padrões acima.
   Fica 5 minutos guardado no navegador para o site abrir rápido. */
window.RD_CONFIG_READY = (function () {
  const C = window.RD_CONFIG;
  if (!C.api) return Promise.resolve(C);
  const aplica = o => { Object.keys(o || {}).forEach(k => { C[k] = o[k]; }); return C; };
  try {
    const c = JSON.parse(sessionStorage.getItem('rd-config') || 'null');
    if (c && Date.now() - c.t < 5 * 60 * 1000) return Promise.resolve(aplica(c.config));
  } catch (e) {}
  return Promise.race([
    fetch(C.api + '?action=config').then(r => r.json()).then(o => {
      if (!o || !o.ok) return C;
      try { sessionStorage.setItem('rd-config', JSON.stringify({ t: Date.now(), config: o.config })); } catch (e) {}
      return aplica(o.config);
    }),
    new Promise(res => setTimeout(() => res(C), 4000))
  ]).catch(() => C);
})();

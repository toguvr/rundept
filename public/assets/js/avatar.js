/* Run Dept. — personagem personalizado (pixel art montado em camadas). Versão de teste.
   Código: sexo.camisa.short.pele.olhos.rosto.cabelo.boné.barba.óculos.tênis.tatuagens
   ex.: "m.1.3.4.1.2.11.10.8.9.6.17-33"  (0 = sem; tatuagens separadas por "-") */
window.RD_AVATAR = (() => {
  const V = '?v=20261211';   // troque quando as imagens do personagem mudarem (o navegador guarda /assets por 7 dias)
  const base = (document.currentScript && document.currentScript.src || '').replace(/js\/avatar\.js.*$/, 'avatar/');
  const W = 192, H = 384;
  const CAMPOS = ['g', 'camisa', 'short', 'pele', 'olhos', 'rosto', 'cabelo', 'bone', 'barba', 'oculos', 'tenis', 'tatuagens'];
  const T_M = ['Braço direito fechado', 'Braço esquerdo fechado', 'Dois braços fechados', 'Peito', 'Antebraços', 'Perna', 'Pescoço e mão', 'Tribal no braço',
    'Folhas no antebraço', 'Meio braço geométrico', 'Andorinhas no peito', 'Mandala no ombro', 'Perna fechada', 'Escrita na costela', '"Rd." no antebraço', 'Joelhos e panturrilhas',
    'Teia, âncora e estrela', 'Andorinha, adaga e pin-up', 'Braço direito old school', 'Braço esquerdo old school', 'Dois braços old school', 'Águia no peito', 'Pescoço e cruz no dedo', 'Old school completo',
    'Pantera na coxa', 'Adaga na canela', 'Teias nos joelhos', 'Andorinha e estrela', 'Perna direita fechada', 'Perna esquerda fechada', 'Duas pernas fechadas', 'Flash nas pernas',
    '"RUN DEPT" na barriga', 'Caveira de boi', 'Rosa com estrela', 'Ramos na clavícula', '"RUN DEPT" em vermelho', 'Carta e dados', 'Tronco completo', 'Águia na barriga'];
  const T_F = ['Braço direito fechado', 'Braço esquerdo fechado', 'Dois braços fechados', 'Peito', 'Antebraços', 'Perna', 'Pescoço e mão', 'Tribal no braço',
    'Flores no antebraço', 'Braço fechado', 'Mandala na coxa', 'Escrita na clavícula', 'Ombro floral', 'Tornozelos', '"Rd." no antebraço', 'Meio braço fineline',
    'Teia e estrela', 'Andorinha, rosa e pin-up', 'Braço direito old school', 'Braço esquerdo old school', 'Dois braços old school', 'Coxa old school', 'Clavícula e cruz no dedo', 'Old school completo',
    'Rosa e adaga na coxa', 'Pantera na coxa', 'Teias nos joelhos', 'Andorinha e estrela', 'Perna direita fechada', 'Perna esquerda fechada', 'Duas pernas fechadas', 'Flash nas pernas',
    '"RUN DEPT" na barriga', 'Ramos na clavícula', 'Rosa no esterno', 'Caveira de boi', '"RUN DEPT" vermelho na costela', 'Andorinhas no quadril', 'Tronco completo', 'Borboleta na barriga'];
  const OPCOES = {
    g: { nome: 'Corpo', itens: [['m', 'Masculino'], ['f', 'Feminino']] },
    camisa: { nome: 'Camisa', sem: 'Sem camisa', m: ['Regata preta "Rd."', 'Camiseta vermelha "Run Dept."', 'Singlet de prova', 'Manga longa "Run Dept."', 'Corta-vento vermelho', 'Oversized "Rd."', 'Regata cavada vermelha', 'Moletom "Rd."'],
      f: ['Top vermelho "Rd."', 'Cropped "Run Dept."', 'Regata nadador "Rd."', 'Camiseta vermelha "Run Dept."', 'Manga longa "Run Dept."', 'Corta-vento vermelho', 'Colete de corrida', 'Top com alças cruzadas'] },
    short: { nome: 'Short', m: ['Short split "Rd."', 'Short 5" vermelho', 'Short de treino', 'Short com bermuda de compressão', 'Legging longa', 'Legging 3/4', 'Calça de moletom vermelha', 'Short largo "Rd."'],
      f: ['Short preto "Rd."', 'Legging vermelha "Run Dept."', 'Bermuda de ciclista', 'Saia de corrida', 'Legging 3/4', 'Short split vermelho', 'Legging com faixa vermelha', 'Short com bermuda vermelha'] },
    pele: { nome: 'Pele', itens: ['Muito clara', 'Clara', 'Oliva clara', 'Bronzeada', 'Morena', 'Morena escura', 'Negra', 'Negra retinta'] },
    olhos: { nome: 'Olhos', itens: ['Castanhos', 'Escuros', 'Mel', 'Verdes', 'Azuis', 'Cinzas', 'Azul-claros'] },
    rosto: { nome: 'Rosto', itens: ['Tranquilo', 'Sorrisão', 'Focado', 'Suave', 'Lábios marcados', 'Meio sorriso', 'Cansado e feliz', 'Piscadinha'] },
    cabelo: { nome: 'Cabelo', sem: 'Careca', m: ['Raspado', 'Degradê cacheado', 'Twists', 'Black power', 'Rabo de cavalo', 'Cacheado curto', 'Tranças', 'Ondulado claro',
      'Máquina zero', 'Máquina com risco', 'Degradê baixo', 'Social curto', 'Caesar', 'Espetado', 'Platinado', 'Moicano curto'],
      f: ['Liso longo', 'Ondulado longo', 'Cacheado volumoso', 'Black power', 'Chanel', 'Pixie', 'Rabo de cavalo alto', 'Rabo baixo', 'Tranças boxeadora', 'Franja desfiada', 'Dreads', 'Coque alto',
      'Liso longo escuro', 'Ondulado longo escuro', 'Cacheado volumoso escuro', 'Black power escuro', 'Chanel escuro', 'Pixie escuro', 'Rabo de cavalo alto escuro', 'Rabo baixo escuro', 'Tranças boxeadora escuras', 'Franja desfiada escura', 'Dreads escuros', 'Coque alto escuro'] },
    bone: { nome: 'Boné', sem: 'Sem boné', itens: ['Boné 5 painéis preto', 'Boné vermelho', 'Viseira', 'Bucket vermelho', 'Boné para trás', 'Faixa vermelha', 'Gorro', 'Trucker',
      'Boné preto "Rd."', 'Boné vermelho "Rd."', 'Viseira "Run Dept."', 'Bucket "Rd."', 'Boné para trás preto', 'Faixa "Rd."', 'Gorro "Rd."', 'Trucker "Run Dept."'] },
    barba: { nome: 'Barba', sem: 'Sem barba', itens: ['Por fazer', 'Curta', 'Lenhador', 'Cavanhaque', 'Bigode', 'Contorno', 'Bigode + mosca', 'Cheia'] },
    oculos: { nome: 'Óculos', sem: 'Sem óculos', itens: ['Esportivo espelhado', 'Máscara vermelha', 'Redondo de grau', 'Retangular de grau', 'Wayfarer', 'Grandão', 'Aviador', 'Na testa',
      'Esportivo branco', 'Quadrado branco', 'Meia armação espelhado', 'Máscara azul', 'Redondo amarelo', 'Clubmaster', 'Futurista prata', 'Esportivo vermelho'] },
    tenis: { nome: 'Tênis', sem: 'Descalço', itens: ["Modelo 01 · laranja com verde", "Modelo 02 · verde-limão", "Modelo 03 · vermelho com azul", "Modelo 04 · laranja", "Modelo 05 · azul-claro com coral", "Modelo 06 · vermelho", "Modelo 07 · azul com rosa", "Modelo 08 · cinza com verde-limão", "Modelo 09 · vermelho com coral", "Modelo 10 · grafite com laranja", "Modelo 11 · roxo com verde-limão", "Modelo 12 · azul com branco", "Modelo 13 · laranja", "Modelo 14 · verde-limão com verde", "Modelo 15 · branco com cinza", "Modelo 16 · cinza", "Modelo 17 · branco com laranja", "Modelo 18 · verde-limão com verde", "Modelo 19 · branco com azul", "Modelo 20 · azul-claro", "Modelo 21 · verde com azul", "Modelo 22 · vermelho com laranja", "Modelo 23 · cinza com grafite", "Modelo 24 · azul-claro com roxo", "Modelo 25 · vermelho", "Modelo 26 · grafite com verde-limão", "Modelo 27 · vermelho com branco", "Modelo 28 · branco com amarelo", "Modelo 29 · amarelo com laranja", "Modelo 30 · azul com vermelho", "Modelo 31 · branco com rosa", "Modelo 32 · azul", "Modelo 33 · verde-limão com branco", "Modelo 34 · coral com vermelho", "Modelo 35 · azul", "Modelo 36 · verde-limão com verde", "Modelo 37 · laranja com branco", "Modelo 38 · azul-claro", "Modelo 39 · branco com coral", "Modelo 40 · verde com branco", "Modelo 41 · vermelho com branco", "Modelo 42 · grafite com cinza", "Modelo 43 · amarelo com rosa", "Modelo 44 · azul com coral", "Modelo 45 · verde-limão com amarelo", "Modelo 46 · branco com roxo", "Modelo 47 · branco com laranja", "Modelo 48 · grafite com azul", "Modelo 49 · branco com cinza", "Modelo 50 · rosa com amarelo", "Modelo 51 · vermelho com coral", "Modelo 52 · verde com azul-claro", "Modelo 53 · verde com azul-claro", "Modelo 54 · laranja com branco", "Modelo 55 · roxo com rosa", "Modelo 56 · azul-claro com branco", "Modelo 57 · vermelho com branco", "Modelo 58 · verde-limão", "Modelo 59 · branco com verde-limão", "Modelo 60 · branco com azul", "Modelo 61 · grafite com coral", "Modelo 62 · azul-claro com verde", "Modelo 63 · branco com roxo", "Modelo 64 · grafite com azul-claro"] },
    tatuagens: { nome: 'Tatuagens', m: T_M, f: T_F, grupos: [['Braços e corpo', 1, 16], ['Old school', 17, 24], ['Pernas', 25, 32], ['Tronco', 33, 40]] }
  };
  const OLHOS = [null, [52, 32, 22], [176, 112, 40], [60, 140, 74], [62, 122, 200], [128, 140, 150], [110, 186, 236]];
  const PADRAO = { g: 'm', camisa: 1, short: 1, pele: 5, olhos: 1, rosto: 1, cabelo: 0, bone: 0, barba: 0, oculos: 0, tenis: 3, tatuagens: [] };
  const MAX = { camisa: 8, short: 8, pele: 8, olhos: 7, rosto: 8, cabelo: 16, bone: 16, barba: 8, oculos: 16, tenis: 64 };
  // o corpo feminino tem os próprios cabelos e não tem barba
  const max = (k, g) => g === 'f' && k === 'cabelo' ? 24 : g === 'f' && k === 'barba' ? 0 : MAX[k];

  function ler(cod) {
    if (!cod) return null;
    if (typeof cod === 'object') return Object.assign({}, PADRAO, cod, { tatuagens: [...(cod.tatuagens || [])] });
    const p = String(cod).trim().split('.'); if (p.length < 3) return null;
    const o = Object.assign({}, PADRAO, { tatuagens: [] });
    CAMPOS.forEach((k, i) => {
      const v = p[i]; if (v === undefined || v === '') return;
      if (k === 'g') o.g = v === 'f' ? 'f' : 'm';
      else if (k === 'tatuagens') o.tatuagens = v.split('-').map(Number).filter(n => n >= 1 && n <= 40);
      else o[k] = Math.max(0, parseInt(v, 10) || 0);
    });
    Object.keys(MAX).forEach(k => { o[k] = Math.min(max(k, o.g), o[k]); });
    ['short', 'pele', 'olhos', 'rosto'].forEach(k => { if (!o[k]) o[k] = PADRAO[k]; });
    return o;
  }
  const codigo = o => CAMPOS.map(k => k === 'tatuagens' ? ((o.tatuagens || []).join('-') || '0') : (o[k] ?? PADRAO[k])).join('.');

  const cache = {};
  const img = n => cache[n] || (cache[n] = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = base + n + '.png' + V; }));
  let peles = null;
  const pele = () => peles || (peles = fetch(base + 'pele.json' + V).then(r => r.json()).catch(() => null));
  const ehPele = (r, g, b) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (mx < 77 || d < 1) return false;
    let h; if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
    const s = d / mx; return h > 8 && h < 42 && s > 0.22 && s < 0.85;
  };
  const quadro = (ctx, im, i) => { if (im && i >= 0) ctx.drawImage(im, i * W, 0, W, H, 0, 0, W, H); };
  const tela = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; return [t, t.getContext('2d', { willReadFrequently: true })]; };

  async function desenhar(cv, cod) {
    const o = ler(cod) || Object.assign({}, PADRAO, { tatuagens: [] }), g = o.g;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false;
    const [corpo, cam, sho, rosto, iris, cab, bon, bar, ocu, ten, tat, P] = await Promise.all([
      img('corpo_' + g), o.camisa ? img('camisa_' + g) : null, img('short_' + g), img('rosto_' + g), o.olhos > 1 ? img('iris_' + g) : null,
      o.cabelo ? img('cabelo_' + g) : null, o.bone ? img('bone_' + g) : null, o.barba && g === 'm' ? img('barba_' + g) : null, o.oculos ? img('oculos_' + g) : null,
      o.tenis ? img('tenis') : null, o.tatuagens.length ? img('tatuagem_' + g) : null, pele()]);
    ctx.clearRect(0, 0, W, H);
    quadro(ctx, corpo, 0); quadro(ctx, sho, o.short - 1); quadro(ctx, cam, o.camisa - 1); quadro(ctx, rosto, o.rosto - 1);
    const d = ctx.getImageData(0, 0, W, H), px = d.data;
    const pc = new Uint8Array(W * H);                       // onde é pele (antes do tom), para recortar as tatuagens
    for (let i = 0, j = 0; i < px.length; i += 4, j++) pc[j] = px[i + 3] > 128 && ehPele(px[i], px[i + 1], px[i + 2]) ? 1 : 0;
    // cor dos olhos
    if (iris && OLHOS[o.olhos - 1]) {
      const [t, tx] = tela(); quadro(tx, iris, o.rosto - 1); const m = tx.getImageData(0, 0, W, H).data, c = OLHOS[o.olhos - 1];
      for (let i = 0; i < px.length; i += 4) if (m[i + 3] > 128) { const l = (px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114) / 62;
        px[i] = Math.min(255, c[0] * l); px[i + 1] = Math.min(255, c[1] * l); px[i + 2] = Math.min(255, c[2] * l); }
    }
    // tom de pele pela luminância
    const lut = P && P.luts && P.luts[o.pele - 1];
    if (lut) for (let i = 0, j = 0; i < px.length; i += 4, j++) {
      if (!pc[j]) continue; const c = lut[Math.round(px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114)];
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
    }
    ctx.putImageData(d, 0, 0);
    // várias tatuagens ao mesmo tempo, só sobre a pele que aparece
    if (tat) {
      const [t, tx] = tela(); o.tatuagens.forEach(n => quadro(tx, tat, n - 1));
      const td = tx.getImageData(0, 0, W, H);
      for (let i = 0, j = 0; i < td.data.length; i += 4, j++) if (!pc[j]) td.data[i + 3] = 0;
      tx.putImageData(td, 0, 0); ctx.drawImage(t, 0, 0);
    }
    quadro(ctx, ten, o.tenis - 1);
    quadro(ctx, bar, o.barba - 1);
    if (cab && bon) {   // com boné, o cabelo some debaixo da copa
      const [t, tx] = tela(); quadro(tx, bon, o.bone - 1); const bd = tx.getImageData(0, 0, W, H).data;
      let x0 = W, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bd[(y * W + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; }
      tx.clearRect(0, 0, W, H); quadro(tx, cab, o.cabelo - 1);
      const cd = tx.getImageData(0, 0, W, H);
      for (let y = 0; y < y1 - 3; y++) for (let x = x0 + 2; x <= x1 - 2; x++) cd.data[(y * W + x) * 4 + 3] = 0;
      tx.putImageData(cd, 0, 0); ctx.drawImage(t, 0, 0);
    } else quadro(ctx, cab, o.cabelo - 1);
    quadro(ctx, bon, o.bone - 1);
    quadro(ctx, ocu, o.oculos - 1);
    return cv;
  }
  // card: a foto e o personagem se revezam; o personagem aparece num cenário de Volta Redonda (CSN, Praça Brasil, rio)
  const IMG = base.replace(/avatar\/$/, 'img/');
  let estilo = false;
  function css() {
    if (estilo) return; estilo = true;
    const st = document.createElement('style');
    st.textContent = '.rd-cena{position:absolute;inset:0;z-index:1;background-size:cover;background-position:center bottom;opacity:0;transition:opacity .9s ease;pointer-events:none}'
      + '.rd-cena canvas{position:absolute;left:50%;bottom:1.5%;height:86%;width:auto;aspect-ratio:1/2;transform:translateX(-50%);image-rendering:pixelated;image-rendering:crisp-edges;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}'
      + '.rd-pers>.rd-cena{opacity:1}.rd-rev{cursor:pointer}'
      + '@media (prefers-reduced-motion:reduce){.rd-cena{transition:none}}';
    document.head.appendChild(st);
  }
  function cena(cod, grande) {
    css(); const d = document.createElement('div'); d.className = 'rd-cena'; d.setAttribute('aria-hidden', 'true');
    d.style.backgroundImage = 'url(' + IMG + 'cenario-vr' + (grande ? '' : '-sm') + '.webp)';
    d.appendChild(elemento(cod)); return d;
  }
  // alterna a classe rd-pers no card (foto → personagem → foto…); tocar troca na hora
  function revezar(el, o = {}) {
    const R = el._rdRev = { on: false, t: null, tf: o.foto || 4500, tp: o.pers || 4500, vivo: true };
    el.classList.add('rd-rev');
    const set = v => { R.on = v; el.classList.toggle('rd-pers', v); };
    const passo = () => { if (!R.vivo) return; set(!R.on); R.t = setTimeout(passo, R.on ? R.tp : R.tf); };
    R.passo = passo; R.set = set;
    R.t = setTimeout(passo, Math.max(600, R.tf + (o.atraso || 0)));
    if (!el.dataset.rdRev) {
      el.dataset.rdRev = '1';
      el.addEventListener('click', e => { const S = el._rdRev; if (!S || !S.vivo || e.target.closest('a,input,label')) return; clearTimeout(S.t); S.set(!S.on); S.t = setTimeout(S.passo, S.on ? S.tp : S.tf); });
    }
    return () => { R.vivo = false; clearTimeout(R.t); set(false); el.classList.remove('rd-rev'); };
  }
  // miniatura lateral do tênis (desenho do modelo), para a escolha no criador
  const TL = [160, 96];
  async function lado(n) {
    const im = await img('tenis_lado'); const cv = document.createElement('canvas'); cv.width = TL[0]; cv.height = TL[1];
    if (im) cv.getContext('2d').drawImage(im, (n - 1) * TL[0], 0, TL[0], TL[1], 0, 0, TL[0], TL[1]); return cv;
  }
  function elemento(cod, cls) {
    const cv = document.createElement('canvas'); cv.className = 'rd-avatar' + (cls ? ' ' + cls : ''); cv.width = W; cv.height = H;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Personagem do membro'); desenhar(cv, cod); return cv;
  }
  return { W, H, CAMPOS, OPCOES, PADRAO, MAX, max, ler, codigo, desenhar, elemento, cena, revezar, lado };
})();

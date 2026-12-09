import 'server-only';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SITE } from '@/config/site';

/*
  Páginas do handoff servidas como HTML + JS puros (painel, área do membro, tela do objetivo e jogo).
  Só fora do Google (noindex) e sem dependência de SEO, por isso não foram reescritas em React.
  O config.js do handoff vira uma configuração inline vinda de src/config/site.ts; os links do painel
  continuam vindo da API (/api/rd/?action=config), como no original.
*/
const ler = (f: string) => readFileSync(path.join(process.cwd(), 'src/legacy', f), 'utf8');

function configInline() {
  const cfg = {
    fotos: SITE.fotos, fotosEvento: SITE.fotosEvento, whatsappGrupo: SITE.whatsappGrupo,
    agendaCSV: SITE.agendaCSV, api: SITE.api, loja: SITE.loja, doacao: SITE.doacao, instagram: SITE.instagram,
  };
  const js = `window.RD_CONFIG=${JSON.stringify(cfg)};\n${ler('config-ready.js')}`;
  return `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`;
}

export function paginaLegada(arquivo: string) {
  let html = ler(arquivo);
  html = html.replace(/<script src="(?:\.\.\/)+assets\/js\/config\.js"><\/script>/, () => configInline());
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}

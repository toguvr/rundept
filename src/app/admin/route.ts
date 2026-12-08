import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SITE } from '@/config/site';

// Painel /admin: a página do handoff (HTML + JS puros), gerada no build.
// Só troca o config.js por uma configuração inline vinda de src/config/site.ts.
export const dynamic = 'force-static';

export function GET() {
  const html = readFileSync(path.join(process.cwd(), 'src/legacy/admin.html'), 'utf8');
  const cfg = {
    fotos: SITE.fotos, fotosEvento: SITE.fotosEvento, whatsappGrupo: SITE.whatsappGrupo,
    agendaCSV: SITE.agendaCSV, api: SITE.api, loja: SITE.loja, doacao: SITE.doacao, instagram: SITE.instagram,
  };
  const inline = `<script>window.RD_CONFIG=${JSON.stringify(cfg).replace(/</g, '\\u003c')};</script>`;
  const tag = '<script src="../assets/js/config.js"></script>';
  if (!html.includes(tag)) throw new Error('admin.html: tag do config.js não encontrada');
  return new Response(html.replace(tag, inline), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'no-store',
    },
  });
}

import 'server-only';
import { SITE } from '@/config/site';
import { temBanco } from '@/db';
import * as R from './repo';

export type Links = {
  fotos: string; fotosEvento: string; whatsappGrupo: string; loja: string; doacao: string; instagram: string;
};

const CHAVES: (keyof Links)[] = ['fotos', 'fotosEvento', 'whatsappGrupo', 'loja', 'doacao', 'instagram'];

/**
 * Links do site. Os de src/config/site.ts são o padrão; com o app da planilha ligado,
 * quem manda é o painel /admin (tabela config do banco).
 */
export async function getLinks(): Promise<Links> {
  const base: Links = {
    fotos: SITE.fotos, fotosEvento: SITE.fotosEvento, whatsappGrupo: SITE.whatsappGrupo,
    loja: SITE.loja, doacao: SITE.doacao, instagram: SITE.instagram,
  };
  if (!temBanco) return base;
  try {
    const cfg = await R.config();
    for (const k of CHAVES) {
      if (!(k in cfg)) continue; // nunca salvo no painel: fica com o padrão
      const v = String(cfg[k] ?? '').trim();
      if (v) base[k] = v;
      // o link das fotos muda a cada evento: vazio no painel = botão desativado ("ainda sendo publicadas")
      else if (k === 'fotos' || k === 'fotosEvento') base[k] = '';
      // os demais, vazios no painel, ficam com o padrão de site.ts
    }
  } catch (e) { console.error('[links]', e); /* banco fora do ar: fica com o padrão */ }
  return base;
}

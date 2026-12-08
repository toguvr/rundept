import 'server-only';
import { SITE } from '@/config/site';

export type Links = {
  fotos: string; fotosEvento: string; whatsappGrupo: string; loja: string; doacao: string; instagram: string;
};

const CHAVES: (keyof Links)[] = ['fotos', 'fotosEvento', 'whatsappGrupo', 'loja', 'doacao', 'instagram'];

/** Quanto tempo (s) os links do painel ficam guardados antes de buscar de novo (o link das fotos muda a cada evento). */
export const REVALIDATE_LINKS = 60;

/**
 * Links do site. Os de src/config/site.ts são o padrão; com o app da planilha ligado,
 * quem manda é o painel /admin (aba Config da planilha).
 */
export async function getLinks(): Promise<Links> {
  const base: Links = {
    fotos: SITE.fotos, fotosEvento: SITE.fotosEvento, whatsappGrupo: SITE.whatsappGrupo,
    loja: SITE.loja, doacao: SITE.doacao, instagram: SITE.instagram,
  };
  if (!SITE.api) return base;
  try {
    const r = await fetch(SITE.api + '?action=config', { next: { revalidate: REVALIDATE_LINKS } });
    const o = await r.json();
    if (o && o.ok && o.config) {
      for (const k of CHAVES) {
        const v = String(o.config[k] ?? '').trim();
        if (v) base[k] = v;
        // o link das fotos muda a cada evento: vazio no painel = botão desativado ("ainda sendo publicadas")
        else if (k === 'fotos' || k === 'fotosEvento') base[k] = '';
        // os demais, vazios no painel, ficam com o padrão de site.ts
      }
    }
  } catch { /* planilha fora do ar: fica com o padrão */ }
  return base;
}

import { revalidatePath } from 'next/cache';
import { temBanco } from '@/db';
import * as R from '@/lib/repo';

/*
  API do site (substitui o app da planilha, com o mesmo contrato):
  GET  ?action=stats|membros|agenda|config
  POST {action: 'cadastro' | 'checkin' | 'admin', ...}  (o painel manda {action:'admin', senha, op, ...})
*/
export const dynamic = 'force-dynamic';

const json = (o: unknown, status = 200, cache = 'no-store') =>
  Response.json(o, { status, headers: { 'Cache-Control': cache } });

// depois de gravar, as páginas são refeitas na próxima visita (sem esperar o tempo de cache)
const atualizaSite = () => revalidatePath('/', 'layout');

export async function GET(req: Request) {
  if (!temBanco) return json({ ok: false, erro: 'Banco não configurado.' }, 503);
  const a = new URL(req.url).searchParams.get('action')?.toLowerCase();
  const cache = 'public, s-maxage=60, stale-while-revalidate=300';
  try {
    if (a === 'stats') return json(await R.stats(), 200, cache);
    if (a === 'membros') return json(await R.membros(false), 200, cache);
    if (a === 'agenda') return json(await R.agenda(), 200, cache);
    if (a === 'config') {
      const c = await R.config();
      return json({ ok: true, config: Object.fromEntries(R.LINKS.map(k => [k, c[k] || ''])) }, 200, cache);
    }
    return json({ ok: false, erro: 'ação desconhecida' }, 400);
  } catch (e) {
    console.error('[api/rd] GET', a, e);
    return json({ ok: false, erro: 'Não deu pra carregar agora.' }, 500);
  }
}

export async function POST(req: Request) {
  if (!temBanco) return json({ ok: false, semApi: true, erro: 'Banco não configurado.' }, 503);
  const texto = await req.text();
  if (texto.length > 4_000_000) return json({ ok: false, erro: 'Foto grande demais.' }, 413);
  let d: Record<string, unknown>;
  try { d = JSON.parse(texto); } catch { return json({ ok: false, erro: 'Pedido inválido.' }, 400); }

  try {
    if (d.action === 'cadastro') return json(await R.cadastro(d));
    if (d.action === 'checkin') { const r = await R.checkin(d); atualizaSite(); return json(r); }
    if (d.action === 'admin') return json(await admin(d));
    return json({ ok: false, erro: 'ação desconhecida' }, 400);
  } catch (e) {
    if (e instanceof R.Erro) return json({ ok: false, erro: e.message });
    console.error('[api/rd] POST', d.action, d.op ?? '', e);
    return json({ ok: false, erro: 'Não deu pra salvar agora. Tenta de novo em instantes.' }, 500);
  }
}

async function admin(d: Record<string, unknown>) {
  if (!(await R.senhaOk(d.senha))) return { ok: false, auth: false, erro: 'Senha incorreta.' };
  const op = d.op;
  if (op === 'login' || op === 'dados') return R.dadosAdmin();
  if (op === 'salvarConfig') { await R.salvarConfig((d.valores || {}) as Record<string, unknown>); atualizaSite(); return R.dadosAdmin('Links salvos. O site já está atualizado.'); }
  if (op === 'salvarAgenda') { await R.salvarAgenda(d.itens); atualizaSite(); return R.dadosAdmin('Agenda salva. O site já está atualizado.'); }
  if (op === 'salvarMembro') {
    const m = (d.membro || {}) as Record<string, unknown>;
    await R.salvarMembro(m); atualizaSite();
    return R.dadosAdmin(`Membro Nº ${String(Number(m.numero)).padStart(2, '0')} salvo. O site já está atualizado.`);
  }
  if (op === 'removerMembro') { await R.removerMembro(d.numero); atualizaSite(); return R.dadosAdmin('Membro removido.'); }
  return { ok: false, erro: 'Operação desconhecida.' };
}

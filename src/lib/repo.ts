import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { and, asc, count, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { apagarFoto, chaveFoto, salvarFoto, urlFoto } from './storage';
import type { AgendaRow, Membro, Stats } from './types';

/*
  Regras de negócio do crew (as mesmas do antigo app da planilha), sobre o Postgres.
  Usado pelas páginas (leitura direta, sem HTTP) e pela rota /api/rd/.
*/
const { membros: M, checkins: C, cadastros: CAD, agenda: A, config: CFG } = schema;

export const KM_MAX = 60;
const TZ = 'America/Sao_Paulo';
export const LINKS = ['fotos', 'fotosEvento', 'whatsappGrupo', 'loja', 'doacao', 'instagram'] as const;

export const normIg = (ig: unknown) => {
  let s = String(ig ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '');
  return s ? (s[0] === '@' ? s : '@' + s).toLowerCase() : '';
};
const txt = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);
const r1 = (n: number) => Math.round(n * 10) / 10;
const cod = (n: number) => String(n).padStart(2, '0');
const hojeBR = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const domingoBR = () => new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date()) === 'Sun';

export { Erro } from './erro';
import { Erro } from './erro';

/* ---------------- leitura ---------------- */
export async function stats(): Promise<Stats> {
  const hoje = hojeBR();
  const [r] = await db().select({
    km: sql<number>`coalesce(sum(${C.km}), 0)`.mapWith(Number),
    checkins: count(),
    corredores: sql<number>`count(distinct ${C.instagram})`.mapWith(Number),
    hojeKm: sql<number>`coalesce(sum(${C.km}) filter (where ${C.dia} = ${hoje}), 0)`.mapWith(Number),
  }).from(C);
  return { km: r1(r.km), checkins: r.checkins, corredores: r.corredores, hojeKm: r1(r.hojeKm) };
}

type MembroAdmin = Membro & { mostrar: 'sim' | 'não'; revisar: 'sim' | '' };

// km de cada membro = soma dos check-outs com o mesmo Instagram
export async function membros(todos: false): Promise<Membro[]>;
export async function membros(todos: true): Promise<MembroAdmin[]>;
export async function membros(todos: boolean): Promise<Membro[] | MembroAdmin[]> {
  const km = db().select({ instagram: C.instagram, km: sql<number>`sum(${C.km})`.as('km') }).from(C).groupBy(C.instagram).as('km');
  const rows = await db().select({ m: M, km: km.km }).from(M)
    .leftJoin(km, eq(km.instagram, M.instagram))
    .where(todos ? undefined : and(eq(M.mostrar, true), eq(M.revisar, false)))
    .orderBy(asc(M.numero));
  return rows.map(({ m, km }) => {
    const o: Membro = {
      numero: m.numero, nome: m.nome, instagram: m.instagram || '', foto: urlFoto(m.foto),
      funcao: m.funcao, destaque: m.destaque, desde: m.desde, km: r1(Number(km || 0)),
    };
    return todos ? { ...o, mostrar: m.mostrar ? 'sim' : 'não', revisar: m.revisar ? 'sim' : '' } : o;
  });
}

export async function agenda(): Promise<AgendaRow[]> {
  const rows = await db().select().from(A).orderBy(asc(A.data), asc(A.id));
  return rows.map(({ id: _id, ...r }) => r);
}

export async function config(): Promise<Record<string, string>> {
  const rows = await db().select().from(CFG);
  return Object.fromEntries(rows.map(r => [r.chave, r.valor]));
}

/* ---------------- cadastro: da home (nome, e-mail, Instagram) ou de /cadastro (com grupo, foto, corrida e marca) ---------------- */
export async function cadastro(d: Record<string, unknown>) {
  const ig = normIg(d.instagram);
  if (!ig || ig.length > 40) throw new Erro('Coloca seu Instagram.');
  const nome = txt(d.nome, 80), email = txt(d.email, 120).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Erro('Confere o e-mail.');
  const funcao = txt(d.funcao, 80), destaque = txt(d.destaque, 80), grupo = txt(d.grupo, 10);
  const mostrar = d.mostrar === 'sim';

  const foto = d.foto ? await salvarFoto(String(d.foto), ig.slice(1)) : '';
  const temCard = !!(foto || funcao || destaque);
  await db().insert(CAD).values({ nome, email, instagram: ig, grupo, funcao, destaque, foto, mostrar });

  return db().transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(4242)`); // um número por vez
    const [atual] = await tx.select().from(M).where(eq(M.instagram, ig));
    if (atual) {
      // quem já tem cadastro mantém o número; o card novo passa por revisão antes de aparecer
      await tx.update(M).set({
        ...(nome && { nome }), ...(email && { email }), ...(foto && { foto }),
        ...(funcao && { funcao }), ...(destaque && { destaque }),
        ...(temCard && { revisar: true }), atualizadoEm: new Date(),
      }).where(eq(M.id, atual.id));
      if (foto && atual.foto) await apagarFoto(atual.foto);
      return { ok: true, numero: atual.numero, codigo: cod(atual.numero), novo: false };
    }
    // fundadores entram pelo painel (00, 01…); o próximo cadastro segue a partir do maior número
    const [{ mx }] = await tx.select({ mx: sql<number>`coalesce(max(${M.numero}), -1)`.mapWith(Number) }).from(M);
    const numero = mx + 1;
    await tx.insert(M).values({
      numero, nome: nome || ig, instagram: ig, email, foto, funcao, destaque,
      desde: hojeBR().slice(0, 4), mostrar, revisar: true,
    });
    return { ok: true, numero, codigo: cod(numero), novo: true };
  });
}

/* ---------------- check-out do treino: domingos e os dias extras definidos no painel ---------------- */
export async function checkin(d: Record<string, unknown>) {
  const dia = hojeBR();
  const extras = String((await config()).diasCheckout || '').split(/[,;\s]+/).filter(Boolean);
  if (!domingoBR() && !extras.includes(dia)) throw new Erro('O check-out abre no domingo da tenda e nos dias de sessão do crew.');
  const km = parseFloat(String(d.km ?? '').replace(',', '.'));
  if (!(km > 0 && km <= KM_MAX)) throw new Erro(`Coloca uma distância entre 0,1 e ${KM_MAX} km.`);
  const ig = normIg(d.instagram);
  if (!ig || ig.length > 40) throw new Erro('Coloca seu Instagram.');

  const novo = await db().insert(C).values({ dia, instagram: ig, nome: txt(d.nome, 80), km: r1(km) })
    .onConflictDoNothing().returning({ id: C.id });
  if (!novo.length) throw new Erro('Você já fez o check-out de hoje. Valeu!');
  const [{ meu }] = await db().select({ meu: sql<number>`coalesce(sum(${C.km}), 0)`.mapWith(Number) }).from(C).where(eq(C.instagram, ig));
  return { ok: true, meuKm: r1(meu), ...(await stats()) };
}

/* ---------------- painel /admin ---------------- */
const hash = (s: string) => createHash('sha256').update(s).digest();
export async function senhaOk(s: unknown) {
  const certa = (process.env.ADMIN_SENHA || '').trim();
  if (!certa) throw new Erro('A senha do painel ainda não foi definida (variável ADMIN_SENHA na Vercel).');
  const ok = timingSafeEqual(hash(String(s ?? '')), hash(certa));
  if (!ok) await new Promise(r => setTimeout(r, 800)); // atrasa quem tenta adivinhar
  return ok;
}

export async function dadosAdmin(aviso = '') {
  const [cfg, ag, ms, st, [{ n }]] = await Promise.all([
    config(), agenda(), membros(true), stats(), db().select({ n: count() }).from(CAD),
  ]);
  return { ok: true, aviso, config: cfg, agenda: ag, membros: ms, stats: st, cadastros: n };
}

export async function salvarConfig(valores: Record<string, unknown>) {
  const chaves = [...LINKS, 'diasCheckout'].filter(k => k in valores);
  for (const chave of chaves) {
    const valor = txt(valores[chave], 500);
    await db().insert(CFG).values({ chave, valor }).onConflictDoUpdate({ target: CFG.chave, set: { valor } });
  }
}

export async function salvarAgenda(itens: unknown) {
  const lista = (Array.isArray(itens) ? itens : []).slice(0, 200)
    .map(r => r as Record<string, unknown>)
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(txt(r.data)) && txt(r.titulo))
    .map(r => ({
      data: txt(r.data, 10), hora: txt(r.hora, 80), titulo: txt(r.titulo, 120), local: txt(r.local, 120),
      tipo: txt(r.tipo, 20).toLowerCase() || 'evento', link: txt(r.link, 500), botao: txt(r.botao, 40), obs: txt(r.obs, 300),
    }));
  await db().transaction(async tx => {
    await tx.delete(A);
    if (lista.length) await tx.insert(A).values(lista);
  });
}

export async function salvarMembro(m: Record<string, unknown>) {
  const num = Number(m.numero);
  const nome = txt(m.nome, 80);
  if (!nome) throw new Erro('Coloca o nome.');
  if (!Number.isInteger(num) || num < 0 || num > 9999) throw new Erro('Número inválido.');
  const orig = m.numeroOriginal === '' || m.numeroOriginal == null ? null : Number(m.numeroOriginal);
  const ig = normIg(m.instagram) || null;

  const [dono] = await db().select({ nome: M.nome, numero: M.numero }).from(M).where(eq(M.numero, num));
  if (dono && dono.numero !== orig) throw new Erro(`O Nº ${cod(num)} já é de ${dono.nome}.`);
  if (ig) {
    const [outro] = await db().select({ nome: M.nome, numero: M.numero }).from(M).where(eq(M.instagram, ig));
    if (outro && outro.numero !== orig) throw new Erro(`O ${ig} já é do Nº ${cod(outro.numero)} (${outro.nome}).`);
  }
  const [antes] = orig === null ? [] : await db().select().from(M).where(eq(M.numero, orig));

  let foto = chaveFoto(txt(m.foto, 500));
  if (m.fotoNova) foto = (await salvarFoto(String(m.fotoNova), `${(ig || '').slice(1) || 'membro'}-${num}`)) || foto;
  const v = {
    numero: num, nome, instagram: ig, foto, funcao: txt(m.funcao, 80), destaque: txt(m.destaque, 80),
    desde: txt(m.desde, 10) || hojeBR().slice(0, 4), mostrar: m.mostrar === 'sim', revisar: m.revisar === 'sim', atualizadoEm: new Date(),
  };
  if (antes) await db().update(M).set(v).where(eq(M.id, antes.id));
  else await db().insert(M).values(v);
  if (antes?.foto && antes.foto !== foto) await apagarFoto(antes.foto);
}

export async function removerMembro(numero: unknown) {
  const [m] = await db().delete(M).where(eq(M.numero, Number(numero))).returning({ foto: M.foto });
  if (m?.foto) await apagarFoto(m.foto);
}

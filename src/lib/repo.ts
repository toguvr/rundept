import 'server-only';
import { createHmac, randomInt } from 'node:crypto';
import QRCode from 'qrcode';
import { SITE } from '@/config/site';
import { and, asc, count, desc, eq, gte, lt, lte, ne, sql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { emailBoasVindas, emailCodigo, temEmail } from './email';
import { Erro } from './erro';
import { confereSenha, espera, hashSenha, iguais, novoCodigo, novoToken, sha256 } from './seguranca';
import { apagarFoto, chaveFoto, salvarFoto, urlFoto } from './storage';
import type { AgendaRow, Stats } from './types';

export { Erro };

/*
  Regras do crew sobre o Postgres. Usado pelas páginas (leitura direta, sem HTTP) e pela rota /api/rd/.
  Contas: e-mail + senha (scrypt), sessão por token (o banco guarda só o sha256), código de 6 dígitos por e-mail
  para o primeiro acesso / esqueci a senha.
*/
const { membros: M, checkins: C, cadastros: CAD, agenda: A, config: CFG, sessoes: S, raspadinhas: RS } = schema;
type Membro = typeof M.$inferSelect;

export const KM_MAX = 60;
const TZ = 'America/Sao_Paulo';
const SESSAO_DIAS = 180;
const CODIGO_MIN = 20;
export const LINKS = ['fotos', 'fotosEvento', 'whatsappGrupo', 'loja', 'doacao', 'instagram'] as const;
const OBJETIVO = ['objetivoKm', 'objetivoTitulo', 'objetivoInicio', 'objetivoFim', 'jornadaKm', 'objetivosConcluidos', 'publiAtivas'] as const;

export const normIg = (ig: unknown) => {
  const s = String(ig ?? '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  return s ? (s[0] === '@' ? s : '@' + s).toLowerCase() : '';
};
const normEmail = (e: unknown) => String(e ?? '').trim().toLowerCase().slice(0, 120);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const txt = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);

/* régua de recompensas do objetivo: cada degrau é um km com a recompensa que ele libera */
export type Degrau = { km: number; recompensa: string; item?: string };
// itens da tenda do jogo que um degrau pode liberar ('' = automático pelo texto da recompensa)
const ITENS_TENDA = ['som', 'cafe', 'bolo', 'galao', 'iso', 'massa', 'banheira', 'massaf', 'nenhum'];
export function normMetas(v: unknown): Degrau[] {
  let lista: unknown = v;
  if (typeof v === 'string') { try { lista = JSON.parse(v || '[]'); } catch { lista = []; } }
  const porKm = new Map<number, Degrau>();
  for (const r of (Array.isArray(lista) ? lista : []).slice(0, 40)) {
    const o = (r ?? {}) as Record<string, unknown>;
    const km = Math.round(Number(String(o.km ?? '').replace(',', '.')) * 10) / 10;
    if (!(km > 0 && km <= 5000)) continue;
    const item = String(o.item ?? '');
    porKm.set(km, { km, recompensa: txt(o.recompensa, 120), ...(ITENS_TENDA.includes(item) ? { item } : {}) });
  }
  return [...porKm.values()].sort((a, b) => a.km - b.km).slice(0, 12);
}
export function normModelos(v: unknown) {
  let lista: unknown = v;
  if (typeof v === 'string') { try { lista = JSON.parse(v || '[]'); } catch { lista = []; } }
  return (Array.isArray(lista) ? lista : []).slice(0, 30)
    .map(r => { const o = (r ?? {}) as Record<string, unknown>; return { nome: txt(o.nome, 60), metas: normMetas(o.metas) }; })
    .filter(m => m.nome && m.metas.length);
}
const r1 = (n: number) => Math.round(n * 10) / 10;
const cod = (n: number) => String(n).padStart(2, '0');
const hojeBR = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const domingoBR = () => new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date()) === 'Sun';
const kmSql = sql<number>`coalesce(sum(${C.km}), 0)`.mapWith(Number);

/* ---------------- leitura pública ---------------- */
export async function stats(): Promise<Stats> {
  const hoje = hojeBR();
  const [r] = await db().select({
    km: kmSql,
    checkins: count(),
    corredores: sql<number>`count(distinct ${C.membroId})`.mapWith(Number),
    hojeKm: sql<number>`coalesce(sum(${C.km}) filter (where ${C.dia} = ${hoje}), 0)`.mapWith(Number),
  }).from(C);
  return { km: r1(r.km), checkins: r.checkins, corredores: r.corredores, hojeKm: r1(r.hojeKm) };
}

const kmPorMembro = () => db().select({ membroId: C.membroId, km: sql<number>`sum(${C.km})`.as('km') }).from(C).groupBy(C.membroId).as('km');

/** Cards da home: quem marcou mais presença (check-outs) no mês vem primeiro. Empate não favorece ninguém: sorteia a ordem. */
export async function membrosHome() {
  const mes = hojeBR().slice(0, 7);
  const pres = db().select({ membroId: C.membroId, n: sql<number>`count(*)`.as('n') }).from(C)
    .where(sql`${C.dia} like ${mes + '-%'}`).groupBy(C.membroId).as('pres');
  const rows = await db().select({ m: M, n: pres.n }).from(M).leftJoin(pres, eq(pres.membroId, M.id))
    .where(and(eq(M.mostrar, true), eq(M.revisar, false), ne(M.foto, '')));
  return rows.map(({ m, n }) => ({ numero: m.numero, nome: m.nome, foto: urlFoto(m.foto), presencas: Number(n || 0), sorteio: Math.random() }))
    .sort((a, b) => b.presencas - a.presencas || a.sorteio - b.sorteio)
    .map(({ sorteio: _s, ...r }) => r);
}

/** Cards liberados. `completo` (só para quem está logado) inclui Instagram e km. */
export async function membrosPublicos(completo: boolean) {
  const km = kmPorMembro();
  const rows = await db().select({ m: M, km: km.km }).from(M).leftJoin(km, eq(km.membroId, M.id))
    .where(and(eq(M.mostrar, true), eq(M.revisar, false), ne(M.foto, ''))).orderBy(asc(M.numero));   // sem foto, o card não aparece
  return rows.map(({ m, km }) => completo
    ? { numero: m.numero, nome: m.nome, instagram: m.instagram || '', foto: urlFoto(m.foto), destaque: m.destaque, desde: m.desde, km: r1(Number(km || 0)), avatar: m.avatar }
    : { numero: m.numero, nome: m.nome, foto: urlFoto(m.foto) });
}

export async function agenda(): Promise<AgendaRow[]> {
  const rows = await db().select().from(A).orderBy(asc(A.data), asc(A.id));
  return rows.map(({ id: _id, ...r }) => r);
}

export async function config(): Promise<Record<string, string>> {
  const rows = await db().select().from(CFG);
  return Object.fromEntries(rows.map(r => [r.chave, r.valor]));
}

/* ---------------- sessão ---------------- */
async function criaSessao(membroId: number) {
  const token = novoToken();
  await db().insert(S).values({ tokenHash: sha256(token), membroId });
  return token;
}

const SAIR = (erro = 'Sua sessão terminou. Entra de novo.') => ({ ok: false, sair: true, erro });

/** Membro dono do token (ou null). Renova o "usado em" no máximo uma vez por dia. */
async function membroDoToken(token: unknown): Promise<Membro | null> {
  const t = String(token ?? '');
  if (t.length < 20 || t.length > 100) return null;
  const [r] = await db().select({ s: S, m: M }).from(S).innerJoin(M, eq(M.id, S.membroId)).where(eq(S.tokenHash, sha256(t)));
  if (!r) return null;
  const idade = Date.now() - r.s.usadoEm.getTime();
  if (idade > SESSAO_DIAS * 864e5) { await db().delete(S).where(eq(S.id, r.s.id)); return null; }
  if (idade > 864e5) await db().update(S).set({ usadoEm: new Date() }).where(eq(S.id, r.s.id));
  return r.m;
}

/* ---------------- presença na tenda (QR da TV) ----------------
  Só o check-out feito pelo QR code da TV conta no objetivo e no jogo. O QR leva um código que muda a cada 30 s
  (vale ~90 s); quem escaneia troca o código por um passe de presença que vale 40 min (dá tempo de entrar na conta).
  Foto do QR mandada no grupo vence em um minuto e meio. Sem passe, o check-out vai só para o histórico da pessoa. */
const QR_JANELA = 30_000, QR_VALE = 3, PASSE_MIN = 40;
const segredoQr = () => sha256(`rd-presenca|${process.env.ADMIN_SENHA || ''}|${process.env.DATABASE_URL || process.env.POSTGRES_URL || ''}`);
const assina = (s: string) => createHmac('sha256', segredoQr()).update(s).digest('base64url');
const codigoQr = (j: number) => assina(`qr:${j}`).slice(0, 12);

/** QR da TV (só vai para a tela logada): SVG com o código da janela atual. */
export async function qrTenda() {
  const url = `${SITE.url}/area/?t=${codigoQr(Math.floor(Date.now() / QR_JANELA))}`;   // curto: QR com quadradinhos maiores
  return QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'L', color: { dark: '#0b0b0b', light: '#ffffff' } });
}

/** Escaneou o QR da TV: troca o código (se ainda vale) por um passe de presença. */
export async function presenca(d: Record<string, unknown>) {
  const t = txt(d.t, 20), j = Math.floor(Date.now() / QR_JANELA);
  const vale = !!t && Array.from({ length: QR_VALE }, (_, i) => codigoQr(j - i)).some(c => iguais(c, t));
  if (!vale) return { ok: false, erro: 'Esse QR code já venceu. Escaneia de novo o da TV, na tenda.' };
  const ate = Date.now() + PASSE_MIN * 60_000;
  return { ok: true, presenca: `${ate}.${assina(`passe:${ate}:${hojeBR()}`).slice(0, 22)}`, ate };
}
const passeOk = (v: unknown) => {
  const [ate, sig] = String(v ?? '').split('.');
  return !!sig && Number(ate) > Date.now() && iguais(sig, assina(`passe:${ate}:${hojeBR()}`).slice(0, 22));
};

async function checkoutAberto() {
  const extras = String((await config()).diasCheckout || '').split(/[,;\s]+/).filter(Boolean);
  return domingoBR() || extras.includes(hojeBR());
}

/** O que a área do membro mostra. */
async function perfil(m: Membro) {
  const [hist, [{ km, treinos }], crew, aberto] = await Promise.all([
    db().select({ dia: C.dia, km: C.km, tempo: C.tempo, carona: C.carona, presencial: C.presencial }).from(C).where(eq(C.membroId, m.id)).orderBy(desc(C.dia)).limit(30),
    db().select({ km: kmSql, treinos: sql<number>`count(*) filter (where not ${C.carona})`.mapWith(Number) }).from(C).where(eq(C.membroId, m.id)),
    stats(),
    checkoutAberto(),
  ]);
  return {
    perfil: {
      numero: m.numero, codigo: cod(m.numero), nome: m.nome, instagram: m.instagram || '', email: m.email,
      foto: urlFoto(m.foto), destaque: m.destaque, avatar: m.avatar,
      mostrar: m.mostrar ? 'sim' : 'não', revisar: m.revisar ? 'sim' : '',
      km: r1(km), treinos, historico: hist.map(h => ({ ...h, km: r1(h.km) })),
      checkoutHoje: hist[0]?.dia === hojeBR(), checkoutTenda: hist[0]?.dia === hojeBR() && hist[0].presencial, checkoutAberto: aberto, kmMax: KM_MAX,
    },
    crew,
  };
}

/* ---------------- cadastro (página /cadastro: cria a conta) ---------------- */
export async function cadastro(d: Record<string, unknown>) {
  const ig = normIg(d.instagram), email = normEmail(d.email), senha = String(d.senha ?? '');
  const nome = txt(d.nome, 80), grupo = txt(d.grupo, 10);
  if (!nome) throw new Erro('Coloca seu nome.');
  if (!emailOk(email)) throw new Erro('Confere o e-mail.');
  if (!ig || ig.length > 40) throw new Erro('Coloca seu Instagram.');
  if (senha.length < 6 || senha.length > 200) throw new Erro('A senha precisa ter pelo menos 6 caracteres.');
  const mostrar = d.mostrar === 'sim';

  const [porEmail] = await db().select({ id: M.id }).from(M).where(eq(M.email, email));
  if (porEmail) return { ok: false, ja: 'email', erro: 'Esse e-mail já tem cadastro.' };
  const [porIg] = await db().select({ id: M.id }).from(M).where(eq(M.instagram, ig));
  if (porIg) return { ok: false, ja: 'instagram', erro: 'Esse Instagram já está no crew. Se é você, entre pelo primeiro acesso com o e-mail que o time cadastrou.' };

  const senhaHash = await hashSenha(senha);
  const foto = d.foto ? await salvarFoto(String(d.foto), ig.slice(1)) : '';
  await db().insert(CAD).values({ nome, email, instagram: ig, grupo, foto, mostrar });

  let m: Membro;
  try {
    m = await db().transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(4242)`); // um número por vez
      // fundadores entram pelo painel (00, 01…); o próximo cadastro segue a partir do maior número
      const [{ mx }] = await tx.select({ mx: sql<number>`coalesce(max(${M.numero}), -1)`.mapWith(Number) }).from(M);
      const [novo] = await tx.insert(M).values({
        numero: mx + 1, nome, instagram: ig, email, senhaHash, foto,
        desde: hojeBR().slice(0, 4), mostrar, revisar: true, // o card passa por uma conferida do time
      }).returning();
      return novo;
    });
  } catch (e) {
    if (foto) await apagarFoto(foto);
    if (String((e as { code?: string }).code) === '23505') return { ok: false, ja: 'email', erro: 'Esse e-mail ou Instagram já tem cadastro.' };
    throw e;
  }
  if (temEmail) await emailBoasVindas(email, nome, cod(m.numero)).catch(e => console.error('[email boas-vindas]', e));
  const token = await criaSessao(m.id);
  return { ok: true, numero: m.numero, codigo: cod(m.numero), novo: true, token, ...(await perfil(m)) };
}

/* ---------------- login ---------------- */
export async function entrar(d: Record<string, unknown>) {
  const email = normEmail(d.email), senha = String(d.senha ?? '');
  const [m] = emailOk(email) ? await db().select().from(M).where(eq(M.email, email)) : [];
  if (m && !m.senhaHash) return { ok: false, primeiro: true, erro: 'Você ainda não criou sua senha. Toque em "Primeiro acesso" para receber um código no e-mail.' };
  if (!m || !(await confereSenha(senha, m.senhaHash))) { await espera(800); return { ok: false, erro: 'E-mail ou senha incorretos.' }; }
  return { ok: true, token: await criaSessao(m.id), ...(await perfil(m)) };
}

export async function codigoSenha(d: Record<string, unknown>) {
  const email = normEmail(d.email);
  if (!emailOk(email)) throw new Erro('Coloca um e-mail válido.');
  const [m] = await db().select().from(M).where(eq(M.email, email));
  if (!m) { await espera(600); throw new Erro('Não achamos esse e-mail no crew. Faça o cadastro ou peça para o time colocar seu e-mail.'); }
  if (m.codigoEnviadoEm && Date.now() - m.codigoEnviadoEm.getTime() < 60_000)
    throw new Erro('Já mandamos um código agora há pouco. Confere a caixa de entrada (e o spam).');
  if (!temEmail) throw new Erro('O envio de e-mail ainda não está ligado. Fala com o time no grupo.');
  const codigo = novoCodigo();
  await db().update(M).set({
    codigoHash: sha256(m.id + ':' + codigo), codigoExpira: new Date(Date.now() + CODIGO_MIN * 60_000),
    codigoTentativas: 0, codigoEnviadoEm: new Date(),
  }).where(eq(M.id, m.id));
  try { await emailCodigo(email, m.nome, codigo); }
  catch (e) { console.error('[email código]', e); throw new Erro('Não deu pra mandar o e-mail agora. Tenta de novo em instantes.'); }
  return { ok: true };
}

export async function novaSenha(d: Record<string, unknown>) {
  const email = normEmail(d.email), codigo = txt(d.codigo, 10).replace(/\D/g, ''), senha = String(d.senha ?? '');
  if (senha.length < 6 || senha.length > 200) throw new Erro('A senha precisa ter pelo menos 6 caracteres.');
  const [m] = emailOk(email) ? await db().select().from(M).where(eq(M.email, email)) : [];
  const invalido = 'Código errado ou vencido. Peça um novo.';
  if (!m || !m.codigoHash || !m.codigoExpira || m.codigoExpira.getTime() < Date.now() || m.codigoTentativas >= 5) { await espera(600); throw new Erro(invalido); }
  if (!iguais(m.codigoHash, sha256(m.id + ':' + codigo))) {
    await db().update(M).set({ codigoTentativas: sql`${M.codigoTentativas} + 1` }).where(eq(M.id, m.id));
    await espera(600); throw new Erro(invalido);
  }
  await db().update(M).set({ senhaHash: await hashSenha(senha), codigoHash: '', codigoExpira: null, codigoTentativas: 0, atualizadoEm: new Date() }).where(eq(M.id, m.id));
  return { ok: true, token: await criaSessao(m.id), ...(await perfil(m)) };
}

export async function sair(d: Record<string, unknown>) {
  const t = String(d.token ?? '');
  if (t) await db().delete(S).where(eq(S.tokenHash, sha256(t)));
  return { ok: true };
}

/* ---------------- área do membro (com token) ---------------- */
export async function eu(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  return m ? { ok: true, ...(await perfil(m)) } : SAIR();
}

/** "52:10", "1:05:20" ou só minutos ("52") -> segundos */
function lerTempo(v: unknown) {
  const t = txt(v, 12);
  if (!t) return 0;
  if (/^\d{1,3}$/.test(t)) return Number(t) * 60;
  if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(t)) return t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
  throw new Erro('Coloca o tempo assim: 52:10 ou 1:05:20.');
}

export async function checkin(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR('Entra na sua área para fazer o check-out.');
  if (!(await checkoutAberto())) throw new Erro('O check-out abre no domingo da tenda e nos dias de sessão do crew.');
  const carona = d.carona === true;
  const km = carona ? 0 : parseFloat(String(d.km ?? '').replace(',', '.'));
  if (!carona && !(km > 0 && km <= KM_MAX)) throw new Erro(`Coloca uma distância entre 0,1 e ${KM_MAX} km.`);
  const tempo = carona ? 0 : lerTempo(d.tempo);
  if (tempo > 12 * 3600) throw new Erro('Confere o tempo.');
  const presencial = passeOk(d.presenca);
  const v = { dia: hojeBR(), membroId: m.id, km: r1(km), tempo, carona, presencial };
  const novo = await db().insert(C).values(v).onConflictDoNothing().returning({ id: C.id });
  if (!novo.length) {
    // já tinha feito pela área (só histórico) e agora escaneou o QR na tenda: passa a contar no objetivo
    const subiu = presencial && (await db().update(C).set({ ...v, criadoEm: new Date() })
      .where(and(eq(C.membroId, m.id), eq(C.dia, v.dia), eq(C.presencial, false))).returning({ id: C.id })).length;
    if (!subiu) throw new Erro('Você já fez o check-out de hoje. Valeu!');
  }
  const kmTx = `${String(r1(km)).replace('.', ',')} km`;
  const aviso = presencial
    ? (carona ? 'Check-out feito: hoje você tá de carona na tenda!' : `${kmTx} somados no objetivo da tenda. Valeu!`)
    : (carona ? 'Carona anotada no seu histórico. Pra aparecer no objetivo, faz pelo QR code da TV na tenda.'
      : `${kmTx} no seu histórico. Pra somar no objetivo da tenda, faz o check-out pelo QR code da TV.`);
  return { ok: true, aviso, ...(await perfil(m)) };
}

export async function meuCard(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR();
  const nome = txt(d.nome, 80);
  if (!nome) throw new Erro('Coloca seu nome.');
  // Instagram: só troca quando vem no pedido; vazio tira do card
  let ig = m.instagram;
  if (d.instagram !== undefined) {
    ig = normIg(d.instagram) || null;
    if (ig && (ig.length > 40 || !/^@[a-z0-9._]{1,30}$/.test(ig))) throw new Erro('Confere o Instagram: só letras, números, ponto e _.');
    if (ig && ig !== m.instagram) {
      const [outro] = await db().select({ numero: M.numero }).from(M).where(eq(M.instagram, ig));
      if (outro && outro.numero !== m.numero) throw new Erro(`O ${ig} já está no card de outro membro. Se é seu, fala com o time.`);
    }
  }
  let foto = m.foto;
  if (d.fotoNova) foto = await salvarFoto(String(d.fotoNova), (m.instagram || '').slice(1) || `membro-${m.numero}`);
  else if (d.removerFoto === true) foto = '';
  // mudou o que aparece no card: passa por uma conferida do time antes de voltar
  const mudou = nome !== m.nome || foto !== m.foto;
  const revisar = m.revisar || mudou;
  const [atual] = await db().update(M).set({ nome, instagram: ig, foto, mostrar: d.mostrar === 'sim', revisar, atualizadoEm: new Date() })
    .where(eq(M.id, m.id)).returning();
  if (foto !== m.foto && m.foto) await apagarFoto(m.foto);
  const aviso = revisar && mudou ? 'Card salvo. Ele aparece depois de uma conferida rápida do time.' : 'Card salvo.';
  return { ok: true, aviso, ...(await perfil(atual)) };
}

/* personagem (assets/js/avatar.js): sexo.camisa.short.pele.olhos.rosto.cabelo.boné.barba.óculos.tênis.tatuagens */
const AV_MAX = [8, 8, 8, 7, 8, 24, 16, 8, 16, 64];   // cabelo: 16 no masculino, 24 no feminino (o avatar.js corta)
export function normAvatar(v: unknown): string {
  const t = String(v ?? '').trim();
  if (!t) return '';
  const p = t.split('.');
  if (p.length !== 12 || !/^[mf]$/.test(p[0])) throw new Erro('Personagem inválido. Monta de novo.');
  const nums = p.slice(1, 11).map((x, i) => {
    const n = /^\d{1,2}$/.test(x) ? Number(x) : -1;
    if (n < 0 || n > AV_MAX[i]) throw new Erro('Personagem inválido. Monta de novo.');
    return n;
  });
  const tat = p[11] === '0' ? [] : p[11].split('-').map(x => (/^\d{1,2}$/.test(x) ? Number(x) : 0));
  if (tat.length > 40 || tat.some(n => n < 1 || n > 40)) throw new Erro('Personagem inválido. Monta de novo.');
  return [p[0], ...nums, [...new Set(tat)].sort((a, b) => a - b).join('-') || '0'].join('.');
}

/** Área do membro: salva (ou tira, se vazio) o personagem. Entra direto, sem conferência. */
export async function meuAvatar(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR();
  const avatar = normAvatar(d.avatar);
  const [atual] = await db().update(M).set({ avatar, atualizadoEm: new Date() }).where(eq(M.id, m.id)).returning();
  return { ok: true, aviso: avatar ? 'Personagem salvo.' : 'Personagem tirado do card.', ...(await perfil(atual)) };
}

export async function trocarSenha(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR();
  const nova = String(d.nova ?? '');
  if (nova.length < 6 || nova.length > 200) throw new Erro('A senha nova precisa ter pelo menos 6 caracteres.');
  if (!(await confereSenha(String(d.atual ?? ''), m.senhaHash))) { await espera(800); throw new Erro('A senha atual não confere.'); }
  await db().update(M).set({ senhaHash: await hashSenha(nova), atualizadoEm: new Date() }).where(eq(M.id, m.id));
  return { ok: true, aviso: 'Senha trocada.' };
}

/** Página Conhecer membros: só para quem está logado. */
export async function membrosLogado(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  return m ? { ok: true, membros: await membrosPublicos(true) } : SAIR();
}

/* ---------------- painel /admin ---------------- */
export async function senhaOk(s: unknown) {
  const certa = (process.env.ADMIN_SENHA || '').trim();
  if (!certa) throw new Erro('A senha do painel ainda não foi definida (variável ADMIN_SENHA na Vercel).');
  const ok = iguais(String(s ?? ''), certa);
  if (!ok) await espera(800); // atrasa quem tenta adivinhar
  return ok;
}

async function membrosAdmin() {
  const km = kmPorMembro();
  const rows = await db().select({ m: M, km: km.km }).from(M).leftJoin(km, eq(km.membroId, M.id)).orderBy(asc(M.numero));
  return rows.map(({ m, km }) => ({
    numero: m.numero, nome: m.nome, instagram: m.instagram || '', email: m.email, temSenha: !!m.senhaHash,
    foto: urlFoto(m.foto), destaque: m.destaque, desde: m.desde,
    mostrar: m.mostrar ? 'sim' : 'não', revisar: m.revisar ? 'sim' : '', km: r1(Number(km || 0)),
  }));
}

export async function dadosAdmin(aviso = '') {
  const [cfg, ag, ms, st, [{ n }]] = await Promise.all([config(), agenda(), membrosAdmin(), stats(), db().select({ n: count() }).from(CAD)]);
  return { ok: true, aviso, config: cfg, agenda: ag, membros: ms, stats: st, cadastros: n, raspadinha: await raspadinhaAdmin(cfg) };
}

export async function salvarConfig(valores: Record<string, unknown>) {
  const v: Record<string, string> = {};
  for (const k of [...LINKS, ...OBJETIVO, 'diasCheckout']) if (k in valores) v[k] = txt(valores[k], 500);
  if ('objetivoMetas' in valores) {
    const metas = normMetas(valores.objetivoMetas);
    if (!metas.length) throw new Erro('Coloca pelo menos uma meta em km.');
    v.objetivoMetas = JSON.stringify(metas);
    v.objetivoKm = String(metas[metas.length - 1].km);   // a última meta é a linha de chegada do jogo
  }
  for (const [chave, valor] of Object.entries(v))
    await db().insert(CFG).values({ chave, valor }).onConflictDoUpdate({ target: CFG.chave, set: { valor } });
}

/** Modelos da régua de recompensas, para reusar em outro dia. */
export async function salvarModelos(modelos: unknown) {
  const valor = JSON.stringify(normModelos(modelos));
  await db().insert(CFG).values({ chave: 'reguaModelos', valor }).onConflictDoUpdate({ target: CFG.chave, set: { valor } });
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
  const email = normEmail(m.email);
  if (email && !emailOk(email)) throw new Erro('Confere o e-mail.');
  const senhaNova = String(m.senhaNova ?? '');
  if (senhaNova && senhaNova.length < 6) throw new Erro('A senha precisa ter pelo menos 6 caracteres.');
  if (senhaNova && !email) throw new Erro('Coloca o e-mail antes: é com ele que a pessoa entra.');

  const [dono] = await db().select({ nome: M.nome, numero: M.numero }).from(M).where(eq(M.numero, num));
  if (dono && dono.numero !== orig) throw new Erro(`O Nº ${cod(num)} já é de ${dono.nome}.`);
  if (ig) {
    const [outro] = await db().select({ nome: M.nome, numero: M.numero }).from(M).where(eq(M.instagram, ig));
    if (outro && outro.numero !== orig) throw new Erro(`O ${ig} já é do Nº ${cod(outro.numero)} (${outro.nome}).`);
  }
  if (email) {
    const [outro] = await db().select({ nome: M.nome, numero: M.numero }).from(M).where(eq(M.email, email));
    if (outro && outro.numero !== orig) throw new Erro(`O e-mail ${email} já é do Nº ${cod(outro.numero)} (${outro.nome}).`);
  }
  const [antes] = orig === null ? [] : await db().select().from(M).where(eq(M.numero, orig));

  let foto = chaveFoto(txt(m.foto, 500));
  if (m.fotoNova) foto = (await salvarFoto(String(m.fotoNova), `${(ig || '').slice(1) || 'membro'}-${num}`)) || foto;
  const v = {
    numero: num, nome, instagram: ig, email, foto, destaque: txt(m.destaque, 80),
    desde: txt(m.desde, 10) || hojeBR().slice(0, 4), mostrar: m.mostrar === 'sim', revisar: m.revisar === 'sim', atualizadoEm: new Date(),
  };
  if (antes) {
    // trocou o e-mail: a senha antiga deixa de valer e as sessões abertas caem
    const trocouEmail = antes.email !== email;
    await db().update(M).set({ ...v, ...(trocouEmail && { senhaHash: '', codigoHash: '' }) }).where(eq(M.id, antes.id));
    if (trocouEmail) await db().delete(S).where(eq(S.membroId, antes.id));
  } else await db().insert(M).values(v);
  // senha definida pelo painel: vale na hora e derruba as sessões abertas
  if (senhaNova) {
    const [alvo] = await db().select({ id: M.id }).from(M).where(eq(M.numero, num));
    await db().update(M).set({ senhaHash: await hashSenha(senhaNova), codigoHash: '', codigoTentativas: 0 }).where(eq(M.id, alvo.id));
    await db().delete(S).where(eq(S.membroId, alvo.id));
  }
  if (antes?.foto && antes.foto !== foto) await apagarFoto(antes.foto);
}

/** Apaga check-outs (de um dia, de um membro, ou todos com tudo: true). Devolve quantos saíram. */
export async function apagarCheckins(d: Record<string, unknown>) {
  const conds = [];
  if (d.dia) { const dia = txt(d.dia, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Erro('Dia inválido.'); conds.push(eq(C.dia, dia)); }
  if (d.numero !== undefined && d.numero !== '') {
    const [m] = await db().select({ id: M.id }).from(M).where(eq(M.numero, Number(d.numero)));
    if (!m) throw new Erro('Membro não encontrado.');
    conds.push(eq(C.membroId, m.id));
  }
  if (!conds.length && d.tudo !== true) throw new Erro('Diga o dia, o membro ou tudo: true.');
  const r = await db().delete(C).where(conds.length ? and(...conds) : undefined).returning({ id: C.id });
  return r.length;
}

export async function removerMembro(numero: unknown) {
  const [m] = await db().delete(M).where(eq(M.numero, Number(numero))).returning({ foto: M.foto });
  if (m?.foto) await apagarFoto(m.foto);
}

/** Tela do objetivo (TV da tenda): km do período e os check-outs mais recentes. */
/* publicidade no percurso do jogo: quais marcas aparecem (vazio/sem config = todas; "-" = nenhuma) */
const PUBLI = ['nutriday', 'mit', 'fornada', 'stridex', 'bt', 'life', 'mova', 'nirvana', 'anuncie'];
function publiAtivas(v: unknown): string[] {
  const t = String(v ?? '').trim();
  if (!t) return PUBLI;
  return PUBLI.filter(n => t.split(/[,\s]+/).includes(n));
}

export async function objetivo() {
  const c = await config();
  const hoje = hojeBR();
  let inicio = /^\d{4}-\d{2}-\d{2}$/.test(c.objetivoInicio || '') ? c.objetivoInicio : hoje;
  let fim = /^\d{4}-\d{2}-\d{2}$/.test(c.objetivoFim || '') && c.objetivoFim >= inicio ? c.objetivoFim : inicio;
  // a régua sempre segue as datas: objetivo que já terminou não fica mostrando km velhos;
  // passa a contar só os check-outs de hoje (zerado) até o painel receber datas novas
  const encerrado = fim < hoje;
  if (encerrado) { inicio = hoje; fim = hoje; }
  const tenda = eq(C.presencial, true);   // só o que foi feito pelo QR da TV
  const periodo = and(tenda, gte(C.dia, inicio), lte(C.dia, fim));
  // jornada: onde a dupla parou = todos os km antes deste objetivo (o painel pode fixar outro valor)
  const manual = String(c.jornadaKm ?? '').trim();
  const [[{ km }], [{ km: antes }], feed] = await Promise.all([
    db().select({ km: kmSql }).from(C).where(periodo),
    db().select({ km: kmSql }).from(C).where(and(tenda, lt(C.dia, inicio))),
    db().select({ nome: M.nome, numero: M.numero, foto: M.foto, avatar: M.avatar, km: C.km, carona: C.carona, hora: C.criadoEm })
      .from(C).innerJoin(M, eq(M.id, C.membroId)).where(periodo).orderBy(desc(C.criadoEm)).limit(40),
  ]);
  let metas = normMetas(c.objetivoMetas);
  if (!metas.length) metas = [{ km: Number(c.objetivoKm) || 300, recompensa: '' }];
  const curto = (n: string) => { const p = n.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : n; };
  return {
    ok: true, meta: metas[metas.length - 1].km, metas, liberados: Math.max(0, Math.min(50, Math.floor(Number(c.objetivosConcluidos) || 0))), titulo: c.objetivoTitulo || '', publi: publiAtivas(c.publiAtivas), jornada: manual !== '' && !isNaN(Number(manual)) ? Number(manual) : r1(antes),
    inicio, fim, encerrado, km: r1(km),
    feed: feed.map(f => ({ nome: curto(f.nome), numero: f.numero, foto: urlFoto(f.foto), avatar: f.avatar, km: r1(f.km), carona: f.carona, hora: f.hora.toISOString() })),
  };
}

/* ---------------- raspadinha ----------------
  O painel define quantas raspadinhas existem e os prêmios (quantidade, foto, tipo). Um prêmio pode ficar
  com "o restante" (ex.: a moldura virtual): a quantidade dele é o total menos os outros prêmios.
  Cada membro raspa uma vez por campanha. O sorteio é como tirar uma raspadinha do monte: a chance de cada
  prêmio é o que sobrou dele dividido pelas raspadinhas que sobraram, então nunca sai mais do que o estoque. */
type TipoPremio = 'fisico' | 'moldura';
type Premio = { id: string; nome: string; qtd: number; foto: string; tipo: TipoPremio; resto: boolean };
type Raspa = { ativa: boolean; titulo: string; total: number; campanha: string; premios: Premio[] };
const RASPA_MAX = 100000;

function lerRaspa(v: unknown): Raspa {
  let o: Record<string, unknown> = {};
  try { o = typeof v === 'string' && v ? JSON.parse(v) : (v && typeof v === 'object' ? v as Record<string, unknown> : {}); } catch { o = {}; }
  const premios = (Array.isArray(o.premios) ? o.premios : []).slice(0, 20).map((x, i) => {
    const p = (x ?? {}) as Record<string, unknown>;
    return {
      id: txt(p.id, 20).replace(/[^a-z0-9]/gi, '') || 'p' + randomInt(1e5, 1e6), nome: txt(p.nome, 60), foto: txt(p.foto, 500),
      qtd: Math.max(0, Math.min(RASPA_MAX, Math.floor(Number(p.qtd) || 0))), tipo: (p.tipo === 'moldura' ? 'moldura' : 'fisico') as TipoPremio, resto: p.resto === true,
    };
  }).filter(p => p.nome);
  let viu = false; premios.forEach(p => { if (p.resto) { if (viu) p.resto = false; viu = true; } });   // só um fica com o restante
  return { ativa: o.ativa === true, titulo: txt(o.titulo, 80), total: Math.max(0, Math.min(RASPA_MAX, Math.floor(Number(o.total) || 0))), campanha: txt(o.campanha, 20) || 'c1', premios };
}
/** Quantidade de cada prêmio, com o "restante" já calculado. */
function qtdPremios(r: Raspa) {
  const fixos = r.premios.filter(p => !p.resto).reduce((a, p) => a + p.qtd, 0);
  return r.premios.map(p => ({ ...p, qtd: p.resto ? Math.max(0, r.total - fixos) : p.qtd }));
}
async function usoRaspa(campanha: string, q: Pick<ReturnType<typeof db>, 'select'> = db()) {
  const rows = await q.select({ premioId: RS.premioId, n: count() }).from(RS).where(eq(RS.campanha, campanha)).groupBy(RS.premioId);
  const por: Record<string, number> = {}; let total = 0;
  rows.forEach(r => { por[r.premioId] = Number(r.n); total += Number(r.n); });
  return { por, total };
}
const premioPublico = (r: { premioId: string; premio: string; tipo: string; revelada: boolean }, cfg: Raspa) => {
  const p = cfg.premios.find(x => x.id === r.premioId);
  return { ganhou: !!r.premioId, premioId: r.premioId, premio: r.premio, tipo: r.tipo, foto: urlFoto(p?.foto || ''), revelada: r.revelada };
};

/** Tela /raspadinha/: devolve a raspadinha do membro (sorteia na primeira vez). */
export async function raspadinha(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR('Entra na sua conta para raspar.');
  const cfg = lerRaspa((await config()).raspadinha);
  const mold = cfg.premios.find(p => p.tipo === 'moldura');
  const base = { ok: true, titulo: cfg.titulo, nome: m.nome.split(/\s+/)[0], codigo: cod(m.numero),
    // as casas da raspadinha mostram os prêmios do sorteio; a moldura vai pra todo mundo que ganhou
    premios: cfg.premios.map(p => ({ id: p.id, nome: p.nome, tipo: p.tipo, foto: p.tipo === 'moldura' ? '' : urlFoto(p.foto || '') })),
    moldura: mold ? urlFoto(mold.foto || '') : '', temMoldura: !!mold };
  const [ja] = await db().select().from(RS).where(and(eq(RS.campanha, cfg.campanha), eq(RS.membroId, m.id)));
  if (ja) return { ...base, ativa: true, ...premioPublico(ja, cfg) };
  if (!cfg.ativa) return { ...base, ativa: false };
  const premios = qtdPremios(cfg);
  const r = await db().transaction(async tx => {
    // um sorteio por vez: o estoque nunca é dado duas vezes
    await tx.execute(sql`select pg_advisory_xact_lock(7342001)`);
    const [ja2] = await tx.select().from(RS).where(and(eq(RS.campanha, cfg.campanha), eq(RS.membroId, m.id)));
    if (ja2) return ja2;
    const uso = await usoRaspa(cfg.campanha, tx);
    const sobra = cfg.total - uso.total;
    if (sobra <= 0) return null;
    const vivos = premios.map(p => ({ p, n: Math.max(0, p.qtd - (uso.por[p.id] || 0)) })).filter(x => x.n > 0);
    const monte = Math.max(sobra, vivos.reduce((a, x) => a + x.n, 0));
    let k = randomInt(0, monte), saiu: Premio | null = null;
    for (const x of vivos) { if (k < x.n) { saiu = x.p; break; } k -= x.n; }
    const [novo] = await tx.insert(RS).values({ campanha: cfg.campanha, membroId: m.id, premioId: saiu?.id || '', premio: saiu?.nome || '', tipo: saiu?.tipo || '' }).returning();
    return novo;
  });
  if (!r) return { ...base, ativa: true, acabou: true };
  return { ...base, ativa: true, ...premioPublico(r, cfg) };
}

/** Terminou de raspar: na próxima visita o prêmio já aparece descoberto. */
export async function raspei(d: Record<string, unknown>) {
  const m = await membroDoToken(d.token);
  if (!m) return SAIR();
  const cfg = lerRaspa((await config()).raspadinha);
  await db().update(RS).set({ revelada: true }).where(and(eq(RS.campanha, cfg.campanha), eq(RS.membroId, m.id)));
  return { ok: true };
}

async function raspadinhaAdmin(cfgTudo?: Record<string, string>) {
  const cfg = lerRaspa((cfgTudo || await config()).raspadinha);
  const [uso, ganhadores] = await Promise.all([
    usoRaspa(cfg.campanha),
    db().select({ id: RS.id, numero: M.numero, nome: M.nome, premio: RS.premio, tipo: RS.tipo, entregue: RS.entregue, hora: RS.criadoEm })
      .from(RS).innerJoin(M, eq(M.id, RS.membroId)).where(and(eq(RS.campanha, cfg.campanha), ne(RS.premioId, ''))).orderBy(desc(RS.criadoEm)).limit(300),
  ]);
  const qr = await QRCode.toString(`${SITE.url}/raspadinha/`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0b0b0b', light: '#ffffff' } });
  return {
    ...cfg, premios: cfg.premios.map(p => ({ ...p, foto: urlFoto(p.foto) })),
    estoque: qtdPremios(cfg).map(p => ({ id: p.id, qtd: p.qtd, saiu: uso.por[p.id] || 0 })),
    raspadas: uso.total, semPremio: uso.por[''] || 0, qr,
    ganhadores: ganhadores.map(g => ({ ...g, hora: g.hora.toISOString() })),
  };
}

export async function salvarRaspadinha(v: Record<string, unknown>) {
  const atual = lerRaspa((await config()).raspadinha);
  // fotos novas sobem antes; o prêmio guarda só o caminho
  const lista = (Array.isArray(v.premios) ? v.premios : []).slice(0, 20).map(x => ({ ...((x ?? {}) as Record<string, unknown>) }));
  for (const p of lista) {
    p.foto = chaveFoto(txt(p.foto, 500));
    if (p.fotoNova && txt(p.nome, 60)) p.foto = (await salvarFoto(String(p.fotoNova), `premio-${txt(p.nome, 30)}`, 'raspadinha')) || p.foto;
    delete p.fotoNova;
  }
  const nova = lerRaspa({ ...v, premios: lista, campanha: atual.campanha });
  if (nova.ativa && !nova.total) throw new Erro('Coloca quantas raspadinhas vão existir.');
  const fixos = nova.premios.filter(p => !p.resto).reduce((a, p) => a + p.qtd, 0);
  if (fixos > nova.total) throw new Erro(`Os prêmios somam ${fixos}, mais que as ${nova.total} raspadinhas.`);
  const ids = new Set<string>();
  for (const p of nova.premios) { while (ids.has(p.id)) p.id = 'p' + randomInt(1e5, 1e6); ids.add(p.id); }
  const valor = JSON.stringify(nova);
  await db().insert(CFG).values({ chave: 'raspadinha', valor }).onConflictDoUpdate({ target: CFG.chave, set: { valor } });
  // fotos trocadas ou de prêmios removidos saem do storage
  const ficou = new Set(nova.premios.map(p => p.foto));
  for (const p of atual.premios) if (p.foto && !ficou.has(p.foto)) await apagarFoto(p.foto);
}

/** Zera quem já raspou e o estoque usado (os prêmios continuam os mesmos). */
export async function novaRaspadinha() {
  const atual = lerRaspa((await config()).raspadinha);
  const valor = JSON.stringify({ ...atual, campanha: 'c' + Date.now().toString(36) });
  await db().insert(CFG).values({ chave: 'raspadinha', valor }).onConflictDoUpdate({ target: CFG.chave, set: { valor } });
}

export async function entregaRaspadinha(d: Record<string, unknown>) {
  const id = Number(d.id);
  if (!Number.isInteger(id)) throw new Erro('Prêmio inválido.');
  await db().update(RS).set({ entregue: d.entregue === true }).where(eq(RS.id, id));
}

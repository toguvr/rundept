// Estrutura do banco (Postgres padrão: Neon hoje, RDS ou qualquer outro amanhã).
// Mudou algo aqui? Rode `npm run db:generate` para criar a migração em drizzle/.
import { sql } from 'drizzle-orm';
import { boolean, doublePrecision, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const membros = pgTable('membros', {
  id: serial('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  nome: text('nome').notNull(),
  instagram: text('instagram').unique(),            // "@perfil" em minúsculas; null para quem não tem
  email: text('email').notNull().default(''),        // login da área do membro (minúsculas)
  senhaHash: text('senha_hash').notNull().default(''), // scrypt; vazio = ainda não criou a senha
  codigoHash: text('codigo_hash').notNull().default(''), // código de primeiro acesso / esqueci a senha
  codigoExpira: timestamp('codigo_expira', { withTimezone: true }),
  codigoTentativas: integer('codigo_tentativas').notNull().default(0),
  codigoEnviadoEm: timestamp('codigo_enviado_em', { withTimezone: true }),
  foto: text('foto').notNull().default(''),          // caminho no storage ("membros/x.jpg") ou "assets/img/..."
  funcao: text('funcao').notNull().default(''),
  destaque: text('destaque').notNull().default(''),
  desde: text('desde').notNull().default(''),
  mostrar: boolean('mostrar').notNull().default(false),
  revisar: boolean('revisar').notNull().default(false),
  avatar: text('avatar').notNull().default(''),       // código do personagem (assets/js/avatar.js); vazio = sem
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('membros_email').on(t.email).where(sql`${t.email} <> ''`)]);

// login da área do membro: guarda só o hash do token (o token fica no aparelho da pessoa)
export const sessoes = pgTable('sessoes', {
  id: serial('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  membroId: integer('membro_id').notNull().references(() => membros.id, { onDelete: 'cascade' }),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  usadoEm: timestamp('usado_em', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('sessoes_membro').on(t.membroId)]);

export const checkins = pgTable('checkins', {
  id: serial('id').primaryKey(),
  dia: text('dia').notNull(),                         // AAAA-MM-DD no fuso de Brasília
  membroId: integer('membro_id').notNull().references(() => membros.id, { onDelete: 'cascade' }),
  km: doublePrecision('km').notNull().default(0),
  tempo: integer('tempo').notNull().default(0),       // segundos (0 = não informou)
  carona: boolean('carona').notNull().default(false), // foi pra tenda sem correr
  presencial: boolean('presencial').notNull().default(false), // feito pelo QR da TV na tenda: só esse conta no objetivo/jogo
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('checkins_dia_membro').on(t.dia, t.membroId), index('checkins_membro').on(t.membroId), index('checkins_dia').on(t.dia)]);

// histórico de tudo o que chega pelos formulários (nada é apagado daqui)
export const cadastros = pgTable('cadastros', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull().default(''),
  email: text('email').notNull().default(''),
  instagram: text('instagram').notNull(),
  grupo: text('grupo').notNull().default(''),
  funcao: text('funcao').notNull().default(''),
  destaque: text('destaque').notNull().default(''),
  foto: text('foto').notNull().default(''),
  mostrar: boolean('mostrar').notNull().default(false),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const agenda = pgTable('agenda', {
  id: serial('id').primaryKey(),
  data: text('data').notNull(),                       // AAAA-MM-DD
  hora: text('hora').notNull().default(''),
  titulo: text('titulo').notNull(),
  local: text('local').notNull().default(''),
  tipo: text('tipo').notNull().default('evento'),
  link: text('link').notNull().default(''),
  botao: text('botao').notNull().default(''),
  obs: text('obs').notNull().default(''),
}, t => [index('agenda_data').on(t.data)]);

// links do site e outras chaves do painel (fotos, fotosEvento, whatsappGrupo, loja, doacao, instagram, diasCheckout,
// objetivoKm, objetivoTitulo, objetivoInicio, objetivoFim, jornadaKm)
export const config = pgTable('config', {
  chave: text('chave').primaryKey(),
  valor: text('valor').notNull().default(''),
});

// raspadinha: uma linha por membro por campanha (o painel abre campanha nova quando quer zerar quem já raspou).
// Os prêmios e as quantidades ficam no config (chave "raspadinha"); o estoque é quantidade - linhas já sorteadas.
export const raspadinhas = pgTable('raspadinhas', {
  id: serial('id').primaryKey(),
  campanha: text('campanha').notNull(),
  membroId: integer('membro_id').notNull().references(() => membros.id, { onDelete: 'cascade' }),
  premioId: text('premio_id').notNull().default(''),   // '' = não foi dessa vez
  premio: text('premio').notNull().default(''),         // nome do prêmio na hora do sorteio
  tipo: text('tipo').notNull().default(''),             // fisico | moldura | ''
  revelada: boolean('revelada').notNull().default(false),
  entregue: boolean('entregue').notNull().default(false),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('raspadinhas_campanha_membro').on(t.campanha, t.membroId), index('raspadinhas_campanha_premio').on(t.campanha, t.premioId)]);

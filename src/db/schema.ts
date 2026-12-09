// Estrutura do banco (Postgres padrão: Neon hoje, RDS ou qualquer outro amanhã).
// Mudou algo aqui? Rode `npm run db:generate` para criar a migração em drizzle/.
import { boolean, doublePrecision, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const membros = pgTable('membros', {
  id: serial('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  nome: text('nome').notNull(),
  instagram: text('instagram').unique(),            // "@perfil" em minúsculas; null para quem não tem
  email: text('email').notNull().default(''),
  foto: text('foto').notNull().default(''),          // caminho no storage ("membros/x.jpg") ou "assets/img/..."
  funcao: text('funcao').notNull().default(''),
  destaque: text('destaque').notNull().default(''),
  desde: text('desde').notNull().default(''),
  mostrar: boolean('mostrar').notNull().default(false),
  revisar: boolean('revisar').notNull().default(false),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const checkins = pgTable('checkins', {
  id: serial('id').primaryKey(),
  dia: text('dia').notNull(),                         // AAAA-MM-DD no fuso de Brasília
  instagram: text('instagram').notNull(),
  nome: text('nome').notNull().default(''),
  km: doublePrecision('km').notNull(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('checkins_dia_instagram').on(t.dia, t.instagram), index('checkins_instagram').on(t.instagram)]);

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

// links do site e outras chaves do painel (fotos, fotosEvento, whatsappGrupo, loja, doacao, instagram, diasCheckout)
export const config = pgTable('config', {
  chave: text('chave').primaryKey(),
  valor: text('valor').notNull().default(''),
});

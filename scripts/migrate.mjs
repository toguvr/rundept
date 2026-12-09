// Roda antes do build (npm run build): cria/atualiza as tabelas e, só na primeira vez,
// importa os membros e a agenda que estavam em src/data/. Sem DATABASE_URL, não faz nada.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
if (!url) { console.log('[db] sem DATABASE_URL: o site usa os dados de exemplo de src/data/'); process.exit(0); }

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED || url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  console.log('[db] tabelas em dia');

  const json = f => JSON.parse(readFileSync(new URL('../src/data/' + f, import.meta.url), 'utf8'));
  const norm = ig => { ig = String(ig || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, ''); return ig ? (ig[0] === '@' ? ig : '@' + ig).toLowerCase() : null; };

  const { rows: [m] } = await pool.query('select count(*)::int as n from membros');
  if (m.n === 0) {
    const lista = json('membros.json').filter(x => x.nome && x.nome !== 'Nome do membro' && x.numero != null);
    for (const x of lista) {
      await pool.query(
        'insert into membros (numero, nome, instagram, foto, funcao, destaque, desde, mostrar) values ($1,$2,$3,$4,$5,$6,$7,true) on conflict do nothing',
        [x.numero, x.nome, norm(x.instagram), x.foto || '', x.funcao || '', x.destaque || '', String(x.desde || '')]);
    }
    console.log(`[db] ${lista.length} membros importados de src/data/membros.json`);
  }

  const { rows: [a] } = await pool.query('select count(*)::int as n from agenda');
  if (a.n === 0) {
    const lista = json('agenda.json').filter(x => x.data && x.titulo);
    for (const x of lista) {
      await pool.query('insert into agenda (data, hora, titulo, local, tipo, link, botao, obs) values ($1,$2,$3,$4,$5,$6,$7,$8)',
        [x.data, x.hora || '', x.titulo, x.local || '', String(x.tipo || 'evento').toLowerCase(), x.link || '', x.botao || '', x.obs || '']);
    }
    console.log(`[db] ${lista.length} datas importadas de src/data/agenda.json`);
  }
} finally {
  await pool.end();
}

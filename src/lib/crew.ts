import 'server-only';
import { temBanco } from '@/db';
import statsLocal from '@/data/stats.json';
import membrosLocal from '@/data/membros.json';
import * as R from './repo';
import type { Membro, Stats } from './types';

export async function getStats(): Promise<Stats | null> {
  if (!temBanco) return { ...(statsLocal as Stats) };
  try { return await R.stats(); } catch (e) { console.error('[stats]', e); return null; }
}

/** Cards da home (número, nome e foto), só os liberados. */
export async function getMembrosHome(): Promise<{ numero: number | null; nome: string; foto: string; presencas?: number }[]> {
  if (!temBanco) return (membrosLocal as Membro[]).filter(m => m.nome && m.numero != null).map(({ numero, nome, foto }) => ({ numero, nome, foto }));
  try { return await R.membrosHome(); } catch (e) { console.error('[membros home]', e); return []; }
}

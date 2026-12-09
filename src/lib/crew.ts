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

/** Cards da home (nome, foto, função), só os liberados. */
export async function getMembrosHome(): Promise<{ numero: number | null; nome: string; foto: string; funcao?: string }[]> {
  if (!temBanco) return (membrosLocal as Membro[]).filter(m => m.nome && m.numero != null).map(({ numero, nome, foto, funcao }) => ({ numero, nome, foto, funcao }));
  try { return await R.membrosPublicos(false); } catch (e) { console.error('[membros home]', e); return []; }
}

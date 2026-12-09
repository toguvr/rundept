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

export async function getMembros(): Promise<{ membros: Membro[]; exemplo: boolean }> {
  if (!temBanco) {
    const list = (membrosLocal as Membro[]).slice().sort((a, b) => (a.numero ?? 9999) - (b.numero ?? 9999));
    return { membros: list, exemplo: true };
  }
  try { return { membros: await R.membros(false), exemplo: false }; }
  catch (e) { console.error('[membros]', e); return { membros: [], exemplo: false }; }
}

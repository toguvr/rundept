import 'server-only';
import { SITE, REVALIDATE } from '@/config/site';
import statsLocal from '@/data/stats.json';
import membrosLocal from '@/data/membros.json';
import type { Membro, Stats } from './types';

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { next: { revalidate: REVALIDATE } });
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<T>;
}

export async function getStats(): Promise<Stats | null> {
  if (!SITE.api) return { ...(statsLocal as Stats) };
  try { return await getJSON<Stats>(SITE.api + '?action=stats'); } catch { return null; }
}

export async function getMembros(): Promise<{ membros: Membro[]; exemplo: boolean }> {
  let list: Membro[] = [];
  if (SITE.api) {
    try { list = await getJSON<Membro[]>(SITE.api + '?action=membros'); } catch { list = []; }
  } else list = membrosLocal as Membro[];
  list = (Array.isArray(list) ? list : []).slice().sort((a, b) => (a.numero ?? 9999) - (b.numero ?? 9999));
  return { membros: list, exemplo: !SITE.api };
}

import 'server-only';
import { SITE, REVALIDATE } from '@/config/site';
import local from '@/data/agenda.json';
import type { AgendaItem, AgendaRow } from './types';

export const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
export const TIPO: Record<string, string> = {
  tenda: 'Tenda', sessao: 'Sessão do mês', 'sessão': 'Sessão do mês', prova: 'Prova', evento: 'Evento',
};

export function parseCSV(t: string): AgendaRow[] {
  const out: string[][] = []; let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); out.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  const head = (out.shift() || []).map(h => h.trim().toLowerCase());
  return out
    .filter(r => r.some(Boolean))
    .map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])) as AgendaRow);
}

// "hoje" no fuso de Brasília, como AAAA-MM-DD
function hojeBR() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

async function rows(): Promise<AgendaRow[]> {
  // 1) painel /admin (app da planilha)
  if (SITE.api) {
    try {
      const r = await fetch(SITE.api + '?action=agenda', { next: { revalidate: REVALIDATE } });
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) return j as AgendaRow[]; }
    } catch { /* tenta o CSV ou o arquivo local */ }
  }
  // 2) CSV publicado do Google Sheets
  if (SITE.agendaCSV) {
    try {
      const r = await fetch(SITE.agendaCSV, { next: { revalidate: REVALIDATE } });
      if (r.ok) return parseCSV(await r.text());
    } catch { /* cai para o arquivo local */ }
  }
  // 3) arquivo local
  return local as AgendaRow[];
}

/** Próximas datas (de hoje em diante, em ordem, até 6). */
export async function getAgenda(limit = 6): Promise<AgendaItem[]> {
  const hoje = hojeBR();
  return (await rows())
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(String(r.data || '').trim()) && r.data >= hoje)
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, limit)
    .map(r => {
      const [y, m, d] = r.data.split('-').map(Number);
      return { ...r, tipo: String(r.tipo || '').toLowerCase(), y, m, d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
    });
}

/** Primeiro horário "07h00" / "16:30" do texto, para o startDate do JSON-LD. */
export function startDate(it: AgendaItem) {
  const h = String(it.hora || '').match(/(\d{1,2})\s*[h:]\s*(\d{2})/);
  return h ? `${it.data}T${h[1].padStart(2, '0')}:${h[2]}:00-03:00` : it.data;
}

'use client';
// Envio para a API do site (/api/rd/) e utilitários do contador de km (lado do navegador).
const API = (process.env.NEXT_PUBLIC_RD_API ?? '').trim();

export type SendResult = {
  ok?: boolean; semApi?: boolean; semResposta?: boolean; erro?: string;
  numero?: number | null; codigo?: string; novo?: boolean;
  meuKm?: number; km?: number; checkins?: number; corredores?: number;
};

// POST como text/plain: não dispara preflight (vale também para um backend em outro domínio)
export async function send(data: Record<string, unknown>): Promise<SendResult> {
  if (!API) return { ok: false, semApi: true };
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
    return await r.json();
  } catch {
    try { await fetch(API, { method: 'POST', mode: 'no-cors', body: JSON.stringify(data) }); } catch { /* ignora */ }
    return { ok: true, semResposta: true };
  }
}

export const fmt = (n: unknown) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function countUp(el: HTMLElement, to: number, ms = 1400) {
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(to * e);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export const normIg = (v: string) => {
  let ig = v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '');
  if (ig && !ig.startsWith('@')) ig = '@' + ig;
  return ig;
};

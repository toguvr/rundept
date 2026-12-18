import 'server-only';
import { del, put } from '@vercel/blob';
import { Erro } from './erro';

/*
  Fotos dos cards. ÚNICO arquivo que conhece o provedor (hoje Vercel Blob).
  Para ir ao S3: troque salvar/apagar por PutObject/DeleteObject e defina STORAGE_PUBLIC_URL
  (ex.: a URL do CloudFront). O banco guarda só o caminho ("membros/fulano-123.jpg"),
  então nenhum registro precisa mudar.
*/
const TOKEN = (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
// token "vercel_blob_rw_<loja>_<segredo>": as fotos públicas ficam em https://<loja>.public.blob.vercel-storage.com
const BASE = ((process.env.STORAGE_PUBLIC_URL || '').trim()
  || (TOKEN ? `https://${(TOKEN.split('_')[3] || '').toLowerCase()}.public.blob.vercel-storage.com` : '')).replace(/\/$/, '');

export const temStorage = !!TOKEN;

const TIPOS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const FOTO_MAX = 3 * 1024 * 1024;

/** Recebe "data:image/jpeg;base64,..." e devolve o caminho salvo (ou '' se não veio foto). */
export async function salvarFoto(dataUrl: string, nome: string, pasta = 'membros'): Promise<string> {
  const m = String(dataUrl || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return '';
  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > FOTO_MAX) throw new Erro('Foto grande demais.');
  if (!temStorage) throw new Erro('O envio de fotos ainda não está ligado. Tenta sem foto por enquanto.');
  const chave = `${pasta}/${nome.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}-${Date.now()}.${TIPOS[m[1]]}`;
  const r = await put(chave, bytes, { access: 'public', contentType: m[1], addRandomSuffix: false, cacheControlMaxAge: 31536000, token: TOKEN });
  // se o endereço público não for o esperado, guarda a URL completa (continua funcionando)
  return r.url === `${BASE}/${chave}` ? chave : r.url;
}

/** Caminho guardado no banco -> endereço da imagem no site. */
export function urlFoto(foto: string): string {
  const f = String(foto || '').trim();
  if (!f || /^(https?:|data:)/.test(f) || f.startsWith('/') || f.startsWith('assets/')) return f;
  return `${BASE}/${f}`;
}

/** Endereço que o painel devolve -> caminho para o banco. */
export function chaveFoto(foto: string): string {
  const f = String(foto || '').trim();
  if (BASE && f.startsWith(BASE + '/')) return f.slice(BASE.length + 1);
  if (f.startsWith('/assets/')) return f.slice(1);
  return f;
}

/** Apaga uma foto enviada (as do próprio site, em assets/, ficam). */
export async function apagarFoto(foto: string) {
  const f = chaveFoto(foto);
  if (!f || f.startsWith('assets/') || !temStorage) return;
  if (/^https?:/.test(f) && !f.includes('.blob.vercel-storage.com/')) return;
  try { await del(urlFoto(f), { token: TOKEN }); } catch { /* foto já não existe */ }
}

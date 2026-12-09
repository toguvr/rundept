import 'server-only';
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

// Senhas: scrypt com sal aleatório, guardado como "scrypt$sal$hash" (base64url).
const scryptAsync = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, erro) => scrypt(senha, sal, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? erro(e) : ok(k))));

export async function hashSenha(senha: string) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString('base64url')}$${(await scryptAsync(senha, sal)).toString('base64url')}`;
}

export async function confereSenha(senha: string, guardado: string) {
  const [alg, sal, hash] = String(guardado || '').split('$');
  if (alg !== 'scrypt' || !sal || !hash) return false;
  const esperado = Buffer.from(hash, 'base64url');
  const calculado = await scryptAsync(senha, Buffer.from(sal, 'base64url'));
  return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** Token de sessão (vai para o aparelho; o banco guarda só o sha256). */
export const novoToken = () => randomBytes(32).toString('base64url');

/** Código de 6 dígitos para primeiro acesso / esqueci a senha. */
export const novoCodigo = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

/** Compara textos em tempo constante (via hash, para tamanhos diferentes). */
export function iguais(a: string, b: string) {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

export const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

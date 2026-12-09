import 'server-only';

/*
  E-mails (código de acesso e boas-vindas) pela API do Resend (resend.com, plano grátis: 3.000/mês).
  Variáveis na Vercel: RESEND_API_KEY e EMAIL_FROM (ex.: "Run Dept. <nao-responda@rundept.com.br>",
  com o domínio verificado no Resend). Sem a chave, o envio fica desligado.
*/
const KEY = (process.env.RESEND_API_KEY || '').trim();
const FROM = (process.env.EMAIL_FROM || 'Run Dept. <onboarding@resend.dev>').trim();
export const temEmail = !!KEY;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, c => ESC[c]);
const primeiro = (nome: string) => esc(nome.trim().split(/\s+/)[0] || 'crew');

function layout(corpo: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#0B0B0B;color:#EDE9E1;padding:32px 24px;border-radius:16px;max-width:520px;margin:auto">
<p style="font-size:22px;font-weight:800;margin:0 0 20px">Run Dept<span style="color:#E11D24">.</span></p>${corpo}
<p style="margin:28px 0 0;font-size:12px;color:#a8a49b">Run Dept. · Department of Hard Miles · Volta Redonda</p></div>`;
}

async function envia(para: string, assunto: string, html: string) {
  if (!KEY) throw new Error('RESEND_API_KEY não configurada');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [para], subject: assunto, html }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

export function emailCodigo(para: string, nome: string, codigo: string) {
  return envia(para, `Seu código Run Dept.: ${codigo}`, layout(
    `<p style="margin:0 0 12px">Oi, ${primeiro(nome)}!</p>
<p style="margin:0 0 16px">Use este código para criar sua senha da área do membro:</p>
<p style="font-size:36px;font-weight:800;letter-spacing:8px;margin:0 0 16px">${codigo}</p>
<p style="margin:0;font-size:13px;color:#bdb9b0">Vale por 20 minutos. Se não foi você que pediu, é só ignorar este e-mail.</p>`));
}

export function emailBoasVindas(para: string, nome: string, codigo: string) {
  return envia(para, `Bem-vindo à Run Dept. · Membro Nº ${codigo}`, layout(
    `<p style="margin:0 0 12px">Oi, ${primeiro(nome)}!</p>
<p style="margin:0 0 12px">Você agora é o <b>membro Nº ${codigo}</b> da Run Dept.</p>
<p style="margin:0 0 12px">Na sua área (rundept.com.br/area) você faz o check-out dos treinos, soma seus km e cuida do seu card.</p>
<p style="margin:0">Tenda de apoio gratuita todo domingo, às 07h00, no Barreira Cravo. Bora correr junto.</p>`));
}

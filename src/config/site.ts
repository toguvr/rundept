/*
  Run Dept. — configuração do site.
  Este é o ÚNICO arquivo para trocar links e fontes de dados.
  Cada campo também pode vir de uma variável de ambiente (Netlify/Vercel › Environment variables),
  assim dá para trocar o link das fotos sem mexer no código: basta mudar a variável e publicar de novo.
*/
const env = (k: string, fallback: string) => (process.env[k] ?? '').trim() || fallback;

export const SITE = {
  url: 'https://www.rundept.com.br',
  name: 'Run Dept.',

  // Página do evento no Foco Radical. ATUALIZE A CADA EVENTO (home e /fotos usam o mesmo link).
  // Vazio = botão desativado com o aviso "ainda sendo publicadas".
  fotos: env('NEXT_PUBLIC_RD_FOTOS', ''),

  // Nome do evento mostrado em /fotos (opcional). Ex.: "Tenda Run Dept · Barreira Cravo · 13.12"
  fotosEvento: env('NEXT_PUBLIC_RD_FOTOS_EVENTO', ''),

  // Convite do grupo do WhatsApp do crew.
  whatsappGrupo: env('NEXT_PUBLIC_RD_WHATSAPP', 'https://chat.whatsapp.com/CDdVPQhqEqL2mxXWmHOav8'),

  // Agenda: link CSV publicado do Google Sheets. Colunas:
  // data (AAAA-MM-DD) | hora | titulo | local | tipo (tenda, sessao, prova, evento) | link | botao | obs
  // Vazio = usa src/data/agenda.json.
  agendaCSV: env('RD_AGENDA_CSV', ''),

  // API dos formulários e do painel. Com banco (DATABASE_URL) é a do próprio site, /api/rd/,
  // preenchida sozinha em next.config.ts. Sem banco = o site usa os dados de exemplo em src/data/.
  api: (process.env.NEXT_PUBLIC_RD_API ?? '').trim(),

  // Loja da camisa Collab 001. Vazio = Instagram.
  loja: env('NEXT_PUBLIC_RD_LOJA', 'https://www.nmteam.com.br/produtos/camiseta-collab-rundeptxnormamendes/'),

  // Campanha de doação. Vazio = Instagram.
  doacao: env('NEXT_PUBLIC_RD_DOACAO', ''),

  instagram: 'https://www.instagram.com/rundepart/',
  instagramHandle: '@rundepart',
} as const;

// Quanto tempo (s) as páginas guardam agenda, km e membros antes de ler o banco de novo.
// Qualquer gravação (check-out, painel) já atualiza as páginas na hora; isto é só a rede de segurança
// (e o que faz a agenda virar o dia). Longo de propósito: o banco do Neon dorme quando ninguém grava.
export const REVALIDATE = 3600;

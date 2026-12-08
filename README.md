# Run Dept. — site

Landing page da Run Dept., crew de corrida de rua de Volta Redonda (RJ). Feita em **Next.js 16 (App Router)**, mobile-first e com foco em SEO, a partir do handoff `RunDept_Site_Handoff.zip` (site v7), atualizada para a v8 (painel /admin, página /cadastro, tenda e ações).

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Páginas
| Rota | O que é |
|---|---|
| `/` | Home: abertura, slider (Fotos · Camisa), apoio, o que é, a tenda, quem somos, agenda, ações e membros |
| `/fotos/` | Página que vai para os clientes: um botão que leva ao evento no Foco Radical |
| `/membros/` | Cards dos membros, com busca por nome, @ ou número (`/membros/#n24` destaca o card) |
| `/cadastro/` | Monte seu card: dados, foto (recortada no formato do card) e prévia ao vivo |
| `/checkin/` | Check-out do treino: Instagram + km |
| `/admin/` | Painel (senha): links do site, agenda e membros. Fora do Google (`noindex` + `robots.txt`) |

## Configuração
**Desde a v8, os links (fotos, WhatsApp, loja, doação) são trocados no painel `/admin/`**, e o site lê de lá em até 1 minuto, sem publicar de novo. Um campo vazio no painel usa o padrão de `src/config/site.ts` (exceto `fotos`, que vazio desativa o botão).

`src/config/site.ts` guarda os padrões. Cada campo também pode vir de uma **variável de ambiente** no painel da hospedagem (assim não precisa mexer no código):

| Variável | Campo | Para quê |
|---|---|---|
| `NEXT_PUBLIC_RD_FOTOS` | `fotos` | Link do evento no Foco Radical. **Trocar a cada evento.** Vazio = botão desativado com aviso |
| `NEXT_PUBLIC_RD_FOTOS_EVENTO` | `fotosEvento` | Nome do evento mostrado em /fotos |
| `NEXT_PUBLIC_RD_WHATSAPP` | `whatsappGrupo` | Convite do grupo |
| `NEXT_PUBLIC_RD_LOJA` | `loja` | Compra da camisa Collab 001 |
| `NEXT_PUBLIC_RD_DOACAO` | `doacao` | Campanha de doação (vazio = Instagram) |
| `RD_AGENDA_CSV` | `agendaCSV` | CSV publicado da planilha da agenda |
| `NEXT_PUBLIC_RD_API` | `api` | URL `/exec` do Apps Script (cadastros, check-outs, km, membros) |

> Variáveis `NEXT_PUBLIC_*` entram no build: depois de trocar, publique de novo (no Netlify/Vercel é um clique em *Redeploy*).

## Dados
- **Agenda:** Google Sheets publicado como CSV (`data | hora | titulo | local | tipo | link | botao | obs`) ou `src/data/agenda.json`. Só aparecem datas de hoje em diante (fuso de Brasília), até 6.
- **Cadastros, check-outs, km, membros, agenda e links:** `backend/apps-script.gs` (passo a passo no topo do arquivo). Depois de colar o código, rode `definirSenha` uma vez para criar a senha do painel e faça uma **nova implantação**. Fotos dos cards vão para a pasta do Drive "Run Dept · Fotos dos membros"; cadastros novos entram como *revisar* e só aparecem depois de aprovados no painel.
- A agenda vem primeiro do painel (aba Agenda da planilha); depois do CSV; por último de `src/data/agenda.json`. Sem `api`, o site usa `src/data/stats.json` e `src/data/membros.json` como exemplo.
- Agenda, km e membros são buscados **no servidor** e atualizados a cada 10 min (ISR, `REVALIDATE` em `site.ts`), sem precisar publicar de novo.

## SEO
- Um `h1` por página; títulos, descrições e Open Graph por página (`src/lib/seo.ts`), canonical com barra no fim, `geo.region`.
- `sitemap.xml`, `robots.txt` e `manifest.webmanifest` gerados (`src/app/sitemap.ts`, `robots.ts`, `manifest.ts`).
- JSON-LD: `SportsOrganization` + `WebSite` + **um `Event` por data da agenda, gerado automaticamente** a partir da mesma fonte da lista (não precisa mais editar o `<head>` à mão). `BreadcrumbList` nas internas e `ItemList` de `Person` em /membros.
- Agenda e membros vêm renderizados no HTML (o Google lê sem depender de JavaScript); as animações de entrada só escondem conteúdo quando há JS.
- Fontes auto-hospedadas pelo `next/font` (sem requisição ao Google, `display: swap`, pré-carregadas), imagem principal pré-carregada com `fetchpriority="high"`, demais com `loading="lazy"`, todas com `width`/`height` e `alt`.
- `rundept.com.br` redireciona (301) para `www.rundept.com.br`.

**Depois de publicar:** cadastrar o domínio no Google Search Console, enviar o `sitemap.xml` e criar/atualizar o Perfil da Empresa no Google com o endereço do Barreira Cravo.

## Deploy
Funciona no Netlify ou na Vercel sem configuração extra (detectam Next.js). Defina as variáveis acima no painel.

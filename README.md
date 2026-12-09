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
| `/cadastro/` | Fazer cadastro: nome, e-mail, senha, Instagram, foto (recortada no formato do card) e prévia ao vivo. Já entra logado |
| `/area/` | Área do membro (login por e-mail e senha): check-out do treino, stickers para o story, km, histórico, meu card, conta. `/checkin` redireciona para cá |
| `/membros/` | Conhecer membros: **só para quem está logado** (`noindex`); busca por nome, @ ou número, `#n24` destaca o card |
| `/objetivo/` e `/objetivo/jogo/` | Meta coletiva de km do crew, com feed ao vivo e o jogo da jornada |
| `/admin/` | Painel (senha): links, dias extras de check-out, objetivo, agenda e membros (inclui o e-mail de login de cada um) |

`/area/`, `/membros/`, `/objetivo/` e `/admin/` ficam fora do Google (`noindex` + `robots.txt`).

## Backend: Vercel + Postgres + Blob
Não há servidor à parte: a API é a rota **`/api/rd/`** do próprio Next (funções da Vercel).

| Peça | Onde | Arquivo |
|---|---|---|
| Banco (membros, check-outs, cadastros, agenda, links) | **Neon Postgres** (Vercel › Storage) | `src/db/schema.ts`, migrações em `drizzle/` |
| Fotos dos cards | **Vercel Blob** (Vercel › Storage) | `src/lib/storage.ts` (único arquivo que conhece o provedor) |
| Regras (número do membro, check-out só no domingo, limite de km, revisão de cards) | | `src/lib/repo.ts` |
| API dos formulários e do painel | | `src/app/api/rd/route.ts` |

**Variáveis na Vercel**

| Variável | Quem cria | Para quê |
|---|---|---|
| `DATABASE_URL` | integração do Neon | Conexão com o Postgres. Sem ela, o site mostra os dados de exemplo de `src/data/` e os formulários ficam em modo prévia |
| `BLOB_READ_WRITE_TOKEN` | Blob conectado ao projeto | Envio das fotos |
| `ADMIN_SENHA` | **você** (marque como *Sensitive*) | Senha do painel `/admin/`. Sem ela o painel não abre |
| `RESEND_API_KEY` | **você** (*Sensitive*), conta no [Resend](https://resend.com) | Envia o código de primeiro acesso / esqueci a senha e o e-mail de boas-vindas. Sem ela, só o login com senha funciona |
| `EMAIL_FROM` | **você** | Remetente, ex.: `Run Dept. <oi@rundept.com.br>` (domínio verificado no Resend) |
| `STORAGE_PUBLIC_URL` | opcional | Endereço público das fotos, ao trocar de provedor (ex.: CloudFront) |

- **Build:** `npm run build` roda `scripts/migrate.mjs` antes do `next build`: cria/atualiza as tabelas e, só na primeira vez, importa `src/data/membros.json` e `src/data/agenda.json`.
- **Mudou o schema?** Edite `src/db/schema.ts` e rode `npm run db:generate` (cria a migração em `drizzle/`); o próximo deploy aplica.
- **Atualização:** páginas servidas prontas (ISR de 1 h). Check-out e qualquer gravação no painel chamam `revalidatePath`, então o site muda na hora, e o banco só acorda quando alguém grava.
- **Contas:** senha com scrypt; sessão por token (guardado só como hash, vale 180 dias); código de 6 dígitos por e-mail vale 20 min e aceita 5 tentativas. Os fundadores (importados do JSON) não têm senha: o time coloca o e-mail deles no painel e eles entram por *Primeiro acesso*.
- **Check-out:** só logado, no domingo da tenda ou nos dias extras marcados no painel; km de 0,1 a 60 (ou carona), tempo opcional, um por dia.
- **Cadastros:** quem já tem cadastro mantém o número; card novo ou alterado fica como *revisar* e só aparece depois de aprovado no painel. Tudo o que chega fica também na tabela `cadastros`.
- **Desenvolvimento local:** `DATABASE_URL=postgres://... ADMIN_SENHA=... npm run db:migrate && npm run dev`.

### Migrar para RDS e S3
1. `pg_dump` do Neon e `pg_restore` no RDS; troque `DATABASE_URL` (use um pooler, ex.: RDS Proxy, porque as funções abrem muitas conexões).
2. Copie os arquivos do Blob para o S3 (mesmos caminhos `membros/...`); em `src/lib/storage.ts` troque `put`/`del` pelo SDK do S3 e defina `STORAGE_PUBLIC_URL`.
3. Publique de novo. O banco guarda só o caminho das fotos, então nenhum registro muda.

## Links e padrões — `src/config/site.ts`
Os links (fotos, WhatsApp, loja, doação) são trocados no **painel `/admin/`** e o site muda na hora. Um campo nunca salvo no painel usa o padrão de `src/config/site.ts`, que também pode vir de variável de ambiente:

| Variável | Campo | Para quê |
|---|---|---|
| `NEXT_PUBLIC_RD_FOTOS` | `fotos` | Link do evento no Foco Radical (vazio = botão desativado com aviso) |
| `NEXT_PUBLIC_RD_FOTOS_EVENTO` | `fotosEvento` | Nome do evento mostrado em /fotos |
| `NEXT_PUBLIC_RD_WHATSAPP` | `whatsappGrupo` | Convite do grupo |
| `NEXT_PUBLIC_RD_LOJA` | `loja` | Compra da camisa Collab 001 |
| `NEXT_PUBLIC_RD_DOACAO` | `doacao` | Campanha de doação (vazio = Instagram) |
| `RD_AGENDA_CSV` | `agendaCSV` | Reserva: CSV publicado do Google Sheets, usado só se o banco não responder |
| `NEXT_PUBLIC_RD_API` | `api` | Normalmente vazio (o site usa `/api/rd/` quando há banco). Só para apontar a outro backend |

> Agenda: banco (painel) → CSV → `src/data/agenda.json`. Só aparecem datas de hoje em diante (fuso de Brasília), até 6.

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

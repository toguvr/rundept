/**
 * Run Dept. — app da planilha (Google Apps Script) · v8
 * Cadastros com foto, check-outs e km, membros, agenda e links do site, e o painel /admin.
 *
 * Como instalar:
 * 1. Crie uma planilha no Google Sheets (ex.: "Run Dept · Painel").
 * 2. Extensões › Apps Script › cole este código › salve.
 * 3. Defina a senha do painel: no editor, escolha a função "definirSenha" no menu de cima,
 *    troque o texto 'TROQUE-ESTA-SENHA' abaixo pela senha que vocês querem e clique em Executar
 *    (o Google pede autorização na primeira vez). Depois apague a senha do código e salve de novo.
 * 4. Implantar › Nova implantação › Tipo: App da Web
 *    Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa  › Implantar.
 * 5. Copie a URL que termina em /exec e coloque na variável NEXT_PUBLIC_RD_API da Vercel
 *    (ou no campo "api" de src/config/site.ts) e publique o site de novo.
 * As abas Cadastros, Checkins, Membros, Agenda e Config são criadas sozinhas no primeiro uso.
 * Ao mudar este código: Implantar › Gerenciar implantações › editar › Nova versão (a URL continua a mesma).
 */

const ENVIAR_EMAIL = true;      // manda e-mail de boas-vindas com o número do membro
const KM_MAX = 60;              // limite por check-out
const TZ = 'America/Sao_Paulo';
const PASTA_FOTOS = 'Run Dept · Fotos dos membros'; // pasta do Google Drive onde as fotos ficam

const ABAS = {
  Cadastros: ['data', 'nome', 'email', 'instagram', 'grupo', 'funcao', 'destaque', 'foto', 'mostrar'],
  Checkins:  ['data', 'dia', 'instagram', 'nome', 'km'],
  Membros:   ['numero', 'nome', 'instagram', 'foto', 'funcao', 'destaque', 'desde', 'mostrar', 'revisar'],
  Agenda:    ['data', 'hora', 'titulo', 'local', 'tipo', 'link', 'botao', 'obs'],
  Config:    ['chave', 'valor']
};
// links que o painel controla (o site usa os padrões dele quando ficam vazios)
const LINKS = ['fotos', 'fotosEvento', 'whatsappGrupo', 'loja', 'doacao', 'instagram'];

/* ---------------- senha do painel ---------------- */
function definirSenha() {
  const s = 'TROQUE-ESTA-SENHA';
  if (!s || s === 'TROQUE-ESTA-SENHA') throw new Error('Troque o texto TROQUE-ESTA-SENHA pela senha do painel antes de executar.');
  PropertiesService.getScriptProperties().setProperty('ADMIN_SENHA', s);
}
function senhaOk(s) {
  const certa = PropertiesService.getScriptProperties().getProperty('ADMIN_SENHA');
  if (!certa) return false;
  const ok = String(s || '') === certa;
  if (!ok) Utilities.sleep(800); // atrasa quem tenta adivinhar
  return ok;
}

/* ---------------- planilha ---------------- */
function aba(nome) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(nome);
  if (!s) {
    s = ss.insertSheet(nome); s.appendRow(ABAS[nome]); s.setFrozenRows(1);
    if (nome === 'Agenda') s.getRange('A:A').setNumberFormat('@'); // datas como texto AAAA-MM-DD
    return s;
  }
  // planilha da versão anterior: acrescenta as colunas que faltam no fim
  const lastCol = Math.max(s.getLastColumn(), 1);
  const head = s.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  const falta = ABAS[nome].filter(c => head.indexOf(c) < 0);
  if (falta.length) s.getRange(1, head.filter(String).length + 1, 1, falta.length).setValues([falta]);
  return s;
}
function cabecalho(s) { return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String); }
function texto(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v == null ? '' : v); }
function linhas(nome) {
  const s = aba(nome); const v = s.getDataRange().getValues(); const h = v.shift().map(String);
  return v.filter(r => r.some(x => String(x) !== '')).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
function escreve(nome, objs) {
  const s = aba(nome), h = cabecalho(s);
  if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, h.length).clearContent();
  if (objs.length) s.getRange(2, 1, objs.length, h.length).setValues(objs.map(o => h.map(k => o[k] == null ? '' : o[k])));
}
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function normIg(ig) { ig = String(ig || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, ''); return ig ? (ig[0] === '@' ? ig : '@' + ig).toLowerCase() : ''; }
function numOuNulo(n) { return n === '' || n == null || isNaN(Number(n)) ? null : Number(n); }

/* ---------------- config e agenda ---------------- */
function config() {
  const c = {}; linhas('Config').forEach(r => { c[String(r.chave)] = texto(r.valor); });
  return c;
}
function salvaConfig(valores) {
  const c = Object.assign(config(), {});
  LINKS.concat(['diasCheckout']).forEach(k => { if (k in valores) c[k] = String(valores[k] || '').trim(); });
  escreve('Config', Object.keys(c).map(k => ({ chave: k, valor: c[k] })));
}
function agenda() {
  return linhas('Agenda').map(r => ({
    data: texto(r.data), hora: texto(r.hora), titulo: texto(r.titulo), local: texto(r.local),
    tipo: texto(r.tipo).toLowerCase() || 'evento', link: texto(r.link), botao: texto(r.botao), obs: texto(r.obs)
  })).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.data) && r.titulo).sort((a, b) => a.data < b.data ? -1 : 1);
}
function diasExtra() { return String(config().diasCheckout || '').split(/[,;\s]+/).filter(Boolean); }

/* ---------------- fotos no Drive ---------------- */
function pasta() {
  const it = DriveApp.getFoldersByName(PASTA_FOTOS);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PASTA_FOTOS);
}
// recebe "data:image/jpeg;base64,..." e devolve um link público de imagem
function salvaFoto(dataUrl, nome) {
  const m = String(dataUrl || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m) return '';
  const bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 3 * 1024 * 1024) throw new Error('Foto grande demais.');
  const f = pasta().createFile(Utilities.newBlob(bytes, m[1], nome + '.jpg'));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + f.getId() + '&sz=w800';
}

/* ---------------- leitura ---------------- */
function doGet(e) {
  const a = (e.parameter.action || '').toLowerCase();
  if (a === 'stats') return json(stats());
  if (a === 'membros') return json(membros(false));
  if (a === 'agenda') return json(agenda());
  if (a === 'config') { const c = config(); return json({ ok: true, config: Object.fromEntries(LINKS.map(k => [k, c[k] || ''])) }); }
  return json({ ok: false, erro: 'ação desconhecida' });
}

function stats() {
  const r = linhas('Checkins');
  const km = r.reduce((s, x) => s + (parseFloat(x.km) || 0), 0);
  const hoje = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return {
    km: Math.round(km * 10) / 10,
    checkins: r.length,
    corredores: new Set(r.map(x => normIg(x.instagram))).size,
    hojeKm: Math.round(r.filter(x => texto(x.dia) === hoje).reduce((s, x) => s + (parseFloat(x.km) || 0), 0) * 10) / 10
  };
}

// km de cada membro = soma dos check-outs com o mesmo Instagram (todo mundo começa em 0)
function membros(todos) {
  const kmPor = {};
  linhas('Checkins').forEach(r => { const k = normIg(r.instagram); kmPor[k] = (kmPor[k] || 0) + (parseFloat(r.km) || 0); });
  return linhas('Membros')
    .filter(m => todos || (String(m.mostrar).toLowerCase() === 'sim' && String(m.revisar).toLowerCase() !== 'sim'))
    .map(m => {
      const o = { numero: numOuNulo(m.numero), nome: texto(m.nome), instagram: texto(m.instagram), foto: texto(m.foto), funcao: texto(m.funcao), destaque: texto(m.destaque), desde: texto(m.desde), km: Math.round((kmPor[normIg(m.instagram)] || 0) * 10) / 10 };
      if (todos) { o.mostrar = texto(m.mostrar).toLowerCase() || 'não'; o.revisar = texto(m.revisar).toLowerCase(); }
      return o;
    })
    .sort((a, b) => (a.numero ?? 9999) - (b.numero ?? 9999));
}

/* ---------------- escrita ---------------- */
function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { d = e.parameter || {}; }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (d.action === 'cadastro') return json(cadastro(d));
    if (d.action === 'checkin') return json(checkin(d));
    if (d.action === 'admin') return json(admin(d));
    return json({ ok: false, erro: 'ação desconhecida' });
  } catch (err) {
    return json({ ok: false, erro: 'Não deu pra salvar agora: ' + err.message });
  } finally { lock.releaseLock(); }
}

/* cadastro: da home (nome, e-mail, Instagram) ou de /cadastro (com grupo, foto, corrida e marca) */
function cadastro(d) {
  const ig = normIg(d.instagram);
  if (!ig) return { ok: false, erro: 'Coloca seu Instagram.' };
  const temCard = !!(d.foto || d.funcao || d.destaque);
  const s = aba('Membros'), h = cabecalho(s), dados = s.getDataRange().getValues();
  const col = k => h.indexOf(k);
  let linha = -1;
  for (let i = 1; i < dados.length; i++) if (normIg(dados[i][col('instagram')]) === ig) { linha = i; break; }

  let numero, foto = '';
  if (d.foto) foto = salvaFoto(d.foto, ig.replace('@', '') + '-' + Date.now());
  aba('Cadastros').appendRow([new Date(), d.nome || '', d.email || '', ig, d.grupo || '', d.funcao || '', d.destaque || '', foto, d.mostrar || 'não']);

  if (linha >= 0) {
    // quem já tem cadastro mantém o número; o card novo passa por revisão antes de aparecer
    numero = Number(dados[linha][col('numero')]);
    const r = linha + 1;
    if (d.nome) s.getRange(r, col('nome') + 1).setValue(d.nome);
    if (foto) s.getRange(r, col('foto') + 1).setValue(foto);
    if (d.funcao) s.getRange(r, col('funcao') + 1).setValue(d.funcao);
    if (d.destaque) s.getRange(r, col('destaque') + 1).setValue(d.destaque);
    if (temCard) s.getRange(r, col('revisar') + 1).setValue('sim');
  } else {
    // fundadores entram à mão (00, 01…); o próximo cadastro segue a partir do maior número
    numero = dados.slice(1).reduce((mx, r) => Math.max(mx, numOuNulo(r[col('numero')]) ?? -1), -1) + 1;
    const novo = { numero, nome: d.nome || '', instagram: ig, foto, funcao: d.funcao || '', destaque: d.destaque || '', desde: Utilities.formatDate(new Date(), TZ, 'yyyy'), mostrar: 'não', revisar: 'sim' };
    s.appendRow(h.map(k => novo[k] == null ? '' : novo[k]));
  }
  const nn = String(numero).padStart(2, '0');
  if (ENVIAR_EMAIL && d.email && linha < 0) {
    try {
      MailApp.sendEmail({
        to: d.email,
        subject: 'Bem-vindo à Run Dept. · Membro Nº ' + nn,
        htmlBody: '<p>Oi, ' + String(d.nome || '').split(' ')[0] + '!</p><p>Você agora é o <b>membro Nº ' + nn + '</b> da Run Dept.</p>' +
                  '<p>Guarda esse número: é por ele que você se acha na página de membros (rundept.com.br/membros). Quer colocar foto no seu card? É em rundept.com.br/cadastro.</p>' +
                  '<p>Tenda de apoio gratuita todo domingo, às 07h00, no Barreira Cravo. Bora correr junto.</p><p>Run Dept. · Department of Hard Miles</p>'
      });
    } catch (err) {}
  }
  return { ok: true, numero: numero, codigo: nn, novo: linha < 0 };
}

/* check-out do treino: domingos e os dias extras definidos no painel (aba Links) */
function checkin(d) {
  const agora = new Date();
  const dia = Utilities.formatDate(agora, TZ, 'yyyy-MM-dd');
  if (Utilities.formatDate(agora, TZ, 'u') !== '7' && diasExtra().indexOf(dia) < 0)
    return { ok: false, erro: 'O check-out abre no domingo da tenda e nos dias de sessão do crew.' };
  const km = parseFloat(String(d.km).replace(',', '.'));
  if (!(km > 0 && km <= KM_MAX)) return { ok: false, erro: 'Coloca uma distância entre 0,1 e ' + KM_MAX + ' km.' };
  const ig = normIg(d.instagram);
  if (!ig) return { ok: false, erro: 'Coloca seu Instagram.' };
  if (linhas('Checkins').some(r => texto(r.dia) === dia && normIg(r.instagram) === ig))
    return { ok: false, erro: 'Você já fez o check-out de hoje. Valeu!' };
  aba('Checkins').appendRow([agora, dia, ig, d.nome || '', Math.round(km * 10) / 10]);
  const meuKm = linhas('Checkins').filter(r => normIg(r.instagram) === ig).reduce((t, r) => t + (parseFloat(r.km) || 0), 0);
  return Object.assign({ ok: true, meuKm: Math.round(meuKm * 10) / 10 }, stats());
}

/* ---------------- painel /admin ---------------- */
function dadosAdmin(aviso) {
  return { ok: true, aviso: aviso || '', config: config(), agenda: agenda(), membros: membros(true), stats: stats(), cadastros: Math.max(aba('Cadastros').getLastRow() - 1, 0) };
}

function admin(d) {
  if (!senhaOk(d.senha)) return { ok: false, auth: false, erro: 'Senha incorreta.' };
  const op = d.op;
  if (op === 'login' || op === 'dados') return dadosAdmin();

  if (op === 'salvarConfig') { salvaConfig(d.valores || {}); return dadosAdmin('Links salvos. O site atualiza em até 1 minuto.'); }

  if (op === 'salvarAgenda') {
    const itens = (d.itens || []).filter(r => r.data && r.titulo).map(r => ({
      data: String(r.data), hora: r.hora || '', titulo: r.titulo, local: r.local || '', tipo: r.tipo || 'evento', link: r.link || '', botao: r.botao || '', obs: r.obs || ''
    }));
    aba('Agenda').getRange('A:A').setNumberFormat('@');
    escreve('Agenda', itens);
    return dadosAdmin('Agenda salva. O site atualiza em até 10 minutos.');
  }

  if (op === 'salvarMembro') {
    const m = d.membro || {}, num = Number(m.numero);
    if (!String(m.nome || '').trim()) return { ok: false, erro: 'Coloca o nome.' };
    if (isNaN(num) || num < 0) return { ok: false, erro: 'Número inválido.' };
    const orig = m.numeroOriginal === '' || m.numeroOriginal == null ? null : Number(m.numeroOriginal);
    const s = aba('Membros'), h = cabecalho(s), dados = s.getDataRange().getValues(), col = k => h.indexOf(k);
    let linha = -1;
    for (let i = 1; i < dados.length; i++) {
      const n = numOuNulo(dados[i][col('numero')]);
      if (n === num && n !== orig) return { ok: false, erro: 'O Nº ' + String(num).padStart(2, '0') + ' já é de ' + dados[i][col('nome')] + '.' };
      if (orig !== null && n === orig) linha = i;
    }
    let foto = m.foto || '';
    if (m.fotoNova) foto = salvaFoto(m.fotoNova, normIg(m.instagram).replace('@', '') + '-' + num + '-' + Date.now()) || foto;
    const v = { numero: num, nome: String(m.nome).trim(), instagram: normIg(m.instagram), foto: foto, funcao: m.funcao || '', destaque: m.destaque || '', desde: m.desde || Utilities.formatDate(new Date(), TZ, 'yyyy'), mostrar: m.mostrar === 'sim' ? 'sim' : 'não', revisar: m.revisar === 'sim' ? 'sim' : '' };
    const row = h.map(k => v[k] == null ? '' : v[k]);
    if (linha >= 0) s.getRange(linha + 1, 1, 1, h.length).setValues([row]); else s.appendRow(row);
    return dadosAdmin('Membro Nº ' + String(num).padStart(2, '0') + ' salvo. O site atualiza em até 10 minutos.');
  }

  if (op === 'removerMembro') {
    const num = numOuNulo(d.numero);
    const s = aba('Membros'), h = cabecalho(s), dados = s.getDataRange().getValues();
    for (let i = dados.length - 1; i >= 1; i--) if (numOuNulo(dados[i][h.indexOf('numero')]) === num) { s.deleteRow(i + 1); break; }
    return dadosAdmin('Membro removido.');
  }
  return { ok: false, erro: 'Operação desconhecida.' };
}

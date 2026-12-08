/**
 * Run Dept. — app da planilha (Google Apps Script)
 * Guarda cadastros e check-ins, soma os km do crew e lista os membros.
 *
 * Como instalar:
 * 1. Crie uma planilha no Google Sheets (ex.: "Run Dept · Painel").
 * 2. Extensões › Apps Script › cole este código › salve.
 * 3. Implantar › Nova implantação › Tipo: App da Web
 *    Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa  › Implantar.
 * 4. Copie a URL que termina em /exec e cole em assets/js/config.js no campo "api".
 * As abas Cadastros, Checkins e Membros são criadas sozinhas no primeiro uso.
 */

const SOMENTE_DOMINGO = true;   // check-in só aos domingos (horário de Brasília)
// Dias fora do domingo em que o check-out também abre (sessões do mês, provas). Formato AAAA-MM-DD.
const DIAS_EXTRA = ['2026-12-12', '2026-12-19'];
// false = card novo ou foto nova só aparece depois que vocês trocam "mostrar" para "sim" (coluna revisar marca o que conferir)
// true  = aparece na hora, sem conferência
const MOSTRAR_DIRETO = false;
const PASTA_FOTOS = 'Run Dept · Fotos de membros'; // pasta do Drive criada sozinha
const ENVIAR_EMAIL = true;      // manda e-mail de boas-vindas com o número do membro
const KM_MAX = 60;              // limite por check-in
const TZ = 'America/Sao_Paulo';

const ABAS = {
  Cadastros: ['data', 'nome', 'email', 'instagram', 'mostrar', 'ja_no_grupo', 'funcao', 'destaque', 'foto', 'numero'],
  Checkins:  ['data', 'dia', 'instagram', 'nome', 'km'],
  Membros:   ['numero', 'nome', 'instagram', 'foto', 'funcao', 'destaque', 'desde', 'mostrar', 'revisar']
};

function aba(nome) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(nome);
  if (!s) { s = ss.insertSheet(nome); s.appendRow(ABAS[nome]); s.setFrozenRows(1); }
  return s;
}
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function linhas(nome) {
  const v = aba(nome).getDataRange().getValues(); const h = v.shift();
  return v.filter(r => r.some(String)).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
function normIg(ig) { ig = String(ig || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, ''); return ig ? (ig[0] === '@' ? ig : '@' + ig).toLowerCase() : ''; }

function doGet(e) {
  const a = (e.parameter.action || '').toLowerCase();
  if (a === 'stats') return json(stats());
  if (a === 'membros') return json(membros());
  return json({ ok: false, erro: 'ação desconhecida' });
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { d = e.parameter || {}; }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (d.action === 'cadastro') {
      const ig = normIg(d.instagram);
      if (!ig || !d.nome) return json({ ok: false, erro: 'Preenche nome e Instagram.' });
      const funcao = String(d.funcao || '').slice(0, 40), destaque = String(d.destaque || '').slice(0, 60);
      // número do membro: quem já tem Instagram cadastrado mantém o mesmo número (serve pra quem já está no grupo)
      const sh = aba('Membros');
      const v = sh.getDataRange().getValues(), h = v[0];
      const col = k => h.indexOf(k);
      let linha = -1;
      for (let i = 1; i < v.length; i++) if (normIg(v[i][col('instagram')]) === ig) { linha = i; break; }
      const ja = linha > 0;
      let numero;
      if (ja) {
        numero = Number(v[linha][col('numero')]);
      } else {
        // fundadores entram à mão antes (00 Luccas, 01 Caio, 02 Aline, 03 Ana Laura, 04 Augusto); o próximo cadastro segue a partir do maior número
        numero = v.slice(1).reduce((mx, r) => Math.max(mx, r[col('numero')] === '' ? -1 : Number(r[col('numero')])), -1) + 1;
      }
      let fotoUrl = '';
      if (d.foto && /^data:image\/(jpeg|png|webp);base64,/.test(d.foto) && d.foto.length < 4e6) {
        try { fotoUrl = salvarFoto(d.foto, numero, ig); } catch (err) { fotoUrl = ''; }
      }
      // aparece no site direto ou só depois que vocês conferirem (MOSTRAR_DIRETO)
      const querAparecer = String(d.mostrar || 'sim') === 'sim';
      const mostrar = querAparecer && MOSTRAR_DIRETO ? 'sim' : 'não';
      if (ja) {
        const r = linha + 1, set = (k, val) => { if (col(k) >= 0 && val !== '') sh.getRange(r, col(k) + 1).setValue(val); };
        set('nome', d.nome); set('funcao', funcao); set('destaque', destaque); set('foto', fotoUrl);
        // foto ou dados novos voltam para conferência se a moderação estiver ligada
        if ((fotoUrl || funcao || destaque) && !MOSTRAR_DIRETO) set('revisar', 'sim');
        if (!querAparecer) set('mostrar', 'não'); else if (MOSTRAR_DIRETO) set('mostrar', 'sim');
      } else {
        sh.appendRow([numero, d.nome, ig, fotoUrl, funcao, destaque, Utilities.formatDate(new Date(), TZ, 'yyyy'), mostrar, MOSTRAR_DIRETO ? '' : 'sim']);
      }
      aba('Cadastros').appendRow([new Date(), d.nome, d.email || '', ig, d.mostrar || 'sim', d.grupo || '', funcao, destaque, fotoUrl, numero]);
      const nn = String(numero).padStart(2, '0');
      if (ENVIAR_EMAIL && d.email && !ja) {
        try {
          MailApp.sendEmail({
            to: d.email,
            subject: 'Bem-vindo à Run Dept. · Membro Nº ' + nn,
            htmlBody: '<p>Oi, ' + (d.nome || '').split(' ')[0] + '!</p><p>Você agora é o <b>membro Nº ' + nn + '</b> da Run Dept.</p>' +
                      '<p>Guarda esse número: é por ele que você se acha na página de membros (rundept.com.br/membros) depois que seu card for liberado.</p>' +
                      '<p>Tenda de apoio todo domingo, às 07h00, no Barreira Cravo. Bora correr junto.</p><p>Run Dept. · Department of Hard Miles</p>'
          });
        } catch (err) {}
      }
      return json({ ok: true, numero: numero, codigo: nn, novo: !ja });
    }
    if (d.action === 'checkin') {
      const agora = new Date();
      const hojeStr = Utilities.formatDate(agora, TZ, 'yyyy-MM-dd');
      if (SOMENTE_DOMINGO && Utilities.formatDate(agora, TZ, 'u') !== '7' && DIAS_EXTRA.indexOf(hojeStr) < 0)
        return json({ ok: false, erro: 'O check-out abre no domingo da tenda e nos dias de sessão do crew.' });
      const km = parseFloat(String(d.km).replace(',', '.'));
      if (!(km > 0 && km <= KM_MAX)) return json({ ok: false, erro: 'Coloca uma distância entre 0,1 e ' + KM_MAX + ' km.' });
      const ig = normIg(d.instagram);
      if (!ig) return json({ ok: false, erro: 'Coloca seu Instagram.' });
      const dia = Utilities.formatDate(agora, TZ, 'yyyy-MM-dd');
      if (linhas('Checkins').some(r => String(r.dia) === dia && normIg(r.instagram) === ig))
        return json({ ok: false, erro: 'Você já fez o check-out de hoje. Valeu!' });
      aba('Checkins').appendRow([agora, dia, ig, d.nome || '', Math.round(km * 10) / 10]);
      const meuKm = linhas('Checkins').filter(r => normIg(r.instagram) === ig).reduce((t, r) => t + (parseFloat(r.km) || 0), 0);
      return json(Object.assign({ ok: true, meuKm: Math.round(meuKm * 10) / 10 }, stats()));
    }
    return json({ ok: false, erro: 'ação desconhecida' });
  } finally { lock.releaseLock(); }
}

// Salva a foto do card no Drive (pasta PASTA_FOTOS), com acesso "qualquer pessoa com o link", e devolve o link da imagem
function salvarFoto(dataUrl, numero, ig) {
  const [cab, b64] = dataUrl.split(',');
  const tipo = cab.match(/image\/(\w+)/)[0];
  const props = PropertiesService.getScriptProperties();
  let pasta = null;
  try { pasta = DriveApp.getFolderById(props.getProperty('pastaFotos')); } catch (err) {}
  if (!pasta) { pasta = DriveApp.createFolder(PASTA_FOTOS); props.setProperty('pastaFotos', pasta.getId()); }
  const nome = 'membro-' + String(numero).padStart(2, '0') + '-' + ig.replace('@', '') + '-' + Date.now() + '.' + tipo.split('/')[1];
  const arq = pasta.createFile(Utilities.newBlob(Utilities.base64Decode(b64), tipo, nome));
  arq.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + arq.getId() + '&sz=w1000';
}

function stats() {
  const r = linhas('Checkins');
  const km = r.reduce((s, x) => s + (parseFloat(x.km) || 0), 0);
  const hoje = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return {
    km: Math.round(km * 10) / 10,
    checkins: r.length,
    corredores: new Set(r.map(x => normIg(x.instagram))).size,
    hojeKm: Math.round(r.filter(x => String(x.dia) === hoje).reduce((s, x) => s + (parseFloat(x.km) || 0), 0) * 10) / 10
  };
}

// Só aparece no site quem estiver com "sim" na coluna mostrar da aba Membros.
// Foto: link público de uma imagem (ex.: Google Drive com acesso "qualquer pessoa com o link", ou outro host).
function membros() {
  // km de cada membro = soma dos check-outs com o mesmo Instagram (todo mundo começa em 0)
  const kmPor = {};
  linhas('Checkins').forEach(r => { const k = normIg(r.instagram); kmPor[k] = (kmPor[k] || 0) + (parseFloat(r.km) || 0); });
  return linhas('Membros')
    .filter(m => String(m.mostrar).toLowerCase() === 'sim')
    .map(m => ({ numero: m.numero === '' ? null : Number(m.numero), nome: m.nome, instagram: m.instagram, foto: m.foto, funcao: m.funcao || '', destaque: m.destaque || '', desde: m.desde, km: Math.round((kmPor[normIg(m.instagram)] || 0) * 10) / 10 }))
    .sort((a, b) => (a.numero ?? 9999) - (b.numero ?? 9999));
}

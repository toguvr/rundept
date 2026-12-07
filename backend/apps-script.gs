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
const ENVIAR_EMAIL = true;      // manda e-mail de boas-vindas com o número do membro
const KM_MAX = 60;              // limite por check-in
const TZ = 'America/Sao_Paulo';

const ABAS = {
  Cadastros: ['data', 'nome', 'email', 'instagram', 'mostrar'],
  Checkins:  ['data', 'dia', 'instagram', 'nome', 'km'],
  Membros:   ['numero', 'nome', 'instagram', 'foto', 'funcao', 'destaque', 'desde', 'mostrar']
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
      aba('Cadastros').appendRow([new Date(), d.nome || '', d.email || '', ig, d.mostrar || 'não']);
      // número do membro: quem já tem Instagram cadastrado mantém o mesmo número
      const ms = linhas('Membros');
      const ja = ms.find(m => normIg(m.instagram) === ig);
      let numero;
      if (ja) {
        numero = Number(ja.numero);
      } else {
        // fundadores entram à mão antes (Luccas = 00, Aline = 01); o próximo cadastro segue a partir do maior número
        numero = ms.reduce((mx, m) => Math.max(mx, m.numero === '' ? -1 : Number(m.numero)), -1) + 1;
        // mostrar começa "não": vocês colocam a foto e trocam para "sim"
        aba('Membros').appendRow([numero, d.nome || '', ig, '', '', '', Utilities.formatDate(new Date(), TZ, 'yyyy'), 'não']);
      }
      const nn = String(numero).padStart(2, '0');
      if (ENVIAR_EMAIL && d.email && !ja) {
        try {
          MailApp.sendEmail({
            to: d.email,
            subject: 'Bem-vindo à Run Dept. · Membro Nº ' + nn,
            htmlBody: '<p>Oi, ' + (d.nome || '').split(' ')[0] + '!</p><p>Você agora é o <b>membro Nº ' + nn + '</b> da Run Dept.</p>' +
                      '<p>Guarda esse número: é por ele que você se acha na página de membros (rundept.com.br/membros) depois que sua foto entrar.</p>' +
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

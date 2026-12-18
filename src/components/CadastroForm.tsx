'use client';
import { useEffect, useRef, useState } from 'react';
import { send, normIg, type SendResult } from '@/lib/crew-client';

const ini = (n: string) => String(n || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || 'RD';

type Done = { titulo: string | null; numero: string; texto: string; codigo: string; grupo: string };

/* Fazer cadastro: cria a conta (e-mail + senha), o número e o card. Prévia ao vivo do card, foto recortada em 4:5 no próprio celular. */
export default function CadastroForm({ whatsapp }: { whatsapp: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [v, setV] = useState({ nome: '', instagram: '' });
  const [verPw, setVerPw] = useState(false);
  const [ja, setJa] = useState('');
  const [num, setNum] = useState('Nº ??');
  const [foto, setFoto] = useState('');
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [intro, setIntro] = useState('');
  const doneRef = useRef<HTMLDivElement>(null);

  const el = (n: string) => form.current!.elements.namedItem(n) as HTMLInputElement;
  const sync = () => setV({ nome: el('nome').value, instagram: el('instagram').value });

  // quem já tem cadastro neste aparelho chega com os campos preenchidos
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('rd-membro') || '{}');
      if (s.nome) el('nome').value = s.nome;
      if (s.ig) el('instagram').value = s.ig;
      if (s.codigo) setNum('Nº ' + s.codigo);
    } catch { /* ignora */ }
    const qs = new URLSearchParams(location.search);
    if (qs.get('ig')) el('instagram').value = qs.get('ig')!;
    if (qs.get('novo') === '1') (form.current!.elements.namedItem('grupo') as RadioNodeList).value = 'não';
    sync();
  }, []);

  // recorta a foto em 4:5 (800×1000) no próprio celular, antes de enviar
  async function onFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const W = 800, H = 1000, r = Math.max(W / bmp.width, H / bmp.height), w = bmp.width * r, h = bmp.height * r;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      // corte um pouco acima do centro: costuma manter o rosto
      cv.getContext('2d')!.drawImage(bmp, (W - w) / 2, Math.min(0, (H - h) * 0.35), w, h);
      setFoto(cv.toDataURL('image/jpeg', 0.84));
    } catch { setMsg('Não deu pra ler essa imagem. Tenta outra (JPG ou PNG).'); }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nome = el('nome').value.trim(), email = el('email').value.trim(), igRaw = el('instagram').value.trim();
    const senha = el('senha').value;
    const bad = { nome: !nome, email: !/^\S+@\S+\.\S+$/.test(email), instagram: !igRaw, senha: !senha };
    setErrs(bad); setJa('');
    const first = (Object.keys(bad) as (keyof typeof bad)[]).find(k => bad[k]);
    if (first) { el(first).focus(); setMsg('Preenche nome, e-mail, Instagram e senha.'); return; }
    if (senha.length < 6) { el('senha').focus(); setErrs({ senha: true }); setMsg('A senha precisa ter pelo menos 6 caracteres.'); return; }
    const ig = normIg(igRaw);
    const grupo = (form.current!.elements.namedItem('grupo') as RadioNodeList).value;
    setBusy(true); setMsg('');
    const r = await Promise.race([
      send({ action: 'cadastro', nome, email, senha, instagram: ig, grupo, foto, mostrar: el('mostrar').checked ? 'sim' : 'não' }),
      new Promise<SendResult>(res => setTimeout(() => res({ semResposta: true }), 25000)),
    ]);
    setBusy(false);
    if (r.ok === false && !r.semApi) { setMsg(r.erro || 'Não deu pra salvar agora. Tenta de novo.'); setJa(r.ja || ''); return; }
    // já entra logado neste aparelho (mesma chave da área do membro)
    if (r.token) {
      try { localStorage.setItem('rd-sessao', JSON.stringify({ token: r.token, nome, codigo: r.codigo })); document.documentElement.classList.add('logado'); } catch { /* ignora */ }
    }
    // veio do QR da raspadinha: volta direto para raspar
    if (r.token && new URLSearchParams(location.search).get('volta') === 'raspadinha') { location.href = '/raspadinha/'; return; }
    let codigo = '', numero = 'Nº —', titulo: string | null = null;
    if ('numero' in r && r.numero != null) { codigo = String(r.numero).padStart(2, '0'); numero = 'Nº ' + codigo; }
    else if ('semApi' in r && r.semApi) numero = 'Nº 00';
    else titulo = 'Cadastro enviado';
    if (codigo) setNum('Nº ' + codigo);
    const texto = ('semApi' in r && r.semApi)
      ? 'Prévia: o número de verdade sai quando o banco estiver ligado.'
      : 'Guarda esse número: é por ele que você se acha em Conhecer membros. Você já está logado: na sua área faz o check-out dos treinos e soma seus km. '
        + (foto ? 'Seu card aparece depois de uma conferida rápida do time.' : 'Seu card só aparece em Conhecer membros quando você subir uma foto pela sua área.');
    try { localStorage.setItem('rd-membro', JSON.stringify({ nome, ig, codigo })); } catch { /* ignora */ }
    setIntro(`Oi, crew! Sou ${nome.split(' ')[0]} (${ig})${codigo ? ', membro Nº ' + codigo : ''}. Corro há [tempo] e cheguei pela [indicação, Instagram, tenda...]. Bora correr junto!`);
    setDone({ titulo, numero, texto, codigo, grupo });
    requestAnimationFrame(() => doneRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  async function copyGo() {
    try { await navigator.clipboard.writeText(intro); } catch { /* sem clipboard */ }
    window.open(whatsapp, '_blank', 'noopener');
  }

  const igPv = normIg(v.instagram) || '@seuperfil';

  return (
    <>
      <div className="prev">
        <p className="k">Fazer cadastro</p>
        <h1 className="ttl">Entra pro <span className="nw">crew<i className="dot" /></span></h1>
        <p className="lead2">Já está no grupo ou acabou de chegar: você ganha seu número, seu card em Conhecer membros e a área do membro, onde faz o check-out dos treinos e soma seus km.</p>
        <div className="mcard" aria-label="Prévia do seu card">
          <div className="mph">
            <span className="num">{num}</span>
            {foto
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={foto} alt="" />
              : <span className="ini" aria-hidden="true">{ini(v.nome)}<i /></span>}
          </div>
          <div className="minfo">
            <b>{v.nome.trim() || 'Seu nome'}</b>
            <span className="ig">{igPv}</span>
            <span className="mkm"><b>0</b> km pela tenda</span>
          </div>
        </div>
        <small>Prévia: é assim que seu card aparece em Conhecer membros.</small>
      </div>

      <div>
        {!done ? (
          <form className="cform" ref={form} noValidate onSubmit={onSubmit} onInput={sync}>
            <h2>Seus dados</h2>
            <p className="q" id="qg">Você já está no grupo do WhatsApp?</p>
            <div className="choice" role="radiogroup" aria-labelledby="qg">
              <label><input type="radio" name="grupo" value="sim" defaultChecked /><span>Já estou no grupo</span></label>
              <label><input type="radio" name="grupo" value="não" /><span>Ainda não</span></label>
            </div>
            <label className={`field${errs.nome ? ' err' : ''}`}>Seu nome<input name="nome" autoComplete="name" placeholder="Nome e sobrenome" required /></label>
            <label className={`field${errs.email ? ' err' : ''}`}>Seu e-mail<input name="email" type="email" inputMode="email" autoComplete="username" placeholder="voce@email.com" required /></label>
            <label className={`field${errs.instagram ? ' err' : ''}`}>Seu Instagram<input name="instagram" autoComplete="off" autoCapitalize="off" placeholder="@seuperfil" required /></label>
            <label className={`field${errs.senha ? ' err' : ''}`}>Crie uma senha<span className="pwr"><input name="senha" type={verPw ? 'text' : 'password'} autoComplete="new-password" minLength={6} placeholder="Pelo menos 6 caracteres" required /><button type="button" onClick={() => setVerPw(x => !x)}>{verPw ? 'Ocultar' : 'Ver'}</button></span></label>

            <p className="sep">Seu card · opcional</p>
            <label className="drop">
              <input type="file" name="foto" accept="image/*" onChange={onFoto} />
              <span className="th" aria-hidden="true" style={foto ? { backgroundImage: `url(${foto})` } : undefined}>{foto ? '' : '+'}</span>
              <span><b>{foto ? 'Trocar foto' : 'Adicionar foto'}</b><small>Você correndo, de preferência sozinho e em pé. A gente recorta no formato do card.</small></span>
            </label>
            <label className="chk"><input type="checkbox" name="mostrar" defaultChecked />Quero aparecer em Conhecer membros</label>
            <p className="note">Seu card só aparece em Conhecer membros quando tiver foto. Sem foto, ele fica escondido mesmo com essa opção marcada.</p>

            <button className="go" type="submit" disabled={busy}>{busy ? 'Fazendo seu cadastro… ' : 'Fazer cadastro '}<i aria-hidden="true">→</i></button>
            <p className={`msg${msg ? ' bad' : ''}`} role="status">{msg}{ja === 'email' && <> <a href="/area/">Entrar</a></>}{ja === 'instagram' && <> <a href="/area/?primeiro">Primeiro acesso</a></>}</p>
            <p className="note">Já tem cadastro? <a href="/area/">Entrar na minha área</a>. É dos fundadores ou o time já te cadastrou? <a href="/area/?primeiro">Primeiro acesso</a>. Foto e dados passam por uma conferida antes de aparecer em Conhecer membros.</p>
          </form>
        ) : (
          <div className="cform done" ref={doneRef}>
            <p className="k">Cadastro feito</p>
            <h2>{done.titulo ?? <>Você é o <span>{done.numero}</span><i className="dot" /></>}</h2>
            <p>{done.texto}</p>
            {done.grupo === 'não' && (
              <div>
                <p>Se quiser, se apresenta no grupo. É opcional. Deixamos uma sugestão pronta:</p>
                <textarea rows={4} value={intro} onChange={e => setIntro(e.target.value)} aria-label="Sugestão de apresentação" />
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="go" type="button" onClick={copyGo}>Copiar e abrir o grupo <i aria-hidden="true">→</i></button>
                  <a className="pill" href={whatsapp} target="_blank" rel="noopener">Só entrar no grupo</a>
                </div>
              </div>
            )}
            <div className="row">
              <a className="go" href="/area/">Ir para minha área <i aria-hidden="true">→</i></a>
              <a className="pill" href={done.codigo ? `/membros/#n${done.codigo}` : '/membros/'}>Conhecer membros</a>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

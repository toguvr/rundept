'use client';
import { useEffect, useRef, useState } from 'react';
import { send, normIg } from '@/lib/crew-client';

const ini = (n: string) => String(n || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || 'RD';

type Done = { kick: string; titulo: string; num: string; texto: string; codigo: string; grupo: boolean };

/* Monte seu card: prévia ao vivo, foto recortada em 4:5 no próprio celular e envio para a planilha.
   Quem já tem cadastro usa o mesmo Instagram e mantém o número. */
export default function CadastroForm({ whatsapp }: { whatsapp: string }) {
  const [v, setV] = useState({ nome: '', email: '', instagram: '', funcao: '', destaque: '', grupo: 'sim', mostrar: true });
  const [foto, setFoto] = useState('');
  const [pNum, setPNum] = useState('Nº ??');
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [intro, setIntro] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const set = (k: keyof typeof v, val: string | boolean) => setV(s => ({ ...s, [k]: val }));

  // quem já tem cadastro neste aparelho chega com os campos preenchidos; ?ig= e ?novo=1 também
  useEffect(() => {
    const next: Partial<typeof v> = {};
    try {
      const s = JSON.parse(localStorage.getItem('rd-membro') || '{}');
      if (s.nome) next.nome = s.nome;
      if (s.ig) next.instagram = s.ig;
      if (s.codigo) setPNum('Nº ' + s.codigo);
    } catch { /* ignora */ }
    const qs = new URLSearchParams(location.search);
    if (qs.get('ig')) next.instagram = qs.get('ig')!;
    if (qs.get('novo') === '1') next.grupo = 'não';
    if (Object.keys(next).length) setV(s => ({ ...s, ...next }));
  }, []);

  // recorta a foto em 4:5 (800×1000), um pouco acima do centro para manter o rosto
  async function onFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const W = 800, H = 1000, r = Math.max(W / bmp.width, H / bmp.height), w = bmp.width * r, h = bmp.height * r;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.getContext('2d')!.drawImage(bmp, (W - w) / 2, Math.min(0, (H - h) * 0.35), w, h);
      setFoto(cv.toDataURL('image/jpeg', 0.84)); setMsg('');
    } catch {
      setMsg('Não deu pra ler essa imagem. Tenta outra (JPG ou PNG).');
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bad = { nome: !v.nome.trim(), email: !/^\S+@\S+\.\S+$/.test(v.email.trim()), instagram: !v.instagram.trim() };
    setErrs(bad);
    const first = (Object.keys(bad) as (keyof typeof bad)[]).find(k => bad[k]);
    if (first) { (formRef.current?.elements.namedItem(first) as HTMLInputElement)?.focus(); setMsg('Preenche nome, e-mail e Instagram.'); return; }
    const nome = v.nome.trim(), ig = normIg(v.instagram), funcao = v.funcao.trim(), destaque = v.destaque.trim();
    setBusy(true); setMsg('');
    const r = await Promise.race([
      send({ action: 'cadastro', nome, email: v.email.trim(), instagram: ig, grupo: v.grupo, funcao, destaque, foto, mostrar: v.mostrar ? 'sim' : 'não' }),
      new Promise<{ semResposta: true }>(res => setTimeout(() => res({ semResposta: true }), 25000)),
    ]);
    setBusy(false);
    if ('ok' in r && r.ok === false && !('semApi' in r && r.semApi)) { setMsg(('erro' in r && r.erro) || 'Não deu pra salvar agora. Tenta de novo.'); return; }
    let codigo = '', titulo = 'Você é o', num = 'Nº —';
    if ('numero' in r && r.numero != null) { codigo = String(r.numero).padStart(2, '0'); num = 'Nº ' + codigo; setPNum(num); }
    else if ('semApi' in r && r.semApi) num = 'Nº 00';
    else { titulo = 'Card enviado'; num = ''; }
    const novo = !('novo' in r && r.novo === false);
    const texto = 'semApi' in r && r.semApi
      ? 'Prévia: o número de verdade sai quando a planilha estiver ligada.'
      : (novo ? 'Guarda esse número: é por ele que você se acha na página de membros. ' : 'Você já estava no crew e manteve seu número. ') +
        (foto || funcao || destaque ? 'Sua foto e seus dados aparecem no card depois de uma conferida rápida.' : 'Quando quiser, volta aqui pra colocar sua foto.');
    try { localStorage.setItem('rd-membro', JSON.stringify({ nome, ig, codigo })); } catch { /* ignora */ }
    setIntro(`Oi, crew! Sou ${nome.split(' ')[0]} (${ig})${codigo ? ', membro Nº ' + codigo : ''}. Corro há [tempo] e cheguei pela [indicação, Instagram, tenda...]. Bora correr junto!`);
    setDone({ kick: novo ? 'Card criado' : 'Card atualizado', titulo, num, texto, codigo, grupo: v.grupo === 'não' });
    requestAnimationFrame(() => doneRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  async function copyGo() {
    try { await navigator.clipboard.writeText(intro); } catch { /* sem clipboard */ }
    window.open(whatsapp, '_blank', 'noopener');
  }

  const ig = normIg(v.instagram);

  return (
    <>
      <div className="prev">
        <p className="k">Membros</p>
        <h1 className="ttl">Monte seu <span className="nw">card<i className="dot" /></span></h1>
        <p className="lead2">Já está no grupo ou acabou de chegar, todo mundo tem número e card na página de membros. Os km do seu check-out somam aqui.</p>
        <div className="mcard" aria-label="Prévia do seu card">
          <div className="mph">
            <span className="mnum">{pNum}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {foto ? <img src={foto} alt="" /> : <span className="ini" aria-hidden="true">{ini(v.nome)}<i /></span>}
          </div>
          <div className="minfo">
            <b>{v.nome.trim() || 'Seu nome'}</b>
            <span className="ig">{ig || '@seuperfil'}</span>
            {v.funcao.trim() && <span className="fn">{v.funcao.trim()}</span>}
            {v.destaque.trim() && <span className="hl">{v.destaque.trim()}</span>}
            <span className="mkm"><b>0</b> km com o crew</span>
          </div>
        </div>
        <small>Prévia: é assim que seu card aparece em rundept.com.br/membros.</small>
      </div>

      <div>
        {done ? (
          <div className="cform cdone" ref={doneRef}>
            <p className="k">{done.kick}</p>
            <h2>{done.titulo}{done.num && <> {done.num}</>}<i className="dot" /></h2>
            <p>{done.texto}</p>
            {done.grupo && (
              <div>
                <p>Se quiser, se apresenta no grupo. É opcional. Deixamos uma sugestão pronta:</p>
                <textarea rows={4} value={intro} onChange={e => setIntro(e.target.value)} />
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="go" type="button" onClick={copyGo}>Copiar e abrir o grupo <i aria-hidden="true">→</i></button>
                  <a className="pill" href={whatsapp} target="_blank" rel="noopener">Só entrar no grupo</a>
                </div>
              </div>
            )}
            <div className="row">
              <a className="pill" href={done.codigo ? `/membros/#n${done.codigo}` : '/membros/'}>Ver meu card</a>
              <a className="pill" href="/checkin/">Check-out do treino</a>
            </div>
          </div>
        ) : (
          <form className="cform" ref={formRef} noValidate onSubmit={onSubmit}>
            <h2>Seus dados</h2>
            <p className="q" id="qg">Você já está no grupo do WhatsApp?</p>
            <div className="choice" role="radiogroup" aria-labelledby="qg">
              <label><input type="radio" name="grupo" value="sim" checked={v.grupo === 'sim'} onChange={() => set('grupo', 'sim')} /><span>Já estou no grupo</span></label>
              <label><input type="radio" name="grupo" value="não" checked={v.grupo === 'não'} onChange={() => set('grupo', 'não')} /><span>Ainda não</span></label>
            </div>
            <label className={`field${errs.nome ? ' err' : ''}`}>Seu nome<input name="nome" autoComplete="name" placeholder="Nome e sobrenome" required value={v.nome} onChange={e => set('nome', e.target.value)} /></label>
            <label className={`field${errs.email ? ' err' : ''}`}>Seu e-mail<input name="email" type="email" inputMode="email" autoComplete="email" placeholder="voce@email.com" required value={v.email} onChange={e => set('email', e.target.value)} /></label>
            <label className={`field${errs.instagram ? ' err' : ''}`}>Seu Instagram<input name="instagram" autoComplete="off" autoCapitalize="off" placeholder="@seuperfil" required value={v.instagram} onChange={e => set('instagram', e.target.value)} /></label>

            <p className="sep">Seu card · opcional</p>
            <label className="drop">
              <input type="file" name="foto" accept="image/*" onChange={onFoto} />
              <span className="th" aria-hidden="true" style={foto ? { backgroundImage: `url(${foto})` } : undefined}>{foto ? '' : '+'}</span>
              <span><b>{foto ? 'Trocar foto' : 'Adicionar foto'}</b><small>Você correndo, de preferência sozinho e em pé. A gente recorta no formato do card.</small></span>
            </label>
            <label className="field">Sua corrida<input name="funcao" maxLength={40} placeholder="Ex.: Atleta endurance, trail, 5 km de domingo" value={v.funcao} onChange={e => set('funcao', e.target.value)} /></label>
            <label className="field">Uma marca sua<input name="destaque" maxLength={60} placeholder="Ex.: 42 km · 2:59:09" value={v.destaque} onChange={e => set('destaque', e.target.value)} /></label>
            <label className="cchk"><input type="checkbox" name="mostrar" checked={v.mostrar} onChange={e => set('mostrar', e.target.checked)} />Quero aparecer na página de membros</label>

            <button className="go" type="submit" disabled={busy}>{busy ? 'Criando seu card… ' : 'Criar meu card '}<i aria-hidden="true">→</i></button>
            <p className={`msg${msg ? ' bad' : ''}`} role="status">{msg}</p>
            <p className="note">Já tem cadastro? Usa o mesmo Instagram: você mantém seu número e o card é atualizado. Foto e dados passam por uma conferida antes de aparecer.</p>
          </form>
        )}
      </div>
    </>
  );
}

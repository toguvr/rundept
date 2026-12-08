'use client';
import { useRef, useState } from 'react';
import { send, normIg } from '@/lib/crew-client';

type Done = { numero: string; note: string; codigo: string; intro: string };

/* Cadastro -> número do membro -> sugestão de apresentação -> grupo do WhatsApp */
export default function JoinForm({ whatsapp }: { whatsapp: string }) {
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [igSalvo, setIgSalvo] = useState('');
  const [intro, setIntro] = useState('');
  const [copied, setCopied] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const v = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
    const nome = v('nome'), email = v('email'), igRaw = v('instagram');
    const bad = { nome: !nome, email: !/^\S+@\S+\.\S+$/.test(email), instagram: !igRaw };
    setErrs(bad);
    const first = (Object.keys(bad) as (keyof typeof bad)[]).find(k => bad[k]);
    if (first) { (f.elements.namedItem(first) as HTMLInputElement).focus(); return; }
    const ig = normIg(igRaw);
    const mostrar = (f.elements.namedItem('mostrar') as HTMLInputElement).checked ? 'sim' : 'não';

    setBusy(true);
    const r = await Promise.race([
      send({ action: 'cadastro', nome, email, instagram: ig, mostrar }),
      new Promise<{ semResposta: true }>(res => setTimeout(() => res({ semResposta: true }), 9000)),
    ]);
    let codigo = '', numero = 'Nº ✓', note = 'Cadastro feito! Seu número chega no seu e-mail.';
    if ('numero' in r && r.numero != null) {
      codigo = String(r.numero).padStart(2, '0');
      numero = 'Nº ' + codigo;
      note = r.novo === false ? 'Você já estava no crew. Esse é o seu número.' : 'Guarda esse número: é por ele que você se acha na página de membros.';
    } else if ('semApi' in r && r.semApi) {
      numero = 'Nº 00'; note = 'Prévia: o número de verdade sai quando a planilha estiver ligada.';
    }
    try { localStorage.setItem('rd-membro', JSON.stringify({ nome, ig, codigo })); } catch { /* ignora */ }
    setIntro(`Oi, crew! Sou ${nome.split(' ')[0]} (${ig})${codigo ? ', membro Nº ' + codigo : ''}. Corro há [tempo] e cheguei pela [indicação, Instagram, tenda...]. Bora correr junto!`);
    setIgSalvo(ig);
    setDone({ numero, note, codigo, intro: '' });
    setBusy(false);
    requestAnimationFrame(() => doneRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  async function copyGo() {
    try { await navigator.clipboard.writeText(intro); setCopied(true); } catch { /* sem clipboard */ }
    window.open(whatsapp, '_blank', 'noopener');
  }

  if (done) {
    return (
      <div className="form done" ref={doneRef}>
        <div className="badge" aria-live="polite"><span>Membro</span><b>{done.numero}</b><small>{done.note}</small></div>
        <h3>Bem-vindo ao crew<i className="dot" /></h3>
        <p>Se quiser, se apresenta no grupo. É opcional: entra mesmo sem mandar nada. Deixamos uma sugestão pronta, é só editar.</p>
        <label>Sugestão de apresentação<textarea rows={5} value={intro} onChange={e => setIntro(e.target.value)} /></label>
        <div className="row">
          <button className="go" type="button" onClick={copyGo}>Copiar e abrir o grupo <i aria-hidden="true">→</i></button>
          <a className="pill" href={whatsapp} target="_blank" rel="noopener">Só entrar no grupo</a>
          <a className="pill" href={done.codigo ? `/membros/#n${done.codigo}` : '/membros/'}>{done.codigo ? 'Ver meu card' : 'Ver página de membros'}</a>
          <a className="pill" href={`/cadastro/?ig=${encodeURIComponent(igSalvo)}`}>Colocar foto no meu card</a>
        </div>
        {copied && <small>Texto copiado. No grupo, é só colar e enviar.</small>}
      </div>
    );
  }

  return (
    <form className="form" id="join" noValidate onSubmit={onSubmit}>
      <label className={errs.nome ? 'err' : undefined}>Seu nome<input name="nome" autoComplete="name" placeholder="Nome e sobrenome" required /></label>
      <label className={errs.email ? 'err' : undefined}>Seu e-mail<input name="email" type="email" inputMode="email" autoComplete="email" placeholder="voce@email.com" required /></label>
      <label className={errs.instagram ? 'err' : undefined}>Seu Instagram<input name="instagram" autoComplete="off" autoCapitalize="off" placeholder="@seuperfil" required /></label>
      <label className="chk"><input type="checkbox" name="mostrar" defaultChecked />Quero aparecer na página de membros</label>
      <button className="go" type="submit" disabled={busy}>{busy ? 'Gerando seu número… ' : 'Entrar no grupo do WhatsApp '}<i aria-hidden="true">→</i></button>
      <small>Seus dados ficam só com a Run Dept.</small>
      <a className="already" href="/cadastro/">Já está no grupo? <b>Monte seu card com foto →</b></a>
    </form>
  );
}

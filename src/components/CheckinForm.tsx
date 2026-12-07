'use client';
import { useEffect, useRef, useState } from 'react';
import { send, fmt, normIg } from '@/lib/crew-client';

/* Check-out do treino: Instagram + km. Soma no card do membro e no contador do crew. */
export default function CheckinForm() {
  const form = useRef<HTMLFormElement>(null);
  const [err, setErr] = useState<{ ig?: boolean; km?: boolean }>({});
  const [msg, setMsg] = useState<{ cls: string; text: string }>({ cls: 'msg', text: '' });
  const [busy, setBusy] = useState(false);

  const el = (n: string) => form.current!.elements.namedItem(n) as HTMLInputElement;

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('rd-ck') || '{}');
      if (s.instagram) el('instagram').value = s.instagram;
      if (s.nome) el('nome').value = s.nome;
    } catch { /* ignora */ }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ig = normIg(el('instagram').value);
    const nome = el('nome').value.trim();
    const km = parseFloat(el('km').value.replace(',', '.'));
    const okKm = km > 0 && km <= 60;
    setErr({ ig: !ig, km: !okKm });
    if (!ig || !okKm) { setMsg({ cls: 'msg bad', text: !ig ? 'Coloca seu Instagram.' : 'Coloca uma distância entre 0,1 e 60 km.' }); return; }
    try { localStorage.setItem('rd-ck', JSON.stringify({ instagram: ig, nome })); } catch { /* ignora */ }
    setBusy(true); setMsg({ cls: 'msg', text: 'Enviando…' });
    const r = await send({ action: 'checkin', instagram: ig, nome, km });
    setBusy(false);
    if (r.semApi) { setMsg({ cls: 'msg bad', text: 'Prévia: o check-out vai funcionar quando a planilha estiver ligada.' }); return; }
    if (r.ok === false) { setMsg({ cls: 'msg bad', text: r.erro || 'Não deu pra registrar agora. Tenta de novo.' }); return; }
    setMsg({ cls: 'msg ok', text: `Valeu! ${fmt(km)} km somados.` + (r.meuKm != null ? ` Você já tem ${fmt(r.meuKm)} km com o crew.` : '') });
    el('km').value = '';
    if (r.km != null) window.dispatchEvent(new CustomEvent('rd:stats', { detail: { km: r.km, checkins: r.checkins, corredores: r.corredores } }));
  }

  return (
    <form className="cform" ref={form} noValidate onSubmit={onSubmit}>
      <h2>Meu treino de hoje</h2>
      <label className={`field${err.ig ? ' err' : ''}`}>Seu Instagram<input name="instagram" placeholder="@seuperfil" autoComplete="off" autoCapitalize="off" required /></label>
      <label className="field">Seu nome<input name="nome" placeholder="Como te chamam no crew" autoComplete="name" /></label>
      <div className="kmrow"><label className={`field${err.km ? ' err' : ''}`}>Quantos km você correu<input name="km" inputMode="decimal" placeholder="Ex.: 12,5" required /></label></div>
      <div className="quick" role="group" aria-label="Atalhos de distância">
        {['5', '10', '15', '21,1'].map(v => (
          <button key={v} type="button" onClick={() => { el('km').value = v; el('km').focus(); }}>{v} km</button>
        ))}
      </div>
      <button className="go" type="submit" disabled={busy}>Fazer check-out <i aria-hidden="true">→</i></button>
      <p className={msg.cls} role="status">{msg.text}</p>
      <p className="note">Um check-out por pessoa em cada dia de tenda ou sessão. Valores entre 0,1 e 60 km.</p>
    </form>
  );
}

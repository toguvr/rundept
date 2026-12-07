import { DIAS, TIPO } from '@/lib/agenda';
import type { AgendaItem } from '@/lib/types';

/* Próximas datas, renderizadas no servidor (o Google lê a lista direto no HTML). */
export default function Agenda({ items }: { items: AgendaItem[] }) {
  if (!items.length) {
    return <ul id="ag-list"><li className="ag-empty">Sem datas novas por enquanto. A tenda segue todo domingo, a partir das 07h00, no Barreira Cravo.</li></ul>;
  }
  return (
    <ul id="ag-list">
      {items.map(r => {
        const dd = `${String(r.d).padStart(2, '0')}.${String(r.m).padStart(2, '0')}`;
        const tipo = r.tipo || '';
        const hasLink = /^https?:\/\//.test(r.link || '');
        return (
          <li key={r.data + r.titulo} className={`ag-item t-${tipo}`}>
            <span className="ag-date">
              <b><time dateTime={r.data}>{dd}</time></b>
              <small>{DIAS[r.weekday]}{r.hora ? ' · ' + r.hora : ''}</small>
            </span>
            <span className="ag-what">
              <b>{r.titulo}</b>
              {r.local && <small>{r.local}</small>}
              {r.obs && <em>{r.obs}</em>}
            </span>
            <span className="ag-tag">{TIPO[tipo] || r.tipo}</span>
            {hasLink
              ? <a className="ag-link" href={r.link} target="_blank" rel="noopener">{r.botao || 'Detalhes'} ↗</a>
              : r.botao ? <span className="ag-link off">{r.botao} · em breve</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

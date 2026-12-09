import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { SITE } from '@/config/site';
import { getAgenda, startDate, TIPO } from '@/lib/agenda';
import { getMembrosHome } from '@/lib/crew';
import { getLinks } from '@/lib/config';
import { pageMetadata, ORG_ID, PLACE_BARREIRA } from '@/lib/seo';
import type { AgendaItem } from '@/lib/types';
import Intro from '@/components/Intro';
import HeroSlider from '@/components/HeroSlider';
import Agenda from '@/components/Agenda';
import CrewMarquee from '@/components/CrewMarquee';
import Footer from '@/components/Footer';
import Checker from '@/components/Checker';
import Reveal from '@/components/Reveal';
import JsonLd from '@/components/JsonLd';

// agenda, km e links vêm do banco; o painel e os check-outs atualizam a página na hora
export const revalidate = 3600; // gravações atualizam na hora (revalidatePath em /api/rd)

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Run Dept. · Crew de corrida de rua em Volta Redonda (RJ)',
    description:
      'Run Dept. é um crew de corrida de rua de Volta Redonda (RJ). Tenda de apoio ao atleta gratuita todo domingo, às 07h00, no Barreira Cravo, sessões mensais pela cidade, fotos dos treinos e a camisa Collab 001 com a Norma Mendes.',
    path: '/',
    ogTitle: 'Run Dept. · Corre com a gente',
    ogDescription: 'Crew de corrida de rua de Volta Redonda. Tenda de apoio todo domingo, às 07h00, no Barreira Cravo.',
  }),
  keywords: [
    'corrida de rua Volta Redonda', 'grupo de corrida Volta Redonda', 'crew de corrida', 'Barreira Cravo',
    'assessoria de corrida', 'Run Dept', 'tenda de apoio ao atleta', 'corrida Barra Mansa',
  ],
};

function placeFor(it: AgendaItem) {
  const local = it.local || '';
  if (/barreira cravo/i.test(local) || it.tipo === 'tenda') return PLACE_BARREIRA;
  const city = /barra mansa/i.test(local) ? 'Barra Mansa' : 'Volta Redonda';
  return {
    '@type': 'Place',
    name: local.split('·')[0].trim() || city,
    address: { '@type': 'PostalAddress', addressLocality: city, addressRegion: 'RJ', addressCountry: 'BR' },
  };
}

function eventLd(it: AgendaItem) {
  return {
    '@type': 'Event',
    name: it.titulo,
    description: it.obs || `${TIPO[it.tipo || ''] || 'Evento'} da Run Dept., crew de corrida de rua de Volta Redonda (RJ).${it.local ? ' ' + it.local + '.' : ''}`,
    startDate: startDate(it),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: `${SITE.url}/og-image.jpg`,
    location: placeFor(it),
    organizer: { '@id': ORG_ID },
    ...(it.tipo === 'tenda' ? { isAccessibleForFree: true } : {}),
    ...(/^https?:\/\//.test(it.link || '') ? { url: it.link } : {}),
  };
}

export default async function Home() {
  // imagem principal (LCP) pré-carregada com prioridade alta
  preload('/assets/img/fotos-dupla-sm.webp', {
    as: 'image', fetchPriority: 'high',
    imageSrcSet: '/assets/img/fotos-dupla-sm.webp 640w, /assets/img/fotos-dupla.webp 1120w',
    imageSizes: '(min-width:960px) 430px, 66vw',
  });
  const [agenda, membros, L] = await Promise.all([getAgenda(), getMembrosHome(), getLinks()]);
  const loja = L.loja || L.instagram;
  const doacao = L.doacao || L.instagram;

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportsOrganization',
        '@id': ORG_ID,
        name: 'Run Dept.',
        alternateName: ['Run Dept', 'Department of Hard Miles'],
        description: 'Crew de corrida de rua de Volta Redonda (RJ), com tenda de apoio ao atleta todo domingo no Barreira Cravo.',
        sport: 'Corrida de rua',
        url: SITE.url + '/',
        logo: `${SITE.url}/apple-touch-icon.png`,
        image: `${SITE.url}/og-image.jpg`,
        sameAs: [SITE.instagram],
        areaServed: { '@type': 'City', name: 'Volta Redonda' },
        location: PLACE_BARREIRA,
      },
      { '@type': 'WebSite', '@id': `${SITE.url}/#site`, url: SITE.url + '/', name: 'Run Dept.', inLanguage: 'pt-BR', publisher: { '@id': ORG_ID } },
      ...agenda.map(eventLd),
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <Intro />
      <HeroSlider links={{ fotos: L.fotos, loja }} />

      <main>
        {/* 2 · APOIO */}
        <section className="support" aria-label="Apoio">
          <p className="kick">Apoio</p>
          {/* eslint-disable @next/next/no-img-element */}
          <img src="/assets/img/apoio/life.webp" alt="Life Contábil" width={600} height={271} loading="lazy" />
          <img src="/assets/img/apoio/bt.webp" alt="BT Vision" width={600} height={243} loading="lazy" />
          <img className="sx" src="/assets/img/apoio/stridex.webp" alt="Stridex" width={600} height={149} loading="lazy" />
          <img className="tall" src="/assets/img/apoio/mova.webp" alt="Mova Recovery" width={516} height={300} loading="lazy" />
          <img className="nv" src="/assets/img/apoio/nirvana.webp" alt="Nirvana · Saúde, qualidade de vida e performance" width={548} height={600} loading="lazy" />
        </section>


        {/* 3 · O QUE É A RUN DEPT. */}
        <section className="sec wrap" id="o-que-e" aria-labelledby="h-what">
          <div className="what-top rv">
            <div><p className="kick">01 · O que é</p><h2 className="h" id="h-what">O que é a Run <span className="nw">Dept<i className="dot" /></span></h2></div>
            <p className="what-lead">Um crew de corrida de rua de Volta Redonda. <span>Tenda de apoio todo domingo, uma sessão por mês pela cidade e foto de cada treino. Qualquer pace, qualquer distância.</span></p>
          </div>
          <ul className="pil">
            <li className="on rv"><span className="n">01<em>Domingo · 07h00</em></span><h3>Tenda de apoio ao atleta</h3><p>Todo domingo a tenda da Run Dept. fica montada no Barreira Cravo. É gratuita e é o ponto de apoio de quem treina por lá.</p><a href="#a-tenda">O que tem na tenda</a></li>
            <li className="rv"><span className="n">02<em>1 vez por mês</em></span><h3>Sessão do mês</h3><p>Uma vez por mês o crew sai junto por um percurso diferente da cidade. Data e local saem na agenda e no grupo.</p><a href="#agenda">Próximas datas</a></li>
            <li className="rv"><span className="n">03<em>Todo treino</em></span><h3>Sua foto de cada treino</h3><p>O time fotografa os treinos e as provas. Depois é só buscar a sua pela página de fotos.</p><a href="/fotos/">Buscar minha foto</a></li>
            <li className="rv"><span className="n">04<em>Nº de membro</em></span><h3>Crew com número</h3><p>Quem faz cadastro ganha número, card em Conhecer membros e a área do membro, onde faz o check-out e soma seus km.</p><a href="/cadastro/">Fazer cadastro</a></li>
          </ul>
        </section>

        {/* 4 · A TENDA */}
        <section className="sec wrap" id="a-tenda" aria-labelledby="h-tnd" style={{ paddingTop: 0 }}>
          <div className="tnd">
            <div className="tnd-left">
              <div className="tnd-top rv">
                <p className="kick">02 · A tenda</p>
                <h2 className="h" id="h-tnd">A tenda é de <span className="nw">graça<i className="dot" /></span></h2>
                <p>Todo domingo a Run Dept. monta a tenda de apoio ao atleta no Barreira Cravo. É gratuita e é pra quem está treinando por lá: para, se hidrata, recupera e volta pra rua.</p>
                <div className="tnd-facts"><span className="free">Gratuita</span><span>Domingos · a partir das 07h00</span><span>Barreira Cravo · Volta Redonda</span></div>
              </div>
              <figure className="tnd-ph rv">
                <img src="/assets/img/hero-tenda-sm.webp" srcSet="/assets/img/hero-tenda-sm.webp 880w, /assets/img/hero-tenda.webp 1760w" sizes="(min-width:800px) 40vw, 92vw" alt="Tenda de apoio ao atleta da Run Dept. montada no Barreira Cravo, em Volta Redonda" width={880} height={1100} loading="lazy" />
                <figcaption><span>Tenda de apoio</span><span>Barreira Cravo</span></figcaption>
              </figure>
            </div>
            <div>
              <p className="kick rv" style={{ marginBottom: 16 }}>O que tem na tenda</p>
              <ul className="offer">
                <li className="star rv"><span className="star-tag">Destaque da tenda</span><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M7 17h20l-2.5 11h-15z" /><path d="M7 17a10 6 0 0 1 20 0" /><path d="M17 11V7" /><circle cx="17" cy="5.5" r="1.5" /><path d="M12 17l1.5 11M22 17l-1.5 11M17 17v11" /></svg><h3>Bolinho da vovó</h3><p>O clássico de domingo. Terminou o treino, passa na tenda e pega o seu.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M17 4c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" /><path d="M13 21a4 4 0 0 0 4 4" /></svg><h3>Hidratação</h3><p>Água e gelo pra quem está no meio do treino ou acabou de chegar.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="20" r="9" /><path d="M17 11c0-3 1-5 4-6" /><path d="M17 11c-2-3-5-3-7-2 2 2 4 2 7 2z" /></svg><h3>Frutas e lanche</h3><p>Fruta e um lanche leve pra repor depois do longão.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><rect x="5" y="15" width="24" height="13" rx="3" /><path d="M5 19h24" /><rect x="10" y="7" width="6" height="6" rx="1.5" /><rect x="18" y="5" width="6" height="6" rx="1.5" /></svg><h3>Banheira de gelo</h3><p>Imersão no gelo pra recuperar as pernas na hora.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="9" cy="12" r="3" /><path d="M4 21h26M6 21v6M28 21v6M13 17h13a3 3 0 0 1 3 3v1" /><path d="M9 17h4" /></svg><h3>Massagem</h3><p>Sempre tem massagista na tenda pra soltar a musculatura.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M9 12h16l2 16H7z" /><path d="M13 12V9a4 4 0 0 1 8 0v3" /><path d="M14 18h6" /></svg><h3>Guarda-volumes</h3><p>Deixa chave, celular e mochila com a gente e corre leve.</p></li>
                <li className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M6 13l11-7 11 7v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" /><path d="M12 27v-8h10v8" /><circle cx="17" cy="13" r="1.5" /></svg><h3>Ativações de parceiros</h3><p>As marcas parceiras levam experiências e novidades pra tenda.</p></li>
                <li className="wide rv"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M13 25V8l14-3v17" /><circle cx="10" cy="25" r="3" /><circle cx="24" cy="22" r="3" /></svg><h3>Música e resenha</h3><p>Som ligado e o ponto de encontro do crew depois do treino.</p></li>
              </ul>
            </div>
          </div>
        </section>

        {/* 5 · QUEM SOMOS */}
        <section className="sec wrap" id="quem-somos" aria-labelledby="h-who">
          <div className="who-top rv">
            <div>
              <p className="kick">03 · Quem somos</p>
              <h2 className="h" id="h-who">Isso é Run Dept.<br /><span style={{ color: '#5f5d58' }}>Feito pra correr <span className="nw">junto<i className="dot" /></span></span></h2>
            </div>
            <p>A Run Dept. nasceu de uma amizade. Entre um treino e outro, o Caio e o Luccas viviam pensando num jeito diferente de viver a corrida em Volta Redonda: menos relógio e planilha, mais rua, encontro e gente. A ideia foi crescendo nas conversas até virar um crew.</p>
          </div>
          <div className="story">
            <article className="rv"><span className="n">01 · A amizade</span><h3>Dois amigos, uma conversa</h3><p>Um fotógrafo e um corredor que queriam juntar as duas paixões num projeto só.</p></article>
            <article className="rv"><span className="n">02 · A ideia</span><h3>Correr junto, com outro olhar</h3><p>Mostrar a corrida da cidade com cara de rua e de gente, e dar a quem corre aqui uma foto à altura da própria história.</p></article>
            <article className="rv"><span className="n">03 · O crew</span><h3>Uma comunidade</h3><p>Hoje tem tenda de apoio todo domingo no Barreira Cravo, uma sessão por mês e o crew largando junto nas provas.</p></article>
          </div>
          <div className="feat">
            <article className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M5 12h18a6 6 0 0 1 0 12h-4l-5 5v-5H11a6 6 0 0 1-6-6z" /><path d="M11 18h12" /></svg><h3>Pace de conversa</h3><p>Se não dá pra falar, tá rápido.</p></article>
            <article className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="11" cy="11" r="4" /><circle cx="23" cy="11" r="4" /><path d="M4 28c0-5 3-8 7-8s7 3 7 8M16 28c0-5 3-8 7-8s7 3 7 8" /></svg><h3>Ninguém fica pra trás</h3><p>O último dita o ritmo. Sai junto, chega junto.</p></article>
            <article className="rv"><svg viewBox="0 0 34 34" aria-hidden="true"><rect x="4" y="10" width="26" height="18" rx="3" /><circle cx="17" cy="19" r="5" /><path d="M12 10l2-4h6l2 4" /></svg><h3>Todo mundo sai na foto</h3><p>Cada encontro vira foto de campanha.</p></article>
          </div>
        </section>

        {/* 6 · AGENDA */}
        <section className="sec wrap" id="agenda" aria-labelledby="h-ag" style={{ paddingTop: 0 }}>
          <div className="ag">
            <div className="ag-left rv">
              <p className="kick">04 · Agenda</p>
              <h2 className="h" id="h-ag">Onde o crew vai <span className="nw">estar<i className="dot" /></span></h2>
              <div className="fixed">
                <b>Tenda de apoio ao atleta</b>
                <span>Todo domingo, a partir das 07h00, no Barreira Cravo, em Volta Redonda.</span>
                <em>Pausa de fim de ano: a tenda volta dia 10/01/2027.</em>
              </div>
              <p>Sessões do mês, eventos e provas entram na lista assim que a data e o local são confirmados.</p>
            </div>
            <div className="rv">
              <div className="panel">
                <div className="panel-top"><span>Próximas datas</span><span>Run Dept.</span></div>
                <Agenda items={agenda} />
              </div>
            </div>
          </div>
        </section>

        {/* 7 · AÇÕES */}
        <section className="sec wrap" id="acoes" aria-labelledby="h-ac" style={{ paddingTop: 0 }}>
          <div className="ac-top rv">
            <div><p className="kick">05 · Ações</p><h2 className="h" id="h-ac" style={{ marginTop: 18 }}>Ações do <span className="nw">crew<i className="dot" /></span></h2></div>
            <p>Correr junto também é cuidar da cidade. Aqui ficam as campanhas e ações da Run Dept.</p>
          </div>
          <article className="ac-card rv" aria-labelledby="h-natal">
            <figure>
              <img src="/assets/img/doacao-natal-sm.webp" srcSet="/assets/img/doacao-natal-sm.webp 640w, /assets/img/doacao-natal.webp 1080w" sizes="(min-width:800px) 36vw, 92vw" alt="Arte da campanha de Natal Corre pra doar: brinquedos, alimentos e roupas. Pontos de doação: MIT Burguer, A Fornada Pães e tenda Run Dept. aos domingos às 07h00 no Barreira Cravo" width={1080} height={1350} loading="lazy" />
            </figure>
            <div className="ac-body">
              <div className="ac-tag"><span className="now">Acontecendo agora</span><span>Campanha de Natal</span></div>
              <h3 id="h-natal">Corre pra <span className="nw">doar<i className="dot" /></span></h3>
              <p>Brinquedos, alimentos e roupas pra fazer o Natal de mais gente. Leva sua doação num dos pontos abaixo.</p>
              <div className="ac-what"><span>Brinquedos</span><span>Alimentos</span><span>Roupas</span></div>
              <ul className="ac-pts">
                <li style={{ display: 'block', padding: '6px 0 0', border: 0 }}><span className="lab">Pontos de doação</span></li>
                <li><i>01</i><b>MIT Burguer</b></li>
                <li><i>02</i><b>A Fornada Pães</b></li>
                <li><i>03</i><b>Tenda Run Dept.</b><small>Domingos · 07h00 · Barreira Cravo</small></li>
              </ul>
              <div className="btns"><a className="go" href={doacao} target="_blank" rel="noopener">Quero doar <i aria-hidden="true">→</i></a></div>
            </div>
          </article>
          <p className="ac-next">As próximas ações do crew aparecem aqui.</p>
        </section>

        {/* 8 · MEMBROS */}
        <section className="mem" id="membros" aria-labelledby="h-mem">
          <div className="mem-card">
            <div className="mem-top">
              <div className="rv">
                <p className="kick" style={{ color: '#e7c9c9' }}>06 · Membros</p>
                <h2 className="h" id="h-mem">Conhecer <span className="nw">membros<i className="dot" /></span></h2>
              </div>
              <div className="rv">
                <p style={{ margin: 0, color: '#e2dcd2', maxWidth: '40ch' }}>Cada card é alguém que corre com a gente. Faz seu cadastro, ganha seu número e entra aqui também.</p>
                <div className="mem-btns">
                  <a className="pill fill" href="/membros/" data-so-logado>Ver todos os membros</a>
                  <a className="pill" href="/cadastro/">Fazer cadastro</a>
                  <a className="pill" href="/area/"><span className="lbl-out">Entrar</span><span className="lbl-in">Minha área</span></a>
                </div>
              </div>
            </div>
            <CrewMarquee membros={membros} />
            <div className="mem-foot"><span>Run Dept. · Department of Hard Miles</span><span>Volta Redonda, RJ</span></div>
          </div>
        </section>
      </main>

      <Footer />
      <Checker />
      <Reveal />
    </>
  );
}

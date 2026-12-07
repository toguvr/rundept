'use client';
import { useEffect, useRef } from 'react';

type Links = { fotos: string; loja: string; doacao: string; instagram: string };

const ext = (href: string) => (/^https?:\/\//.test(href) ? { target: '_blank', rel: 'noopener' } : {});

const SHIRT = [
  { side: 'frente', lbl: 'Estúdio · frente', sr: 'Frente no estúdio', base: 'camisa-studio', big: 1080, w: 1080, h: 1350, alt: 'Frente da camisa Run Dept. × Norma Mendes, com as logos no peito' },
  { side: 'costas', lbl: 'Estúdio · costas', sr: 'Costas no estúdio', base: 'camisa-costas', big: 1080, w: 1080, h: 1350, alt: 'Costas da camisa Run Dept. × Norma Mendes, com o selo Department of Hard Miles' },
  { side: 'uso-frente', lbl: 'Na rua · frente', sr: 'Frente na rua', base: 'camisa-uso-frente', big: 1120, w: 640, h: 800, alt: 'Corredor usando a camisa Run Dept. × Norma Mendes na rua' },
  { side: 'uso-costas', lbl: 'Na rua · costas', sr: 'Costas na rua', base: 'camisa-uso-costas', big: 1120, w: 640, h: 800, alt: 'Corredora de costas com o selo da camisa Run Dept. × Norma Mendes' },
];
const img = (base: string, big: number) => ({
  src: `/assets/img/${base}-sm.webp`,
  srcSet: `/assets/img/${base}-sm.webp 640w, /assets/img/${base}.webp ${big}w`,
  sizes: '(min-width:960px) 430px, 66vw',
});

/* Topo em slider: Fotos · Camisa · Corre com a gente · Doação.
   Troca a cada 8 s, pausa quando a pessoa interage ou quando o topo sai da tela, e dá para arrastar com o dedo. */
export default function HeroSlider({ links }: { links: Links }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = root.current!;
    const card = hero.querySelector<HTMLElement>('.hero-card')!;
    const slider = hero.querySelector<HTMLElement>('#slider')!;
    const slides = [...slider.children] as HTMLElement[];
    const tabs = [...hero.querySelectorAll<HTMLButtonElement>('.tabs button')];
    const tabsBox = hero.querySelector<HTMLElement>('.tabs')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DUR = 8000;
    let idx = 0, timer: ReturnType<typeof setInterval> | undefined, paused = false, st: ReturnType<typeof setTimeout> | undefined;
    const offs: (() => void)[] = [];
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(ev, fn as EventListener, o); offs.push(() => el.removeEventListener(ev, fn as EventListener));
    };
    document.documentElement.style.setProperty('--dur', DUR + 'ms');

    const go = (i: number) => {
      idx = (i + slides.length) % slides.length;
      slider.scrollTo({ left: slides[idx].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    };
    const mark = (i: number) => {
      tabs.forEach((t, k) => {
        if (k === i) { t.removeAttribute('aria-current'); void t.offsetWidth; t.setAttribute('aria-current', 'true'); }
        else t.removeAttribute('aria-current');
      });
      slides.forEach((s, k) => { s.inert = k !== i; });
      const t = tabs[i];
      if (t && tabsBox.scrollWidth > tabsBox.clientWidth) tabsBox.scrollTo({ left: t.parentElement!.offsetLeft - 16, behavior: 'smooth' });
    };
    const restart = () => { clearInterval(timer); if (!paused && !reduce) timer = setInterval(() => go(idx + 1), DUR); };
    const pause = (v: boolean) => { paused = v; card.classList.toggle('paused', v); restart(); };

    on(slider, 'scroll', () => {
      clearTimeout(st);
      st = setTimeout(() => {
        const i = Math.round(slider.scrollLeft / slider.clientWidth);
        if (i !== idx || !tabs[i]?.hasAttribute('aria-current')) { idx = i; mark(i); restart(); }
      }, 80);
    }, { passive: true });
    tabs.forEach((t, i) => on(t, 'click', () => { go(i); mark(i); restart(); }));
    hero.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b => on(b, 'click', () => { go(idx + Number(b.dataset.step)); mark(idx); restart(); }));
    on(slider, 'keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(idx + (e.key === 'ArrowRight' ? 1 : -1)); mark(idx); restart(); }
    });
    on(slider, 'pointerenter', e => { if (e.pointerType === 'mouse') pause(true); });
    on(slider, 'pointerleave', e => { if (e.pointerType === 'mouse') pause(false); });
    on(slider, 'focusin', () => pause(true));
    on(slider, 'focusout', () => pause(false));
    const ioHero = new IntersectionObserver(([e]) => pause(!e.isIntersecting), { threshold: 0.3 });
    ioHero.observe(slider);
    mark(0); restart();

    // frente / costas da camisa
    const shirt = hero.querySelector<HTMLElement>('#shirt')!;
    const thumbs = [...hero.querySelectorAll<HTMLButtonElement>('.thumbs [data-show]')];
    thumbs.forEach(b => on(b, 'click', () => {
      thumbs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      shirt.querySelectorAll<HTMLImageElement>('img[data-side]').forEach(im => { im.style.opacity = im.dataset.side === b.dataset.show ? '1' : '0'; });
      hero.querySelector('#sideLbl')!.textContent = b.dataset.lbl || '';
      pause(true); // quem está olhando a camisa não perde o slide
    }));

    // texto "run dept. hard miles" passando por trás do vidro
    const track = hero.querySelector<HTMLElement>('.mq-track');
    let raf = 0, vis = true;
    const ioMq = new IntersectionObserver(([e]) => { vis = e.isIntersecting; });
    if (track && !reduce) {
      ioMq.observe(track);
      let x = 0, last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(now - last, 50); last = now;
        if (vis) { const half = track.scrollWidth / 2; x -= dt * 0.05; if (-x >= half) x += half; track.style.transform = `translate3d(${x}px,0,0)`; }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    // menu: marca a seção visível
    const navLinks = [...hero.querySelectorAll<HTMLAnchorElement>('.seg a[href^="#"]')];
    const ioNav = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    ['quem-somos', 'agenda', 'membros'].forEach(id => { const s = document.getElementById(id); if (s) ioNav.observe(s); });

    return () => {
      offs.forEach(f => f()); clearInterval(timer); clearTimeout(st); cancelAnimationFrame(raf);
      ioHero.disconnect(); ioMq.disconnect(); ioNav.disconnect();
    };
  }, []);

  const fotosHref = links.fotos || '/fotos/';

  return (
    <header className="hero" id="topo" ref={root}>
      <h1 className="sr">Run Dept., crew de corrida de rua em Volta Redonda (RJ)</h1>
      <div className="hero-card">
        <div className="top">
          <a href="#topo" aria-label="Run Dept., início">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="logo" src="/assets/logo/horizontal-creme.svg" alt="Run Dept." width={108} height={27} />
          </a>
          <nav aria-label="Principal">
            <ul className="seg">
              <li><a href="#quem-somos">Quem somos</a></li>
              <li><a href="#agenda">Agenda</a></li>
              <li><a href="/fotos/">Fotos</a></li>
              <li><a href="#membros">Membros</a></li>
            </ul>
          </nav>
          <a className="cta" href="#membros">Entrar no crew <i aria-hidden="true">↗</i></a>
        </div>

        <div className="mq" aria-hidden="true">
          <div className="mq-track">
            <span>run dept<i /></span><span>hard miles<i /></span><span>run dept<i /></span><span>hard miles<i /></span>
          </div>
        </div>

        <div className="slider" id="slider" aria-roledescription="carrossel" aria-label="Destaques da Run Dept." tabIndex={-1}>
          {/* 1 · FOTOS DE HOJE */}
          <section className="slide" id="s-fotos" aria-roledescription="slide" aria-label="1 de 4: Fotos de hoje">
            <div className="vis"><figure className="glass">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...img('fotos-dupla', 1120)} alt="Dupla do crew da Run Dept. correndo numa rua de Volta Redonda" width={640} height={800} fetchPriority="high" />
              <figcaption><span>Fotos de hoje<b>Corrida · Tenda · Sessões</b></span><span>Foco Radical</span></figcaption>
            </figure></div>
            <div className="copy">
              <p className="kick">Fotos de hoje</p>
              <h2 className="h">Sua foto tá <span className="nw">pronta<i className="dot" /></span></h2>
              <p className="sub">As fotos da tenda e das sessões ficam no Foco Radical. Acha as suas e compra direto por lá.</p>
              <div className="btns">
                <a className="go" href={fotosHref} {...ext(fotosHref)}>Buscar minha foto de hoje <i aria-hidden="true">↗</i></a>
                <a className="pill" href="/fotos/">Como funciona</a>
              </div>
            </div>
          </section>

          {/* 2 · CAMISA */}
          <section className="slide" id="s-camisa" aria-roledescription="slide" aria-label="2 de 4: Camisa Collab 001">
            <div className="vis gal">
              <figure className="glass" id="shirt">
                {SHIRT.map((s, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={s.side} data-side={s.side} {...img(s.base, s.big)} alt={s.alt} width={s.w} height={s.h} loading="lazy" style={i ? { opacity: 0 } : undefined} />
                ))}
                <figcaption><span>Collab 001<b>Run Dept. × Norma Mendes</b></span><span id="sideLbl">Estúdio · frente</span></figcaption>
              </figure>
              <div className="thumbs" role="group" aria-label="Fotos da camisa">
                {SHIRT.map((s, i) => (
                  <button key={s.side} type="button" aria-pressed={i === 0} data-show={s.side} data-lbl={s.lbl}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/assets/img/${s.base}-sm.webp`} alt="" width={44} height={55} loading="lazy" />
                    <span className="sr">{s.sr}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="copy">
              <p className="kick">Collab 001</p>
              <h2 className="h">Camisa Run Dept. × Norma <span className="nw">Mendes<i className="dot" /></span></h2>
              <p className="sub">Poliamida de performance, selo Department of Hard Miles nas costas. Feita a quatro mãos com a Norma Mendes.</p>
              <div className="btns">
                <a className="go" href={links.loja} {...ext(links.loja)}>Compre sua camisa <i aria-hidden="true">→</i></a>
              </div>
            </div>
          </section>

          {/* 3 · CORRE COM A GENTE */}
          <section className="slide" id="s-crew" aria-roledescription="slide" aria-label="3 de 4: Corre com a gente">
            <div className="vis"><figure className="glass">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...img('crew-grupo', 1120)} alt="Duas corredoras do crew da Run Dept. batendo as mãos durante o treino" width={640} height={800} loading="lazy" />
              <figcaption><span>O crew<b>Toca aqui</b></span><span>Volta Redonda</span></figcaption>
            </figure></div>
            <div className="copy">
              <p className="kick">Department of Hard Miles</p>
              <h2 className="h">Corre com a <span className="nw">gente<i className="dot" /></span></h2>
              <p className="sub">Crew de corrida de rua de Volta Redonda. Tenda de apoio todo domingo no Barreira Cravo e uma sessão por mês pela cidade.</p>
              <div className="btns">
                <a className="go" href="#membros">Entrar no grupo <i aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7L4 20z" /></svg></i></a>
                <a className="pill" href={links.instagram} target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>Instagram</a>
              </div>
            </div>
          </section>

          {/* 4 · DOAÇÃO */}
          <section className="slide" id="s-doacao" aria-roledescription="slide" aria-label="4 de 4: Corre pra doar">
            <div className="vis"><figure className="glass art">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...img('doacao-natal', 1080)} alt="Arte da campanha de Natal Corre pra doar: brinquedos, alimentos e roupas. Pontos de doação: MIT Burguer, A Fornada Pães e tenda Run Dept. aos domingos às 07h00 no Barreira Cravo" width={1080} height={1350} loading="lazy" />
            </figure></div>
            <div className="copy">
              <p className="kick">Doação</p>
              <h2 className="h">Corre pra <span className="nw">doar<i className="dot" /></span></h2>
              <p className="sub">Campanha de Natal: brinquedos, alimentos e roupas. Leva sua doação no MIT Burguer, na A Fornada Pães ou na tenda da Run Dept., aos domingos às 07h00, no Barreira Cravo.</p>
              <div className="btns">
                <a className="go" href={links.doacao} {...ext(links.doacao)}>Quero doar <i aria-hidden="true">→</i></a>
              </div>
            </div>
          </section>
        </div>

        <div className="ctrl">
          <ul className="tabs" aria-label="Escolher destaque">
            {['Fotos', 'Camisa', 'Corre com a gente', 'Doação'].map((t, i) => (
              <li key={t}><button type="button" aria-current={i === 0 ? 'true' : undefined}>{t}</button></li>
            ))}
          </ul>
          <div className="arrows">
            <button type="button" data-step="-1" aria-label="Destaque anterior">←</button>
            <button type="button" data-step="1" aria-label="Próximo destaque">→</button>
          </div>
        </div>

        <div className="hero-foot">
          <a className="scroll-hint" href="#quem-somos">Role para descobrir ↓</a>
          <div className="info"><span><span className="il">Tenda de apoio ao atleta · </span><b>Domingos · 07h00 · Barreira Cravo</b></span><a href="#agenda">Agenda</a></div>
        </div>
      </div>
    </header>
  );
}

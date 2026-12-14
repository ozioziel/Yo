import { useEffect, useRef, useState } from 'react';
import { CHAPTERS } from '../../data/milestones';
import { PenguinSprite } from '../../site/penguin/sprite';

const KIND_LABEL: Record<string, string> = {
  estudios: 'Estudios',
  premio: 'Premio',
  proyecto: 'Proyecto',
  experiencia: 'Experiencia',
  comunidad: 'Comunidad',
  certificacion: 'Certificación',
  personal: 'Personal',
};

type Mode = 'stairs' | 'elevator';

/**
 * Interactive timeline (master doc §10.3) with the penguin companion: while
 * the visitor scrolls it walks down stairs between some chapters and rides an
 * elevator between others; it rests, looks around and celebrates at the end.
 */
export default function Timeline() {
  const [current, setCurrent] = useState(0);
  const [moving, setMoving] = useState<0 | 1 | -1>(0);
  const [arrived, setArrived] = useState(false);
  const section = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<PenguinSprite | null>(null);
  const mode: Mode = current % 2 === 0 ? 'stairs' : 'elevator';

  // which chapter is in view
  useEffect(() => {
    const els = [...section.current!.querySelectorAll<HTMLElement>('[data-chapter]')];
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.chapter));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  // scroll direction / speed → moving state; stairs background follows scroll
  useEffect(() => {
    let last = window.scrollY;
    let stopTimer = 0;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const dy = y - last;
        last = y;
        rail.current?.style.setProperty('--scroll', String(y));
        const r = section.current!.getBoundingClientRect();
        const inside = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
        if (!inside || Math.abs(dy) < 1) return;
        setMoving(dy > 0 ? 1 : -1);
        setArrived(false);
        clearTimeout(stopTimer);
        stopTimer = window.setTimeout(() => {
          setMoving(0);
          setArrived(true);
        }, 220);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(stopTimer);
      cancelAnimationFrame(raf);
    };
  }, []);

  // penguin
  useEffect(() => {
    const sp = new PenguinSprite(canvas.current!);
    sprite.current = sp;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) void sp.still('idle');
    else {
      sp.preload('walk', 'look_around', 'greet', 'celebrate');
      void sp.play('idle', { loop: true, fps: 8 });
    }
    return () => sp.dispose();
  }, []);

  useEffect(() => {
    const sp = sprite.current;
    if (!sp || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (moving !== 0) {
      if (mode === 'stairs') {
        sp.flip = moving > 0; // going down the stairs to the right
        void sp.play('walk', { loop: true, fps: 12 });
      } else {
        sp.flip = false;
        void sp.play('look_up', { loop: true, fps: 8 });
      }
      return;
    }
    if (!arrived) return;
    const last = current === CHAPTERS.length - 1;
    sp.flip = false;
    if (last) void sp.play('celebrate', { fps: 10, onEnd: () => void sp.play('idle', { loop: true, fps: 8 }) });
    else if (mode === 'elevator') void sp.play('greet', { fps: 10, onEnd: () => void sp.play('idle', { loop: true, fps: 8 }) });
    else {
      const t = window.setTimeout(() => void sp.play('look_around', { fps: 8, onEnd: () => void sp.play('idle', { loop: true, fps: 8 }) }), 900);
      return () => clearTimeout(t);
    }
  }, [moving, arrived, mode, current]);

  return (
    <section className="tl" ref={section} aria-labelledby="tl-title">
      <div className="tl-head">
        <p className="ab-kicker">(03) — Trayectoria</p>
        <h2 id="tl-title" className="tl-title">
          Cinco capítulos, <em>un mismo hilo.</em>
        </h2>
      </div>

      <div className="tl-body">
        <div className="tl-rail" ref={rail} data-mode={mode} data-moving={moving} data-arrived={arrived} aria-hidden="true">
          <div className="tl-sticky">
            <div className="tl-shaft">
              <div className="tl-stairs" />
              <div className="tl-cab">
                <span className="tl-cable" />
                <span className="tl-floor">{CHAPTERS[current].number}</span>
                <span className="tl-dir">{moving > 0 ? '▼' : moving < 0 ? '▲' : '•'}</span>
                <span className="tl-door tl-door--l" />
                <span className="tl-door tl-door--r" />
              </div>
              <canvas ref={canvas} className="tl-penguin" />
            </div>
            <p className="tl-where">
              <span>{CHAPTERS[current].years}</span>
              {CHAPTERS[current].title}
            </p>
          </div>
        </div>

        <ol className="tl-chapters">
          {CHAPTERS.map((c, i) => (
            <li key={c.id} className="tl-chapter" data-chapter={i} data-active={i === current}>
              <header className="tl-ch-head">
                <span className="tl-ch-num" aria-hidden="true">
                  {c.number}
                </span>
                <div>
                  <p className="tl-ch-years">{c.years}</p>
                  <h3 className="tl-ch-title">{c.title}</h3>
                  <p className="tl-ch-intro">{c.intro}</p>
                </div>
              </header>
              <ul className="tl-items">
                {c.items.map(it => (
                  <li key={it.title + it.dateLabel} className="tl-item" data-kind={it.kind}>
                    <p className="tl-item-meta">
                      <span>{it.dateLabel}</span>
                      <span className="tl-item-kind">{KIND_LABEL[it.kind] ?? it.kind}</span>
                    </p>
                    <h4 className="tl-item-title">{it.href ? <a href={it.href} target="_blank" rel="noopener noreferrer">{it.title} ↗</a> : it.title}</h4>
                    <p className="tl-item-text">{it.text}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

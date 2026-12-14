import { useCallback, useEffect, useRef, useState } from 'react';
import { AWARDS, type Award } from '../../data/milestones';
import { photosForEvent } from '../../data/photoIndex';
import { PenguinSprite } from '../../site/penguin/sprite';

const rankLabel = (a: Award) => (a.rank === 1 ? '1.er lugar' : a.rank === 2 ? '2.º lugar' : 'Reconocimiento');

/**
 * Horizontal awards gallery (master doc §10.2): the penguin physically pushes
 * the strip. Next → it stands on the right and pushes left; previous → it walks
 * to the left and pushes right. Also keyboard, swipe and drag.
 */
export default function AwardsGallery() {
  const items = AWARDS;
  const [index, setIndex] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const penguinBox = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<PenguinSprite | null>(null);
  const side = useRef<'left' | 'right'>('right');
  const busy = useRef(false);
  const pos = useRef(0); // current track offset in px
  const reduced = useRef(false);

  const step = () => {
    const first = trackRef.current?.children[0] as HTMLElement | undefined;
    if (!first) return 0;
    const gap = parseFloat(getComputedStyle(trackRef.current!).columnGap || '0') || 0;
    return first.getBoundingClientRect().width + gap;
  };
  const maxIndex = () => {
    const vw = viewport.current?.clientWidth ?? 0;
    const s = step();
    if (!s) return items.length - 1;
    const visible = Math.max(1, Math.floor((vw + 1) / s));
    return Math.max(0, items.length - visible);
  };

  const setTrack = (x: number) => {
    pos.current = x;
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${x}px,0,0)`;
  };
  const setPenguinX = (x: number) => {
    if (penguinBox.current) penguinBox.current.style.transform = `translate3d(${x}px,0,0)`;
  };
  const homeX = (s: 'left' | 'right') => {
    const vw = viewport.current?.clientWidth ?? 0;
    const pw = penguinBox.current?.clientWidth ?? 120;
    return s === 'right' ? vw - pw - 8 : 8;
  };

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sp = new PenguinSprite(canvas.current!);
    sprite.current = sp;
    sp.preload('walk', 'push', 'celebrate');
    if (reduced.current) void sp.still('idle');
    else void sp.play('idle', { loop: true, fps: 8 });
    setPenguinX(homeX('right'));
    const onResize = () => {
      setPenguinX(homeX(side.current));
      setTrack(-Math.min(index, maxIndex()) * step());
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      sp.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback(
    async (dir: 1 | -1) => {
      if (busy.current) return;
      const target = Math.min(maxIndex(), Math.max(0, index + dir));
      const sp = sprite.current;
      const { default: gsap } = await import('gsap');
      if (target === index) {
        // nothing to push: a little bump against the end
        if (sp && !reduced.current) {
          sp.flip = dir < 0;
          void sp.play('bump', { fps: 12, onEnd: () => void sp.play('idle', { loop: true, fps: 8 }) });
        }
        return;
      }
      busy.current = true;
      const want: 'left' | 'right' = dir > 0 ? 'right' : 'left';
      const from = pos.current;
      const to = -target * step();
      if (reduced.current || !sp) {
        setTrack(to);
        setIndex(target);
        busy.current = false;
        return;
      }
      // 1) walk to the pushing side if needed
      if (side.current !== want) {
        sp.flip = want === 'right'; // the sprite looks left by default; flip to walk right
        void sp.play('walk', { loop: true, fps: 12 });
        const px = { x: homeX(side.current) };
        await gsap.to(px, { x: homeX(want), duration: 0.9, ease: 'none', onUpdate: () => setPenguinX(px.x) });
        side.current = want;
      }
      // 2) turn to face the strip and push
      sp.flip = want === 'left'; // on the left it faces right (flipped); on the right it faces left
      void sp.play('push', { loop: true, fps: 10 });
      const shove = dir > 0 ? -70 : 70;
      const px = { x: homeX(want) };
      const tr = { x: from };
      const tl = gsap.timeline();
      tl.to(px, { x: homeX(want) + shove, duration: 0.75, ease: 'power1.inOut', onUpdate: () => setPenguinX(px.x) }, 0);
      tl.to(tr, { x: to, duration: 1.05, ease: 'power2.inOut', onUpdate: () => setTrack(tr.x) }, 0.12);
      await tl;
      setIndex(target);
      // 3) step back to its spot
      sp.flip = want === 'right';
      void sp.play('walk', { loop: true, fps: 12 });
      await gsap.to(px, { x: homeX(want), duration: 0.5, ease: 'none', onUpdate: () => setPenguinX(px.x) });
      sp.flip = want === 'left';
      if (target === maxIndex() || target === 0) void sp.play('celebrate', { fps: 10, onEnd: () => void sp.play('idle', { loop: true, fps: 8 }) });
      else void sp.play('idle', { loop: true, fps: 8 });
      busy.current = false;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index],
  );

  // drag / swipe
  const drag = useRef<{ x: number; start: number; t: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (busy.current || (e.target as HTMLElement).closest('a,button')) return;
    drag.current = { x: e.clientX, start: pos.current, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    sprite.current?.play('curious', { loop: true, fps: 8 });
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const min = -maxIndex() * step();
    let x = d.start + (e.clientX - d.x);
    if (x > 0) x *= 0.35;
    if (x < min) x = min + (x - min) * 0.35;
    setTrack(x);
  };
  const onUp = async (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const dx = e.clientX - d.x;
    const v = dx / Math.max(1, performance.now() - d.t);
    const s = step() || 1;
    let target = Math.round(-pos.current / s);
    if (Math.abs(v) > 0.4) target = index + (v < 0 ? 1 : -1);
    target = Math.min(maxIndex(), Math.max(0, target));
    const { default: gsap } = await import('gsap');
    const tr = { x: pos.current };
    gsap.to(tr, { x: -target * s, duration: 0.6, ease: 'power3.out', onUpdate: () => setTrack(tr.x) });
    setIndex(target);
    sprite.current?.play(target !== index ? 'laugh' : 'idle', { fps: 10, loop: target === index, onEnd: () => void sprite.current?.play('idle', { loop: true, fps: 8 }) });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') void go(1);
    else if (e.key === 'ArrowLeft') void go(-1);
    else return;
    e.preventDefault();
  };

  return (
    <section className="aw" aria-labelledby="aw-title">
      <div className="aw-head">
        <p className="ab-kicker">(02) — Premios</p>
        <h2 id="aw-title" className="aw-title">
          Tres primeros lugares. <em>Tres segundos.</em>
        </h2>
        <p className="aw-sub">Resultados de equipo contados como de equipo. Cada uno con su evidencia.</p>
        <div className="aw-nav">
          <button type="button" className="aw-arrow" onClick={() => void go(-1)} aria-label="Premio anterior" disabled={index === 0}>
            ←
          </button>
          <span className="aw-count" aria-live="polite">
            {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          <button type="button" className="aw-arrow" onClick={() => void go(1)} aria-label="Siguiente premio">
            →
          </button>
        </div>
      </div>

      <div
        className="aw-viewport"
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Galería de premios. Usa las flechas del teclado o arrastra."
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <ol className="aw-track" ref={trackRef}>
          {items.map((a, i) => {
            const photo = photosForEvent(a.eventSlug)[0];
            return (
              <li key={a.id} className="aw-card" data-rank={a.rank} aria-current={i === index}>
                <figure className="aw-media">
                  {photo ? (
                    <img src={photo.src} srcSet={photo.srcsetAttr} sizes="(max-width: 700px) 86vw, 460px" width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" decoding="async" draggable={false} />
                  ) : a.fallbackVisual ? (
                    <img src={a.fallbackVisual} alt={`${a.project}, proyecto premiado en ${a.event}`} loading="lazy" draggable={false} />
                  ) : (
                    <div className="aw-type" aria-hidden="true">
                      <span>{a.rank === 1 ? '1' : '2'}</span>
                    </div>
                  )}
                  <span className="aw-rank">{rankLabel(a)}</span>
                </figure>
                <div className="aw-body">
                  <p className="aw-date">{a.dateLabel}</p>
                  <h3 className="aw-event">{a.event}</h3>
                  <p className="aw-result">
                    {a.result}
                    {a.project ? <> · <strong>{a.project}</strong></> : null}
                  </p>
                  {a.team && <p className="aw-team">Equipo {a.team}</p>}
                  <p className="aw-desc">{a.description}</p>
                  {a.evidence.length > 0 && (
                    <ul className="aw-evidence">
                      {a.evidence.map(ev => (
                        <li key={ev.href}>
                          <a href={ev.href} target="_blank" rel="noopener noreferrer" tabIndex={i === index ? 0 : -1}>
                            {ev.label} ↗
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="aw-floor" aria-hidden="true" />
        <div className="aw-penguin" ref={penguinBox} aria-hidden="true">
          <canvas ref={canvas} />
        </div>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROJECTS, type SiteProject } from '../data/projects';
import type { Universe } from './proyectos/universe';

const KIND_LABEL: Record<SiteProject['body'], string> = {
  terran: 'Planeta con océanos',
  gas: 'Gigante gaseoso',
  lava: 'Mundo de lava',
  ice: 'Luna de hielo',
  graph: 'Esfera de grafos',
  cratered: 'Planeta rocoso con luna',
  ringed: 'Planeta con anillos',
  pulsar: 'Púlsar',
  trinary: 'Sistema triple',
  desert: 'Planeta desierto',
  comet: 'Cometa',
  ocean: 'Mundo oceánico',
  nebula: 'Nebulosa',
  voxel: 'Planeta de píxeles',
  asteroid: 'Asteroide en formación',
};

function Mission({ p, onClose, onPrev, onNext }: { p: SiteProject; onClose: () => void; onPrev: () => void; onNext: () => void }) {
  const video = p.media.find(m => m.type === 'video');
  const image = p.media.find(m => m.type === 'image');
  const shots = p.media.filter(m => m.type === 'image' && (video || m !== image)).slice(0, 8);
  return (
    <aside className="pj-mission" aria-labelledby={`pj-m-${p.slug}`} style={{ ['--pj' as string]: p.color }}>
      <div className="pj-m-top">
        <p className="pj-m-kind">
          {KIND_LABEL[p.body]} · {p.year}
        </p>
        <div className="pj-m-nav">
          <button type="button" onClick={onPrev} aria-label="Proyecto anterior">
            ←
          </button>
          <button type="button" onClick={onNext} aria-label="Proyecto siguiente">
            →
          </button>
          <button type="button" onClick={onClose} aria-label="Volver al universo">
            ✕
          </button>
        </div>
      </div>
      <h2 id={`pj-m-${p.slug}`} className="pj-m-name">
        {p.name}
      </h2>
      {p.award && <p className="pj-m-award">★ {p.award}</p>}
      <p className="pj-m-tag">{p.tagline}</p>
      {(video || image) && (
        <div className="pj-m-media">
          {video ? (
            <video src={video.src} poster={video.poster} muted loop playsInline autoPlay controls preload="metadata" aria-label={video.alt} />
          ) : (
            <img src={image!.src} alt={image!.alt} loading="lazy" />
          )}
        </div>
      )}
      {shots.length > 0 && (
        <ul className="pj-m-shots" aria-label={`Capturas de ${p.name}`}>
          {shots.map(m => (
            <li key={m.src}>
              <a href={m.src} target="_blank" rel="noopener">
                <img src={m.src} alt={m.alt} loading="lazy" decoding="async" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {p.tryUrl && (
        <a className="pj-try" href={p.tryUrl} target="_blank" rel="noopener noreferrer">
          {p.tryLabel ?? 'Probar'} <span aria-hidden="true">↗</span>
        </a>
      )}
      <div className="pj-m-text">
        {p.summary.map(s => (
          <p key={s}>{s}</p>
        ))}
      </div>
      {p.highlights.length > 0 && (
        <ul className="pj-m-high">
          {p.highlights.map(h => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
      <ul className="pj-m-stack" aria-label="Tecnologías">
        {p.stack.map(s => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {p.team && <p className="pj-m-team">Proyecto de equipo · {p.team}</p>}
      {p.note && <p className="pj-m-note">{p.note}</p>}
      <ul className="pj-m-links">
        {p.links.map(l => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label} ↗
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** `/proyectos` — the project universe (master doc §12). */
export default function Proyectos() {
  const [focus, setFocus] = useState(-1);
  const [hover, setHover] = useState(-1);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const uni = useRef<Universe | null>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const stageRef = useRef<HTMLElement>(null);

  const select = useCallback((i: number) => {
    const n = PROJECTS.length;
    const idx = i < 0 ? -1 : ((i % n) + n) % n;
    setFocus(idx);
    uni.current?.focus(idx);
    window.history.replaceState(null, '', idx >= 0 ? `#${PROJECTS[idx].slug}` : window.location.pathname);
  }, []);

  useEffect(() => {
    let disposed = false;
    (async () => {
      try {
        const { Universe } = await import('./proyectos/universe');
        if (disposed) return;
        const u = new Universe(canvas.current!, PROJECTS);
        u.labels = labels.current;
        u.onSelect = i => select(i);
        u.onHover = i => setHover(i);
        uni.current = u;
        setReady(true);
        const slug = decodeURIComponent(window.location.hash.slice(1));
        const i = PROJECTS.findIndex(p => p.slug === slug);
        if (i >= 0) select(i);
      } catch (err) {
        console.warn('[proyectos] WebGL no disponible', err);
      }
    })();
    return () => {
      disposed = true;
      uni.current?.dispose();
      uni.current = null;
    };
  }, [select]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (focus < 0) return;
      if (e.key === 'Escape') select(-1);
      if (e.key === 'ArrowRight') select(focus + 1);
      if (e.key === 'ArrowLeft') select(focus - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, select]);

  const open = (i: number) => {
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    select(i);
  };

  return (
    <div className="page page-projects">
      <section className="pj-stage" ref={stageRef} data-ready={ready} data-focus={focus >= 0} aria-labelledby="pj-title">
        <canvas ref={canvas} className="pj-canvas" aria-hidden="true" />
        <header className="pj-head">
          <h1 id="pj-title" className="pj-title">
            Estos son <em>mis proyectos</em>
          </h1>
          <p className="pj-lead">Arrastra para girar, usa la rueda para acercarte y toca uno para entrar.</p>
        </header>
        <div className="pj-labels">
          {PROJECTS.map((p, i) => (
            <button
              key={p.slug}
              ref={el => void (labels.current[i] = el)}
              type="button"
              className="pj-label"
              data-active={hover === i}
              style={{ ['--pj' as string]: p.color }}
              onClick={() => select(i)}
            >
              <span className="pj-label-name">{p.name}</span>
              {p.award && <span className="pj-label-star" aria-label="Proyecto premiado">★</span>}
            </button>
          ))}
        </div>
        <div className="pj-zoom" aria-hidden={focus >= 0}>
          <button type="button" onClick={() => uni.current?.zoom(-4)} aria-label="Acercar">
            +
          </button>
          <button type="button" onClick={() => uni.current?.zoom(4)} aria-label="Alejar">
            −
          </button>
        </div>
        {focus >= 0 && <Mission p={PROJECTS[focus]} onClose={() => select(-1)} onPrev={() => select(focus - 1)} onNext={() => select(focus + 1)} />}
      </section>

      <section className="pj-list" aria-labelledby="pj-list-title">
        <h2 id="pj-list-title" className="pj-list-title">
          Todos los proyectos <span>({PROJECTS.length})</span>
        </h2>
        <ol className="pj-grid">
          {PROJECTS.map((p, i) => (
            <li key={p.slug} id={`ficha-${p.slug}`} className="pj-card" style={{ ['--pj' as string]: p.color }}>
              <p className="pj-card-meta">
                <span>{String(i + 1).padStart(2, '0')}</span>
                <span>{KIND_LABEL[p.body]}</span>
                <span>{p.year}</span>
              </p>
              <h3 className="pj-card-name">{p.name}</h3>
              {p.award && <p className="pj-card-award">★ {p.award}</p>}
              <p className="pj-card-tag">{p.tagline}</p>
              <p className="pj-card-stack">{p.stack.slice(0, 5).join(' · ')}</p>
              <div className="pj-card-actions">
                <button type="button" onClick={() => open(i)}>
                  Ver misión
                </button>
                {p.tryUrl && (
                  <a href={p.tryUrl} target="_blank" rel="noopener noreferrer" className="pj-card-try">
                    Probar ↗
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="pj-list-foot">
          ¿Quieres algo así para tu negocio? <Link to="/contacto">Hablemos</Link>.
        </p>
      </section>
    </div>
  );
}

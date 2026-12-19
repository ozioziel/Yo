import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import Scene, { useFrame } from './Scene';
import { rng } from './canvas';
import { ease, lerp, span } from './film';
import { AWARDS } from '../../data/milestones';
import { PHOTOS, PORTRAIT_DUOTONE } from '../../data/photoIndex';
import { PROJECTS } from '../../data/projects';
import { SERVICES } from '../../data/services';
import { CLOSING_LINE, PERSON, whatsappLink } from '../../data/contact';
import { PenguinSprite, type Clip } from '../../site/penguin/sprite';
import BrandIcon from '../../site/BrandIcon';

function Penguin({ clip = 'idle', className }: { clip?: Clip; className?: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!cv.current) return;
    const s = new PenguinSprite(cv.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) void s.still(clip);
    else void s.play(clip, { loop: true });
    return () => s.dispose();
  }, [clip]);
  return <canvas ref={cv} className={className} aria-hidden="true" />;
}

/* ---------------------------------------------------------------- 09 · premios */

const firsts = AWARDS.filter(a => a.rank === 1 || a.rank === 'categoria');
const seconds = AWARDS.filter(a => a.rank === 2);
const CLIPPINGS = ['innovahack-2026-06', 'ipas-2026-01', 'guild-2026-01'].map(id => PHOTOS.find(p => p.id === id)).filter(Boolean) as typeof PHOTOS;

const stampText = (rank: 1 | 2 | 'categoria') => (rank === 1 ? '1.er lugar' : rank === 2 ? '2.º lugar' : 'Ganador de categoría');

export function Awards() {
  const paper = useRef<HTMLElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const stamps = useRef<(HTMLSpanElement | null)[]>([]);
  const clips = useRef<(HTMLElement | null)[]>([]);
  const order = useMemo(() => [...AWARDS].sort((a, b) => a.date.localeCompare(b.date)), []);
  const onFrame = useFrame(f => {
    const k = ease(f.in);
    if (paper.current) paper.current.style.transform = `rotate(${(1 - k) * 540}deg) scale(${0.06 + k * 0.94})`;
    if (bg.current) bg.current.style.opacity = String(k);
    stamps.current.forEach((s, i) => {
      if (!s) return;
      const t = span(f.p, 0.08 + i * 0.1, 0.14 + i * 0.1);
      s.style.opacity = String(t > 0 ? 1 : 0);
      s.style.setProperty('--s', String(lerp(2.4, 1, ease(t))));
    });
    clips.current.forEach((c, i) => {
      if (!c) return;
      const t = ease(span(f.p, 0.12 + i * 0.16, 0.3 + i * 0.16));
      c.style.opacity = String(t);
      c.style.setProperty('--d', String(1 - t));
    });
  });
  return (
    <Scene onFrame={onFrame} id="premios" len={5} enter="self" tone="clear" label="Mis premios">
      <div className="aw-bg" ref={bg} />
      <article className="aw-paper" ref={paper}>
        <header className="aw-mast">
          <span>La Paz, Bolivia</span>
          <b className="aw-title">Mi diario</b>
          <span>Edición 2024 — 2026</span>
        </header>
        <div className="aw-cols">
          <div className="aw-lead">
            <p className="kick">08 — Premios</p>
            <h2>
              {firsts.length} primeros lugares y {seconds.length} segundos lugares.
            </h2>
            <p>
              Hackatones, ideathones, ferias y game jams en Bolivia. Varios de estos premios son del equipo completo y así los cuento: el mérito es compartido.
            </p>
            <Link to="/sobre-mi" className="aw-link">
              Ver premios y fotos →
            </Link>
          </div>
          <ol className="aw-list">
            {order.map((a, i) => (
              <li key={a.id}>
                <span className="aw-date">{a.dateLabel}</span>
                <strong>{a.event}</strong>
                <span>
                  {a.result} · {a.project}
                  {a.team ? ` · equipo ${a.team}` : ''}
                </span>
                <span className="aw-stamp" data-rank={a.rank} ref={el => {
                  stamps.current[i] = el;
                }} aria-hidden="true">
                  {stampText(a.rank)}
                </span>
              </li>
            ))}
          </ol>
        </div>
        {CLIPPINGS.map((ph, i) => (
          <figure key={ph.id} className={`aw-clip aw-clip-${i}`} ref={el => {
                  clips.current[i] = el;
                }}>
            <img src={ph.src} srcSet={ph.srcsetAttr} sizes="(max-width: 700px) 92vw, 400px" alt={ph.alt} loading="lazy" width={ph.width} height={ph.height} />
            <figcaption>{ph.event}</figcaption>
            <i className="aw-tape" />
          </figure>
        ))}
      </article>
    </Scene>
  );
}

/* --------------------------------------------------------------- 10 · proyectos */

interface Tile {
  slug: string;
  name: string;
  img: string;
  x: number;
  y: number;
  z: number;
  w: number;
}

const DEPTH = 3200;

function tiles(): Tile[] {
  const r = rng(11);
  const list = PROJECTS.map(p => {
    const m = p.media.find(x => x.type === 'video' && x.poster) ?? p.media.find(x => x.type === 'image' && x.src.startsWith('/'));
    const img = m ? (m.type === 'video' ? m.poster! : m.src) : '';
    return { slug: p.slug, name: p.name, img };
  }).filter(t => t.img);
  const out: Tile[] = [];
  const n = list.length;
  for (let k = 0; k < n * 2; k++) {
    const t = list[k % n];
    const ang = r() * Math.PI * 2;
    const rad = 28 + r() * 22;
    out.push({ ...t, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 0.8, z: -(k / (n * 2)) * DEPTH - 200, w: 18 + r() * 10 });
  }
  return out;
}

export function ProjectsWall() {
  const list = useMemo(tiles, []);
  const world = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLAnchorElement | null)[]>([]);
  const onFrame = useFrame(f => {
    const z = f.p * (DEPTH - 200);
    if (world.current) {
      world.current.style.setProperty('--cz', `${z.toFixed(1)}px`);
    }
    els.current.forEach((e, i) => {
      if (!e) return;
      const d = list[i].z + z;
      const vis = d < 260 && d > -DEPTH * 0.7;
      e.style.visibility = vis ? 'visible' : 'hidden';
      e.style.opacity = String(Math.max(0, Math.min(1, (d + DEPTH * 0.7) / 600, (260 - d) / 160)));
    });
  });
  return (
    <Scene onFrame={onFrame} id="proyectos" len={6} enter="crt" label="Mis proyectos">
      <div className="pw">
        <div className="pw-world" ref={world}>
          {list.map((t, i) => (
            <Link
              key={`${t.slug}-${i}`}
              to={`/proyectos#${t.slug}`}
              className="pw-tile"
              ref={el => {
                  els.current[i] = el;
                }}
              tabIndex={i < list.length / 2 ? 0 : -1}
              style={{ ['--x' as string]: `${t.x}vw`, ['--y' as string]: `${t.y}vh`, ['--z' as string]: `${t.z}px`, ['--w' as string]: `${t.w}vw` }}
            >
              <img src={t.img} alt="" loading="lazy" decoding="async" />
              <span>{t.name}</span>
            </Link>
          ))}
        </div>
        <Penguin className="pw-peng" />
        <div className="pw-text">
          <p className="kick">09 — Proyectos</p>
          <h2>
            Estos son <em>mis proyectos.</em>
          </h2>
          <Link to="/proyectos" className="pw-link">
            Entrar al universo de proyectos →
          </Link>
        </div>
      </div>
    </Scene>
  );
}

/* ------------------------------------------------------------ 11 · todo el sitio */

const WINDOWS = [
  { to: '/sobre-mi', url: 'oziel.dev/sobre-mi', name: 'Sobre mí' },
  { to: '/proyectos', url: 'oziel.dev/proyectos', name: 'Proyectos' },
  { to: '/servicios/software-a-medida', url: 'oziel.dev/servicios', name: 'Servicios' },
  { to: '/relax-zone', url: 'oziel.dev/relax-zone', name: 'Relax Zone' },
  { to: '/contacto', url: 'oziel.dev/contacto', name: 'Contacto' },
];

export function WholeSite() {
  const world = useRef<HTMLDivElement>(null);
  const onFrame = useFrame(f => {
    const t = ease(span(f.p, 0.05, 0.7));
    const st = world.current?.parentElement;
    if (st) {
      st.style.setProperty('--zoom', String(lerp(2.7, 1, t)));
      st.style.setProperty('--fx', `${lerp(25, 0, t)}%`);
      st.style.setProperty('--fy', `${lerp(25, 0, t)}%`);
      st.style.setProperty('--lab', String(span(f.p, 0.62, 0.8)));
    }
  });
  return (
    <Scene onFrame={onFrame} id="sitio" len={5} enter="pull" label="Todo mi sitio">
      <div className="st">
        <div className="st-world" ref={world}>
          {WINDOWS.map((w, i) => (
            <Link key={w.to} to={w.to} className={`st-win st-win-${i}`}>
              <span className="st-bar">
                <i />
                <i />
                <i />
                <span>{w.url}</span>
              </span>
              <span className="st-body">
                {i === 0 && (
                  <>
                    <img src={PORTRAIT_DUOTONE.src} alt="" loading="lazy" />
                    <b className="st-mono">Sobre mí</b>
                  </>
                )}
                {i === 1 && (
                  <>
                    <i className="st-planet st-p1" />
                    <i className="st-planet st-p2" />
                    <i className="st-planet st-p3" />
                    <b className="st-cap">Mis proyectos</b>
                  </>
                )}
                {i === 2 && (
                  <span className="st-list">
                    {SERVICES.map((s, k) => (
                      <span key={s.id}>
                        0{k + 1} {s.label}
                      </span>
                    ))}
                  </span>
                )}
                {i === 3 && (
                  <>
                    <Penguin className="st-peng" clip="look_around" />
                    <b className="st-relax">Relax Zone</b>
                  </>
                )}
                {i === 4 && (
                  <>
                    <b className="st-mail">{PERSON.email}</b>
                    <span className="st-phone">{PERSON.phone}</span>
                  </>
                )}
              </span>
              <span className="st-name">{w.name} →</span>
            </Link>
          ))}
          <span className="st-o" aria-hidden="true">
            O
          </span>
        </div>
        <div className="st-text">
          <p className="kick">10 — El sitio</p>
          <h2>
            Todo lo que hice, <em>en un solo lugar.</em>
          </h2>
        </div>
      </div>
    </Scene>
  );
}

/* --------------------------------------------------------------------- 12 · cierre */

const NEXT = [
  { to: '/sobre-mi', label: 'Conóceme más' },
  { to: '/proyectos', label: 'Mis proyectos' },
  { to: '/servicios/creacion-de-paginas-web', label: 'Mis servicios' },
  { to: '/relax-zone', label: 'Relax Zone' },
];

export function Closing() {
  const wa = whatsappLink('Hola Oziel, quiero coordinar un proyecto contigo.');
  return (
    <Scene id="contacto-final" len={3} enter="ink" label="Contáctame">
      <div className="cl">
        <span className="cl-o" aria-hidden="true">
          O
        </span>
        <p className="kick">11 — Hablemos</p>
        <h2 className="cl-line">{CLOSING_LINE}</h2>
        <a className="cl-main" href={wa} target="_blank" rel="noopener noreferrer">
          <span>Contáctame</span>
          <b aria-hidden="true">↗</b>
        </a>
        <p className="cl-note">Te respondo por WhatsApp. También estoy en</p>
        <div className="cl-direct">
          <a href={PERSON.phoneHref}>
            <BrandIcon id="phone" size={18} />
            <span>{PERSON.phone}</span>
          </a>
          <a href={PERSON.emailHref}>
            <BrandIcon id="email" size={18} />
            <span>{PERSON.email}</span>
          </a>
        </div>
        <nav className="cl-next" aria-label="Seguir recorriendo">
          {NEXT.map(n => (
            <Link key={n.to} to={n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </Scene>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Scene, { useFrame } from './Scene';
import { fit, rng } from './canvas';
import { ease, span } from './film';
import { PenguinSprite } from '../../site/penguin/sprite';
import { WebStack } from './scenes1';
import { INDUSTRIES } from '../../data/industries';
import { whatsappLink } from '../../data/contact';
import { REELS, TIKTOK_PROFILE, tiktokPlayer, tiktokUrl } from '../../data/videos';

/* ------------------------------------------------------------ 04 · páginas web y sistemas */

const ROAD = 'M40 470 C 180 470 200 150 360 150 S 560 450 690 430 S 860 130 960 120';
const NODES = [
  { at: 0.02, label: 'Frontend', sub: 'lo que ve tu cliente' },
  { at: 0.27, label: 'API', sub: 'las reglas del negocio' },
  { at: 0.52, label: 'Base de datos', sub: 'ventas, stock, clientes' },
  { at: 0.76, label: 'Seguridad', sub: 'roles y respaldos' },
  { at: 0.99, label: 'Nube', sub: 'en línea 24/7' },
];

const NODE_XY = [
  [60, 470],
  [262, 250],
  [520, 330],
  [745, 380],
  [940, 125],
];

function NodeMark({ n, i, gref }: { n: (typeof NODES)[number]; i: number; gref: (el: SVGGElement | null) => void }) {
  const [x, y] = NODE_XY[i];
  const up = i % 2 === 1;
  return (
    <g ref={gref} className="sy-node" transform={`translate(${x} ${y})`}>
      <rect x="-15" y="-15" width="30" height="30" />
      <rect x="-6" y="-6" width="12" height="12" className="sy-core" />
      <text x="0" y={up ? -34 : 48} textAnchor="middle" className="sy-l">
        {n.label}
      </text>
      <text x="0" y={up ? -16 : 66} textAnchor="middle" className="sy-s">
        {n.sub}
      </text>
    </g>
  );
}

export function WebSystems() {
  const stack = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const peng = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<PenguinSprite | null>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const prev = useRef(0);
  useEffect(() => {
    if (!cv.current) return;
    const s = new PenguinSprite(cv.current);
    sprite.current = s;
    s.preload('walk', 'idle');
    void s.play('idle', { loop: true });
    return () => s.dispose();
  }, []);
  const onFrame = useFrame(f => {
    // 1 · the page comes apart in layers and goes back together
    const st = stack.current;
    if (st) {
      const open = ease(span(f.p, 0, 0.18)) * (1 - ease(span(f.p, 0.24, 0.38)));
      st.style.setProperty('--gap', open.toFixed(3));
      st.style.setProperty('--flat', ease(span(f.p, 0.24, 0.4)).toFixed(3));
    }
    // 2 · it shrinks into the first stop of the system map
    const k = ease(span(f.p, 0.4, 0.54));
    map.current?.style.setProperty('--k', k.toFixed(3));
    // 3 · the penguin walks the system, node by node
    const p = path.current;
    if (!p) return;
    const L = p.getTotalLength();
    const t = span(f.p, 0.56, 0.97);
    const pt = p.getPointAtLength(t * L);
    if (peng.current) {
      peng.current.style.left = `${pt.x / 10}%`;
      peng.current.style.top = `${pt.y / 6}%`;
    }
    if (done.current) done.current.style.strokeDashoffset = String(L * (1 - t));
    nodes.current.forEach((n, i) => n?.classList.toggle('on', k > 0.98 && t >= NODES[i].at - 0.01));
    const s = sprite.current;
    if (s) {
      const moving = Math.abs(t - prev.current) > 0.0004;
      const ahead = p.getPointAtLength(Math.min(L, t * L + 4));
      s.flip = ahead.x < pt.x;
      if (moving && s.playing !== 'walk') void s.play('walk', { loop: true, fps: 14 });
      if (!moving && s.playing === 'walk' && Math.abs(f.v) < 0.02) void s.play('idle', { loop: true });
    }
    prev.current = t;
  });
  return (
    <Scene onFrame={onFrame} id="web" len={7} enter="iris" tone="blue" label="Creación de páginas web y software a medida">
      <div className="sy ws">
        <div className="sy-text">
          <p className="kick">04 — Páginas web y sistemas</p>
          <h2>
            Tu página web <em>y todo lo que hay detrás.</em>
          </h2>
          <p>
            Armo tu página capa por capa: boceto, diseño, código y publicada, rápida y fácil de encontrar en Google. Y si tu negocio lo necesita, la conecto a un sistema
            propio con ventas, inventario, clientes y reportes, desde el botón que toca tu cliente hasta el servidor en la nube.
          </p>
          <p className="sy-links">
            <Link to="/servicios/creacion-de-paginas-web">Creación de páginas web →</Link>
            <Link to="/servicios/diseno-ui-ux">Diseño UI/UX →</Link>
            <Link to="/servicios/software-a-medida">Software a medida →</Link>
            <Link to="/servicios/erp-y-crm">ERP y CRM →</Link>
            <Link to="/servicios/desarrollo-backend">Backend →</Link>
            <Link to="/servicios/despliegue-cloud-devops">Cloud y DevOps →</Link>
          </p>
        </div>
        <div className="sy-map ws-map" ref={map} aria-hidden="true">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet">
            <path d={ROAD} className="sy-road" />
            <path d={ROAD} className="sy-lane" />
            <path d={ROAD} className="sy-done" ref={done} strokeDasharray="4000" strokeDashoffset="4000" />
            <path d={ROAD} ref={path} fill="none" stroke="none" />
            {NODES.map((n, i) => (
              <NodeMark
                key={n.label}
                n={n}
                i={i}
                gref={el => {
                  nodes.current[i] = el;
                }}
              />
            ))}
          </svg>
          <div className="ws-page">
            <WebStack stackRef={stack} />
          </div>
          <div className="sy-peng" ref={peng}>
            <canvas ref={cv} />
          </div>
        </div>
      </div>
    </Scene>
  );
}

/* --------------------------------------------------------- 06 · edición video */

/** countdown first, then one TikTok per slice of the scene */
const CD_END = 0.18;
const N = REELS.length;
const slot = (p: number) => Math.min(N - 1, Math.max(0, Math.floor(span(p, CD_END, 0.98) * N)));
const CUTS = REELS.slice(1).map((_, i) => CD_END + ((i + 1) / N) * (0.98 - CD_END));

const SFX = ['Swoosh', 'Click', 'Impacto', 'Riser'];

export function VideoEdit() {
  const mon = useRef<HTMLDivElement>(null);
  const tl = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const cd = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const [idx, setIdx] = useState(0);
  const [live, setLive] = useState(false);
  // the iframe follows idx only once scrolling settles on a clip: fewer player loads
  const [playIdx, setPlayIdx] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setPlayIdx(idx), 450);
    return () => clearTimeout(t);
  }, [idx]);
  const picked = useRef<{ i: number; at: number } | null>(null);
  const cur = useRef({ idx: 0, live: false });

  const onFrame = useFrame(f => {
    const cdT = span(f.p, 0, CD_END);
    if (cd.current) {
      cd.current.style.opacity = cdT < 1 ? '1' : '0';
      cd.current.style.setProperty('--sweep', `${((cdT * 3) % 1) * 360}deg`);
    }
    if (num.current) num.current.textContent = String(3 - Math.min(2, Math.floor(cdT * 3)));
    const t = span(f.p, CD_END, 0.98);
    if (tl.current) tl.current.style.setProperty('--head', t.toFixed(4));
    if (tc.current) {
      const secs = t * N * 15;
      const fr = Math.floor((secs % 1) * 30);
      tc.current.textContent = `00:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(Math.floor(secs % 60)).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
    }
    // the player only exists while the scene is really on screen and the countdown is over
    const wantLive = f.in > 0.6 && f.out < 0.85 && cdT >= 1;
    let want = slot(f.p);
    const pk = picked.current;
    if (pk) {
      if (Math.abs(f.p - pk.at) > 0.06) picked.current = null;
      else want = pk.i;
    }
    if (want !== cur.current.idx) {
      cur.current.idx = want;
      setIdx(want);
    }
    if (wantLive !== cur.current.live) {
      cur.current.live = wantLive;
      setLive(wantLive);
    }
    const g = Math.max(0, ...CUTS.map(c => 1 - Math.abs(f.p - c) * 40));
    if (mon.current) {
      const r = rng(Math.floor(f.time * 30))();
      mon.current.style.setProperty('--g', g.toFixed(3));
      mon.current.style.setProperty('--gx', `${((r - 0.5) * 40 * g).toFixed(1)}px`);
    }
  });

  const pick = (i: number) => {
    const sc = document.getElementById('video');
    const p = Number(sc?.style.getPropertyValue('--p') || 0);
    picked.current = { i, at: p };
    cur.current.idx = i;
    setIdx(i);
  };

  const v = REELS[idx];
  const pv = REELS[playIdx];
  return (
    <Scene onFrame={onFrame} id="video" len={6} enter="glitch" label="Edición de video">
      <div className="ve">
        <div className="ve-text">
          <p className="kick">05 — Edición de video</p>
          <h2>
            Videos que se ven <em>hasta el final.</em>
          </h2>
          <p>
            Reels, TikToks, pitches y videos para eventos, con ritmo, color y sonido. Estos los edité yo: soy editor de videos y también programador, así que tu web y
            tu contenido hablan el mismo idioma.
          </p>
          <p className="ve-links">
            <Link to="/servicios/edicion-de-video">Edición de video →</Link>
            <a href={TIKTOK_PROFILE} target="_blank" rel="noopener noreferrer">
              Mis TikToks ↗
            </a>
          </p>
        </div>
        <div className="ve-editor">
          <div className="ve-bar" aria-hidden="true">
            <span>Programa · {v.clip}</span>
            <span ref={tc}>00:00:00:00</span>
          </div>
          <div className="ve-mon" ref={mon}>
            <div className="ve-side ve-side-l">
              <span className="ve-kind">{v.kind === 'pitch' ? 'Pitch' : v.kind === 'evento' ? 'Evento' : 'Edit'}</span>
              <b>{v.title}</b>
              <span>@{v.account}</span>
            </div>
            <div className="ve-phone">
              {live ? (
                <iframe key={pv.id} src={tiktokPlayer(pv.id)} title={`TikTok: ${pv.title}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
              ) : (
                <span className="ve-phone-idle" aria-hidden="true">
                  ▶
                </span>
              )}
            </div>
            <div className="ve-side ve-side-r">
              <span>{v.tag}</span>
              <a href={tiktokUrl(v)} target="_blank" rel="noopener noreferrer">
                Ver en TikTok ↗
              </a>
            </div>
            <span className="ve-rgb" aria-hidden="true" />
            <div className="ve-cd" ref={cd} aria-hidden="true">
              <i className="ve-sweep" />
              <span ref={num}>3</span>
            </div>
          </div>
          <div className="ve-tl" ref={tl}>
            <i className="ve-head" aria-hidden="true" />
            <div className="ve-track" aria-hidden="true">
              <b>V2</b>
              <div className="ve-lane">
                {REELS.map((r, i) => (
                  <span key={r.id} className="ve-clip ve-V2" style={{ left: `${(i / N) * 100 + 1}%`, width: `${(1 / N) * 55}%` }}>
                    {r.kind === 'pitch' ? 'Pitch' : 'Título'}
                  </span>
                ))}
              </div>
            </div>
            <div className="ve-track">
              <b aria-hidden="true">V1</b>
              <div className="ve-lane" role="group" aria-label="Elegir video">
                {REELS.map((r, i) => (
                  <button
                    type="button"
                    key={r.id}
                    className={`ve-clip ve-V1${i === idx ? ' on' : ''}`}
                    style={{ left: `${(i / N) * 100}%`, width: `calc(${100 / N}% - 2px)` }}
                    onClick={() => pick(i)}
                    aria-pressed={i === idx}
                  >
                    {r.clip}
                  </button>
                ))}
              </div>
            </div>
            <div className="ve-track" aria-hidden="true">
              <b>A1</b>
              <div className="ve-lane">
                <span className="ve-clip ve-A1" style={{ left: 0, width: '58%' }}>
                  Música
                </span>
                <span className="ve-clip ve-A1" style={{ left: '58.4%', width: '41.6%' }}>
                  Música
                </span>
              </div>
            </div>
            <div className="ve-track" aria-hidden="true">
              <b>A2</b>
              <div className="ve-lane">
                {CUTS.map((c, i) => (
                  <span key={c} className="ve-clip ve-A2" style={{ left: `${((c - CD_END) / (0.98 - CD_END)) * 100 - 3}%`, width: '6%' }}>
                    {SFX[i % SFX.length]}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
}

/* ------------------------------------------------------------- 07 · IA */

const ASK = 'Necesito que mi tienda responda sola por WhatsApp.';
const REPLY = 'Listo. Tu asistente conoce tu catálogo, responde a cualquier hora y te pasa los pedidos ya ordenados.';

interface Dot {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  d: number;
}

export function AiChat() {
  const ask = useRef<HTMLSpanElement>(null);
  const typing = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const dots = useRef<{ w: number; h: number; list: Dot[] }>({ w: 0, h: 0, list: [] });
  const onFrame = useFrame(f => {
    const n = Math.round(span(f.p, 0.02, 0.28) * ASK.length);
    if (ask.current && ask.current.textContent?.length !== n) ask.current.textContent = ASK.slice(0, n);
    if (typing.current) typing.current.style.opacity = f.p > 0.27 && f.p < 0.38 ? '1' : '0';
    const c = cv.current;
    const b = bubble.current;
    if (!c || !b) return;
    const k = span(f.p, 0.34, 0.74);
    const solid = f.p > 0.78;
    b.dataset.state = k <= 0 ? 'off' : solid ? 'text' : 'dots';
    if (k <= 0 || solid) return;
    const { g, w, h } = fit(c, 1.5);
    const D = dots.current;
    if (D.w !== w || D.h !== h) {
      D.w = w;
      D.h = h;
      D.list = sample(b.querySelector('p')!, w, h);
    }
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#0a0a0a';
    for (const d of D.list) {
      const t = ease(span(k, d.d * 0.45, d.d * 0.45 + 0.55));
      const x = d.sx + (d.tx - d.sx) * t;
      const y = d.sy + (d.ty - d.sy) * t;
      g.fillRect(x, y, 1.6, 1.6);
    }
  });
  return (
    <Scene onFrame={onFrame} id="ia" len={5} enter="shutter" tone="paper" label="Inteligencia artificial y chatbots">
      <div className="ai">
        <div className="ai-text">
          <p className="kick">06 — IA y chatbots</p>
          <h2>
            Asistentes con IA que sí <em>conocen tu negocio.</em>
          </h2>
          <p>Chatbots, búsqueda inteligente (RAG) y automatizaciones con modelos de lenguaje, conectados a tus datos, a tu web y a WhatsApp.</p>
          <p className="ai-links">
            <Link to="/servicios/chatbots-ia-rag">LLMs, RAG y chatbots →</Link>
          </p>
        </div>
        <div className="ai-chat" aria-hidden="true">
          <div className="ai-head">
            <i />
            <span>Asistente · en línea</span>
          </div>
          <div className="ai-msg ai-me">
            <span ref={ask} />
            <i className="ai-caret" />
          </div>
          <div className="ai-typing" ref={typing}>
            <i />
            <i />
            <i />
          </div>
          <div className="ai-msg ai-bot" ref={bubble} data-state="off">
            <p>{REPLY}</p>
            <canvas ref={cv} />
          </div>
        </div>
      </div>
    </Scene>
  );
}

/** samples the bubble's text into target points; particles start scattered around */
function sample(p: HTMLElement, w: number, h: number): Dot[] {
  const cs = getComputedStyle(p);
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(w));
  off.height = Math.max(1, Math.round(h));
  const g = off.getContext('2d')!;
  g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  g.textBaseline = 'top';
  g.fillStyle = '#000';
  const pad = parseFloat(getComputedStyle(p.parentElement!).paddingLeft) || 16;
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
  const maxW = w - pad * 2;
  let line = '';
  let y = pad;
  for (const word of REPLY.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, pad, y);
      line = word;
      y += lh;
    } else line = test;
  }
  g.fillText(line, pad, y);
  const data = g.getImageData(0, 0, off.width, off.height).data;
  const r = rng(3);
  const out: Dot[] = [];
  const step = 2;
  for (let yy = 0; yy < off.height; yy += step)
    for (let xx = 0; xx < off.width; xx += step)
      if (data[(yy * off.width + xx) * 4 + 3] > 120)
        out.push({ tx: xx, ty: yy, sx: r() * w, sy: r() * h, d: r() });
  return out;
}

/* ------------------------------------------------------- 08 · tu negocio */

export function Business() {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const act = useRef(0);
  const cur = INDUSTRIES[active];
  const onFrame = useFrame(f => {
    const i = Math.min(INDUSTRIES.length - 1, Math.floor(span(f.p, 0.04, 0.96) * INDUSTRIES.length));
    if (i !== act.current) {
      act.current = i;
      setActive(i);
    }
    wrap.current?.style.setProperty('--flip', ease(f.in).toFixed(3));
  });
  return (
    <Scene onFrame={onFrame} id="negocios" len={6} enter="self" tone="clear" label="Páginas web para tu negocio">
      <div
        className="bz"
        ref={wrap}
        data-ind={cur.id}
        style={{ ['--tbg' as string]: cur.palette.bg, ['--tink' as string]: cur.palette.ink, ['--tac' as string]: cur.palette.accent, ['--tfont' as string]: cur.font }}
      >
        <div className="bz-decos" aria-hidden="true">
          {INDUSTRIES.map(ind => (
            <div key={ind.id} className={`bz-deco bz-deco-${ind.id}`} data-on={ind.id === cur.id} style={{ ['--dac' as string]: ind.palette.accent, ['--dink' as string]: ind.palette.ink }}>
              {Array.from({ length: 9 }, (_, k) => (
                <i key={k} style={{ ['--k' as string]: k }} />
              ))}
            </div>
          ))}
        </div>
        <div className="bz-head">
          <p className="kick">07 — Para tu negocio</p>
          <h2>
            Lo adapto <em>a tu negocio.</em>
          </h2>
        </div>
        <ul className="bz-slats">
          {INDUSTRIES.map((ind, i) => (
            <li
              key={ind.id}
              className="bz-slat"
              data-on={i === active}
              style={{ ['--i' as string]: i, ['--bg' as string]: ind.palette.bg, ['--ink' as string]: ind.palette.ink, ['--ac' as string]: ind.palette.accent, ['--font' as string]: ind.font }}
            >
              <span className="bz-n">0{i + 1}</span>
              <span className="bz-label">{ind.label}</span>
              <div className="bz-body">
                <p className="bz-hl">{ind.headline}</p>
                <div className="bz-mock" aria-hidden="true">
                  <div className="bz-mock-nav">
                    <b>{ind.label}</b>
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="bz-mock-hero">
                    <i />
                    <i />
                    <span />
                  </div>
                  <div className="bz-mock-row">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <ul className="bz-build">
                  {ind.build.slice(0, 3).map(b => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <a className="bz-cta" href={whatsappLink(ind.whatsapp)} target="_blank" rel="noopener noreferrer">
                  Quiero esto para mi negocio ↗
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}

import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import Scene, { useFrame } from './Scene';
import { fit, rng } from './canvas';
import { ease, span } from './film';
import { PORTRAIT_CUTOUT } from '../../data/photoIndex';

/* ------------------------------------------------------------------ 01 · intro */

const CODE = [
  'const oziel = { web, sistemas, video }',
  'export default function Pagina() {',
  '  return <Hero nombre="Oziel" />',
  'SELECT * FROM clientes WHERE pais = ?',
  'git push origin main',
  'docker compose up -d',
  'POST /api/pedidos 201',
  'npm run build  ✓ 2.1s',
  'render(<App />, raiz)',
  'timeline.cut(12.04)',
  'color.grade("noche")',
  'await rag.buscar(pregunta)',
  'ERP · inventario · ventas',
  'php artisan migrate',
  'deploy → oracle cloud',
  'fps: 60 · lcp: 1.1s',
  'premiere.export(4k)',
  'model.responder(chat)',
  'flex: 1; gap: 24px;',
  'if (cliente.feliz) seguir()',
  'nginx: gzip on',
  'useEffect(() => animar())',
  'stellar.firmar(tx)',
  'figma → react → web',
];

export function Intro() {
  const cv = useRef<HTMLCanvasElement>(null);
  const lines = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 64 }, (_, i) => ({ text: CODE[Math.floor(r() * CODE.length)], hot: r(), w: 0.35 + r() * 0.65, i }));
  }, []);
  const onFrame = useFrame(f => {
    const c = cv.current;
    if (!c) return;
    const { g, w, h } = fit(c, 1.5);
    g.clearRect(0, 0, w, h);
    const narrow = w < 720;
    const size = narrow ? 9 : 11;
    g.font = `${size}px "JetBrains Mono Variable", monospace`;
    g.textBaseline = 'top';
    const lh = size * 1.55;
    const speed = 14 + Math.abs(f.v) * 260;
    const scroll = f.time * speed + f.p * h * 1.6;
    const collapse = ease(f.out);
    const blocks = narrow ? [[0.04, 0.3]] : [[0.03, 0.27], [0.73, 0.97]];
    blocks.forEach(([a, b], bi) => {
      const x0 = a * w;
      const bw = (b - a) * w;
      const rows = Math.ceil(h / lh) + 2;
      for (let k = 0; k < rows; k++) {
        const idx = Math.floor(scroll / lh) + k + bi * 31;
        const L = lines[((idx % lines.length) + lines.length) % lines.length];
        const y = k * lh - (scroll % lh);
        const yy = h / 2 + (y - h / 2) * (1 - collapse * 0.92);
        const flick = (Math.sin(f.time * 3 + L.i * 1.7) + 1) / 2;
        const hot = L.hot > 0.93;
        g.fillStyle = hot ? `rgba(255,214,10,${0.6 + flick * 0.4})` : `rgba(239,234,224,${0.12 + flick * 0.22 + (L.hot > 0.8 ? 0.25 : 0)})`;
        const txt = L.text.slice(0, Math.max(4, Math.floor((bw / (size * 0.62)) * L.w)));
        g.fillText(txt, x0 + (bi ? bw - txt.length * size * 0.62 : 0), yy);
      }
    });
  });
  return (
    <Scene onFrame={onFrame} id="intro" len={4} enter="none" label="Hola, soy Oziel Ramos Torrez">
      <canvas ref={cv} className="in-rain" aria-hidden="true" />
      <div className="in-o" aria-hidden="true">
        O
      </div>
      <figure className="in-fig">
        <img src={PORTRAIT_CUTOUT.src} alt={PORTRAIT_CUTOUT.alt} width={966} height={983} fetchPriority="high" />
        <span className="in-holo" aria-hidden="true" style={{ ['--cut' as string]: `url(${PORTRAIT_CUTOUT.src})` }} />
        <span className="in-scan" aria-hidden="true" style={{ ['--cut' as string]: `url(${PORTRAIT_CUTOUT.src})` }} />
      </figure>
      <div className="in-copy">
        <h1 className="in-title">
          <span className="in-first">
            <span className="in-goth">O</span>ziel
          </span>
          <span className="in-last">Rodman Ramos Torrez</span>
        </h1>
        <p className="in-sub">
          Creación de páginas web, sistemas a medida y edición de video. Desde La Paz, Bolivia, para cualquier parte del mundo.
        </p>
      </div>
      <p className="in-meta" aria-hidden="true">
        <span>01 / 12</span>
        <span>Desarrollador full stack · Diseñador · Editor de video</span>
      </p>
      <p className="in-hint" aria-hidden="true">
        Desliza
      </p>
    </Scene>
  );
}

/* ------------------------------------------------------------- 02 · quién soy */

/** jagged vertical tear line, deterministic so server and client match */
function tearPath() {
  const r = rng(42);
  const pts: [number, number][] = [];
  for (let y = 0; y <= 100; y += 2.5) pts.push([50 + (r() - 0.5) * 7 + Math.sin(y * 0.21) * 3, y]);
  const left = `polygon(0 0, ${pts.map(([x, y]) => `${x.toFixed(2)}% ${y}%`).join(', ')}, 0 100%)`;
  const right = `polygon(100% 0, ${pts.map(([x, y]) => `${x.toFixed(2)}% ${y}%`).join(', ')}, 100% 100%)`;
  return { left, right };
}

function PaperPrint() {
  return (
    <div className="pp-print">
      <p className="pp-k">Expediente nº 0147 · La Paz, Bolivia</p>
      <p className="pp-big">
        ¿Quién
        <br />
        está
        <br />
        detrás?
      </p>
      <span className="pp-strip" />
      <p className="pp-small">Rómpelo para saberlo. Desliza.</p>
      <span className="pp-stamp">Confidencial</span>
    </div>
  );
}

export function Paper() {
  const tear = useMemo(tearPath, []);
  const l = useRef<HTMLDivElement>(null);
  const r = useRef<HTMLDivElement>(null);
  const onFrame = useFrame(f => {
    const t = ease(span(f.p, 0.08, 0.62));
    if (l.current) l.current.style.transform = `translate3d(${-t * 62}%, ${t * 4}%, 0) rotate(${-t * 7}deg)`;
    if (r.current) r.current.style.transform = `translate3d(${t * 62}%, ${-t * 3}%, 0) rotate(${t * 6}deg)`;
  });
  return (
    <Scene onFrame={onFrame} id="quien" len={5} enter="self" tone="clear" label="Quién soy">
      <div className="pp-reveal">
        <div className="pp-photo">
          <img
            src="/images/portraits/oziel-ramos-torrez-retrato-01.webp"
            srcSet="/images/portraits/oziel-ramos-torrez-retrato-01-800w.webp 800w, /images/portraits/oziel-ramos-torrez-retrato-01.webp 1080w"
            sizes="(max-width: 720px) 70vw, 34vw"
            alt="Oziel Rodman Ramos Torrez, retrato"
            width={1080}
            height={1080}
            loading="lazy"
          />
        </div>
        <div className="pp-text">
          <p className="kick">02 — Quién soy</p>
          <h2>Oziel Rodman Ramos Torrez</h2>
          <p>
            Soy <strong>Oziel Ramos Torrez</strong>, estudiante de Ingeniería de Sistemas en la Universidad Católica Boliviana, desarrollador full stack, diseñador UI/UX y
            editor de videos en La Paz, Bolivia. Diseño y programo páginas web, aplicaciones, sistemas ERP y CRM y asistentes con inteligencia artificial, y los dejo
            publicados en la nube.
          </p>
          <ul className="pp-facts">
            <li>
              <b>3</b> primeros lugares
            </li>
            <li>
              <b>3</b> segundos lugares
            </li>
            <li>
              <b>Varios</b> proyectos
            </li>
          </ul>
          <Link to="/sobre-mi" className="pp-link">
            Mi historia completa →
          </Link>
        </div>
      </div>
      <div className="pp-sheet" ref={l} style={{ clipPath: tear.left }}>
        <PaperPrint />
      </div>
      <div className="pp-sheet" ref={r} style={{ clipPath: tear.right }}>
        <PaperPrint />
      </div>
    </Scene>
  );
}

/* ---------------------------------------------------------- 04 · páginas web */

const LAYERS = [
  { id: 'final', label: 'Publicada' },
  { id: 'code', label: 'Código' },
  { id: 'design', label: 'Diseño' },
  { id: 'wire', label: 'Boceto' },
];

/** the web page that comes apart in layers (used by the web + sistemas scene) */
export function WebStack({ stackRef }: { stackRef: React.Ref<HTMLDivElement> }) {
  return (
    <div className="wb-stack" ref={stackRef}>
            {LAYERS.map((l, i) => (
              <div key={l.id} className={`wb-layer wb-${l.id}`} style={{ ['--i' as string]: i }}>
                <span className="wb-tag">{l.label}</span>
                {l.id === 'wire' && (
                  <>
                    <i className="wf wf-nav" />
                    <i className="wf wf-hero" />
                    <i className="wf wf-a" />
                    <i className="wf wf-b" />
                    <i className="wf wf-c" />
                  </>
                )}
                {l.id === 'design' && (
                  <>
                    <i className="ds ds-sw1" />
                    <i className="ds ds-sw2" />
                    <i className="ds ds-sw3" />
                    <b className="ds-aa">Aa</b>
                    <i className="ds ds-grid" />
                  </>
                )}
                {l.id === 'code' && (
                  <pre>{`<header class="marca">
  <h1>Tu negocio</h1>
  <a href="#reservar">Reservar</a>
</header>
<section class="hero">
  <img src="portada.webp" alt="">
</section>`}</pre>
                )}
                {l.id === 'final' && (
                  <div className="wb-site">
                    <div className="wb-site-nav">
                      <b>TU MARCA</b>
                      <span>Menú · Nosotros · Contacto</span>
                    </div>
                    <div className="wb-site-hero">
                      <p>Hecho para que te encuentren.</p>
                      <span>Reservar ahora</span>
                    </div>
                    <div className="wb-site-row">
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                )}
              </div>
            ))}
    </div>
  );
}

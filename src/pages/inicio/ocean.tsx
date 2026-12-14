import { useEffect, useRef } from 'react';
import Scene, { useFrame } from './Scene';
import { fit, rng } from './canvas';
import type { OceanGL } from './oceanGL';

/* ---------------------------------------------------- 03 · lo que hago (mar) */

interface Letter {
  ch: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number;
  size: number;
  col: string;
}

const LETTER_LIFE = 2.6;

export function Ocean() {
  const box = useRef<HTMLDivElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const sea = useRef<OceanGL | null>(null);
  const st = useRef({ letters: [] as Letter[], seed: 1 });

  // the 3D water loads in its own chunk, only on the client
  useEffect(() => {
    let alive = true;
    const c = gl.current;
    if (!c) return;
    const low = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
    void import('./oceanGL').then(m => {
      if (!alive) return;
      try {
        sea.current = m.createOcean(c, low);
      } catch {
        /* no WebGL: the CSS gradient stays */
      }
    });
    return () => {
      alive = false;
      sea.current?.dispose();
      sea.current = null;
    };
  }, []);

  const onFrame = useFrame(f => {
    sea.current?.frame(f.time, f.dt, f.p);
    const fr = front.current;
    if (!fr) return;
    const dt = Math.min(0.05, f.dt || 0.016);
    const F = fit(fr, 1.5);
    const q = F.g;
    q.clearRect(0, 0, F.w, F.h);
    const s = st.current;
    if (!s.letters.length) return;
    s.letters = s.letters.filter(l => {
      l.vy += 520 * dt;
      l.vx *= 1 - dt * 0.8;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.rot += l.vr * dt;
      l.life -= dt;
      return l.life > 0 && l.y < F.h + 80;
    });
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    for (const l of s.letters) {
      q.save();
      q.globalAlpha = Math.max(0, Math.min(1, (l.life / LETTER_LIFE) * 1.3));
      q.translate(l.x, l.y);
      q.rotate(l.rot);
      q.fillStyle = l.col;
      q.shadowColor = 'rgba(0,0,0,0.6)';
      q.shadowBlur = 12;
      q.font = `${l.size}px Anton, Impact, sans-serif`;
      q.fillText(l.ch, 0, 0);
      q.restore();
    }
  });

  const norm = (ev: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, -(((ev.clientY - r.top) / r.height) * 2 - 1)] as const;
  };

  return (
    <Scene onFrame={onFrame} id="manifiesto" len={5} enter="tide" tone="clear" label="Diseño, código y video">
      <div
        className="mf oc"
        ref={box}
        onPointerMove={ev => {
          const [x, y] = norm(ev);
          sea.current?.move(x, y);
        }}
        onPointerLeave={() => sea.current?.leave()}
        onPointerDown={ev => {
          if ((ev.target as HTMLElement).closest('input, a, button')) return;
          const [x, y] = norm(ev);
          sea.current?.click(x, y);
        }}
      >
        <canvas ref={gl} className="oc-gl" aria-hidden="true" />
        <div className="oc-veil" aria-hidden="true" />
        <canvas ref={front} className="oc-front" aria-hidden="true" />
        <p className="kick mf-k">03 — Lo que hago</p>
        <h2 className="mf-words">
          <span className="mf-w mf-w1">
            Diseño<i>.</i>
          </span>
          <span className="mf-w mf-w2">
            Código<i>.</i>
          </span>
          <span className="mf-w mf-w3">
            Video<i>.</i>
          </span>
        </h2>
        <p className="mf-copy">Diseño cómo se ve, programo cómo funciona y lo cuento en video. Tres oficios y una sola persona detrás: yo.</p>
        <label className="oc-say">
          <span className="sr-only">Escribe algo y suéltalo al mar</span>
          <input
            type="text"
            placeholder="Escribe algo…"
            autoComplete="off"
            spellCheck={false}
            onInput={ev => {
              const el = ev.currentTarget;
              const text = el.value;
              el.value = '';
              const s = st.current;
              const o = box.current!.getBoundingClientRect();
              const r = el.getBoundingClientRect();
              const rnd = rng(s.seed++);
              [...text].forEach((ch, i) => {
                if (!ch.trim() || s.letters.length > 180) return;
                s.letters.push({
                  ch,
                  x: r.left - o.left + 26 + i * 16 + rnd() * 30,
                  y: r.top - o.top + r.height / 2,
                  vx: (rnd() - 0.4) * 300,
                  vy: -(320 + rnd() * 280),
                  rot: (rnd() - 0.5) * 0.6,
                  vr: (rnd() - 0.5) * 6,
                  life: LETTER_LIFE,
                  size: 24 + rnd() * 24,
                  col: rnd() < 0.25 ? '#ffd60a' : 'rgba(239,234,224,0.92)',
                });
              });
            }}
          />
        </label>
        <p className="oc-hint" aria-hidden="true">
          Mueve la luz · haz clic · escribe
        </p>
      </div>
    </Scene>
  );
}

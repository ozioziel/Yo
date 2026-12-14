/**
 * Scroll "film" for the home page: every scene is a tall <section> with a
 * sticky full-screen stage. Each section after the first starts two screens
 * before the previous one ends, so the next stage sits on top of the previous
 * one while it enters (clip, tear, ink, spin...).
 *
 * Timeline of one scene, in screens scrolled since its top (y):
 *   [0, 1]         entry   (--in)   the previous scene is still stuck under it
 *   [1, len - 2]   main    (--p)
 *   [len - 2, len - 1] exit (--out)  the next scene is entering on top
 * The first scene has no entry and the last one has no exit.
 */

export interface Frame {
  /** screens scrolled since the section top */
  y: number;
  in: number;
  p: number;
  out: number;
  /** seconds since the film started */
  time: number;
  /** scroll speed in screens per second (signed, smoothed) */
  v: number;
  dt: number;
}

export type FrameSub = (f: Frame) => void;

interface Entry {
  el: HTMLElement;
  len: number;
  subs: Set<FrameSub>;
  top: number;
  on: boolean;
  last: string;
}

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

class Film {
  private scenes: Entry[] = [];
  private raf = 0;
  private screen = 1;
  private t0 = 0;
  private prevT = 0;
  private prevY = 0;
  private v = 0;
  private dirty = true;
  reduced = false;

  add(el: HTMLElement, len: number, subs: Set<FrameSub>) {
    const e: Entry = { el, len, subs, top: 0, on: false, last: '' };
    el.dataset.on = '0';
    this.scenes.push(e);
    this.dirty = true;
    if (this.scenes.length === 1) this.start();
    return () => {
      this.scenes = this.scenes.filter(s => s !== e);
      if (!this.scenes.length) this.stop();
    };
  }

  private start() {
    this.reduced = prefersReducedMotion();
    this.t0 = performance.now();
    this.prevT = this.t0;
    this.prevY = scrollY;
    addEventListener('resize', this.onResize);
    document.documentElement.dataset.film = this.reduced ? 'still' : 'on';
    this.raf = requestAnimationFrame(this.tick);
  }

  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    removeEventListener('resize', this.onResize);
    delete document.documentElement.dataset.film;
  }

  private onResize = () => {
    this.dirty = true;
  };

  private measure() {
    this.scenes.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const stage = this.scenes[0]?.el.firstElementChild as HTMLElement | null;
    this.screen = Math.max(1, stage?.clientHeight || innerHeight);
    for (const s of this.scenes) s.top = s.el.getBoundingClientRect().top + scrollY;
    this.dirty = false;
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    if (this.dirty) this.measure();
    const dt = Math.min(0.1, (now - this.prevT) / 1000) || 1 / 60;
    this.prevT = now;
    const sy = scrollY;
    const inst = (sy - this.prevY) / this.screen / dt;
    this.prevY = sy;
    this.v += (inst - this.v) * Math.min(1, dt * 8);
    const time = (now - this.t0) / 1000;
    const n = this.scenes.length;
    this.scenes.forEach((s, i) => {
      const first = i === 0;
      const last = i === n - 1;
      const y = (sy - s.top) / this.screen;
      let fin: number, p: number, out: number, on: boolean;
      if (this.reduced) {
        fin = 1;
        p = 0.6;
        out = 0;
        on = y > -1.2 && y < s.len + 0.2;
      } else {
        fin = first ? 1 : clamp(y);
        const a = first ? 0 : 1;
        const b = last ? s.len - 1 : s.len - 2;
        p = clamp((y - a) / Math.max(0.0001, b - a));
        out = last ? 0 : clamp(y - (s.len - 2));
        on = (first ? y > -1 : y >= 0) && y < (last ? s.len : s.len - 1);
      }
      if (on !== s.on) {
        s.on = on;
        s.el.dataset.on = on ? '1' : '0';
      }
      if (!on) return;
      const key = `${fin.toFixed(4)}|${p.toFixed(4)}|${out.toFixed(4)}`;
      if (key !== s.last) {
        s.last = key;
        const st = s.el.style;
        st.setProperty('--in', fin.toFixed(4));
        st.setProperty('--p', p.toFixed(4));
        st.setProperty('--out', out.toFixed(4));
        s.el.dataset.entered = fin >= 1 ? '1' : '0';
      }
      if (s.subs.size) {
        const f: Frame = { y, in: fin, p, out, time, v: this.v, dt };
        for (const cb of s.subs) cb(f);
      }
    });
  };
}

export const film = new Film();

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** maps t from [a, b] to [0, 1], clamped */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

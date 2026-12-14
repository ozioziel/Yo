/**
 * Tiny canvas player for the penguin atlases already used by the Relax Zone
 * (public/assets/characters/engineer/atlases, TexturePacker hash JSON).
 * It never redraws the penguin: it plays the original frames.
 */
const BASE = '/assets/characters/engineer/atlases';

const ATLAS_OF: Record<string, string> = {
  idle: 'base_00', blink: 'base_00', walk: 'base_00', run: 'base_00', look_up: 'base_00', look_around: 'base_00', curious: 'base_00', confused: 'base_00', scared: 'base_00', dragged: 'base_00',
  stumble: 'base_01', get_up: 'base_01', impact_light: 'base_01',
  bump: 'base_02', push: 'base_02', sit_down: 'base_02', sit_idle: 'base_02', stand_up: 'base_02',
  greet: 'daily_00', laugh: 'daily_00', wake_up: 'daily_00', sleep: 'daily_00', play: 'daily_00', interact_object: 'daily_00', pick_up_object: 'daily_00', put_down_object: 'daily_00',
  enter: 'intro_00', carry_ladder: 'intro_00', place_ladder: 'intro_00', hold_ladder: 'intro_00',
  climb: 'intro_01', celebrate: 'intro_01', wipe: 'intro_01',
  ice_slide: 'winter_00',
};

export type Clip = keyof typeof ATLAS_OF;

interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Atlas {
  img: HTMLImageElement;
  clips: Map<string, Frame[]>;
}

const atlases = new Map<string, Promise<Atlas>>();

function loadAtlas(name: string, sd: boolean): Promise<Atlas> {
  const key = `${sd ? 'sd/' : ''}engineer_${name}`;
  let p = atlases.get(key);
  if (!p) {
    p = (async () => {
      const json = await fetch(`${BASE}/${key}.json`).then(r => r.json());
      const img = new Image();
      img.decoding = 'async';
      img.src = `${BASE}/${key}.png`;
      await img.decode();
      const clips = new Map<string, Frame[]>();
      const names = Object.keys(json.frames).sort();
      for (const n of names) {
        const clip = n.replace(/_\d+$/, '');
        const f = json.frames[n].frame;
        if (!clips.has(clip)) clips.set(clip, []);
        clips.get(clip)!.push({ x: f.x, y: f.y, w: f.w, h: f.h });
      }
      return { img, clips };
    })();
    atlases.set(key, p);
  }
  return p;
}

export interface PlayOpts {
  loop?: boolean;
  fps?: number;
  /** called once when a non-looping clip ends */
  onEnd?: () => void;
}

export class PenguinSprite {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private frames: Frame[] = [];
  private img: HTMLImageElement | null = null;
  private start = 0;
  private opts: PlayOpts = {};
  private clip = '';
  private token = 0;
  private sd: boolean;
  flip = false;
  playing = '';

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.sd = window.devicePixelRatio * (canvas.clientWidth || 128) < 200;
  }

  preload(...clips: Clip[]) {
    for (const c of clips) void loadAtlas(ATLAS_OF[c], this.sd);
  }

  async play(clip: Clip, opts: PlayOpts = {}) {
    if (this.clip === clip && opts.loop && this.opts.loop) return;
    const token = ++this.token;
    const atlas = await loadAtlas(ATLAS_OF[clip], this.sd);
    if (token !== this.token) return;
    const frames = atlas.clips.get(clip);
    if (!frames?.length) return;
    this.img = atlas.img;
    this.frames = frames;
    this.clip = clip;
    this.playing = clip;
    this.opts = opts;
    this.start = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  /** draws one frame of a clip and stops (reduced motion) */
  async still(clip: Clip, index = 0) {
    const atlas = await loadAtlas(ATLAS_OF[clip], this.sd);
    const frames = atlas.clips.get(clip);
    if (!frames) return;
    this.img = atlas.img;
    this.draw(frames[Math.min(index, frames.length - 1)]);
  }

  private draw(f: Frame) {
    const c = this.canvas;
    const w = c.clientWidth || 128;
    const h = c.clientHeight || 128;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr)) c.width = Math.round(w * dpr);
    if (c.height !== Math.round(h * dpr)) c.height = Math.round(h * dpr);
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    if (this.flip) {
      g.translate(c.width, 0);
      g.scale(-1, 1);
    }
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.img!, f.x, f.y, f.w, f.h, 0, 0, c.width, c.height);
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    if (!this.img || !this.frames.length) return;
    const fps = this.opts.fps ?? 10;
    // the rAF timestamp can be slightly older than the performance.now() taken in play()
    let i = Math.max(0, Math.floor(((now - this.start) / 1000) * fps));
    if (i >= this.frames.length) {
      if (this.opts.loop) i %= this.frames.length;
      else {
        i = this.frames.length - 1;
        const end = this.opts.onEnd;
        this.opts = { ...this.opts, onEnd: undefined };
        this.clip = '';
        if (end) queueMicrotask(end);
      }
    }
    this.draw(this.frames[i]);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.token++;
  }
}

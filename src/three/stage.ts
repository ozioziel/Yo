import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface Pointer {
  /** smoothed, -1..1 */
  x: number;
  y: number;
  /** raw target */
  tx: number;
  ty: number;
  inside: boolean;
}

export type FrameFn = (t: number, dt: number) => void;

export function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function lowPower() {
  if (typeof window === 'undefined') return true;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return coarse || small || (mem !== undefined && mem <= 4);
}

/**
 * A WebGL stage bound to one canvas: PBR environment for reflections, tone
 * mapping, pointer tracking relative to the canvas, and a loop that only runs
 * while the canvas is on screen and the tab is visible.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly pointer: Pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  readonly envMap: THREE.Texture;
  readonly low: boolean;
  private frames = new Set<FrameFn>();
  private raf = 0;
  private last = 0;
  private time = 0;
  private onScreen = false;
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private disposed = false;

  constructor(readonly canvas: HTMLCanvasElement, opts: { fov?: number; exposure?: number; shadows?: boolean } = {}) {
    this.low = lowPower();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.low, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.low ? 1.25 : 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = opts.exposure ?? 1;
    this.renderer.setClearColor(0x000000, 0);
    if (opts.shadows && !this.low) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.camera = new THREE.PerspectiveCamera(opts.fov ?? 35, 1, 0.05, 200);
    this.camera.position.set(0, 0, 6);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envMap;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.io = new IntersectionObserver(
      ([entry]) => {
        this.onScreen = entry.isIntersecting;
        this.kick();
      },
      { rootMargin: '120px' },
    );
    this.io.observe(canvas);
    document.addEventListener('visibilitychange', this.kick);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.resize();
  }

  get t() {
    return this.time;
  }

  onFrame(fn: FrameFn) {
    this.frames.add(fn);
    return () => this.frames.delete(fn);
  }

  resize() {
    const host = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private onPointer = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    this.pointer.inside = inside && e.pointerType !== 'touch';
    if (!inside) return;
    this.pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.pointer.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  private kick = () => {
    const should = this.onScreen && document.visibilityState === 'visible' && !this.disposed;
    if (should && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!should && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  };

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const p = this.pointer;
    const k = 1 - Math.exp(-dt * 4);
    const tx = p.inside ? p.tx : 0;
    const ty = p.inside ? p.ty : 0;
    p.x += (tx - p.x) * k;
    p.y += (ty - p.y) * k;
    for (const fn of this.frames) fn(this.time, dt);
    this.renderer.render(this.scene, this.camera);
  };

  /** render one frame immediately (first paint, reduced motion) */
  renderOnce() {
    for (const fn of this.frames) fn(this.time, 0);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.kick);
    window.removeEventListener('pointermove', this.onPointer);
    this.scene.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    this.envMap.dispose();
    this.renderer.dispose();
  }
}

// ------------------------------------------------------------------ models

const loader = typeof window !== 'undefined' ? new GLTFLoader() : null;
const cache = new Map<string, Promise<GLTF | null>>();

/** Loads a GLB once; resolves null when missing so scenes can fall back. */
export function loadGLB(url: string): Promise<GLTF | null> {
  if (!loader) return Promise.resolve(null);
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).catch(err => {
      console.info('[3d] modelo no disponible, se usa geometría de respaldo:', url, err?.message ?? err);
      return null;
    });
    cache.set(url, p);
  }
  return p;
}

/** Clone of a model scaled so its bounding sphere has `radius`, centred at origin. */
export async function model(url: string, radius = 1): Promise<THREE.Group | null> {
  const gltf = await loadGLB(url);
  if (!gltf) return null;
  const root = gltf.scene.clone(true);
  // materials are shared between clones; clone them so scenes can tint safely
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone();
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const box = new THREE.Box3().setFromObject(root);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const s = sphere.radius > 0 ? radius / sphere.radius : 1;
  const holder = new THREE.Group();
  root.position.sub(sphere.center);
  holder.add(root);
  holder.scale.setScalar(s);
  holder.userData.inner = root;
  return holder;
}

export function findNode<T extends THREE.Object3D = THREE.Object3D>(root: THREE.Object3D, name: string): T | null {
  let found: THREE.Object3D | null = null;
  root.traverse(o => {
    if (!found && (o.name === name || o.name.startsWith(name + '_') || o.name.replace(/\.\d+$/, '') === name)) found = o;
  });
  return found as T | null;
}

export function findMaterialMesh(root: THREE.Object3D, materialName: string): THREE.Mesh | null {
  let found: THREE.Mesh | null = null;
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (found || !m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (mats.some(x => x.name === materialName || x.name.startsWith(materialName))) found = m;
  });
  return found;
}

// ------------------------------------------------------------- helpers

/** Soft contact shadow: a radial-gradient plane under an object. */
export function contactShadow(size = 2, opacity = 0.45, color = '#000') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

export interface LiveCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  w: number;
  h: number;
}

/** A 2D canvas drawn every frame and used as a texture (screens, UIs, labels). */
export function liveCanvas(w: number, h: number): LiveCanvas {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, ctx, texture, w, h };
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export const ease = {
  outCubic: (x: number) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outExpo: (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  outBack: (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
  inOutSine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0..1 progress of t inside [a,b] */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Physical-ish materials used when a GLB is not available. */
export const mat = {
  metal: (color = '#c9ccd2', rough = 0.28) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough }),
  satin: (color: string, rough = 0.45) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  gloss: (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
  glass: (tint = '#ffffff', opacity = 0.25) =>
    new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.05, metalness: 0, transmission: 1, thickness: 0.4, ior: 1.45, transparent: true, opacity: 1 - opacity * 0, envMapIntensity: 1.2 }),
  emissive: (color: string, intensity = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: intensity }),
};

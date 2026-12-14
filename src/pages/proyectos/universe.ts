import * as THREE from 'three';
import { Stage, prefersReduced } from '../../three/stage';
import type { SiteProject } from '../../data/projects';
import { makeBody, type Body } from './bodies';

/**
 * The project universe: a central "O" star, one unique celestial body per
 * project on its own orbit, a starfield and a nebula sky. The overview can be
 * rotated (drag) and zoomed (wheel/pinch); focusing a body flies the camera to
 * it. Labels are HTML (crawlable names), positioned every frame.
 */
export class Universe {
  readonly stage: Stage;
  private bodies: { body: Body; orbitR: number; phase: number; speed: number; tilt: number }[] = [];
  private sunPos = new THREE.Vector3();
  private focusIdx = -1;
  private focusK = 0;
  private theta = 0.6;
  private phi = 1.05;
  private dist = 30;
  private camPos = new THREE.Vector3(0, 14, 26);
  private camLook = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private hovered = -1;
  private reduced = prefersReduced();
  private freeze = 0;
  labels: (HTMLElement | null)[] = [];
  onSelect: ((i: number) => void) | null = null;
  onHover: ((i: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, projects: SiteProject[]) {
    this.stage = new Stage(canvas, { fov: 38, exposure: 1.1 });
    const scene = this.stage.scene;
    scene.environment = null;

    scene.add(this.sky(), this.stars(2600));
    const sun = this.sun();
    scene.add(sun);

    projects.forEach((p, i) => {
      const orbitR = 4.2 + i * 1.32;
      const radius = p.body === 'nebula' ? 0.7 : p.body === 'asteroid' ? 0.4 : p.body === 'trinary' ? 0.6 : 0.42 + ((i * 37) % 5) * 0.05 + (i < 4 ? 0.12 : 0);
      const body = makeBody(p.body, p.color, radius);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(orbitR - 0.008, orbitR + 0.008, 256),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      const tilt = ((i % 5) - 2) * 0.025;
      ring.rotation.y = tilt;
      scene.add(ring, body.group);
      this.bodies.push({ body, orbitR, phase: i * 2.399, speed: 0.022 / Math.sqrt(orbitR / 4), tilt });
    });

    this.stage.onFrame(this.frame);
    const c = this.stage.canvas;
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    c.addEventListener('wheel', this.onWheel, { passive: false });
    if (this.reduced) this.stage.renderOnce();
  }

  private sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP;
        float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
          return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n(p); p *= 2.03; a *= 0.5; } return v; }
        void main(){
          float band = exp(-pow(vP.y * 3.2 + sin(vP.x * 2.0) * 0.3, 2.0));
          float f = fbm(vP * 3.0);
          vec3 col = mix(vec3(0.01, 0.012, 0.03), vec3(0.12, 0.06, 0.2), band * f);
          col += vec3(0.05, 0.12, 0.2) * smoothstep(0.55, 0.85, fbm(vP * 2.0 + 4.0)) * 0.6;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    return new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), m);
  }

  private stars(n: number) {
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 70);
      pos.set([v.x, v.y, v.z], i * 3);
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute float seed; uniform float uTime; varying float vA; varying float vS;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.0 + seed * seed * 3.0) * (0.8 + 0.2 * sin(uTime * (1.0 + seed * 3.0) + seed * 50.0)); vA = 0.4 + seed * 0.6; vS = seed; }`,
      fragmentShader: `varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord - 0.5);
        vec3 c = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), step(0.7, vS)); gl_FragColor = vec4(c, smoothstep(0.5, 0.0, d) * vA); }`,
    });
    const pts = new THREE.Points(g, m);
    this.stage.onFrame(t => (m.uniforms.uTime.value = t));
    return pts;
  }

  private sun() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vV;
          float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          float n(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
            return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
          void main(){ float g = n(vP * 3.0 + uTime * 0.3) * 0.6 + n(vP * 9.0 - uTime * 0.5) * 0.4;
            vec3 c = mix(vec3(1.0, 0.55, 0.15), vec3(1.0, 0.95, 0.75), g); float rim = pow(1.0 - dot(vN, vV), 2.0);
            gl_FragColor = vec4(c * 1.6 + vec3(1.0, 0.6, 0.2) * rim, 1.0); }`,
      }),
    );
    this.stage.onFrame(t => ((core.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,220,150,1)');
    gr.addColorStop(0.2, 'rgba(255,150,60,0.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    corona.scale.setScalar(9);
    g.add(corona, core);
    return g;
  }

  // ------------------------------------------------------------ interaction

  private drag: { x: number; y: number; theta: number; phi: number; moved: boolean } | null = null;

  private onDown = (e: PointerEvent) => {
    this.drag = { x: e.clientX, y: e.clientY, theta: this.theta, phi: this.phi, moved: false };
  };
  private onMove = (e: PointerEvent) => {
    const r = this.stage.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const d = this.drag;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
      if (d.moved && this.focusIdx < 0) {
        this.theta = d.theta - dx * 0.005;
        this.phi = Math.min(1.45, Math.max(0.35, d.phi - dy * 0.004));
      }
    }
    this.pick();
  };
  private onUp = () => {
    const d = this.drag;
    this.drag = null;
    if (d && !d.moved && this.hovered >= 0) this.onSelect?.(this.hovered);
  };
  private onWheel = (e: WheelEvent) => {
    if (this.focusIdx >= 0) return;
    const next = Math.min(46, Math.max(10, this.dist + e.deltaY * 0.02));
    if (next === this.dist) return;
    e.preventDefault();
    this.dist = next;
  };

  zoom(delta: number) {
    this.dist = Math.min(46, Math.max(10, this.dist + delta));
  }

  private pick() {
    this.ray.setFromCamera(this.ndc, this.stage.camera);
    const hits = this.ray.intersectObjects(this.bodies.map(b => b.body.hit), false);
    const idx = hits.length ? this.bodies.findIndex(b => b.body.hit === hits[0].object) : -1;
    if (idx !== this.hovered) {
      this.hovered = idx;
      this.stage.canvas.style.cursor = idx >= 0 ? 'pointer' : '';
      this.onHover?.(idx);
    }
  }

  focus(i: number) {
    this.focusIdx = i;
    if (this.reduced) {
      this.focusK = i >= 0 ? 1 : 0;
      this.stage.renderOnce();
    }
  }

  // ------------------------------------------------------------ frame

  private tmp = new THREE.Vector3();
  private frame = (t: number, dt: number) => {
    if (this.focusIdx >= 0) this.freeze = Math.min(1, this.freeze + dt * 1.5);
    else this.freeze = Math.max(0, this.freeze - dt);
    const orbitT = t * (1 - this.freeze * 0.97);

    this.bodies.forEach((b, i) => {
      const a = b.phase + orbitT * b.speed * 10;
      b.body.group.position.set(Math.cos(a) * b.orbitR, Math.sin(a) * b.orbitR * b.tilt, Math.sin(a) * b.orbitR);
      b.body.tick(t, this.sunPos, i === this.focusIdx ? 1 : i === this.hovered ? 0.6 : 0);
    });

    // camera: overview orbit or follow the focused body
    const cam = this.stage.camera;
    const want = this.tmp;
    const look = new THREE.Vector3();
    if (this.focusIdx >= 0) {
      const b = this.bodies[this.focusIdx];
      const p = b.body.group.position;
      const out = p.clone().setY(0).normalize();
      const side = new THREE.Vector3(-out.z, 0, out.x);
      const portrait = cam.aspect < 0.9;
      const d = b.body.radius * (portrait ? 7.5 : 6.2) + 1.2;
      want.copy(p).addScaledVector(out, d * 0.75).addScaledVector(side, d * 0.55).add(new THREE.Vector3(0, d * 0.35, 0));
      // keep the body on the left third on wide screens (panel sits on the right)
      look.copy(p).addScaledVector(side, portrait ? 0 : -b.body.radius * 1.6).add(new THREE.Vector3(0, portrait ? -b.body.radius * 1.1 : 0, 0));
    } else {
      const auto = this.drag ? 0 : dt * 0.02;
      this.theta += this.reduced ? 0 : auto;
      const d = this.dist * (cam.aspect < 0.9 ? 1.5 : 1);
      want.set(Math.sin(this.theta) * Math.sin(this.phi) * d, Math.cos(this.phi) * d, Math.cos(this.theta) * Math.sin(this.phi) * d);
      look.set(0, 0, 0);
    }
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 2.4);
    this.camPos.lerp(want, k);
    this.camLook.lerp(look, k);
    const p = this.stage.pointer;
    cam.position.copy(this.camPos).add(new THREE.Vector3(p.x * 0.25, p.y * 0.15, 0));
    cam.lookAt(this.camLook);
    this.focusK += ((this.focusIdx >= 0 ? 1 : 0) - this.focusK) * k;

    // HTML labels
    const w = this.stage.canvas.clientWidth;
    const h = this.stage.canvas.clientHeight;
    cam.updateMatrixWorld();
    this.bodies.forEach((b, i) => {
      const el = this.labels[i];
      if (!el) return;
      const v = b.body.group.position.clone().add(new THREE.Vector3(0, b.body.radius * 1.35, 0)).project(cam);
      const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && (this.focusIdx < 0 || this.focusIdx === i);
      el.style.transform = `translate3d(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px, 0) translate(-50%, -100%)`;
      el.style.opacity = visible ? (this.focusIdx === i ? '0' : '1') : '0';
      el.dataset.hover = String(i === this.hovered);
    });
  };

  dispose() {
    const c = this.stage.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('wheel', this.onWheel);
    this.stage.dispose();
  }
}

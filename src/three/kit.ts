import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { liveCanvas, mat, type LiveCanvas } from './stage';

export { RoundedBoxGeometry };

/** Text label as a texture-mapped plane (crisp, transparent background). */
export function labelPlane(
  text: string,
  opts: { font?: string; size?: number; color?: string; bg?: string; pad?: number; radius?: number; height?: number; border?: string } = {},
) {
  const size = opts.size ?? 44;
  const font = opts.font ?? `600 ${size}px 'Inter Tight Variable', system-ui, sans-serif`;
  const pad = opts.pad ?? (opts.bg ? size * 0.55 : 4);
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const tw = Math.ceil(probe.measureText(text).width);
  const w = tw + pad * 2;
  const h = Math.ceil(size * 1.45 + pad * 0.6);
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  if (opts.bg) {
    g.fillStyle = opts.bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, opts.radius ?? h / 2);
    g.fill();
    if (opts.border) {
      g.strokeStyle = opts.border;
      g.lineWidth = 1.5;
      g.stroke();
    }
  }
  g.font = font;
  g.fillStyle = opts.color ?? '#fff';
  g.textBaseline = 'middle';
  g.fillText(text, pad, h / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const height = opts.height ?? 0.18;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry((height * w) / h, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  return mesh;
}

/** A floating glass slab with a live canvas screen on its front face. */
export function glassScreen(w: number, h: number, px: [number, number], opts: { depth?: number; tint?: string; radius?: number } = {}) {
  const group = new THREE.Group();
  const depth = opts.depth ?? 0.06;
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, depth, 4, Math.min(opts.radius ?? 0.06, depth / 2)),
    new THREE.MeshPhysicalMaterial({
      color: opts.tint ?? '#ffffff',
      metalness: 0,
      roughness: 0.08,
      transmission: 0.92,
      thickness: 0.5,
      ior: 1.4,
      transparent: true,
      envMapIntensity: 1.3,
      clearcoat: 1,
    }),
  );
  group.add(body);
  const live = liveCanvas(px[0], px[1]);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.94, h * 0.92),
    new THREE.MeshBasicMaterial({ map: live.texture, transparent: true, toneMapped: false }),
  );
  screen.position.z = depth / 2 + 0.002;
  group.add(screen);
  return { group, body, screen, live };
}

/** Swap a GLB mesh's material for a live canvas (the `SCREEN` convention). */
export function screenMaterial(live: LiveCanvas, opts: { emissive?: boolean; gltf?: boolean } = {}) {
  live.texture.flipY = !opts.gltf; // glTF UVs have V pointing down
  live.texture.needsUpdate = true;
  if (opts.emissive === false) return new THREE.MeshStandardMaterial({ map: live.texture, roughness: 0.35 });
  return new THREE.MeshBasicMaterial({ map: live.texture, toneMapped: false });
}

/** Floating dust / data points. */
export function particles(count: number, spread: THREE.Vector3, color: string, size = 0.03, opacity = 0.7) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread.x;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread.y;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread.z;
    seed[i] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uSize: { value: size * 300 }, uOpacity: { value: opacity }, uRise: { value: spread.y } },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime; uniform float uSize; uniform float uRise;
      varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.08 + seed * 0.12) + uRise * 0.5, uRise) - uRise * 0.5;
        p.x += sin(uTime * 0.6 + seed * 20.0) * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.4 + seed) / -mv.z;
        vA = 0.35 + 0.65 * sin(uTime * 1.5 + seed * 40.0) * 0.5 + 0.5;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(uColor, a * vA * uOpacity);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return { points, material, tick: (t: number) => (material.uniforms.uTime.value = t) };
}

/** Infinite-looking grid floor that fades into the distance. */
export function gridFloor(color: string, size = 30, cell = 0.5, opacity = 0.35) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uCell: { value: cell }, uOpacity: { value: opacity }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uCell; uniform float uOpacity; uniform float uTime; varying vec3 vW;
      float line(vec2 p, float c){ vec2 g = abs(fract(p / c - 0.5) - 0.5) / fwidth(p / c); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main(){
        float l = line(vW.xz, uCell) * 0.6 + line(vW.xz, uCell * 4.0);
        float fade = 1.0 - smoothstep(2.0, 11.0, length(vW.xz));
        float scan = smoothstep(0.0, 0.25, 0.25 - abs(fract(length(vW.xz) * 0.25 - uTime * 0.15) - 0.5)) * 0.6;
        gl_FragColor = vec4(uColor, (l * (0.5 + scan)) * fade * uOpacity);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, tick: (t: number) => (material.uniforms.uTime.value = t) };
}

/** Additive light cone (studio light / beam). */
export function lightCone(color: string, height = 6, radius = 1.6, opacity = 0.18) {
  const geo = new THREE.ConeGeometry(radius, height, 48, 1, true);
  geo.translate(0, -height / 2, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uH: { value: height } },
    vertexShader: /* glsl */ `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = -position.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; uniform float uOpacity; uniform float uH; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); float fall = 1.0 - smoothstep(0.0, uH, vY); gl_FragColor = vec4(uColor, edge * fall * uOpacity); }`,
  });
  return new THREE.Mesh(geo, material);
}

/** Simple orbit helper: returns a position on an ellipse. */
export function orbit(t: number, rx: number, rz: number, y = 0, phase = 0) {
  return new THREE.Vector3(Math.cos(t + phase) * rx, y, Math.sin(t + phase) * rz);
}

// ------------------------------------------------------- fallbacks

/** Procedural premium laptop used if laptop.glb is not present. */
export function fallbackLaptop(screen: THREE.Material) {
  const g = new THREE.Group();
  const alu = mat.metal('#b9bdc4', 0.32);
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.07, 1.65, 4, 0.03), alu);
  base.name = 'laptop_base';
  g.add(base);
  const keys = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.012, 0.8, 2, 0.004), new THREE.MeshPhysicalMaterial({ color: '#1b1d21', roughness: 0.6 }));
  keys.position.set(0, 0.04, -0.18);
  g.add(keys);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.006, 0.5, 2, 0.003), mat.metal('#a7abb2', 0.2));
  pad.position.set(0, 0.037, 0.5);
  g.add(pad);
  const lid = new THREE.Group();
  lid.name = 'laptop_lid';
  lid.position.set(0, 0.035, -0.82);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.58, 0.045, 4, 0.02), alu);
  shell.position.set(0, 0.79, 0);
  lid.add(shell);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 1.5), new THREE.MeshPhysicalMaterial({ color: '#050607', roughness: 0.1, clearcoat: 1 }));
  bezel.position.set(0, 0.79, 0.024);
  lid.add(bezel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.38), screen);
  scr.name = 'laptop_screen';
  scr.position.set(0, 0.8, 0.026);
  lid.add(scr);
  g.add(lid);
  return g;
}

export function fallbackPhone(screen: THREE.Material) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.78, 1.62, 0.08, 6, 0.1), new THREE.MeshPhysicalMaterial({ color: '#1a1c20', metalness: 0.7, roughness: 0.25, clearcoat: 1 }));
  body.name = 'phone_body';
  g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.52), screen);
  scr.name = 'phone_screen';
  scr.position.z = 0.0405;
  g.add(scr);
  return g;
}

import * as THREE from 'three';
import type { BodyKind } from '../../data/projects';

/**
 * One celestial body per project, each a different kind (no generic star):
 * procedural planets in a single shader with per-kind surfaces, plus special
 * builds (graph sphere, pulsar, trinary system, comet, nebula, rings, voxel,
 * asteroid).
 */
const NOISE3 = /* glsl */ `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i+vec3(0,0,0)), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n3(p); p = p * 2.02 + 3.1; a *= 0.5; } return v; }
`;

const KIND_ID: Partial<Record<BodyKind, number>> = { terran: 0, gas: 1, lava: 2, ice: 3, cratered: 4, desert: 5, ocean: 6, voxel: 7, asteroid: 4, ringed: 1, comet: 3 };

export function planetMaterial(kind: BodyKind, a: string, b: string, c: string, seed = Math.random() * 10) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uKind: { value: KIND_ID[kind] ?? 0 },
      uA: { value: new THREE.Color(a) },
      uB: { value: new THREE.Color(b) },
      uC: { value: new THREE.Color(c) },
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3() },
      uSeed: { value: seed },
      uGlow: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vW; varying vec3 vV;
      void main(){
        vP = normalize(position);
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uKind; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uTime; uniform vec3 uSun; uniform float uSeed; uniform float uGlow;
      varying vec3 vN; varying vec3 vP; varying vec3 vW; varying vec3 vV;
      ${NOISE3}
      void main(){
        vec3 p = vP + uSeed;
        vec3 col; vec3 emit = vec3(0.0); float spec = 0.0;
        int k = int(uKind + 0.5);
        if (k == 0) { // terran: oceans, continents, clouds
          float n = fbm3(p * 2.3);
          float land = smoothstep(0.5, 0.53, n);
          col = mix(uA * (0.6 + 0.4 * fbm3(p * 6.0)), mix(uB, uC, smoothstep(0.6, 0.75, n)), land);
          float cl = smoothstep(0.55, 0.75, fbm3(p * 3.5 + vec3(uTime * 0.02, 0.0, 0.0)));
          col = mix(col, vec3(1.0), cl * 0.8);
          spec = (1.0 - land) * (1.0 - cl) * 0.6;
        } else if (k == 1) { // gas giant bands
          float w = fbm3(p * vec3(2.0, 6.0, 2.0) + vec3(uTime * 0.03, 0.0, 0.0));
          float bands = sin(vP.y * 14.0 + w * 5.0) * 0.5 + 0.5;
          col = mix(mix(uA, uB, bands), uC, smoothstep(0.65, 0.9, w));
        } else if (k == 2) { // lava: dark crust and glowing cracks
          float n = fbm3(p * 3.2);
          float crack = 1.0 - smoothstep(0.0, 0.045, abs(n - 0.5));
          col = uA * (0.35 + 0.4 * fbm3(p * 9.0));
          emit = mix(uB, uC, crack) * crack * (1.6 + 0.4 * sin(uTime * 2.0 + n * 20.0));
        } else if (k == 3) { // ice: pale shell with blue cracks
          float n = fbm3(p * 4.0);
          float crack = 1.0 - smoothstep(0.0, 0.03, abs(n - 0.48));
          col = mix(uA, uB, fbm3(p * 1.5)) ; col = mix(col, uC, crack * 0.8);
          spec = 0.8;
        } else if (k == 4) { // cratered rock
          float n = fbm3(p * 3.0);
          float cr = smoothstep(0.62, 0.66, fbm3(p * 7.0)) - smoothstep(0.66, 0.72, fbm3(p * 7.0)) * 0.7;
          col = mix(uA, uB, n) * (0.8 + cr * 0.5) ; col = mix(col, uC, smoothstep(0.7, 0.8, n) * 0.6);
        } else if (k == 5) { // desert dunes
          float w = fbm3(p * 3.0);
          float d = sin(vP.x * 26.0 + vP.z * 8.0 + w * 9.0) * 0.5 + 0.5;
          col = mix(uA, uB, d * 0.6 + w * 0.4); col = mix(col, uC, smoothstep(0.85, 0.95, abs(vP.y)));
        } else if (k == 6) { // ocean world with storms
          vec3 q = p; float a = fbm3(p * 2.0) * 3.0; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
          float s = smoothstep(0.55, 0.8, fbm3(q * 3.0 + uTime * 0.03));
          col = mix(uA, uB, fbm3(p * 2.5)); col = mix(col, uC, s); spec = (1.0 - s) * 0.9;
        } else { // voxel: blocky pixel planet
          vec3 q = floor(vP * 7.0) / 7.0;
          float n = fbm3(q * 2.5 + uSeed);
          col = n > 0.55 ? uB : n > 0.45 ? uC : uA;
          col *= 0.85 + 0.15 * h3(q * 31.0);
        }
        vec3 L = normalize(uSun - vW);
        float diff = max(dot(vN, L), 0.0);
        float wrap = max(dot(vN, L) * 0.5 + 0.5, 0.0);
        vec3 H = normalize(L + vV);
        float sp = pow(max(dot(vN, H), 0.0), 40.0) * spec;
        float rim = pow(1.0 - max(dot(vN, vV), 0.0), 3.0);
        vec3 lit = col * (0.06 + diff * 1.1 + wrap * 0.12) + vec3(sp) + uA * rim * (0.35 + 0.6 * wrap) + emit;
        lit += uC * uGlow * (0.25 + rim);
        gl_FragColor = vec4(lit, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function spriteGlow(color: string, size: number, opacity = 0.8) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color);
  gr.addColorStop(0.25, color + '88');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

const shade = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

export interface Body {
  group: THREE.Group;
  /** meshes used for picking */
  hit: THREE.Object3D;
  radius: number;
  tick(t: number, sun: THREE.Vector3, focus: number): void;
}

export function makeBody(kind: BodyKind, color: string, radius: number): Body {
  const group = new THREE.Group();
  const mats: THREE.ShaderMaterial[] = [];
  const sphere = (r: number, m: THREE.ShaderMaterial, detail = 64) => {
    mats.push(m);
    return new THREE.Mesh(new THREE.SphereGeometry(r, detail, Math.round(detail * 0.75)), m);
  };
  let hit: THREE.Object3D;
  const extra: ((t: number) => void)[] = [];

  switch (kind) {
    case 'ringed': {
      const planet = sphere(radius, planetMaterial('gas', shade(color, 0.9), mix(color, '#ffe6c8', 0.5), shade(color, 0.5)));
      planet.rotation.z = 0.35;
      const ringGeo = new THREE.RingGeometry(radius * 1.45, radius * 2.35, 128, 1);
      const ringMat = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: { uC: { value: new THREE.Color(color) }, uIn: { value: radius * 1.45 }, uOut: { value: radius * 2.35 } },
        vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uC; uniform float uIn; uniform float uOut; varying vec3 vP;
          void main(){ float r = (length(vP.xy) - uIn) / (uOut - uIn); float b = 0.5 + 0.5 * sin(r * 60.0) * sin(r * 13.0);
            float a = smoothstep(0.0, 0.08, r) * smoothstep(1.0, 0.85, r) * (0.35 + 0.5 * b) * (1.0 - step(0.55, r) * step(r, 0.6) * 0.8);
            gl_FragColor = vec4(mix(uC, vec3(1.0, 0.92, 0.8), b * 0.5), a * 0.85); }`,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2 - 0.35;
      ring.rotation.y = 0.2;
      group.add(planet, ring);
      hit = planet;
      extra.push(t => (planet.rotation.y = t * 0.15));
      break;
    }
    case 'graph': {
      // a sphere made of nodes and edges: algorithms on graphs
      const ico = new THREE.IcosahedronGeometry(radius, 2);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(ico, 1), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 }));
      const nodes = new THREE.Points(
        ico,
        new THREE.PointsMaterial({ color: '#fff6c8', size: radius * 0.12, sizeAttenuation: true, transparent: true, depthWrite: false }),
      );
      const core = sphere(radius * 0.82, planetMaterial('ice', shade(color, 0.25), shade(color, 0.12), color));
      const pathMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 });
      const pos = ico.getAttribute('position');
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 7; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, (i * 37) % pos.count).multiplyScalar(1.01));
      const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), pathMat);
      group.add(core, edges, nodes, path);
      hit = core;
      extra.push(t => {
        group.children.forEach(c => (c.rotation.y = t * 0.2));
        pathMat.opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5));
      });
      break;
    }
    case 'pulsar': {
      const star = sphere(radius * 0.55, planetMaterial('ice', '#e9fbff', color, '#ffffff'));
      (star.material as THREE.ShaderMaterial).uniforms.uGlow.value = 1.5;
      const beamGeo = new THREE.ConeGeometry(radius * 0.5, radius * 5, 32, 1, true);
      beamGeo.translate(0, radius * 2.5, 0);
      const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const beams = new THREE.Group();
      const b1 = new THREE.Mesh(beamGeo, beamMat);
      const b2 = b1.clone();
      b2.rotation.z = Math.PI;
      beams.add(b1, b2);
      beams.rotation.z = 0.5;
      const glow = spriteGlow(color, radius * 4.5, 0.9);
      group.add(glow, star, beams);
      hit = star;
      extra.push(t => {
        beams.rotation.y = t * 2.2;
        glow.material.opacity = 0.7 + 0.3 * Math.sin(t * 9);
      });
      break;
    }
    case 'trinary': {
      const cols = ['#7be0b0', '#b084ff', '#5aa2ff'];
      const trio = cols.map((c, i) => {
        const m = sphere(radius * 0.48, planetMaterial(i === 1 ? 'lava' : 'terran', c, mix(c, '#ffffff', 0.3), shade(c, 0.5), i * 3), 40);
        group.add(m);
        return m;
      });
      const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.2, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      group.add(hitSphere);
      hit = hitSphere;
      extra.push(t => trio.forEach((m, i) => m.position.set(Math.cos(t * 0.6 + (i * Math.PI * 2) / 3) * radius * 0.85, Math.sin(t * 0.9 + i) * radius * 0.15, Math.sin(t * 0.6 + (i * Math.PI * 2) / 3) * radius * 0.85)));
      break;
    }
    case 'comet': {
      const nucleus = sphere(radius * 0.45, planetMaterial('cratered', '#c9d6e3', '#7d8a99', color), 40);
      const n = 400;
      const geo = new THREE.BufferGeometry();
      const seeds = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        seeds[i * 3] = Math.random();
        seeds[i * 3 + 1] = (Math.random() - 0.5) * 2;
        seeds[i * 3 + 2] = (Math.random() - 0.5) * 2;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 3));
      const tailMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uDir: { value: new THREE.Vector3(1, 0, 0) }, uC: { value: new THREE.Color(color) }, uR: { value: radius } },
        vertexShader: `attribute vec3 seed; uniform float uTime; uniform vec3 uDir; uniform float uR; varying float vA;
          void main(){ float k = fract(seed.x + uTime * 0.25); vec3 side = normalize(cross(uDir, vec3(0.0,1.0,0.0)));
            vec3 up = normalize(cross(side, uDir));
            vec3 p = uDir * k * uR * 9.0 + (side * seed.y + up * seed.z) * uR * (0.15 + k * 1.2);
            vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (1.0 - k) * 60.0 * uR / -mv.z; vA = (1.0 - k); }`,
        fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(mix(uC, vec3(1.0), 0.4), smoothstep(0.5, 0.0, d) * vA * 0.6); }`,
      });
      const tail = new THREE.Points(geo, tailMat);
      tail.frustumCulled = false;
      group.add(spriteGlow(color, radius * 2.2, 0.6), nucleus, tail);
      hit = nucleus;
      extra.push(t => (tailMat.uniforms.uTime.value = t));
      (group.userData as { tail?: THREE.ShaderMaterial }).tail = tailMat;
      break;
    }
    case 'nebula': {
      const cloudMat = (c: string, s: number) =>
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(c) }, uS: { value: s } },
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uS; varying vec2 vUv; ${NOISE3}
            void main(){ vec2 q = vUv - 0.5; float r = length(q); float n = fbm3(vec3(q * 3.0, uTime * 0.05 + uS));
              float a = smoothstep(0.5, 0.05, r) * smoothstep(0.35, 0.75, n); gl_FragColor = vec4(uC * (0.6 + n), a * 0.55); }`,
        });
      const planes: THREE.Mesh[] = [];
      [color, '#b084ff', '#4fd2ff'].forEach((c, i) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 4.2, radius * 4.2), cloudMat(c, i * 4));
        m.rotation.set(i * 0.7, i * 1.1, i * 0.4);
        planes.push(m);
        group.add(m);
      });
      const star = spriteGlow('#ffffff', radius * 1.2, 1);
      group.add(star);
      const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.1, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      group.add(hitSphere);
      hit = hitSphere;
      extra.push(t => planes.forEach((p, i) => {
        ((p.material as THREE.ShaderMaterial).uniforms.uTime.value = t);
        p.rotation.z = t * 0.03 * (i + 1);
      }));
      break;
    }
    case 'asteroid': {
      const geo = new THREE.IcosahedronGeometry(radius * 0.7, 3);
      const pos = geo.getAttribute('position');
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const k = 0.75 + 0.35 * Math.sin(v.x * 7.1) * Math.cos(v.y * 5.3) + 0.15 * Math.sin(v.z * 13.0);
        v.multiplyScalar(k);
        v.y *= 0.7;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      const m = planetMaterial('asteroid', '#8a8f99', '#4d5058', '#c9ced8');
      mats.push(m);
      const rock = new THREE.Mesh(geo, m);
      group.add(rock);
      hit = rock;
      extra.push(t => rock.rotation.set(t * 0.2, t * 0.31, 0));
      break;
    }
    default: {
      const palettes: Partial<Record<BodyKind, [string, string, string]>> = {
        terran: ['#1f5fa8', color, '#f3f0d8'],
        gas: [shade(color, 0.85), mix(color, '#fff3d6', 0.55), shade(color, 0.45)],
        lava: ['#2a1410', '#ff4a1a', '#ffd166'],
        ice: ['#e8fbff', mix(color, '#ffffff', 0.55), color],
        cratered: ['#8c7a68', '#5b4d42', color],
        desert: [mix(color, '#d9a066', 0.5), '#f0c98a', '#ffffff'],
        ocean: ['#0b3c6b', mix(color, '#1a7fd1', 0.4), '#e9f6ff'],
        voxel: [shade(color, 0.6), color, '#ffffff'],
      };
      const [a, b, c] = palettes[kind] ?? [color, color, '#ffffff'];
      const planet = sphere(radius, planetMaterial(kind, a, b, c));
      group.add(planet);
      if (kind === 'terran' || kind === 'ocean') group.add(spriteGlow(kind === 'terran' ? '#6fd6ff' : '#4fa8ff', radius * 3.0, 0.25));
      if (kind === 'lava') group.add(spriteGlow('#ff5a2a', radius * 3.2, 0.35));
      if (kind === 'cratered') {
        const moon = sphere(radius * 0.22, planetMaterial('cratered', '#bbb', '#777', '#fff'), 24);
        group.add(moon);
        extra.push(t => moon.position.set(Math.cos(t * 0.8) * radius * 1.7, 0.1, Math.sin(t * 0.8) * radius * 1.7));
      }
      hit = planet;
      extra.push(t => (planet.rotation.y = t * 0.12));
    }
  }

  const tmp = new THREE.Vector3();
  return {
    group,
    hit: hit!,
    radius,
    tick(t, sun, focus) {
      for (const m of mats) {
        m.uniforms.uTime.value = t;
        m.uniforms.uSun.value.copy(sun);
        if (kind !== 'pulsar') m.uniforms.uGlow.value = focus * 0.35;
      }
      const tail = (group.userData as { tail?: THREE.ShaderMaterial }).tail;
      if (tail) {
        group.getWorldPosition(tmp);
        tail.uniforms.uDir.value.copy(tmp).sub(sun).normalize();
      }
      for (const f of extra) f(t);
    },
  };
}

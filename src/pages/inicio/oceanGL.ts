import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The deep-sea shot of scene 03: murky water, a torch the cursor aims, a
 * school of fish, marine snow, light shafts from the surface and an
 * abandoned diving helmet half buried in a corner, with something glowing
 * inside that keeps watching the cursor.
 */
export interface OceanGL {
  frame(t: number, dt: number, p: number): void;
  move(nx: number, ny: number): void;
  click(nx: number, ny: number): void;
  leave(): void;
  dispose(): void;
}

interface Fish {
  p: THREE.Vector3;
  v: THREE.Vector3;
  s: number;
  curious: boolean;
  off: THREE.Vector3;
  base: number;
}
interface Bubble {
  p: THREE.Vector3;
  vy: number;
  r: number;
  ph: number;
  life: number;
}

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAND_Y = -1.7;
const dune = (x: number, z: number) => Math.sin(x * 0.35) * 0.25 + Math.sin(z * 0.5 + x * 0.2) * 0.18 + Math.sin(x * 1.7 + z * 1.3) * 0.05;

function fishGeometry() {
  const body = new THREE.SphereGeometry(0.5, 16, 10);
  body.scale(1, 0.34, 0.18);
  const tail = new THREE.ConeGeometry(0.2, 0.34, 4, 1);
  tail.scale(1, 1, 0.18);
  tail.rotateZ(-Math.PI / 2);
  tail.translate(-0.6, 0, 0);
  const fin = new THREE.ConeGeometry(0.1, 0.22, 3, 1);
  fin.scale(1, 1, 0.12);
  fin.rotateZ(0.5);
  fin.translate(-0.05, 0.2, 0);
  const g = mergeGeometries([body.toNonIndexed(), tail.toNonIndexed(), fin.toNonIndexed()])!;
  g.rotateY(-Math.PI / 2); // nose towards +z so lookAt() aims it
  return g;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,220,140,1)');
  gr.addColorStop(0.25, 'rgba(255,180,60,0.45)');
  gr.addColorStop(1, 'rgba(255,160,40,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createOcean(canvas: HTMLCanvasElement, low: boolean): OceanGL {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  if (!low) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  const FOG = new THREE.Color(0x03131b);
  scene.fog = new THREE.FogExp2(FOG, 0.07);
  renderer.setClearColor(FOG, 1);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 90);
  const uTime = { value: 0 };

  /* water column: lighter towards the surface, black below */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(60, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader:
        'varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.25,0.0,1.0); vec3 c = mix(vec3(0.004,0.016,0.024), vec3(0.04,0.17,0.22), pow(h,1.6)); gl_FragColor = vec4(c,1.0); }',
    }),
  );
  scene.add(sky);

  /* light */
  scene.add(new THREE.HemisphereLight(0x2b6c86, 0x050302, 0.28));
  const moon = new THREE.DirectionalLight(0x7fc4e0, 0.45);
  moon.position.set(-4, 12, 2);
  scene.add(moon);
  const torch = new THREE.SpotLight(0xfff0d2, 160, 42, 0.28, 0.8, 1.5);
  torch.position.set(1.4, 2.6, 8.4);
  scene.add(torch, torch.target);
  if (!low) {
    torch.castShadow = true;
    torch.shadow.mapSize.set(1024, 1024);
    torch.shadow.bias = -0.0005;
    torch.shadow.camera.near = 1;
    torch.shadow.camera.far = 40;
  }

  /* the torch beam, visible in the murk */
  const beamGeo = new THREE.ConeGeometry(1, 1, 40, 1, true);
  beamGeo.translate(0, -0.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: { uA: { value: 0.05 } },
    vertexShader:
      'varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader:
      'uniform float uA; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(vN,vV)); float a = pow(1.0-clamp(vZ,0.0,1.0),1.4)*f*f*uA; gl_FragColor = vec4(vec3(1.0,0.95,0.84)*a, a); }',
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  scene.add(beam);

  /* sea floor with drifting caustics */
  const seg = low ? 80 : 170;
  const sandGeo = new THREE.PlaneGeometry(80, 56, seg, Math.round(seg * 0.7));
  sandGeo.rotateX(-Math.PI / 2);
  const sp = sandGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) sp.setY(i, dune(sp.getX(i), sp.getZ(i)));
  sandGeo.computeVertexNormals();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0x3b3326, roughness: 1, metalness: 0 });
  sandMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime; varying vec3 vWP;
float caus(vec2 p, float t){ vec2 q = p*1.2; float c = 0.0;
  for(int i=0;i<3;i++){ float fi=float(i); q += vec2(sin(t*0.4+q.y*1.7+fi), cos(t*0.33+q.x*1.3-fi))*0.35; c += abs(sin(q.x*2.1+q.y*1.4+t*0.6)); }
  c /= 3.0; return pow(1.0-c, 7.0); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.3,0.55,0.65) * caus(vWP.xz, uTime) * 0.26 * smoothstep(-16.0, 3.0, vWP.z);',
      );
  };
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.position.y = SAND_Y;
  sand.receiveShadow = true;
  scene.add(sand);

  /* rocks */
  const r0 = rand(11);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const pa = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pa.count; k++) {
      const j = 0.75 + r0() * 0.5;
      pa.setXYZ(k, pa.getX(k) * j, pa.getY(k) * j * 0.7, pa.getZ(k) * j);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat);
    const x = (r0() - 0.5) * 22;
    const z = -2 - r0() * 12;
    const s = 0.4 + r0() * 1.4;
    m.scale.setScalar(s);
    m.position.set(x, SAND_Y + dune(x, z) + s * 0.25, z);
    m.rotation.set(r0(), r0() * 6, r0());
    m.castShadow = m.receiveShadow = !low;
    scene.add(m);
  }

  /* light shafts from the surface */
  const rayMat = (a: number) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: { uA: { value: a }, uT: uTime },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader:
        'uniform float uA; uniform float uT; varying vec2 vUv; void main(){ float e = sin(vUv.x*3.14159); float a = smoothstep(0.0,1.0,vUv.y)*e*e*uA*(0.75+0.25*sin(uT*0.6+vUv.y*4.0)); gl_FragColor = vec4(vec3(0.5,0.78,0.9)*a, a); }',
    });
  const rays: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1 + r0() * 1.6, 16), rayMat(0.05 + r0() * 0.05));
    m.position.set(-8 + i * 3.2 + r0(), 4.5, -4 - r0() * 7);
    m.rotation.z = -0.25 + r0() * 0.12;
    m.userData.ph = r0() * 6;
    rays.push(m);
    scene.add(m);
  }

  /* marine snow */
  const SN = low ? 600 : 1500;
  const snowPos = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) {
    snowPos[i * 3] = (r0() - 0.5) * 26;
    snowPos[i * 3 + 1] = SAND_Y + r0() * 8;
    snowPos[i * 3 + 2] = -12 + r0() * 18;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0x8fb0bd, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(snow);

  /* fish */
  const NF = low ? 34 : 64;
  const fishGeo = fishGeometry();
  const phase = new Float32Array(NF);
  const fishMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.32 });
  fishMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; attribute float aPhase;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x += sin(uTime*9.0 + aPhase) * 0.13 * (1.0 - smoothstep(-0.85, -0.15, position.z));',
      );
  };
  const school = new THREE.InstancedMesh(fishGeo, fishMat, NF);
  school.castShadow = !low;
  school.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const fish: Fish[] = [];
  const tones = [0x9aa6a8, 0x6f7c7f, 0xb9c2c0, 0x55605f, 0x8c8a6e, 0xc9b46a];
  const col = new THREE.Color();
  for (let i = 0; i < NF; i++) {
    phase[i] = r0() * 6.28;
    const dir = r0() < 0.5 ? -1 : 1;
    const base = 0.5 + r0() * 0.7;
    fish.push({
      p: new THREE.Vector3((r0() - 0.5) * 18, -1 + r0() * 4.4, -7 + r0() * 9),
      v: new THREE.Vector3(dir * base, 0, (r0() - 0.5) * 0.2),
      s: 0.28 + r0() * 0.42,
      curious: i % 3 === 0,
      off: new THREE.Vector3((r0() - 0.5) * 2.2, (r0() - 0.5) * 1.4, (r0() - 0.5) * 1.6),
      base,
    });
    school.setColorAt(i, col.setHex(tones[i % tones.length]));
  }
  fishGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  scene.add(school);

  /* something big passing far away, once in a while */
  const shadowFish = new THREE.Mesh(fishGeometry(), new THREE.MeshBasicMaterial({ color: 0x010507 }));
  shadowFish.scale.setScalar(7);
  scene.add(shadowFish);

  /* bubbles */
  const NB = 280;
  const bubbles: Bubble[] = [];
  const bubbleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xcfefff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.32, emissive: 0x0a2430 }),
    NB,
  );
  bubbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bubbleMesh.count = 0;
  scene.add(bubbleMesh);

  /* the helmet: tarnished brass, half buried, forgotten */
  const helmet = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0x6a5020, metalness: 0.85, roughness: 0.52 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x33260e, metalness: 0.75, roughness: 0.7 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, f: (o: THREE.Mesh) => void) => {
    const o = new THREE.Mesh(g, m);
    f(o);
    o.castShadow = o.receiveShadow = !low;
    helmet.add(o);
    return o;
  };
  add(new THREE.SphereGeometry(1, 56, 36), brass, () => {});
  add(new THREE.CylinderGeometry(1.02, 1.55, 0.7, 56, 1, true), dark, o => {
    o.position.y = -1.05;
    (o.material as THREE.Material).side = THREE.DoubleSide;
  });
  const boss = (r: number, at: THREE.Vector3, look: THREE.Vector3) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.2, 0.22, 40, 1, true), dark);
    b.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.17, 14, 48), brass);
    ring.position.z = 0.1;
    g.add(b, ring);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 8, 6), dark);
      bolt.position.set(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, 0.06);
      g.add(bolt);
    }
    g.position.copy(at);
    g.lookAt(look);
    g.traverse(o => {
      o.castShadow = !low;
    });
    helmet.add(g);
    return g;
  };
  const front = boss(0.44, new THREE.Vector3(0, 0.02, 0.96), new THREE.Vector3(0, 0.02, 5));
  boss(0.26, new THREE.Vector3(0.95, 0.05, 0.05), new THREE.Vector3(5, 0.05, 0.05));
  boss(0.26, new THREE.Vector3(-0.95, 0.05, 0.05), new THREE.Vector3(-5, 0.05, 0.05));
  boss(0.2, new THREE.Vector3(0, 0.95, 0.2), new THREE.Vector3(0, 5, 1.2));
  // the window: black glass with a light behind it that looks at the cursor
  const portMat = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { uOff: { value: new THREE.Vector2() }, uI: { value: 0 }, uT: uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec2 uOff; uniform float uI; uniform float uT; varying vec2 vUv;
      void main(){ vec2 q = vUv*2.0-1.0; float d = length(q-uOff);
        float g = exp(-d*d*5.0)*0.9 + exp(-d*d*70.0)*2.2;
        vec3 c = vec3(0.006,0.01,0.012) + vec3(1.0,0.66,0.2)*g*uI;
        float rim = smoothstep(0.75,1.0,length(q)); c *= 1.0-rim*0.7;
        gl_FragColor = vec4(c,1.0); }`,
  });
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.44, 48), portMat);
  port.position.z = 0.09;
  front.add(port);
  for (const x of [-0.2, 0, 0.2]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 8), brass);
    bar.position.set(x, 0, 0.16);
    front.add(bar);
  }
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 8), brass);
  hbar.rotation.z = Math.PI / 2;
  hbar.position.z = 0.16;
  front.add(hbar);
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  glowSprite.scale.setScalar(1.6);
  glowSprite.position.z = 0.3;
  front.add(glowSprite);
  const ember = new THREE.PointLight(0xffa832, 0, 5, 2);
  ember.position.set(0, 0, 0.7);
  front.add(ember);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12), dark);
  valve.position.set(0.62, 0.72, -0.2);
  valve.rotation.z = -0.8;
  helmet.add(valve);
  scene.add(helmet);

  /* pointer → world */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const aim = new THREE.Vector3(0, -0.6, 0);
  const aimTo = new THREE.Vector3(0, -0.6, 0);
  const cursor = new THREE.Vector3();
  let seen = -99;
  let flee = { at: new THREE.Vector3(), t: -99 };
  let flare = 0;
  let nextValve = 0;
  let now = 0;
  const rb = rand(99);

  const toWorld = (nx: number, ny: number, z: number, out: THREE.Vector3) => {
    ndc.set(nx, ny);
    ray.setFromCamera(ndc, camera);
    plane.constant = -z;
    return ray.ray.intersectPlane(plane, out) ?? out;
  };
  const spawnBubble = (at: THREE.Vector3, spread: number) => {
    if (bubbles.length >= NB) bubbles.shift();
    bubbles.push({
      p: new THREE.Vector3(at.x + (rb() - 0.5) * spread, at.y + (rb() - 0.5) * spread, at.z + (rb() - 0.5) * spread),
      vy: 0.7 + rb() * 0.9,
      r: 0.02 + rb() * 0.05,
      ph: rb() * 6,
      life: 1,
    });
  };

  /* layout: keep the helmet small, low, in the right corner */
  let w = 0;
  let h = 0;
  const layout = () => {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    const narrow = camera.aspect < 0.8;
    const s = narrow ? 0.22 : 0.46;
    const dist = 9 - 2.2;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const halfW = halfH * camera.aspect;
    const x = halfW - (narrow ? 0.3 : 0.85);
    helmet.scale.setScalar(s);
    helmet.position.set(x, SAND_Y + dune(x, 2.2) + 0.02, 2.2);
    helmet.rotation.set(-0.2, -0.75, 0.42);
  };

  const v3 = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const portWorld = new THREE.Vector3();
  const portScreen = new THREE.Vector3();

  return {
    move(nx, ny) {
      seen = now;
      toWorld(nx, ny, 0.6, cursor);
      aimTo.copy(toWorld(nx, ny, -1.5, v3));
      for (let i = 0; i < 2; i++) spawnBubble(cursor, 0.25);
    },
    click(nx, ny) {
      toWorld(nx, ny, 0.6, flee.at);
      flee = { at: flee.at, t: now };
      flare = 1;
      for (let i = 0; i < 26; i++) spawnBubble(flee.at, 0.7);
    },
    leave() {
      seen = -99;
    },
    frame(t, dt, p) {
      now = t;
      uTime.value = t;
      layout();
      const step = Math.min(0.05, dt || 0.016);

      // the camera sinks as the scene arrives
      const sink = 1 - Math.min(1, p / 0.3);
      camera.position.set(Math.sin(t * 0.13) * 0.25, 0.55 + sink * 2.8 + Math.sin(t * 0.4) * 0.05, 9);
      camera.lookAt(0, -0.15 + sink * 1.6, 0);

      // torch: the cursor aims it; without a cursor it sweeps on its own
      const near = t - seen < 4;
      if (!near) aimTo.set(Math.sin(t * 0.21) * 4.5, -1 + Math.sin(t * 0.37) * 0.5, -2);
      aim.lerp(aimTo, 1 - Math.exp(-step * (near ? 6 : 1.2)));
      torch.target.position.copy(aim);
      torch.target.updateMatrixWorld();
      const len = torch.position.distanceTo(aim) + 4;
      beam.position.copy(torch.position);
      beam.lookAt(aim);
      beam.scale.set(Math.tan(torch.angle) * len, Math.tan(torch.angle) * len, len);
      beamMat.uniforms.uA.value = 0.06 + (near ? 0.025 : 0);

      // rays sway
      for (const r of rays) r.rotation.z = -0.22 + Math.sin(t * 0.15 + r.userData.ph) * 0.05;

      // snow drifts
      const sa = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SN; i++) {
        let y = sa.getY(i) - step * 0.06;
        if (y < SAND_Y) y += 8;
        sa.setY(i, y);
        sa.setX(i, sa.getX(i) + Math.sin(t * 0.3 + i) * step * 0.03);
      }
      sa.needsUpdate = true;

      // fish
      const panic = t - flee.t < 2;
      for (let i = 0; i < NF; i++) {
        const f = fish[i];
        if (panic) {
          v3.copy(f.p).sub(flee.at);
          const d = v3.length() || 1;
          const k = (1 - (t - flee.t) / 2) * 7 + 0.6;
          v3.multiplyScalar(k / d);
          v3.y *= 0.6;
          f.v.lerp(v3, Math.min(1, step * 5));
        } else if (f.curious && near) {
          v3.copy(cursor).add(f.off).sub(f.p);
          const d = v3.length() || 1;
          v3.multiplyScalar(Math.min(2.2, d * 1.2) / d);
          f.v.lerp(v3, Math.min(1, step * 1.6));
        } else {
          const dir = f.v.x >= 0 ? 1 : -1;
          v3.set(dir * f.base, Math.sin(t * 0.5 + phase[i]) * 0.12, Math.cos(t * 0.3 + phase[i]) * 0.1);
          f.v.lerp(v3, Math.min(1, step * 0.8));
        }
        f.p.addScaledVector(f.v, step);
        if (f.p.x < -13) f.p.x = 13;
        if (f.p.x > 13) f.p.x = -13;
        if (f.p.y < SAND_Y + 0.4) f.v.y += step * 3;
        if (f.p.y > 4) f.v.y -= step * 3;
        if (f.p.z < -10) f.v.z += step * 2;
        if (f.p.z > 3.5) f.v.z -= step * 2;
        dummy.position.copy(f.p);
        v3.copy(f.p).add(f.v.lengthSq() > 1e-4 ? f.v : v3.set(1, 0, 0));
        dummy.lookAt(v3);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        school.setMatrixAt(i, dummy.matrix);
      }
      school.instanceMatrix.needsUpdate = true;

      // the big one, far away
      const cycle = (t % 48) / 48;
      shadowFish.visible = cycle < 0.55;
      shadowFish.position.set(-34 + cycle * 120, 3.2, -14);
      shadowFish.lookAt(shadowFish.position.x + 1, 3.2, -14);

      // helmet light
      layout();
      const on = Math.min(1, Math.max(0, (p - 0.2) / 0.2));
      flare = Math.max(0, flare - step * 1.4);
      const flick = 0.85 + Math.sin(t * 11) * 0.06 + Math.sin(t * 3.7) * 0.06 + (Math.sin(t * 0.9) > 0.97 ? -0.5 : 0);
      port.getWorldPosition(portWorld);
      portScreen.copy(portWorld).project(camera);
      const target = new THREE.Vector2();
      if (near) {
        const cs = cursor.clone().project(camera);
        target.set(cs.x - portScreen.x, (cs.y - portScreen.y) / camera.aspect);
        const d = target.length();
        target.multiplyScalar(d > 1e-4 ? Math.min(0.5, d * 1.4) / d : 0);
      } else target.set(Math.sin(t * 0.4) * 0.3, Math.cos(t * 0.6) * 0.15);
      const off = portMat.uniforms.uOff.value as THREE.Vector2;
      off.lerp(target, 1 - Math.exp(-step * 5));
      const I = on * flick * (1 + flare);
      portMat.uniforms.uI.value = I;
      ember.intensity = I * 4;
      glowSprite.material.opacity = I * 0.45;
      glowSprite.position.set(off.x * 0.3, off.y * 0.3, 0.3);

      // valve breathes a bubble now and then
      if (t > nextValve && on > 0.5) {
        valve.getWorldPosition(v3);
        spawnBubble(v3, 0.05);
        nextValve = t + 0.6 + rb() * 1.4;
      }

      // bubbles
      let n = 0;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.p.y += b.vy * step;
        b.p.x += Math.sin(t * 3 + b.ph) * 0.2 * step;
        b.life -= step * 0.12;
        if (b.p.y > 5 || b.life <= 0) bubbles.splice(i, 1);
      }
      for (const b of bubbles) {
        dummy.position.copy(b.p);
        dummy.scale.setScalar(b.r * (1 + Math.sin(t * 6 + b.ph) * 0.08));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bubbleMesh.setMatrixAt(n++, dummy.matrix);
      }
      bubbleMesh.count = n;
      bubbleMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach(x => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

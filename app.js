import * as THREE from './three.module.min.js';

/* ------------------------------------------------------------------
   لأخويا محمد — heart of light, his words, then the roses.
   Timeline: black + «محمد» → backdrop breathes in → heart gathers,
   beats, holds through the lines → heart collapses to a point of
   light → roses → closing line → محمد.
   ------------------------------------------------------------------ */

const LINES = [
  'ربنا يخليك ليا يخويا',
  'ربنا يخليك ليا دايماً',
  'يا نن عيوني',
  'ربنا يعلم إني بحبك قد إيه',
  'بحبك أكتر من نفسي',
  'ربنا أشوفك أحسن حد في الدنيا',
  'بحبك يا أجمل أخ في الدنيا ❤️'
];

const BEAT = 1150;        // ms of one heartbeat
const HOLD = BEAT * 4;    // a line lands on a beat and leaves on the fourth
const OPEN = 2600;        // black screen with «محمد» before the heart starts
const FIRST_LINE = BEAT * 3;   // first line lands on a beat after the heart starts
const CONVERGE = 2400;    // ms a single point takes to arrive

/* ---------------------------- text ---------------------------- */

const stage = document.getElementById('stage');
const els = LINES.map((txt, i) => {
  const p = document.createElement('p');
  p.className = 'line' + (i === LINES.length - 1 ? ' final' : '');
  p.textContent = txt;
  stage.appendChild(p);
  return p;
});

let cur = -1;
let timer = null;
let finished = false;

function showLine(i) {
  cur = i;
  els.forEach((el, j) => el.classList.toggle('on', j === i));
  clearTimeout(timer);

  if (i >= LINES.length - 1) {
    finished = true;
    document.body.classList.add('garden');
    calm();
    setTimeout(() => document.body.classList.add('spark-on'), 1500);
    setTimeout(() => document.body.classList.add('scene-out'), 1900);
    setTimeout(() => document.body.classList.add('signed'), 3400);
    return;
  }
  if (i === LINES.length - 2) {
    // the heart has had its moment: dissolve into the flowers, then the close
    timer = setTimeout(() => {
      document.body.classList.add('garden');
      calm();
      setTimeout(() => document.body.classList.add('spark-on'), 1500);
      setTimeout(() => document.body.classList.add('scene-out'), 1900);
      timer = setTimeout(() => showLine(i + 1), 3200);
    }, HOLD);
    return;
  }
  timer = setTimeout(() => showLine(i + 1), HOLD);
}

/* press and hold: the heart beats faster. a short tap moves the words on. */
let pressTimer = null;
let held = false;

function onDown() {
  held = false;
  pressTimer = setTimeout(() => {
    held = true;
    boostTarget = 2.3;
  }, 250);
}
function onUp() {
  clearTimeout(pressTimer);
  if (held) {
    held = false;
    boostTarget = 1;
  } else if (cur >= 0) {
    advance();
  }
}
function advance() {
  if (finished) {
    finished = false;
    document.body.classList.remove('garden', 'scene-out', 'spark-on', 'signed');
    shrink = 0;
    wake();
    showLine(0);
  } else {
    showLine(cur + 1);
  }
}
window.addEventListener('pointerdown', onDown, { passive: true });
window.addEventListener('pointerup', onUp, { passive: true });
window.addEventListener('pointercancel', onUp, { passive: true });

/* -------------------------- 3D heart -------------------------- */

const canvas = document.getElementById('scene');
const SMALL = Math.min(window.innerWidth, window.innerHeight) < 400;
const COUNT = SMALL ? 6200 : 8800;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

let renderer, scene, camera, root, spin, points, glow, motes, uniforms;
let calmAmount = 0;
let calmTarget = 0;
let shrink = 0;            // 0 = full heart, 1 = collapsed to a point
let boostTarget = 1;
let boost = 1;
let beatPhase = 0;

function curve(t) {
  return [
    16 * Math.pow(Math.sin(t), 3),
    13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
  ];
}

function heartPoints(n) {
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (let i = 0; i < 720; i++) {
    const [x, y] = curve((i / 720) * Math.PI * 2);
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const S = 1.85 / (maxY - minY);

  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  const start = new Float32Array(n * 3);

  const bottom = new THREE.Color('#c4123f');
  const middle = new THREE.Color('#ff2f63');
  const top = new THREE.Color('#ffa3c4');
  const spark = new THREE.Color('#ffd9a8');
  const tmp = new THREE.Color();

  for (let i = 0; i < n; i++) {
    const t = Math.random() * Math.PI * 2;
    const s = Math.pow(Math.random(), 0.42);
    const [hx, hy] = curve(t);

    const x = (hx * s - cx) * S;
    const y = (hy * s - cy) * S;
    const depth = Math.sqrt(Math.max(0, 1 - s * s));
    const z = (Math.random() < 0.5 ? -1 : 1) * Math.pow(depth, 0.85) * 0.26;

    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;

    const ny = Math.min(1, Math.max(0, (y / 0.925 + 1) / 2));
    if (ny < 0.5) tmp.copy(bottom).lerp(middle, ny / 0.5);
    else tmp.copy(middle).lerp(top, (ny - 0.5) / 0.5);

    const isSpark = Math.random() < 0.07;
    if (isSpark) tmp.copy(spark);

    const shade = 0.72 + 0.45 * s + 0.1 * Math.random();
    col[i * 3] = Math.min(1, tmp.r * shade);
    col[i * 3 + 1] = Math.min(1, tmp.g * shade);
    col[i * 3 + 2] = Math.min(1, tmp.b * shade);

    size[i] = isSpark ? 0.019 + Math.random() * 0.01 : 0.010 + Math.random() * 0.011;
    phase[i] = Math.random() * Math.PI * 2;

    const r = 2.4 + Math.random() * 3.4;
    const a = Math.random() * Math.PI * 2;
    const b = Math.acos(2 * Math.random() - 1);
    start[i * 3] = r * Math.sin(b) * Math.cos(a);
    start[i * 3 + 1] = r * Math.sin(b) * Math.sin(a) * 0.7;
    start[i * 3 + 2] = r * Math.cos(b) * 0.6;
  }
  return { pos, col, size, phase, start };
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,120,160,0.60)');
  grd.addColorStop(0.35, 'rgba(255,60,110,0.22)');
  grd.addColorStop(1, 'rgba(255,0,60,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function moteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,225,235,0.95)');
  grd.addColorStop(0.4, 'rgba(255,150,185,0.35)');
  grd.addColorStop(1, 'rgba(255,120,160,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

let heartStart, heartPos, heartTarget;

function build() {
  renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: true, powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(DPR);
  renderer.setClearAlpha(0);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  camera.position.set(0, 0, 4.2);

  root = new THREE.Group();
  spin = new THREE.Group();
  root.add(spin);
  scene.add(root);

  const heart = heartPoints(COUNT);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(heart.pos.slice(), 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(heart.col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(heart.size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(heart.phase, 1));

  uniforms = {
    uPx: { value: 1000 },
    uTime: { value: 0 },
    uBeat: { value: 0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uPx;
      uniform float uTime;
      uniform float uBeat;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.9 + aPhase) * 0.008;
        p.y += cos(uTime * 0.7 + aPhase * 1.3) * 0.008;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPx * (1.0 + uBeat * 0.16) / max(0.001, -mv.z);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5) discard;
        float a = pow(1.0 - r * 2.0, 2.2);
        gl_FragColor = vec4(vColor, a);
      }
    `
  });

  points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  spin.add(points);

  glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.85
  }));
  glow.position.set(0, 0, -0.7);
  glow.scale.set(3.6, 3.6, 1);
  root.add(glow);

  const M = 220;
  const mp = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    mp[i * 3] = (Math.random() - 0.5) * 5.2;
    mp[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
    mp[i * 3 + 2] = (Math.random() - 0.5) * 2.4 - 0.4;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  motes = new THREE.Points(mg, new THREE.PointsMaterial({
    map: moteTexture(),
    size: 0.055,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffd9e4
  }));
  motes.frustumCulled = false;
  scene.add(motes);

  heartStart = heart.start;
  heartPos = geo.getAttribute('position');
  heartTarget = heart.pos;
  resize();
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  const vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  const vw = vh * camera.aspect;
  const AR = 1.1;
  const heartH = Math.min(vh * 0.46, (vw * 0.86) / AR);
  const s = heartH / 1.85;
  root.scale.setScalar(s);
  root.position.y = vh * 0.22;

  if (uniforms) uniforms.uPx.value = (h * DPR) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  baseScale = s;
}
let baseScale = 1;

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

/* --------------------------- motion --------------------------- */

const easeOut = (x) => 1 - Math.pow(1 - x, 3);

let t0 = 0;
let arrived = false;
let pointerX = 0, pointerY = 0;

window.addEventListener('pointermove', (e) => {
  pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
  pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
}, { passive: true });

function calm() { calmTarget = 1; }
function wake() { calmTarget = 0; }

function frame(now, dt) {
  if (!t0) t0 = now;
  const ms = now - t0;

  boost += (boostTarget - boost) * 0.10;
  beatPhase += (dt / BEAT) * boost;
  const p = beatPhase % 1;
  const beat = Math.exp(-Math.pow((p - 0.06) / 0.055, 2))
             + 0.62 * Math.exp(-Math.pow((p - 0.26) / 0.075, 2));

  uniforms.uTime.value = ms / 1000;
  uniforms.uBeat.value = beat;

  if (!arrived) {
    const arr = heartPos.array;
    let allIn = true;
    for (let i = 0; i < COUNT; i++) {
      const delay = ((i * 2654435761) % 900) / 1000;
      const k = easeOut(Math.min(1, Math.max(0, (ms / 1000 - delay) / (CONVERGE / 1000))));
      if (k < 1) allIn = false;
      arr[i * 3] = heartStart[i * 3] + (heartTarget[i * 3] - heartStart[i * 3]) * k;
      arr[i * 3 + 1] = heartStart[i * 3 + 1] + (heartTarget[i * 3 + 1] - heartStart[i * 3 + 1]) * k;
      arr[i * 3 + 2] = heartStart[i * 3 + 2] + (heartTarget[i * 3 + 2] - heartStart[i * 3 + 2]) * k;
    }
    heartPos.needsUpdate = true;
    if (allIn) {
      arrived = true;
      setTimeout(() => showLine(0), Math.max(0, FIRST_LINE - (performance.now() - t0)));
    }
  }

  calmAmount += (calmTarget - calmAmount) * 0.02;
  shrink += ((calmTarget ? 1 : 0) - shrink) * 0.035;

  const amp = 0.058 * (1 - 0.45 * calmAmount) * (1 + 0.25 * (boost - 1));
  const collapse = 1 - 0.965 * shrink;          // the heart gathers into a point
  const drift = (1 - 0.7 * calmAmount) * (1 - shrink);

  spin.rotation.y = Math.sin(ms / 2600) * 0.16 * drift + pointerX * 0.12 * drift;
  spin.rotation.x = Math.sin(ms / 3300) * 0.06 * drift + pointerY * 0.07 * drift;
  spin.scale.setScalar((1 + amp * beat) * collapse);

  glow.scale.setScalar(3.6 * (1 + 0.05 * beat) * (1 - 0.55 * shrink));
  glow.material.opacity = 0.68 + 0.16 * beat + 0.1 * calmAmount + 0.3 * shrink;

  const mp = motes.geometry.getAttribute('position');
  const arr = mp.array;
  for (let i = 0; i < arr.length; i += 3) {
    arr[i + 1] += 0.0016 + 0.0009 * Math.sin(ms / 1800 + i);
    arr[i] += Math.sin(ms / 3000 + i) * 0.0004;
    if (arr[i + 1] > 2.3) arr[i + 1] = -2.3;
  }
  mp.needsUpdate = true;
  motes.rotation.z = Math.sin(ms / 9000) * 0.05;
  motes.material.opacity = 0.5 * (1 - shrink);

  renderer.render(scene, camera);
}

let last = 0;
function loop(now) {
  const dt = last ? Math.min(60, now - last) : 16;
  last = now;
  frame(now, dt);
  requestAnimationFrame(loop);
}

/* --------------------------- start --------------------------- */

function start() {
  try {
    build();
    document.body.classList.add('ready');
    requestAnimationFrame(loop);

    // black screen with «محمد» first, then the world breathes in
    setTimeout(() => {
      document.body.classList.remove('opening');
      document.body.classList.add('world');
    }, OPEN - 500);
    setTimeout(() => { t0 = 0; }, OPEN);
  } catch (err) {
    document.body.classList.add('nogl');
    document.body.classList.remove('opening');
    document.body.classList.add('ready', 'world');
    setTimeout(() => showLine(0), 900);
  }
}

if (document.fonts && document.fonts.ready) {
  Promise.race([
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 1800))
  ]).then(start);
} else {
  start();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { t0 = 0; last = 0; }
});

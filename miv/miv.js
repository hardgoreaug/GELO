// GELO · MIV — fase 1
// Um só objeto 3D (a geometria vem da página do logo interativo, na raiz do repositório),
// usado na capa, no playground, nas miniaturas e nas exportações.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

// Quando os vídeos de lava chegarem: coloque o arquivo em miv/video/ e troque null por 'video/lava.mp4'.
const LAVA_VIDEO = null;

// ---------- geometria do logo ----------
const SHAPES = [[[699.7,-167.5],[747.1,-120.7],[794.5,-74.0],[794.5,0.5],[794.6,75.0],[747.8,121.2],[701.0,167.5],[497.6,167.5],[450.1,120.4],[402.5,73.3],[402.5,-75.0],[449.6,-121.3],[496.7,-167.5]],[[-543.0,-166.5],[-503.0,-126.5],[-501.8,-126.5],[-468.3,-162.5],[-411.5,-162.5],[-411.5,36.5],[-608.5,36.5],[-608.5,-46.8],[-564.0,-46.0],[-519.5,-45.3],[-519.5,-69.5],[-651.0,-69.3],[-680.5,-37.7],[-680.5,0.1],[-680.4,38.0],[-652.0,67.6],[-580.8,67.5],[-509.6,67.5],[-486.1,46.5],[-485.0,46.5],[-409.3,122.2],[-428.0,140.2],[-441.5,152.8],[-454.9,165.5],[-704.0,165.5],[-794.5,75.0],[-794.5,-75.0],[-703.0,-166.5]],[[-28.5,-162.5],[-28.5,-73.5],[-201.5,-73.5],[-201.5,-47.5],[-50.5,-47.5],[-50.5,49.5],[-201.5,49.5],[-201.5,73.5],[-30.5,73.5],[-30.5,162.5],[-315.5,162.5],[-315.5,-162.5]],[[346.5,-162.5],[346.5,-43.5],[184.5,-43.5],[184.5,162.5],[59.5,162.5],[59.5,-162.5]],[[553.0,-50.5],[532.5,-30.0],[532.5,30.0],[553.0,50.5],[643.7,50.5],[665.5,30.2],[665.5,-31.3],[644.7,-50.5]]];
const DEPTH = 290;
const toShape = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
const [oOuter, G, E, L, oInner] = SHAPES;
const O = toShape(oOuter);
O.holes.push(new THREE.Path(oInner.map(([x, y]) => new THREE.Vector2(x, y))));
const GEO = new THREE.ExtrudeGeometry([toShape(G), toShape(E), toShape(L), O], { depth: DEPTH, bevelEnabled: false, curveSegments: 1 });
GEO.translate(0, 0, -DEPTH / 2);
GEO.computeVertexNormals();
const LINE_GEO = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(GEO, 25));

// ---------- poses oficiais ----------
const POSES = {
  oficial:    new THREE.Euler(0.32, -0.42, 0.06),
  frontal:    new THREE.Euler(0, 0, 0),
  ascendente: new THREE.Euler(0.40, -0.34, 0.20),
  tres4:      new THREE.Euler(0.16, -0.80, 0.02),
};
const poseQ = name => new THREE.Quaternion().setFromEuler(POSES[name]);

// ---------- fundos ----------
const BGS = {
  branco:   { name: 'branco',         fill: '#FFFFFF', dark: false },
  nevoa:    { name: 'névoa',          fill: '#EEEEEE', dark: false },
  alpha:    { name: 'alpha',          fill: 'alpha',   dark: false },
  preto:    { name: 'preto',          fill: '#000000', dark: true  },
  azul:     { name: 'azul gelo',      fill: '#1801AB', dark: true  },
  vermelho: { name: 'vermelho brasa', fill: '#E2231A', dark: true  },
  lava:     { name: 'lava',           fill: 'lava',    dark: true  },
};
const VERSIONS = ['preto', 'branco', 'contorno', 'vazado'];

// ---------- objeto ----------
function makeLogo() {
  const group = new THREE.Group();
  const mats = {
    preto: [new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .55 }), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: .6 })],
    branco: [new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0xffffff, emissiveIntensity: .5 }), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, emissive: 0xffffff, emissiveIntensity: .12 })],
    contorno: [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })),
    tinta: [new THREE.MeshStandardMaterial({ color: 0xE2231A, roughness: .5, emissive: 0xE2231A, emissiveIntensity: .25 }), new THREE.MeshStandardMaterial({ color: 0xE2231A, roughness: .6 })],
  };
  const mesh = new THREE.Mesh(GEO, mats.preto);
  const lineMat = new LineMaterial({ color: 0x000000, linewidth: 2.4 });
  const lines = new LineSegments2(LINE_GEO, lineMat);
  group.add(mesh, lines);
  let version = 'preto';
  function set(v, dark) {
    version = v;
    mesh.visible = v !== 'vazado';
    if (mesh.visible) mesh.material = mats[v];
    lines.visible = v === 'contorno' || v === 'vazado';
    lineMat.color.set(v === 'vazado' && dark ? 0xffffff : 0x000000);
  }
  return { group, mesh, lines, lineMat, set, get version() { return version; } };
}

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-1, 1.4, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(2, -0.5, -1); scene.add(rim);
}

function frame(camera, w, h, fill, lift = 0, logo) {
  camera.aspect = w / h;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const distW = (1800 / fill) / (2 * Math.tan(vFov / 2) * camera.aspect);
  const distH = (520 / 0.42) / (2 * Math.tan(vFov / 2));
  camera.position.set(0, 0, Math.max(distW, distH));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  if (logo) logo.group.position.y = lift;
}

// ---------- vista interativa ----------
function makeView(canvas, opt) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 10, 20000);
  addLights(scene);
  const logo = makeLogo();
  scene.add(logo.group);

  const v = {
    canvas, renderer, scene, camera, logo, visible: true,
    pose: 'oficial', target: poseQ('oficial'),
    dragging: false, returning: true, returnSpeed: 2.2, vel: new THREE.Vector2(), releasedAt: 0, lastT: 0,
    w: 1, h: 1, sway: !!opt.sway, onDrag: opt.onDrag || (() => {}),
  };
  logo.group.quaternion.setFromEuler(new THREE.Euler(0.1, -Math.PI * 1.15, 0)); // entra girando

  v.setVersion = (ver, dark) => {
    logo.set(ver, dark);
    renderer.toneMapping = (ver === 'contorno' || ver === 'vazado') ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    [logo.mesh.material].flat().forEach(m => m.needsUpdate = true);
  };
  v.setPose = (name, fast) => { v.pose = name; v.target = poseQ(name); v.returning = true; v.returnSpeed = fast ? 6 : 3; v.vel.set(0, 0); };
  v.resize = () => {
    const r = canvas.getBoundingClientRect();
    v.w = Math.max(1, r.width); v.h = Math.max(1, r.height);
    renderer.setSize(v.w, v.h, false);
    const mobile = v.w < 700;
    frame(camera, v.w, v.h, mobile ? opt.fillM : opt.fill, mobile ? (opt.liftM || 0) : (opt.lift || 0), logo);
    logo.lineMat.resolution.set(v.w, v.h);
  };

  // arrastar para girar, com inércia
  const SPEED = 0.0085, AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
  const qx = new THREE.Quaternion(), qy = new THREE.Quaternion();
  const spin = (dx, dy) => { qy.setFromAxisAngle(AY, dx * SPEED); qx.setFromAxisAngle(AX, dy * SPEED); logo.group.quaternion.premultiply(qy).premultiply(qx).normalize(); };
  let last = null, lastTap = 0;
  canvas.addEventListener('pointerdown', e => {
    v.dragging = true; v.returning = false; v.vel.set(0, 0);
    last = { x: e.clientX, y: e.clientY }; v.lastT = performance.now();
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); v.onDrag();
  });
  canvas.addEventListener('pointermove', e => {
    if (!v.dragging) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y, now = performance.now();
    spin(dx, dy); v.vel.set(dx, dy).multiplyScalar(16 / Math.max(1, now - v.lastT));
    last = { x: e.clientX, y: e.clientY }; v.lastT = now;
  });
  const end = () => {
    if (!v.dragging) return;
    v.dragging = false; v.releasedAt = performance.now(); canvas.classList.remove('grab');
    if (v.releasedAt - v.lastT > 80) v.vel.set(0, 0);
    const t = performance.now();
    if (t - lastTap < 300) v.setPose(opt.homePose ? opt.homePose() : v.pose, true);
    lastTap = t;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { v.dragging = false; canvas.classList.remove('grab'); });

  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), sw = new THREE.Quaternion(), swE = new THREE.Euler(), tq = new THREE.Quaternion();
  const legible = () => { _f.set(0, 0, 1).applyQuaternion(logo.group.quaternion); _u.set(0, 1, 0).applyQuaternion(logo.group.quaternion); return _f.z > 0.45 && _u.y > 0.6; };
  v.atPose = () => logo.group.quaternion.angleTo(v.target) < (v.sway ? 0.2 : 0.06);

  v.tick = (dt, now) => {
    if (!v.dragging) {
      if (v.vel.lengthSq() > 0.0004 && !v.returning) { spin(v.vel.x, v.vel.y); v.vel.multiplyScalar(Math.pow(0.93, dt * 60)); }
      if (!v.returning && v.vel.lengthSq() < 4 && now - v.releasedAt > 250 && !legible()) v.setPose(v.pose);
      if (v.sway && !v.returning && v.vel.lengthSq() < 0.01 && now - v.releasedAt > 1500) {
        const s = now / 1000;
        sw.setFromEuler(swE.set(Math.sin(s * .5) * .05, Math.sin(s * .33) * .14, 0));
        tq.copy(v.target).multiply(sw);
        logo.group.quaternion.slerp(tq, Math.min(1, dt * 1.2));
      }
      if (v.returning) {
        logo.group.quaternion.slerp(v.target, Math.min(1, dt * v.returnSpeed));
        if (logo.group.quaternion.angleTo(v.target) < 0.002) v.returning = false;
      }
    }
    renderer.render(scene, camera);
  };

  // pontos na tela (px do canvas)
  const pv = new THREE.Vector3();
  v.project = (x, y, z) => {
    logo.group.updateMatrixWorld();
    pv.set(x, y, z).applyMatrix4(logo.group.matrixWorld).project(camera);
    return { x: (pv.x + 1) / 2 * v.w, y: (1 - pv.y) / 2 * v.h };
  };
  new IntersectionObserver(([en]) => { v.visible = en.isIntersecting; }).observe(canvas);
  addEventListener('resize', v.resize);
  v.resize();
  return v;
}

// ---------- braço que segura o logo ----------
// palm: ponto da palma na imagem (fração), anchor: ponto do objeto onde a palma encosta.
const ARM_IMG = {
  'braco-branco-a': { palm: [0.80, 0.44], scale: 0.95 },
  'braco-cinza-1':  { palm: [0.80, 0.42], scale: 0.95 },
};
function makeArm(img, view) {
  const a = { on: true, want: false, p: 0, key: 'braco-cinza-1' };
  a.use = key => { if (a.key === key) return; a.key = key; img.src = `img/${key}.webp`; };
  a.tick = dt => {
    const show = a.on && a.want && view.atPose() && !view.dragging;
    a.p += ((show ? 1 : 0) - a.p) * Math.min(1, dt * (show ? 2.4 : 6));
    if (a.p < 0.005) { img.style.opacity = 0; return; }
    const cfg = ARM_IMG[a.key];
    const left = view.project(-794, -167.5, 145), right = view.project(794, -167.5, 145);
    const anchor = view.project(610, -190, 160);
    const lw = Math.hypot(right.x - left.x, right.y - left.y);
    const ang = Math.atan2(right.y - left.y, right.x - left.x);
    const w = lw * cfg.scale, ratio = img.naturalHeight / img.naturalWidth || 0.46, h = w * ratio;
    const ox = cfg.palm[0] * w, oy = cfg.palm[1] * h;
    const e = 1 - Math.pow(1 - a.p, 3);
    const dx = (1 - e) * w * 0.55, dy = (1 - e) * h * 0.9;
    img.style.width = w + 'px';
    img.style.transformOrigin = `${ox}px ${oy}px`;
    img.style.transform = `translate(${anchor.x - ox + dx}px, ${anchor.y - oy + dy}px) rotate(${ang}rad)`;
    img.style.opacity = Math.min(1, a.p * 1.4);
  };
  return a;
}

// ---------- lava (gerada por código) ----------
function makeLava(canvas, { fade = 0, scale = 2.2 } = {}) {
  if (LAVA_VIDEO) {
    const vid = Object.assign(document.createElement('video'), { src: LAVA_VIDEO, muted: true, loop: true, autoplay: true, playsInline: true });
    vid.className = canvas.className; vid.style.objectFit = 'cover';
    canvas.replaceWith(vid); vid.play().catch(() => {});
    return { tick() {}, visible: false, el: vid, frame: () => null };
  }
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
  r.setPixelRatio(0.5);
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 7 }, uRes: { value: new THREE.Vector2(1, 1) }, uFade: { value: fade }, uScale: { value: scale } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      precision highp float; varying vec2 vUv; uniform float uTime, uFade, uScale; uniform vec2 uRes;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=p*2.02+vec2(1.7,9.2); a*=.5; } return v; }
      void main(){
        vec2 p = vec2(vUv.x*uRes.x/uRes.y, vUv.y)*uScale;
        float t = uTime*.05;
        vec2 q = vec2(fbm(p+vec2(0.,t)), fbm(p+vec2(5.2,1.3)-t));
        vec2 r = vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*1.6), fbm(p+3.*q+vec2(8.3,2.8)-t*1.2));
        float f = fbm(p+2.6*r);
        float ridge = 1.-abs(fbm(p*1.7+r*1.3+vec2(t,-t))*2.-1.);
        float heat = f*.55 + pow(ridge,3.)*.75;
        heat *= .85 + .15*sin(uTime*.8 + f*9.);
        vec3 crust = mix(vec3(.05,.015,.012), vec3(.20,.06,.04), smoothstep(.2,.7,f));
        vec3 hot = mix(vec3(.886,.137,.102), vec3(1.,.47,.07), smoothstep(.55,.8,heat));
        hot = mix(hot, vec3(1.,.83,.42), smoothstep(.82,.98,heat));
        vec3 col = mix(crust, hot, smoothstep(.42,.62,heat));
        col = mix(col, vec3(.886,.137,.102), smoothstep(1.-uFade, 1., vUv.y)*step(.001,uFade));
        gl_FragColor = vec4(col,1.);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const L = { visible: false, el: canvas };
  L.resize = () => { const b = canvas.getBoundingClientRect(); r.setSize(Math.max(1, b.width), Math.max(1, b.height), false); mat.uniforms.uRes.value.set(Math.max(1, b.width), Math.max(1, b.height)); };
  L.tick = dt => { mat.uniforms.uTime.value += dt; r.render(scene, cam); };
  L.frame = () => { L.resize(); r.render(scene, cam); return canvas.toDataURL('image/jpeg', .85); };
  new IntersectionObserver(([en]) => { L.visible = en.isIntersecting && !canvas.hidden; }).observe(canvas);
  addEventListener('resize', L.resize);
  L.resize();
  return L;
}

// ---------- miniaturas e exportação (renderizador fora da tela) ----------
const snapR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
snapR.setPixelRatio(1); snapR.setClearColor(0, 0); snapR.outputColorSpace = THREE.SRGBColorSpace;
const snapScene = new THREE.Scene(), snapCam = new THREE.PerspectiveCamera(28, 1, 10, 20000);
addLights(snapScene);
const snapLogo = makeLogo(); snapScene.add(snapLogo.group);

function renderLogo({ version, dark, quat, w, h, fill = .72, lineScale = 1 }) {
  snapR.setSize(w, h, false);
  frame(snapCam, w, h, fill, 0, snapLogo);
  snapLogo.set(version, dark);
  snapLogo.group.quaternion.copy(quat);
  snapLogo.lineMat.resolution.set(w, h);
  snapLogo.lineMat.linewidth = 2.4 * lineScale;
  snapR.toneMapping = (version === 'contorno' || version === 'vazado') ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  [snapLogo.mesh.material].flat().forEach(m => m.needsUpdate = true);
  snapR.render(snapScene, snapCam);
  return snapR.domElement;
}
function paintBg(ctx, bg, w, h, lavaImg) {
  if (bg === 'alpha') {
    const m = w / 64; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#D3D3D3';
    for (let y = 0, j = 0; y < h; y += m, j++) for (let x = (j % 2) * m; x < w; x += 2 * m) ctx.fillRect(x, y, Math.ceil(m), Math.ceil(m));
  } else if (bg === 'lava') {
    if (lavaImg) { const s = Math.max(w / lavaImg.width, h / lavaImg.height); ctx.drawImage(lavaImg, (w - lavaImg.width * s) / 2, (h - lavaImg.height * s) / 2, lavaImg.width * s, lavaImg.height * s); }
    else { ctx.fillStyle = '#1a0703'; ctx.fillRect(0, 0, w, h); }
  } else if (bg) { ctx.fillStyle = BGS[bg] ? BGS[bg].fill : bg; ctx.fillRect(0, 0, w, h); }
}
function compose({ bg, w, h, lavaImg, layers }) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d');
  paintBg(ctx, bg, w, h, lavaImg);
  layers.forEach(fn => fn(ctx, w, h));
  return c;
}
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

// ---------- página ----------
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1600); };
const copy = txt => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(`copiado · ${txt}`), () => toast(txt));

// capa
const hero = makeView($('#hero'), { fill: .56, fillM: .86, lift: 40, liftM: 60, sway: true });
hero.setVersion('branco', true);
const heroArm = makeArm($('#hero-arm'), hero); heroArm.use('braco-branco-a');
setTimeout(() => { heroArm.want = true; }, 1100);

// playground
const stage = $('#stage');
const play = makeView($('#play'), { fill: .6, fillM: .84, lift: 20, liftM: 30, onDrag: () => { setChip('#ang-chips', 'livre'); $('#stage-hint').classList.add('gone'); }, homePose: () => state.pose });
const playArm = makeArm($('#play-arm'), play);
const stageLava = makeLava($('#stage-lava'));
const state = { version: 'preto', bg: 'nevoa', pose: 'oficial' };
function setChip(sel, val) { $$(sel + ' button').forEach(b => b.classList.toggle('on', Object.values(b.dataset)[0] === val)); }

function warnFor(v, bg) {
  const d = BGS[bg].dark;
  if (v === 'preto' && d) return 'baixo contraste · sobre fundo escuro ou cor, use branco ou contorno vazado';
  if (v === 'branco' && !d) return 'baixo contraste · sobre fundo claro, use preto ou contorno';
  if (v === 'contorno' && bg === 'lava') return 'sobre lava, use branco ou contorno vazado';
  return '';
}
function applyPlay() {
  const { version, bg } = state;
  stage.dataset.bg = bg;
  play.setVersion(version, BGS[bg].dark);
  $('#stage-lava').hidden = bg !== 'lava';
  stageLava.visible = bg === 'lava';
  playArm.use(BGS[bg].dark ? 'braco-branco-a' : 'braco-cinza-1');
  $('#stage-tag').textContent = `${String(VERSIONS.indexOf(version) + 1).padStart(2, '0')} · ${version === 'vazado' ? 'contorno vazado' : version} · ${BGS[bg].name}`;
  const w = warnFor(version, bg); $('#warn').hidden = !w; $('#warn').textContent = w;
  const mod = 2 * stage.getBoundingClientRect().width / 64; stage.style.setProperty('--mod', mod + 'px');
}
$('#ver-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.version = b.dataset.v; setChip('#ver-chips', state.version); applyPlay(); });
$('#bg-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.bg = b.dataset.bg; setChip('#bg-chips', state.bg); applyPlay(); });
$('#ang-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; state.pose = b.dataset.a; setChip('#ang-chips', state.pose); play.setPose(state.pose); });
$('#arm-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; playArm.on = b.dataset.arm === 'on'; setChip('#arm-chips', b.dataset.arm); });
addEventListener('resize', applyPlay);
applyPlay();
// o braço entra quando o playground aparece na tela
new IntersectionObserver(([en]) => { if (en.isIntersecting) setTimeout(() => { playArm.want = true; }, 700); }, { threshold: .55 }).observe(stage);

async function exportPNG(withBg) {
  const r = stage.getBoundingClientRect(), W = 2400, H = Math.round(W * r.height / r.width);
  const gl = renderLogo({ version: state.version, dark: BGS[state.bg].dark, quat: play.logo.group.quaternion, w: W, h: H, fill: r.width < 700 ? .84 : .6, lineScale: W / r.width });
  let lavaImg = null;
  if (withBg && state.bg === 'lava') lavaImg = await loadImg(stageLava.frame());
  const c = compose({ bg: withBg ? state.bg : null, w: W, h: H, lavaImg, layers: [ctx => ctx.drawImage(gl, 0, 0)] });
  const a = document.createElement('a');
  a.download = `gelo-${state.version}-${withBg ? state.bg : 'transparente'}.png`;
  a.href = c.toDataURL('image/png'); a.click();
  toast('PNG exportado');
}
$('#exp-alpha').addEventListener('click', () => exportPNG(false));
$('#exp-bg').addEventListener('click', () => exportPNG(true));

// calor
const calorLava = makeLava($('#calor-lava'), { fade: .35, scale: 2.6 });

// miniaturas
const OF = poseQ('oficial');
const shot = (version, bg, extra = {}) => renderLogo({ version, dark: BGS[bg] ? BGS[bg].dark : true, quat: OF, w: 800, h: 600, ...extra }).toDataURL('image/png');
async function thumbs() {
  const lavaImg = await loadImg(calorLava.frame ? calorLava.frame() : '');
  for (const f of $$('#ver-cards figure')) {
    const [v, bg] = f.dataset.thumb.split('|');
    const logoImg = await loadImg(shot(v, bg));
    f.querySelector('.th').style.backgroundImage = `url(${compose({ bg, w: 800, h: 600, lavaImg, layers: [ctx => ctx.drawImage(logoImg, 0, 0)] }).toDataURL('image/jpeg', .9)})`;
  }
  $('#uv-logo').src = renderLogo({ version: 'branco', dark: true, quat: OF, w: 900, h: 500, fill: .9 }).toDataURL('image/png');

  const branco = await loadImg(shot('branco', 'azul')), preto = await loadImg(shot('preto', 'nevoa'));
  const tinted = await loadImg(tintShot());
  const arms = await Promise.all([1, 3, 4, 6].map(i => loadImg(`img/braco-cinza-${i}.webp`)));
  const D = {
    mix: compose({ bg: '#1801AB', w: 800, h: 600, layers: [ctx => { ctx.fillStyle = '#E2231A'; ctx.fillRect(400, 0, 400, 600); }, ctx => ctx.drawImage(branco, 0, 0)] }),
    'lava-azul': compose({ bg: '#1801AB', w: 800, h: 600, layers: [ctx => { if (lavaImg) ctx.drawImage(lavaImg, 0, 0, lavaImg.width, lavaImg.height * .4, 0, 420, 800, 180); }, ctx => ctx.drawImage(branco, 0, -40)] }),
    esticar: compose({ bg: 'nevoa', w: 800, h: 600, layers: [ctx => ctx.drawImage(preto, -180, 90, 1160, 420)] }),
    'cor-objeto': compose({ bg: 'nevoa', w: 800, h: 600, layers: [ctx => ctx.drawImage(tinted, 0, 0)] }),
    bracos: compose({ bg: 'nevoa', w: 800, h: 600, layers: [ctx => {
      const spots = [[20, 20, .32, -.3], [470, 30, .3, .4], [60, 360, .3, .2], [500, 360, .32, -.5], [280, 200, .2, 1]];
      spots.forEach(([x, y, s, rot], i) => { const im = arms[i % arms.length]; if (!im) return; ctx.save(); ctx.translate(x + im.width * s / 2, y + im.height * s / 2); ctx.rotate(rot); ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); ctx.restore(); });
    }, ctx => ctx.drawImage(preto, 200, 150, 400, 300)] }),
  };
  for (const [k, c] of Object.entries(D)) $(`#donts [data-dont="${k}"] .th`).style.backgroundImage = `url(${c.toDataURL('image/jpeg', .9)})`;
}
const TINT = new THREE.MeshStandardMaterial({ color: 0xE2231A, roughness: .5, emissive: 0xE2231A, emissiveIntensity: .25 });
function tintShot() {
  snapLogo.mesh.visible = true; snapLogo.lines.visible = false;
  snapLogo.mesh.material = TINT; // a próxima renderLogo volta ao material da versão
  snapR.toneMapping = THREE.ACESFilmicToneMapping;
  snapR.setSize(800, 600, false); frame(snapCam, 800, 600, .72, 0, snapLogo); snapLogo.group.quaternion.copy(OF);
  snapR.render(snapScene, snapCam);
  return snapR.domElement.toDataURL('image/png');
}

// área de proteção: vista frontal desenhada da mesma geometria
{
  const d = SHAPES.map(pts => 'M' + pts.map(([x, y]) => `${x},${-y}`).join('L') + 'Z').join('');
  const X = 167.5, x0 = -794.5, x1 = 794.6, y0 = -167.5, y1 = 167.5;
  const box = (x, y, w, h, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
  const lab = (x, y) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">x</text>`;
  $('#prot-svg').innerHTML = `
    <style>.z{fill:none;stroke:#9A9A9A;stroke-width:3;stroke-dasharray:14 10}.m{fill:#EEEEEE}.q{fill:none;stroke:#E2231A;stroke-width:3}
      text{font:400 52px 'Geist Mono',monospace;fill:#E2231A}</style>
    ${box(x0 - X, y0 - X, x1 - x0 + 2 * X, y1 - y0 + 2 * X, 'm')}
    ${box(x0 - X, y0 - X, x1 - x0 + 2 * X, y1 - y0 + 2 * X, 'z')}
    ${box(x0, y0, x1 - x0, y1 - y0, 'z')}
    <path d="${d}" fill="#000" fill-rule="evenodd"/>
    ${box(x0 - X, -X / 2, X, X, 'q')}${lab(x0 - X / 2, 0)}
    ${box(x1, -X / 2, X, X, 'q')}${lab(x1 + X / 2, 0)}
    ${box(-X / 2, y0 - X, X, X, 'q')}${lab(0, y0 - X / 2)}
    ${box(-X / 2, y1, X, X, 'q')}${lab(0, y1 + X / 2)}`;
  $('#prot-svg').setAttribute('viewBox', `${x0 - X - 60} ${y0 - X - 60} ${x1 - x0 + 2 * X + 120} ${y1 - y0 + 2 * X + 120}`);
}

// cores
const NEUTRAS = [['Preto', '#000000'], ['Grafite', '#2B2B2B'], ['Cinza 70', '#5C5C5C'], ['Cinza 40', '#9A9A9A'], ['Cinza Alpha', '#D3D3D3'], ['Névoa', '#EEEEEE'], ['Branco', '#FFFFFF']];
$('#neutras').innerHTML = NEUTRAS.map(([n, h]) => {
  const dark = parseInt(h.slice(1, 3), 16) < 140;
  return `<button style="background:${h};color:${dark ? '#fff' : '#000'}" data-copy="${h}"><span>${n}</span><span>${h}</span></button>`;
}).join('');
document.addEventListener('click', e => { const el = e.target.closest('[data-copy]'); if (el) { e.stopPropagation(); copy(el.dataset.copy); } });
$('#uv-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#uv-demo').dataset.c = b.dataset.c; setChip('#uv-chips', b.dataset.c); });

// alpha
function setAlpha(w, h) {
  const prev = $('#alpha-prev'), m = w / 64;
  prev.style.aspectRatio = `${w} / ${h}`;
  const pw = prev.getBoundingClientRect().width || 400;
  if (h / w > 1.2) { prev.style.width = Math.min(100, 70 * w / h * (innerHeight / pw)) + '%'; } else prev.style.width = '100%';
  requestAnimationFrame(() => { const pw2 = prev.getBoundingClientRect().width; prev.style.backgroundSize = `${2 * pw2 / 64}px ${2 * pw2 / 64}px`; });
  const mm = w === 2480 ? ` · ${(210 / 64).toFixed(2).replace('.', ',')} mm no A4` : '';
  $('#alpha-read').innerHTML = `peça <b>${w} × ${h} px</b><br>módulo <b>${w} ÷ 64 = ${(+m.toFixed(2)).toString().replace('.', ',')} px</b>${mm}`;
}
$('#alpha-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setChip('#alpha-chips', b.dataset.w + 'x'); $$('#alpha-chips button').forEach(x => x.classList.toggle('on', x === b)); setAlpha(+b.dataset.w, +b.dataset.h); });
$('#alpha-prev').addEventListener('click', () => { const c = $('#alpha-color'); c.style.background = c.style.background.includes('226') ? 'var(--azul)' : 'var(--vermelho)'; });
$('#alpha-css').addEventListener('click', () => copy('background-color:#FFFFFF; background-image:conic-gradient(#D3D3D3 25%, #FFFFFF 0 50%, #D3D3D3 0 75%, #FFFFFF 0); background-size:calc(2 * LARGURA / 64) calc(2 * LARGURA / 64);'));
setAlpha(1920, 1080);

// tipografia
const tt = $('#t-txt');
const syncT = () => {
  tt.style.fontFamily = $('#t-fam').value === 'mono' ? 'var(--mono)' : 'var(--sans)';
  tt.style.fontWeight = $('#t-w').value; $('#t-wo').textContent = $('#t-w').value;
  tt.style.fontSize = $('#t-s').value + 'px'; $('#t-so').textContent = $('#t-s').value;
};
['#t-fam', '#t-w', '#t-s'].forEach(s => $(s).addEventListener('input', syncT)); syncT();

// braços: toque mexe a pose
$('#poses').addEventListener('click', e => { const f = e.target.closest('figure'); if (!f) return; f.classList.add('wig'); setTimeout(() => f.classList.remove('wig'), 900); });

// barra: cor sobre capítulos de cor + capítulo atual
const bar = $('.bar'), navA = $$('.bar-nav a');
function onScroll() {
  const y = 24;
  const overColor = ['#capa', '#calor'].some(s => { const r = $(s).getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  bar.classList.toggle('on-color', overColor);
  let cur = null;
  navA.forEach(a => { const r = $(a.getAttribute('href')).getBoundingClientRect(); if (r.top <= innerHeight * .4) cur = a; });
  navA.forEach(a => a.classList.toggle('cur', a === cur));
  heroArm.want = $('#capa').getBoundingClientRect().bottom > innerHeight * .65 && performance.now() > 1100;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- loop ----------
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05), now = performance.now();
  if (hero.visible) { hero.tick(dt, now); heroArm.tick(dt); }
  if (play.visible) { play.tick(dt, now); playArm.tick(dt); }
  if (stageLava.visible && state.bg === 'lava') stageLava.tick(dt);
  if (calorLava.visible) calorLava.tick(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.fonts.ready.then(thumbs);

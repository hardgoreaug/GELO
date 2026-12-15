// GELO · MIV · fase 1
// Um só objeto 3D (a geometria vem da página do logo interativo, na raiz do repositório),
// usado na capa, no playground, nas miniaturas e nas exportações.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';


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
const VERSIONS = ['preto', 'branco', 'contorno', 'vazado', 'lava'];

// ---------- objeto ----------
function makeLogo() {
  const group = new THREE.Group();
  const mats = {
    preto: [new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .55 }), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: .6 })],
    branco: [new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0xffffff, emissiveIntensity: .5 }), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, emissive: 0xffffff, emissiveIntensity: .12 })],
    contorno: [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })),
  };
  const lavaMat = makeLavaMat(); mats.lava = [lavaMat, lavaMat];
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
  return { group, mesh, lines, lineMat, lavaMat, set, get version() { return version; } };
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
    renderer.getDrawingBufferSize(logo.lavaMat.uniforms.uRes.value);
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
  v.legible = legible;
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

// ---------- braços ----------
// Regra: o braço sempre vem de algum lugar. A ponta (tail) fica sempre fora do quadro,
// então nunca vemos o dono do braço; só a mão entra para encostar no logo (grip).
// tail e grip: x em fração da largura, y em fração da altura da imagem.
// Cada pose existe em cinza e em branco (img/braco-{cinza|branco}-N.webp).
const ARMS = {
  // hand: largura da mão em fração da largura da imagem (é a mão que define o tamanho do asset)
  1: { name: 'oferecer', from: 'baixo', tail: [0.12, 0.97], grip: [0.78, 0.30], hand: .45, branco: { tail: [0.10, 0.98], grip: [0.78, 0.25] } },
  2: { name: 'descer',   from: 'cima',  tail: [0.17, 0.00], grip: [0.62, 0.95], hand: .68, branco: { tail: [0.14, 0.00], grip: [0.62, 0.97], hand: .7 } },
  3: { name: 'espiral',  from: 'baixo', at: 'pinca', flip: true, tail: [0.05, 0.98], grip: [0.72, 0.25], hand: .55, branco: { tail: [0.05, 0.99], grip: [0.70, 0.24] } },
  4: { name: 'laço',     from: 'baixo', at: 'pinca', flip: true, tail: [0.06, 0.99], grip: [0.72, 0.27], hand: .62 },
  5: { name: 'onda',     from: 'baixo', tail: [0.92, 0.98], grip: [0.68, 0.30], hand: .45, branco: { tail: [0.32, 0.97], grip: [0.72, 0.36] } },
  6: { name: 'estender', from: 'lado',  tail: [0.98, 0.30], grip: [0.08, 0.45], hand: .30 },
};
const ARM_POSES = { baixo: [1, 3, 4, 5], cima: [2], lado: [6] };
// entrada: canto ou lado por onde o braço entra no quadro. side: -1 esquerda (a mão pega o G), 1 direita (pega o O)
const ENTRADAS = {
  'inf-esq': { nome: '↙ inf esq', side: -1, v: 'baixo', P: [-.55, 1] },
  'inf-dir': { nome: '↘ inf dir', side: 1, v: 'baixo', P: [.55, 1] },
  'sup-esq': { nome: '↖ sup esq', side: -1, v: 'cima', P: [-.45, -1] },
  'sup-dir': { nome: '↗ sup dir', side: 1, v: 'cima', P: [.45, -1] },
  'esq': { nome: '← esquerda', side: -1, v: 'lado', P: [-1, .1] },
  'dir': { nome: '→ direita', side: 1, v: 'lado', P: [1, .1] },
};
const entradaDe = (v, side) => v === 'baixo' ? (side < 0 ? 'inf-esq' : 'inf-dir') : v === 'cima' ? (side < 0 ? 'sup-esq' : 'sup-dir') : (side < 0 ? 'esq' : 'dir');
// onde a mão encosta no objeto, conforme de onde o braço vem
// a mão segura ou quase encosta: palma rente à base, dedos rente ao topo, pinça no canto do O
// pinca: o centro do C (entre polegar e indicador) fica na parte de cima da borda direita do O; a mão fica por fora.
// As versões terminadas em E são as mesmas pegadas do lado esquerdo (no G).
const GRIP_AT = { baixo: [600, -240, 150], cima: [470, 200, 110], lado: [835, -10, 120], pinca: [818, 55, 150] };
for (const k of Object.keys(GRIP_AT)) GRIP_AT[k + 'E'] = [-GRIP_AT[k][0], GRIP_AT[k][1], GRIP_AT[k][2]];
const armImgs = {};
for (const n of Object.keys(ARMS)) for (const f of ['cinza', 'branco']) {
  const im = new Image(); im.src = `img/braco-${f}-${n}.webp`; armImgs[`${f}-${n}`] = im;
}
// os renders brancos não têm exatamente o mesmo enquadramento dos cinza: cada cor tem a sua medida
const armRatio = (n, fin = 'cinza') => { const im = armImgs[`${fin}-${n}`]; return im && im.naturalWidth ? im.naturalHeight / im.naturalWidth : 0.7; };
// flip: a pose é desenhada espelhada (o C do belisco abre para o logo); as medidas viram x -> 1 - x
// mirror: espelhamento pedido pela entrada ou pelo botão espelhar (soma com o flip próprio da pose)
const armGeo = (n, fin = 'cinza', mirror = false) => {
  const g = { ...ARMS[n], ...(fin === 'branco' ? ARMS[n].branco : null) };
  g.flip = !!g.flip !== !!mirror;
  if (g.flip) { g.tail = [1 - g.tail[0], g.tail[1]]; g.grip = [1 - g.grip[0], g.grip[1]]; }
  return g;
};
// plano do braço para uma entrada: espelha a pose para o braço vir do lado certo, escolhe a pegada e a direção
function armPlan(n, fin, entrada, espelhar = false) {
  const E = ENTRADAS[entrada] || ENTRADAS[entradaDe(ARMS[n].from, 1)];
  const base = armGeo(n, fin, false), natural = Math.sign(base.tail[0] - base.grip[0]) || 1;
  const mirror = (natural !== E.side) !== !!espelhar;
  const key = (ARMS[n].at || E.v) + (E.side < 0 ? 'E' : '');
  return { mirror, P: E.P, key };
}
// a entrada natural de cada pose (usada na galeria)
const armEntradaNatural = n => { const b = armGeo(n, 'cinza', false); return entradaDe(ARMS[n].from, Math.sign(b.tail[0] - b.grip[0]) || 1); };

// Acha escala e giro que levam a mão até o alvo e jogam a ponta do braço para fora do quadro.
// handPx = largura da mão na tela. A escala só cresce um pouco além disso: a mão nunca fica gigante.
function armFit(n, gx, gy, W, H, handPx, r0 = 0, fin = 'cinza', plan = {}) {
  const a = armGeo(n, fin, plan.mirror), k = armRatio(n, fin), s0 = handPx / a.hand, sMax = s0 * 1.45;
  const ty = a.tail[1] * k, gyI = a.grip[1] * k, dX = a.tail[0] - a.grip[0], dY = ty - gyI;
  const P = plan.P || (a.at === 'pinca' ? [.3, 1] : { baixo: [-.25, 1], cima: [.1, -1], lado: [1, .15] }[a.from]), pl = Math.hypot(...P);
  let best = null;
  for (let deg = -64; deg <= 64; deg += 4) {
    const r = r0 + deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const dx = dX * c - dY * s, dy = dX * s + dY * c; // direção grip→tail na tela, por unidade de escala
    const m = 0.06 * Math.max(W, H);
    let t = Infinity;
    if (dx > 1e-6) t = Math.min(t, (W + m - gx) / dx); if (dx < -1e-6) t = Math.min(t, (-m - gx) / dx);
    if (dy > 1e-6) t = Math.min(t, (H + m - gy) / dy); if (dy < -1e-6) t = Math.min(t, (-m - gy) / dy);
    if (!isFinite(t) || t <= 0) continue;
    const sc = Math.min(sMax, Math.max(s0, t)), fora = t <= sMax;
    const dl = Math.hypot(dx, dy), align = (dx * P[0] + dy * P[1]) / (dl * pl); // o braço vem do lado certo
    const cost = sc / s0 + Math.abs(deg) / 70 + (1 - align) * 0.9 + (fora ? 0 : 5);
    if (!best || cost < best.cost) best = { s: sc, r, cost, dx, dy, fora };
  }
  return best || { s: s0, r: r0, dx: 0, dy: 1, fora: false };
}

function makeArm(img, view) {
  const a = { on: true, want: false, p: 0, pose: 1, finish: 'cinza', entrada: 'inf-dir', espelhar: false };
  const src = () => `img/braco-${a.finish}-${a.pose}.webp`;
  a.set = (pose, finish, entrada, espelhar) => {
    const key = [pose, finish, entrada, espelhar].join();
    if (a.key !== key) { a.key = key; a.fs = null; }
    Object.assign(a, { pose, finish, entrada, espelhar: !!espelhar });
    if (!img.src.endsWith(src())) img.src = src();
  };
  a.tick = dt => {
    const plan = armPlan(a.pose, a.finish, a.entrada, a.espelhar);
    const A = armGeo(a.pose, a.finish, plan.mirror), k = armRatio(a.pose, a.finish);
    const left = view.project(-794, -167.5, 145), right = view.project(794, -167.5, 145);
    const lw = Math.hypot(right.x - left.x, right.y - left.y);
    const g = view.project(...GRIP_AT[plan.key]);
    const raw = armFit(a.pose, g.x, g.y, view.w, view.h, lw * .34, Math.atan2(right.y - left.y, right.x - left.x), a.finish, plan);
    // o braço acompanha o logo enquanto ele gira. Ele some se o logo ficar de costas ou se,
    // nesse ângulo, a ponta não alcançar a borda: o braço nunca aparece cortado no quadro.
    const want = a.on && a.want && view.legible();
    if (a.onReach) a.onReach(!want || raw.fora);
    const show = want && raw.fora;
    a.p += ((show ? 1 : 0) - a.p) * Math.min(1, dt * (show ? 1.8 : 7));
    if (a.p < 0.005) { img.style.opacity = 0; a.fs = null; return; }
    // suaviza escala e giro para o braço não pular entre soluções enquanto o logo se move
    if (a.fs == null) { a.fs = raw.s; a.fr = raw.r; }
    const kf = Math.min(1, dt * 9); a.fs += (raw.s - a.fs) * kf;
    let dr = raw.r - a.fr; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); a.fr += dr * kf;
    const c = Math.cos(a.fr), sn = Math.sin(a.fr), tX = A.tail[0] - A.grip[0], tY = (A.tail[1] - A.grip[1]) * k;
    const fit = { s: a.fs, r: a.fr, dx: tX * c - tY * sn, dy: tX * sn + tY * c };
    const e = 1 - Math.pow(1 - a.p, 3), back = (1 - e) * 0.75; // entra vindo da borda de onde nasce
    const ox = g.x + fit.dx * fit.s * back, oy = g.y + fit.dy * fit.s * back;
    img.style.width = fit.s + 'px';
    img.style.transformOrigin = '0 0';
    img.style.transform = `translate(${ox}px, ${oy}px) rotate(${fit.r}rad) translate(${-A.grip[0] * fit.s}px, ${-A.grip[1] * k * fit.s}px)` + (A.flip ? ` translate(${fit.s}px, 0) scaleX(-1)` : '');
    img.style.opacity = Math.min(1, a.p * 2);
  };
  return a;
}
// mesma regra, desenhada num canvas 2D (templates)
function drawArm(ctx, n, finish, gx, gy, W, H, handPx, r0 = 0, plan = {}) {
  const im = armImgs[`${finish}-${n}`]; if (!im || !im.naturalWidth) return;
  const A = armGeo(n, finish, plan.mirror), k = armRatio(n, finish), fit = armFit(n, gx, gy, W, H, handPx, r0, finish, plan);
  if (!fit.fora) return false; // não alcança a borda: não desenha um braço cortado
  ctx.save(); ctx.translate(gx, gy); ctx.rotate(fit.r);
  ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = handPx * .1; ctx.shadowOffsetY = handPx * .07;
  ctx.translate(-A.grip[0] * fit.s, -A.grip[1] * k * fit.s);
  if (A.flip) { ctx.translate(fit.s, 0); ctx.scale(-1, 1); }
  ctx.drawImage(im, 0, 0, fit.s, fit.s * k);
  ctx.restore();
  return true;
}

// ---------- lava ----------
// Foto de lava usada como fundo, faixa e máscara do objeto.
const LAVA_SRC = 'img/lava.jpg';
const lavaTex = new THREE.TextureLoader().load(LAVA_SRC, t => { lavaAsp.value = t.image.width / t.image.height; });
lavaTex.colorSpace = THREE.SRGBColorSpace;
lavaTex.wrapS = lavaTex.wrapT = THREE.ClampToEdgeWrapping;
const lavaAsp = { value: 1.5 };
const lavaReady = new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = LAVA_SRC; });
const lavaTime = { value: 0 };

// máscara: o objeto 3D é só um recorte. Nenhuma luz ou sombra nele: a silhueta abre uma janela
// para a lava, que fica parada na tela enquanto o objeto gira por cima.
function makeLavaMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTex: { value: lavaTex }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: lavaTime, uAsp: lavaAsp },
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      uniform sampler2D uTex; uniform vec2 uRes; uniform float uTime, uAsp; varying vec3 vN;
      void main(){
        vec2 c = gl_FragCoord.xy/uRes - .5; float a = uRes.x/uRes.y;
        if (a > uAsp) c.y *= uAsp/a; else c.x *= a/uAsp;
        // vaivém lento que nunca sai da foto (antes o deslize acumulava e chegava na borda, espelhando a imagem)
        float t = uTime;
        vec2 uv = c*.8 + .5 + vec2(sin(t*.05), cos(t*.037))*.08;
        uv += .004*vec2(sin(uv.y*16. + t*1.1), cos(uv.x*12. - t*.9));
        uv = clamp(uv, .002, .998);
        vec3 col = texture2D(uTex, uv).rgb;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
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
  snapLogo.lavaMat.uniforms.uRes.value.set(w, h);
  snapR.toneMapping = (version === 'contorno' || version === 'vazado') ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  [snapLogo.mesh.material].flat().forEach(m => m.needsUpdate = true);
  snapR.render(snapScene, snapCam);
  return snapR.domElement;
}
// sprite do logo para os templates: imagem recortada + pontos onde a mão encosta
const spriteCache = new Map();
export function logoSprite(version, dark, euler, width) {
  const W = Math.round(width / 0.9), H = Math.round(W * 0.62);
  const key = [version, dark, euler.map(v => v.toFixed(3)).join(','), W].join('|');
  if (spriteCache.has(key)) return spriteCache.get(key);
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler));
  const gl = renderLogo({ version, dark, quat, w: W, h: H, fill: .9, lineScale: W / 900 });
  const img = Object.assign(document.createElement('canvas'), { width: W, height: H });
  img.getContext('2d').drawImage(gl, 0, 0);
  snapLogo.group.updateMatrixWorld();
  const pr = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(snapLogo.group.matrixWorld).project(snapCam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const grips = Object.fromEntries(Object.entries(GRIP_AT).map(([k, p]) => [k, pr(...p)]));
  const sp = { img, W, H, grips, baseline: Math.atan2(pr(794, -167, 145)[1] - pr(-794, -167, 145)[1], pr(794, -167, 145)[0] - pr(-794, -167, 145)[0]) };
  if (spriteCache.size > 80) spriteCache.clear();
  spriteCache.set(key, sp);
  return sp;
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

// playground
const stage = $('#stage');
const play = makeView($('#play'), { fill: .6, fillM: .84, lift: 20, liftM: 30, onDrag: () => { setChip('#ang-chips', 'livre'); $('#stage-hint').classList.add('gone'); }, homePose: () => state.pose });
const playArm = makeArm($('#play-arm'), play);
const HINT = 'arraste para girar · toque duplo volta à pose oficial';
let lastReach = true;
playArm.onReach = ok => {
  if (ok === lastReach) return; lastReach = ok;
  const h = $('#stage-hint'); h.classList.remove('gone');
  h.textContent = ok ? HINT : 'nesse ângulo o braço não alcança a borda · tente outra pose ou ângulo';
};
const state = { version: 'preto', bg: 'nevoa', pose: 'oficial', arm: 'off', armPose: 1, armCor: 'auto', armFlip: false };

function setChip(sel, val) { $$(sel + ' button').forEach(b => b.classList.toggle('on', Object.values(b.dataset)[0] === val)); }

function warnFor(v, bg) {
  const d = BGS[bg].dark;
  if (v === 'preto' && d) return 'baixo contraste · sobre fundo escuro ou cor, use branco ou contorno vazado';
  if (v === 'branco' && !d) return 'baixo contraste · sobre fundo claro, use preto ou contorno';
  if (v === 'contorno' && bg === 'lava') return 'sobre lava, use branco ou contorno vazado';
  if (v === 'lava' && bg === 'azul') return 'evitar · a lava não divide peça com o Azul Gelo';
  if (v === 'lava' && bg === 'lava') return 'máscara de lava sobre lava some · use um fundo chapado';
  return '';
}
function applyPlay() {
  const { version, bg } = state;
  stage.dataset.bg = bg;
  play.setVersion(version, BGS[bg].dark);
  playArm.on = state.arm !== 'off';
  if (playArm.on) {
    const poses = ARM_POSES[ENTRADAS[state.arm].v]; if (!poses.includes(state.armPose)) state.armPose = poses[0];
    const cor = state.armCor === 'auto' ? (BGS[bg].dark ? 'branco' : 'cinza') : state.armCor;
    playArm.set(state.armPose, cor, state.arm, state.armFlip);
  }
  $('#arm-pose').innerHTML = state.arm === 'off' ? '' : ARM_POSES[ENTRADAS[state.arm].v].map(n => `<button data-ap="${n}" class="${n === state.armPose ? 'on' : ''}">${ARMS[n].name}</button>`).join('')
    + `<button data-flip class="${state.armFlip ? 'on' : ''}">espelhar</button>`;
  $('#arm-extra').hidden = state.arm === 'off';
  $('#stage-tag').textContent = `${String(VERSIONS.indexOf(version) + 1).padStart(2, '0')} · ${version === 'vazado' ? 'contorno vazado' : version} · ${BGS[bg].name}`;
  const w = warnFor(version, bg); $('#warn').hidden = !w; $('#warn').textContent = w;
  const mod = 2 * stage.getBoundingClientRect().width / 64; stage.style.setProperty('--mod', mod + 'px');
}
$('#ver-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.version = b.dataset.v; setChip('#ver-chips', state.version); applyPlay(); });
$('#bg-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.bg = b.dataset.bg; setChip('#bg-chips', state.bg); applyPlay(); });
$('#ang-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; state.pose = b.dataset.a; setChip('#ang-chips', state.pose); play.setPose(state.pose); });
$('#arm-pose').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('flip' in b.dataset) state.armFlip = !state.armFlip; else state.armPose = +b.dataset.ap; applyPlay(); });
$('#arm-cor').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.armCor = b.dataset.ac; setChip('#arm-cor', state.armCor); applyPlay(); });
$('#arm-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.arm = b.dataset.arm; setChip('#arm-chips', state.arm); playArm.p = 0; applyPlay(); });
addEventListener('resize', applyPlay);
applyPlay();
// o braço entra quando o playground aparece na tela
new IntersectionObserver(([en]) => { if (en.isIntersecting) setTimeout(() => { playArm.want = true; }, 700); }, { threshold: .55 }).observe(stage);

async function exportPNG(withBg) {
  const r = stage.getBoundingClientRect(), W = 2400, H = Math.round(W * r.height / r.width);
  const gl = renderLogo({ version: state.version, dark: BGS[state.bg].dark, quat: play.logo.group.quaternion, w: W, h: H, fill: r.width < 700 ? .84 : .6, lineScale: W / r.width });
  let lavaImg = null;
  if (withBg && state.bg === 'lava') lavaImg = await loadImg(LAVA_SRC);
  const c = compose({ bg: withBg ? state.bg : null, w: W, h: H, lavaImg, layers: [ctx => ctx.drawImage(gl, 0, 0)] });
  const a = document.createElement('a');
  a.download = `gelo-${state.version}-${withBg ? state.bg : 'transparente'}.png`;
  a.href = c.toDataURL('image/png'); a.click();
  toast('PNG exportado');
}
$('#exp-alpha').addEventListener('click', () => exportPNG(false));
$('#exp-bg').addEventListener('click', () => exportPNG(true));

// calor
const calor = makeView($('#calor-view'), { fill: .7, fillM: .95, lift: 0, liftM: 0, sway: true });
calor.setVersion('lava', true);

// miniaturas
const OF = poseQ('oficial');
const shot = (version, bg, extra = {}) => renderLogo({ version, dark: BGS[bg] ? BGS[bg].dark : true, quat: OF, w: 800, h: 600, ...extra }).toDataURL('image/png');
async function thumbs() {
  await lavaReady;
  const lavaImg = await loadImg(LAVA_SRC);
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
    <style>#prot-svg .z{fill:none;stroke:#9A9A9A;stroke-width:3;stroke-dasharray:14 10}#prot-svg .m{fill:#EEEEEE}#prot-svg .q{fill:none;stroke:#E2231A;stroke-width:3}
      #prot-svg text{font:400 52px 'Geist Mono',monospace;fill:#E2231A}</style>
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
// cada pose, num quadro: o braço entra pela borda e encosta no logo
let poseBg = 'nevoa', poseCor = 'auto';
async function drawPoses() {
  await Promise.all(Object.values(armImgs).map(im => im.decode().catch(() => {})));
  const host = $('#poses'), S = 640;
  if (!host.children.length) host.innerHTML = Object.entries(ARMS).map(([n, a]) => `<figure><canvas width="${S}" height="${S}" data-n="${n}" aria-label="Braço ${a.name}, vem ${a.from === 'lado' ? 'do lado' : 'de ' + a.from}"></canvas><figcaption class="mono"><span>0${n} · ${a.name} · ${a.from === 'lado' ? 'do lado' : 'de ' + a.from}</span><span class="pose-dl"><button data-dl="${n}" data-fin="cinza">png cinza ↓</button><button data-dl="${n}" data-fin="branco">png branco ↓</button></span></figcaption></figure>`).join('');
  const dark = poseBg !== 'nevoa', fin = poseCor === 'auto' ? (dark ? 'branco' : 'cinza') : poseCor;
  const eul = { baixo: [0.32, -0.42, 0.06], cima: [0.36, -0.38, 0.04], lado: [0.28, -0.5, 0.05] };
  for (const cv of host.querySelectorAll('canvas')) {
    const n = +cv.dataset.n, A = ARMS[n], ctx = cv.getContext('2d');
    ctx.fillStyle = BGS[poseBg].fill; ctx.fillRect(0, 0, S, S);
    const cx = A.from === 'lado' ? S * .4 : S * .46, cy = n === 5 ? S * .66 : A.from === 'lado' ? S * .5 : S * .56;
    const sp = logoSprite(dark ? 'branco' : 'preto', dark, eul[A.from], S * .56);
    const ox = cx - sp.W / 2, oy = cy - sp.H / 2;
    ctx.drawImage(sp.img, ox, oy);
    const plan = armPlan(n, fin, armEntradaNatural(n));
    const [gx, gy] = sp.grips[plan.key];
    drawArm(ctx, n, fin, gx + ox, gy + oy, S, S, S * .56 * .34, sp.baseline, plan);
  }
}
// baixar só a mão e o braço, em PNG transparente no tamanho original
function armPNG(n, fin) {
  const im = armImgs[`${fin}-${n}`]; if (!im || !im.naturalWidth) return;
  const c = Object.assign(document.createElement('canvas'), { width: im.naturalWidth, height: im.naturalHeight });
  c.getContext('2d').drawImage(im, 0, 0);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `gelo-braco-0${n}-${ARMS[n].name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}-${fin}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }, 'image/png');
}
$('#poses').addEventListener('click', e => { const b = e.target.closest('[data-dl]'); if (b) armPNG(+b.dataset.dl, b.dataset.fin); });
$('#pose-bg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if ('dlall' in b.dataset) { let i = 0; for (const n of Object.keys(ARMS)) for (const f of ['cinza', 'branco']) setTimeout(() => armPNG(+n, f), 250 * i++); toast('baixando 12 PNG'); return; }
  if (b.dataset.pb) { poseBg = b.dataset.pb; $$('#pose-bg [data-pb]').forEach(x => x.classList.toggle('on', x === b)); } else { poseCor = b.dataset.pc; $$('#pose-bg [data-pc]').forEach(x => x.classList.toggle('on', x === b)); } drawPoses(); });
document.fonts.ready.then(drawPoses);

// barra: cor sobre capítulos de cor + capítulo atual
const bar = $('.bar'), navA = $$('.bar-nav a');
function onScroll() {
  const y = 24;
  const overColor = ['#capa', '#calor'].some(s => { const r = $(s).getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  bar.classList.toggle('on-color', overColor);
  let cur = null;
  navA.forEach(a => { const r = $(a.getAttribute('href')).getBoundingClientRect(); if (r.top <= innerHeight * .4) cur = a; });
  navA.forEach(a => a.classList.toggle('cur', a === cur));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- loop ----------
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05), now = performance.now();
  lavaTime.value += dt;
  if (hero.visible) hero.tick(dt, now);
  if (play.visible) { play.tick(dt, now); playArm.tick(dt); }
  if (calor.visible) calor.tick(dt, now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.fonts.ready.then(thumbs);

export { ARMS, ARM_POSES, ENTRADAS, entradaDe, armPlan, armImgs, drawArm, LAVA_SRC, lavaReady, POSES, loadImg, copy, toast };

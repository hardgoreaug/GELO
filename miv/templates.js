// GELO · MIV · aplicações (templates experimentais)
// Cada peça é desenhada num canvas 2D: dá para editar o texto, trocar a cor-chave,
// ligar o braço, remixar a composição e baixar em PNG no tamanho real.
import * as THREE from 'three';
import { logoSprite, drawArm, ARMS, ARM_POSES, ENTRADAS, entradaDe, armPlan, armImgs, LAVA_SRC, lavaReady, loadImg, toast } from './miv.js';
import { PANEL, drawPanel, shift } from './panel.js';

const C = { azul: '#1801AB', vermelho: '#E2231A', nevoa: '#EEEEEE', calpha: '#D3D3D3', c70: '#5C5C5C' };
const KEY = {
  azul:     { bg: C.azul,     fg: '#fff', dark: true,  name: 'azul' },
  vermelho: { bg: C.vermelho, fg: '#fff', dark: true,  name: 'vermelho' },
  neutro:   { bg: C.nevoa,    fg: '#000', dark: false, name: 'neutras' },
};
const E = { oficial: [0.32, -0.42, 0.06], frontal: [0.10, -0.16, 0], ascendente: [0.40, -0.34, 0.20], tres4: [0.16, -0.80, 0.02] };
const SANS = '"Geist", sans-serif', MONO = '"Geist Mono", monospace';

// ---------- utilidades ----------
const rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const jit = (r, a) => (r() * 2 - 1) * a;
const angle = (r, names, amt = 1) => { const b = E[pick(r, names)]; return [b[0] + jit(r, .05 * amt), b[1] + jit(r, .08 * amt), b[2] + jit(r, .05 * amt)]; };

function tracked(ctx, t, x, y, tr, align = 'left') {
  const ch = [...t], ws = ch.map(c => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + tr * Math.max(0, ch.length - 1);
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  ch.forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i] + tr; });
  return total;
}
const twidth = (ctx, t, tr) => [...t].reduce((a, c) => a + ctx.measureText(c).width, 0) + tr * Math.max(0, [...t].length - 1);
function mono(ctx, t, x, y, size, color, { align = 'left', tr = .18, weight = 400 } = {}) {
  ctx.font = `${weight} ${size}px ${MONO}`; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
  return tracked(ctx, String(t).toUpperCase(), x, y, size * tr, align);
}
function lines(ctx, t, maxW, tr) {
  const out = []; let line = '';
  for (const w of String(t).split(/\s+/).filter(Boolean)) {
    const test = line ? line + ' ' + w : w;
    if (line && twidth(ctx, test, tr) > maxW) { out.push(line); line = w; } else line = test;
  }
  if (line) out.push(line);
  return out;
}
// título em Geist; anchor 'top' (y = linha de base da 1ª linha) ou 'bottom' (y = base da última)
function title(ctx, t, x, y, maxW, size, color, { weight = 800, lh = .94, tr = -.04, align = 'left', anchor = 'top' } = {}) {
  ctx.font = `${weight} ${size}px ${SANS}`; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
  const L = lines(ctx, t, maxW, size * tr);
  const y0 = anchor === 'bottom' ? y - (L.length - 1) * size * lh : y;
  L.forEach((l, i) => tracked(ctx, l, x, y0 + i * size * lh, size * tr, align));
  return { top: y0 - size * .8, bottom: y0 + (L.length - 1) * size * lh };
}
function para(ctx, t, x, y, maxW, size, color, { lh = 1.5, justify = false } = {}) {
  ctx.font = `400 ${size}px ${MONO}`; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
  const L = lines(ctx, t, maxW, 0);
  L.forEach((l, i) => {
    const yy = y + i * size * lh;
    if (!justify || i === L.length - 1) return ctx.fillText(l, x, yy);
    const ws = l.split(' '), wsum = ws.reduce((a, w) => a + ctx.measureText(w).width, 0), gap = (maxW - wsum) / Math.max(1, ws.length - 1);
    let cx = x; ws.forEach(w => { ctx.fillText(w, cx, yy); cx += ctx.measureText(w).width + gap; });
  });
  return y + (L.length - 1) * size * lh;
}
function alpha(ctx, x, y, w, h, mod) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.fillStyle = C.calpha;
  for (let j = 0, yy = y; yy < y + h; yy += mod, j++) for (let xx = x + (j % 2) * mod; xx < x + w; xx += 2 * mod) ctx.fillRect(Math.floor(xx), Math.floor(yy), Math.ceil(mod), Math.ceil(mod));
  ctx.restore();
}
let LAVA = null;
function lava(ctx, x, y, w, h, r) {
  if (!LAVA) { ctx.fillStyle = '#2a0904'; ctx.fillRect(x, y, w, h); return; }
  const s = Math.max(w / LAVA.width, h / LAVA.height) * (1 + r() * .6);
  const sw = w / s, sh = h / s, sx = r() * (LAVA.width - sw), sy = r() * (LAVA.height - sh);
  ctx.drawImage(LAVA, Math.max(0, sx), Math.max(0, sy), sw, sh, x, y, w, h);
}
// formas do kit atrás do logo, em contorno, na cor do logo
function shapeLayer(ctx, kind, cx, cy, width, fg, cw) {
  const sw = 2.6 * cw / 1080;
  const at = (sh, dx = 0, dy = 0) => drawPanel(ctx, sh, cx - sh.w / 2 + dx, cy - sh.h / 2 + dy, 1, fg, sw);
  if (kind === 'barras') at(PANEL.eq({ w: width * 1.1, h: width * .5, bars: 18, segs: 10, seed: 3 }));
  if (kind === 'circulo') at(PANEL.knob({ d: width * .78, angle: -30 }));
  if (kind === 'botao') { const w = width * 1.08, h = w * .5, p = PANEL.preset({ w, h }).ops[0].p; ctx.save(); ctx.translate(cx - w / 2, cy - h / 2); ctx.strokeStyle = fg; ctx.lineWidth = sw * 1.4; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(p)); ctx.restore(); }
  if (kind === 'moldura') at(PANEL.faceplate({ w: width * 1.3, h: width * .42 }));
  if (kind === 'onda') at(PANEL.wave({ w: width * 1.3, h: width * .32, cycles: 3 }));
}
// ajuste feito à mão na peça (girar, mover, tamanho): vale para todos os logos da peça
let CUR = null;
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function logo(ctx, { version, dark, euler, cx, cy, width }) {
  // guarda a pose de partida do logo principal: a regra de legibilidade parte dela, não da pose oficial
  if (CUR && !CUR._done) CUR._base = euler.slice();
  const A = CUR && CUR.L;
  if (A) {
    _q.setFromEuler(_e.set(...euler)).premultiply(A.q); _e.setFromQuaternion(_q);
    euler = [_e.x, _e.y, _e.z];
    const cw = ctx.canvas.width; cx += A.dx * cw; cy += A.dy * cw; width *= A.s;
  }
  // camadas de assets: só no logo principal da peça (o primeiro desenhado)
  const main = CUR && !CUR._done; if (CUR) CUR._done = true;
  const fg = dark ? '#fff' : '#000', cw = ctx.canvas.width;
  if (main && CUR.lava && CUR.key !== 'azul') lava(ctx, 0, cy - width * .2, cw, width * .4, rng(CUR.seed + 11));
  // a forma acompanha o logo, com posição e tamanho próprios ajustáveis (modo forma + controle de tamanho)
  if (main && CUR.shape !== 'off') { const F = CUR.F || { dx: 0, dy: 0, s: 1 }; shapeLayer(ctx, CUR.shape, cx + F.dx * cw, cy + F.dy * cw, width * F.s, fg, cw); }
  const sp = logoSprite(version, dark, euler, width);
  const ox = cx - sp.W / 2, oy = cy - sp.H / 2;
  ctx.drawImage(sp.img, ox, oy);
  const grips = {}; for (const [k, [gx, gy]] of Object.entries(sp.grips)) grips[k] = [gx + ox, gy + oy];
  if (main && CUR.armFrom !== 'off') {
    const ent = ENTRADAS[CUR.armFrom] ? CUR.armFrom : 'inf-dir';
    const fam = ARM_POSES[ENTRADAS[ent].v], cor = CUR.armCor === 'auto' ? (dark ? 'branco' : 'cinza') : CUR.armCor;
    // pose escolhida, ou as da mesma família em ordem sorteada: entra a primeira que alcança a borda
    const r5 = rng(CUR.seed + 5), poses = fam.includes(+CUR.armPose) ? [+CUR.armPose] : [...fam].sort(() => r5() - .5);
    for (const pose of poses) {
      const plan = armPlan(pose, cor, ent, CUR.armFlip);
      const [gx, gy] = grips[plan.key];
      // o braço tem tamanho próprio (pela mão): não cresce junto com um logo gigante
      if (drawArm(ctx, pose, cor, gx, gy, cw, ctx.canvas.height, Math.min(width * .34, cw * .26), sp.baseline, plan)) break;
    }
  }
  return { grips, baseline: sp.baseline, width };
}
// braço: sempre vem de fora do quadro (a regra está em drawArm)
function arm(ctx, L, from, pose, finish, W, H, scale = .9) {
  const [gx, gy] = L.grips[from];
  drawArm(ctx, pose, finish, gx, gy, W, H, L.width * scale, L.baseline);
}
// display de som automotivo dos anos 2000 (referência do moodboard)
function lcd(ctx, x, y, w, h, label, value, color, u) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.5 * u;
  const r = 10 * u; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
  mono(ctx, label, x + 18 * u, y + h / 2 + 6 * u, 15 * u, color, { tr: .2 });
  mono(ctx, value, x + w / 2 + 30 * u, y + h / 2 + 12 * u, 32 * u, color, { tr: .32, align: 'center' });
  ctx.restore();
}
const fill = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const ver = K => K.dark ? 'branco' : 'preto';
const finish = K => K.dark ? 'branco' : 'cinza';

// ---------- peças ----------
const TPLS = [
  {
    id: 'post-anuncio', name: 'Post 4:5 · anúncio', W: 1080, H: 1350, keys: ['azul', 'vermelho', 'neutro'],
    fields: { titulo: 'Nova temporada de projetos.', info: 'jan 2027' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080;
      if (s.key === 'neutro') alpha(ctx, 0, 0, W, H, W / 64); else fill(ctx, K.bg, 0, 0, W, H);
      const fg = s.key === 'neutro' ? '#000' : K.fg;
      const L = logo(ctx, { version: ver(K), dark: K.dark, euler: angle(r, ['ascendente', 'oficial', 'tres4']), cx: W * (.5 + (s.arm ? 0 : jit(r, .1))), cy: H * (.42 + jit(r, .04)), width: s.arm ? W * .78 : W * (1.2 + r() * .35) });
      mono(ctx, 'GELO', 48 * u, 74 * u, 22 * u, fg, { weight: 600 });
      mono(ctx, 'anúncio · 001', W - 48 * u, 74 * u, 22 * u, fg, { align: 'right' });
      fill(ctx, fg, 48 * u, 96 * u, W - 96 * u, 2 * u);
      title(ctx, s.f.titulo, 48 * u, H - 120 * u, W - 96 * u, 100 * u, fg, { anchor: 'bottom' });
      fill(ctx, fg, 48 * u, H - 92 * u, W - 96 * u, 2 * u);
      mono(ctx, s.f.info, 48 * u, H - 48 * u, 22 * u, fg);
      mono(ctx, 'gelohub.com.br', W - 48 * u, H - 48 * u, 22 * u, fg, { align: 'right' });
    },
  },
  {
    id: 'post-calor', name: 'Post 4:5 · calor', W: 1080, H: 1350, keys: ['vermelho'], note: 'lava só com o vermelho',
    fields: { titulo: 'Todo mundo quer gelo.', sub: 'mas poucos enchem a forminha' },
    draw(ctx, W, H, s, r) {
      const u = W / 1080, cut = H * (.5 + jit(r, .06));
      fill(ctx, C.vermelho, 0, 0, W, H);
      lava(ctx, 0, cut, W, H - cut, r);
      const t = title(ctx, s.f.titulo, 48 * u, 210 * u, W - 96 * u, 132 * u, '#fff');
      mono(ctx, s.f.sub, 48 * u, t.bottom + 70 * u, 24 * u, '#fff');
      logo(ctx, { version: 'vazado', dark: true, euler: angle(r, ['oficial', 'ascendente', 'tres4'], 1.6), cx: W * (.5 + jit(r, .08)), cy: cut, width: W * (1.05 + r() * .3) });
      mono(ctx, 'gelohub.com.br', 48 * u, H - 48 * u, 22 * u, '#fff');
      mono(ctx, 'GELO', W - 48 * u, H - 48 * u, 22 * u, '#fff', { align: 'right', weight: 600 });
    },
  },
  {
    id: 'post-mascara', name: 'Post 4:5 · máscara de lava', W: 1080, H: 1350, keys: ['vermelho', 'neutro'], note: 'a lava corre dentro do objeto · nunca com o azul',
    fields: { titulo: 'Gelo por fora.', info: 'brasa por dentro' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080, fg = K.fg;
      fill(ctx, s.key === 'neutro' ? '#000' : K.bg, 0, 0, W, H);
      const fgc = s.key === 'neutro' ? '#fff' : fg;
      logo(ctx, { version: 'lava', dark: true, euler: angle(r, ['ascendente', 'tres4', 'oficial'], 1.8), cx: W * (.5 + jit(r, .12)), cy: H * (.46 + jit(r, .06)), width: W * (1.25 + r() * .45) });
      mono(ctx, 'GELO', 48 * u, 74 * u, 22 * u, fgc, { weight: 600 });
      mono(ctx, s.f.info, W - 48 * u, 74 * u, 22 * u, fgc, { align: 'right' });
      title(ctx, s.f.titulo, 48 * u, H - 56 * u, W - 96 * u, 120 * u, fgc, { anchor: 'bottom' });
    },
  },
  {
    id: 'story-evento', name: 'Story 9:16 · evento', W: 1080, H: 1920, keys: ['azul', 'vermelho', 'neutro'],
    fields: { titulo: 'Noite de abertura', data: '21.03.27', hora: '20h', local: 'São Paulo · SP' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080, blockC = s.key === 'neutro' ? '#000' : K.bg;
      alpha(ctx, 0, 0, W, H, W / 64);
      const bh = (520 + jit(r, 60)) * u;
      fill(ctx, blockC, 0, 0, W, bh);
      mono(ctx, 'GELO apresenta', 56 * u, 110 * u, 24 * u, '#fff', { weight: 600 });
      title(ctx, s.f.titulo, 56 * u, bh - 64 * u, W - 112 * u, 124 * u, '#fff', { anchor: 'bottom' });
      const L = logo(ctx, { version: 'preto', dark: false, euler: angle(r, ['oficial', 'ascendente']), cx: W * .5, cy: bh + (330 + jit(r, 40)) * u, width: W * (s.arm ? .74 : .9) });
      const y0 = H - 700 * u;
      ctx.fillStyle = '#fff'; ctx.fillRect(48 * u, y0 - 30 * u, W - 96 * u, 600 * u);
      drawPanel(ctx, PANEL.display({ w: W - 144 * u, h: 96 * u, label: '', text: 'programação' }), 72 * u, y0, 1, '#000', 2.5 * u);
      [['data', s.f.data], ['hora', s.f.hora], ['local', s.f.local]].forEach(([k, v], i) => {
        const y = y0 + (190 + i * 110) * u;
        mono(ctx, k, 72 * u, y, 20 * u, s.key === 'neutro' ? C.c70 : K.bg);
        mono(ctx, v, W - 72 * u, y, 40 * u, '#000', { align: 'right', tr: .08 });
        fill(ctx, C.calpha, 72 * u, y + 36 * u, W - 144 * u, 2 * u);
      });
      mono(ctx, 'gelohub.com.br', W / 2, H - 60 * u, 22 * u, '#000', { align: 'center' });
    },
  },
  {
    id: 'post-agenda', name: 'Post 4:5 · agenda', W: 1080, H: 1350, keys: ['azul', 'vermelho', 'neutro'], note: 'kit painel · cada data é um preset',
    fields: { titulo: 'agenda', d1: '12.04 · Abertura da temporada', d2: '21.04 · Leitura pública', d3: '03.05 · Sessão de cinema', d4: '17.05 · Mostra de processos' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080;
      fill(ctx, s.key === 'neutro' ? '#fff' : K.bg, 0, 0, W, H);
      const fg = s.key === 'neutro' ? '#000' : '#fff', sw = 3 * u;
      drawPanel(ctx, PANEL.display({ w: W - 112 * u, h: 96 * u, label: '', text: s.f.titulo }), 56 * u, 70 * u, 1, fg, sw);
      const rows = [s.f.d1, s.f.d2, s.f.d3, s.f.d4], on = Math.floor(r() * 4), y0 = 250 * u, rh = 190 * u;
      rows.forEach((t, i) => {
        const y = y0 + i * rh, [d, ...rest] = String(t).split('·');
        drawPanel(ctx, PANEL.preset({ w: 170 * u, h: 92 * u, n: String(i + 1), on: i === on }), 56 * u, y, 1, fg, sw);
        mono(ctx, (d || '').trim(), 270 * u, y + 34 * u, 22 * u, fg);
        title(ctx, rest.join('·').trim(), 270 * u, y + 90 * u, W - 330 * u, 50 * u, fg, { weight: 700 });
        fill(ctx, fg, 56 * u, y + rh - 40 * u, W - 112 * u, 1.5 * u);
      });
      { const lw = 430 * u, SW = lw / .9, SH = SW * .62; logo(ctx, { version: s.key === 'neutro' ? 'preto' : 'branco', dark: K.dark, euler: angle(r, ['oficial', 'ascendente']), cx: W - 56 * u - .45 * SW, cy: H - 70 * u - .3 * SH, width: lw }); }
      drawPanel(ctx, PANEL.volume({ w: 340 * u, h: 70 * u, v: 4 + Math.floor(r() * 10) }), 56 * u, H - 150 * u, 1, fg, 2.2 * u);
      mono(ctx, 'gelohub.com.br', 56 * u, H - 50 * u, 20 * u, fg);
    },
  },
  {
    id: 'lower-third', name: 'Vídeo · lower third 16:9', W: 1920, H: 1080, keys: ['azul', 'vermelho', 'neutro'], wide: true, transparent: true,
    note: 'kit painel · o PNG sai com fundo transparente, pronto para o vídeo',
    fields: { nome: 'Nome Sobrenome', cargo: 'direção criativa · GELO' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1920;
      if (!s.exporting) { alpha(ctx, 0, 0, W, H, W / 64); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, 0, W, H); }
      const x = 96 * u, y = H - 300 * u, bw = 980 * u, bh = 120 * u;
      const plate = s.key === 'neutro' ? '#fff' : K.bg, fg = s.key === 'neutro' ? '#000' : '#fff';
      ctx.fillStyle = plate; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 16 * u); ctx.fill();
      drawPanel(ctx, PANEL.display({ w: bw, h: bh, label: 'nome', text: '' }), x, y, 1, fg, 3 * u);
      title(ctx, s.f.nome, x + 150 * u, y + bh / 2 + 22 * u, bw - 190 * u, 60 * u, fg, { weight: 700 });
      ctx.fillStyle = plate; ctx.beginPath(); ctx.roundRect(x, y + bh + 16 * u, bw * .72, 70 * u, 12 * u); ctx.fill();
      drawPanel(ctx, PANEL.track({ w: bw * .72, h: 70 * u, text: s.f.cargo }), x, y + bh + 16 * u, 1, fg, 2.4 * u);
      // o logo explode para fora da tarja, sem crescer demais (cerca de 1/4 da largura do quadro)
      const lw = W * (.25 + r() * .05);
      logo(ctx, { version: s.key === 'vermelho' ? 'lava' : s.key === 'neutro' ? 'preto' : 'branco', dark: s.key !== 'neutro', euler: angle(r, ['ascendente', 'oficial'], 1), cx: x + bw + lw * .2, cy: y + bh * .32, width: lw });
    },
  },
  {
    id: 'ficha', name: 'Post 4:5 · ficha técnica', W: 1080, H: 1350, keys: ['azul', 'vermelho', 'neutro'], note: 'kit painel · créditos de projeto',
    fields: { projeto: 'Mostra de processos', linhas: 'realização: GELO\ndireção artística: Nome Sobrenome\nprodução executiva: Nome Sobrenome\ncuradoria: Nome Sobrenome\nidentidade visual: Nome Sobrenome\nano: 2027' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080;
      fill(ctx, s.key === 'neutro' ? '#fff' : K.bg, 0, 0, W, H);
      const fg = s.key === 'neutro' ? '#000' : '#fff';
      drawPanel(ctx, PANEL.display({ w: W - 112 * u, h: 92 * u, label: '', text: 'ficha técnica' }), 56 * u, 70 * u, 1, fg, 3 * u);
      const t = title(ctx, s.f.projeto, 56 * u, 300 * u, W - 112 * u, 96 * u, fg);
      const rows = String(s.f.linhas).split('\n').map(l => l.split(':')).filter(x => x[0].trim()).slice(0, 8);
      let y = t.bottom + 110 * u;
      rows.forEach(([k, ...v]) => {
        fill(ctx, fg, 56 * u, y - 44 * u, W - 112 * u, 1.5 * u);
        mono(ctx, k.trim(), 56 * u, y, 18 * u, fg);
        title(ctx, v.join(':').trim(), W * .46, y + 2 * u, W * .5, 32 * u, fg, { weight: 600, tr: -.02 });
        y += 92 * u;
      });
      { const lw = 300 * u, SW = lw / .9, SH = SW * .62; logo(ctx, { version: s.key === 'neutro' ? 'preto' : 'branco', dark: K.dark, euler: angle(r, ['oficial', 'ascendente']), cx: W - 56 * u - .45 * SW, cy: H - 40 * u - .35 * SH, width: lw }); }
      mono(ctx, 'gelohub.com.br', 56 * u, H - 50 * u, 20 * u, fg);
    },
  },
  {
    id: 'convocatoria', name: 'Story 9:16 · convocatória', W: 1080, H: 1920, keys: ['azul', 'vermelho', 'neutro'], note: 'kit painel · cada etapa é um preset',
    fields: { titulo: 'Convocatória aberta', sub: 'residência artística 2027', e1: 'inscrições · até 30.04', e2: 'seleção · 15.05', e3: 'resultado · 30.05' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080, acc = s.key === 'neutro' ? '#000' : K.bg;
      alpha(ctx, 0, 0, W, H, W / 64);
      fill(ctx, acc, 0, 0, W, 760 * u);
      mono(ctx, 'GELO', 56 * u, 110 * u, 24 * u, '#fff', { weight: 600 });
      mono(ctx, 'open call', W - 56 * u, 110 * u, 22 * u, '#fff', { align: 'right' });
      const t = title(ctx, s.f.titulo, 56 * u, 620 * u, W - 112 * u, 150 * u, '#fff', { anchor: 'bottom' });
      mono(ctx, s.f.sub, 56 * u, 700 * u, 24 * u, '#fff');
      logo(ctx, { version: 'preto', dark: false, euler: angle(r, ['oficial', 'ascendente', 'tres4'], 1.4), cx: W * (.5 + jit(r, .06)), cy: 1000 * u, width: W * (.86 + r() * .2) });
      ctx.fillStyle = '#fff'; ctx.fillRect(48 * u, 1250 * u, W - 96 * u, 560 * u);
      const on = Math.floor(r() * 3);
      [s.f.e1, s.f.e2, s.f.e3].forEach((e, i) => {
        const y = 1290 * u + i * 160 * u, [k, ...v] = String(e).split('·');
        drawPanel(ctx, PANEL.preset({ w: 170 * u, h: 92 * u, n: String(i + 1), on: i === on }), 80 * u, y, 1, '#000', 3 * u);
        mono(ctx, k.trim(), 290 * u, y + 40 * u, 20 * u, s.key === 'neutro' ? C.c70 : K.bg);
        mono(ctx, v.join('·').trim(), 290 * u, y + 82 * u, 38 * u, '#000', { tr: .06 });
      });
      mono(ctx, 'inscrições em gelohub.com.br', W / 2, H - 60 * u, 22 * u, '#000', { align: 'center' });
    },
  },
  {
    id: 'credencial', name: 'Credencial de produção', W: 1500, H: 1050, keys: ['azul', 'vermelho', 'neutro'], wide: true, parts: [[0, 0, 700, 1050], [800, 0, 700, 1050]],
    note: 'kit painel · a função acende o preset · frente e verso',
    fields: { evento: 'Mostra de processos 2027', nome: 'Nome Sobrenome', funcao: 'produção' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], [[ax, , aw], [bx, , bw]] = this.parts, roles = ['produção', 'artista', 'imprensa', 'equipe'];
      fill(ctx, '#fff', 0, 0, W, H);
      ctx.save(); ctx.beginPath(); ctx.rect(ax, 0, aw, H); ctx.clip();
      if (s.key === 'neutro') alpha(ctx, ax, 0, aw, H, aw / 64); else fill(ctx, K.bg, ax, 0, aw, H);
      const fg = s.key === 'neutro' ? '#000' : '#fff';
      ctx.fillStyle = s.key === 'neutro' ? '#000' : '#fff'; ctx.beginPath(); ctx.roundRect(ax + aw / 2 - 70, 40, 140, 26, 13); ctx.fill();
      logo(ctx, { version: s.key === 'vermelho' ? 'lava' : s.key === 'azul' ? 'branco' : 'preto', dark: K.dark, euler: angle(r, ['oficial', 'ascendente', 'tres4'], 1.3), cx: ax + aw * (.5 + jit(r, .1)), cy: 330, width: aw * (1.2 + r() * .35) });
      mono(ctx, s.f.evento, ax + 44, 600, 18, fg);
      title(ctx, s.f.nome, ax + 44, 680, aw - 88, 58, fg, { weight: 700 });
      const fn = String(s.f.funcao).trim().toLowerCase(), pw = (aw - 88 - 3 * 14) / 4;
      roles.forEach((ro, i) => drawPanel(ctx, PANEL.preset({ w: pw, h: pw * .55, n: String(i + 1), on: ro === fn, label: ro }), ax + 44 + i * (pw + 14), 820, 1, fg, 2.6));
      drawPanel(ctx, PANEL.display({ w: aw - 88, h: 64, label: 'acesso', text: fn || 'função' }), ax + 44, 960, 1, fg, 2.6);
      ctx.restore();
      ctx.strokeStyle = C.calpha; ctx.lineWidth = 2; ctx.strokeRect(bx + 1, 1, bw - 2, H - 2);
      fill(ctx, '#000', bx + bw / 2 - 70, 40, 140, 26);
      mono(ctx, 'credencial', bx + 44, 150, 18, C.c70);
      title(ctx, s.f.evento, bx + 44, 230, bw - 88, 52, '#000', { weight: 700 });
      ['uso pessoal e intransferível', 'apresente na entrada', 'em caso de perda, procure a produção'].forEach((t, i) => mono(ctx, t, bx + 44, 560 + i * 50, 16, '#000', { tr: .1 }));
      drawPanel(ctx, PANEL.track({ w: bw - 88 - 250, h: 50, text: 'gelohub.com.br' }), bx + 44, 935, 1, '#000', 2.4);
      { const lw = 200, SW = lw / .9; logo(ctx, { version: 'preto', dark: false, euler: E.frontal, cx: bx + bw - 30 - SW / 2, cy: 960, width: lw }); }
    },
  },
  {
    id: 'serie', name: 'Série de posts 1:1 · ×3', W: 3320, H: 1080, keys: ['serie'], wide: true, parts: [[0, 0, 1080, 1080], [1120, 0, 1080, 1080], [2240, 0, 1080, 1080]],
    note: 'numa série, as cores podem se alternar; cada post tem uma só',
    fields: { titulo: 'Desde 2022.', info: 'arte · audiovisual · cultura' },
    draw(ctx, W, H, s, r) {
      const u = 1, P = this.parts, bgs = ['azul', 'vermelho', 'alpha'];
      fill(ctx, '#fff', 0, 0, W, H);
      const eul = angle(r, ['frontal'], 1.2), lw = W * (1.0 + r() * .35), cx = W * (.5 + jit(r, .06)), cy = H * (.5 + jit(r, .12));
      P.forEach(([x, y, w, h], i) => {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        if (bgs[i] === 'alpha') alpha(ctx, x, y, w, h, w / 64); else fill(ctx, C[bgs[i]], x, y, w, h);
        const dark = bgs[i] !== 'alpha';
        logo(ctx, { version: dark ? 'branco' : 'preto', dark, euler: eul, cx, cy, width: lw });
        const fg = dark ? '#fff' : '#000';
        mono(ctx, `0${i + 1} / 03`, x + 48, y + 74, 22, fg);
        mono(ctx, 'GELO', x + w - 48, y + 74, 22, fg, { align: 'right', weight: 600 });
        if (i === 0) title(ctx, s.f.titulo, x + 48, y + h - 56, w - 96, 96, fg, { anchor: 'bottom' });
        if (i === 2) mono(ctx, s.f.info, x + 48, y + h - 56, 22, fg);
        ctx.restore();
      });
    },
  },
  {
    id: 'perfil', name: 'Avatar + capas de destaque', W: 1800, H: 600, keys: ['azul', 'vermelho', 'neutro'], wide: true, sizeLabel: '5 imagens · 1080 × 1080',
    note: 'baixa 5 PNG quadrados de 1080 px: o Instagram recorta o círculo',
    fields: { destaques: 'projetos, agenda, bastidores, contato' },
    // cada círculo é uma imagem quadrada: paint(ctx, cx, cy, d) desenha o conteúdo de um quadrado de lado d
    items(s, r) {
      const K = KEY[s.key], labels = s.f.destaques.split(',').map(t => t.trim()).slice(0, 4);
      const out = [{ label: 'avatar', cx: 260, cy: 270, d: 400, paint: (ctx, cx, cy, d) => {
        fill(ctx, K.bg, cx - d / 2, cy - d / 2, d, d);
        logo(ctx, { version: ver(K), dark: K.dark, euler: E.frontal, cx, cy: cy + d * .015, width: d * .82 });
      } }];
      const letterX = [-605, -172, 202, 598], bgs = [K.bg, '#000', 'alpha', K.bg], eul = angle(r, ['frontal'], .8);
      letterX.forEach((lx, i) => {
        const dark = bgs[i] !== 'alpha' && !(bgs[i] === K.bg && !K.dark);
        out.push({ label: labels[i] || `destaque ${i + 1}`, cx: 640 + i * 300, cy: 270, d: 280, paint: (ctx, cx, cy, d) => {
          if (bgs[i] === 'alpha') alpha(ctx, cx - d / 2, cy - d / 2, d, d, d / 16); else fill(ctx, bgs[i], cx - d / 2, cy - d / 2, d, d);
          const lw = d * 3.9;
          logo(ctx, { version: dark ? 'branco' : 'preto', dark, euler: eul, cx: cx - lx / 1588 * lw * .95, cy: cy + d * .03, width: lw });
        } });
      });
      return out;
    },
    draw(ctx, W, H, s, r) {
      fill(ctx, '#fff', 0, 0, W, H);
      for (const it of this.items(s, r)) {
        ctx.save(); ctx.beginPath(); ctx.arc(it.cx, it.cy, it.d / 2, 0, Math.PI * 2); ctx.clip(); it.paint(ctx, it.cx, it.cy, it.d); ctx.restore();
        ctx.beginPath(); ctx.arc(it.cx, it.cy, it.d / 2, 0, Math.PI * 2); ctx.strokeStyle = C.calpha; ctx.lineWidth = 2; ctx.stroke();
        mono(ctx, it.label, it.cx, it.cy + it.d / 2 + 56, 18, '#000', { align: 'center' });
      }
    },
    // exporta cada círculo como um quadrado inteiro de 1080 px, com o mesmo ajuste de logo da prévia
    exportSquares(st) {
      const S = 1080, items = this.items(st, rng(st.seed));
      return items.map((it, i) => {
        const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), k = this.W / it.d;
        CUR = { ...st, _done: i > 0, L: { ...st.L, dx: st.L.dx * k, dy: st.L.dy * k } };
        this.items(st, rng(st.seed))[i].paint(c.getContext('2d'), S / 2, S / 2, S);
        CUR = null;
        return { c, label: it.label };
      });
    },
  },
  {
    id: 'cartaz', name: 'Cartaz A3', W: 1240, H: 1754, keys: ['azul', 'vermelho', 'neutro'],
    fields: { titulo: 'Mostra de processos', data: '17.05', hora: '16h', local: 'Centro · SP', entrada: 'gratuita' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1080, fg = K.fg;
      fill(ctx, K.bg, 0, 0, W, H);
      const L = logo(ctx, { version: K.dark ? 'branco' : 'contorno', dark: K.dark, euler: angle(r, ['tres4', 'ascendente', 'oficial'], 1.8), cx: W * (.5 + jit(r, .1)), cy: H * (.47 + jit(r, .05)), width: s.arm ? W * .8 : W * (1.3 + r() * .4) });
      title(ctx, s.f.titulo, 48 * u, 170 * u, W - 96 * u, 150 * u, fg);
      const gy = H - 330 * u, cw = (W - 96 * u) / 2;
      [['data', s.f.data], ['hora', s.f.hora], ['local', s.f.local], ['entrada', s.f.entrada]].forEach(([k, v], i) => {
        const x = 48 * u + (i % 2) * cw, y = gy + Math.floor(i / 2) * 140 * u;
        fill(ctx, fg, x, y, cw - (i % 2 ? 0 : 12 * u), 2 * u);
        mono(ctx, k, x, y + 40 * u, 18 * u, fg);
        mono(ctx, v, x, y + 104 * u, 46 * u, fg, { tr: .06 });
      });
      mono(ctx, 'gelohub.com.br', 48 * u, H - 40 * u, 18 * u, fg);
      mono(ctx, 'GELO · produtora criativa brasileira', W - 48 * u, H - 40 * u, 18 * u, fg, { align: 'right' });
    },
  },
  {
    id: 'site', name: 'Site · topo da home 16:9', W: 1920, H: 1080, keys: ['azul', 'vermelho', 'neutro'], wide: true,
    fields: { titulo: 'Produtora criativa brasileira.' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1920;
      if (s.key === 'neutro') alpha(ctx, 0, 0, W, H, W / 64); else fill(ctx, K.bg, 0, 0, W, H);
      const fg = s.key === 'neutro' ? '#000' : '#fff';
      const L = logo(ctx, { version: s.key === 'vermelho' ? 'lava' : ver(K), dark: K.dark, euler: angle(r, ['oficial', 'ascendente']), cx: W * (.5 + jit(r, .05)), cy: H * .47, width: W * (s.arm ? .46 : .58) });
      ctx.font = `700 34px ${SANS}`; ctx.fillStyle = fg; ctx.fillText('GELO', 64 * u, 82 * u);
      ['projetos', 'sobre', 'agenda', 'contato'].forEach((t, i) => mono(ctx, t, W - 64 * u - (3 - i) * 190 * u, 80 * u, 20 * u, fg, { align: 'right' }));
      title(ctx, s.f.titulo, 64 * u, H - 64 * u, W * .45, 64 * u, fg, { anchor: 'bottom', weight: 700 });
      mono(ctx, 'role ↓', W - 64 * u, H - 64 * u, 20 * u, fg, { align: 'right' });
    },
  },
  {
    id: 'slide', name: 'Apresentação · slide 16:9', W: 1920, H: 1080, keys: ['azul', 'vermelho', 'neutro'], wide: true,
    fields: { num: '03', titulo: 'Da tipografia ao objeto.', info: 'O logo não é escrito, é construído: as letras viraram blocos.' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], u = W / 1920, px = W * (.56 + jit(r, .04));
      fill(ctx, '#fff', 0, 0, W, H);
      ctx.save(); ctx.beginPath(); ctx.rect(px, 0, W - px, H); ctx.clip();
      if (s.key === 'neutro') alpha(ctx, px, 0, W - px, H, W / 64); else fill(ctx, K.bg, px, 0, W - px, H);
      logo(ctx, { version: s.key === 'neutro' ? 'preto' : 'vazado', dark: K.dark, euler: angle(r, ['tres4', 'ascendente', 'oficial'], 1.5), cx: px + (W - px) * (.3 + r() * .4), cy: H * (.5 + jit(r, .15)), width: W * (.75 + r() * .3) });
      ctx.restore();
      mono(ctx, `${s.f.num} / 12`, 80 * u, 100 * u, 22 * u, '#000');
      mono(ctx, 'GELO · MIV', px - 60 * u, 100 * u, 22 * u, C.c70, { align: 'right' });
      const t = title(ctx, s.f.titulo, 80 * u, 520 * u, px - 160 * u, 104 * u, '#000', { weight: 700 });
      para(ctx, s.f.info, 80 * u, t.bottom + 90 * u, px - 220 * u, 24 * u, C.c70);
      mono(ctx, 'gelohub.com.br', 80 * u, H - 70 * u, 18 * u, '#000');
    },
  },
  {
    id: 'cartao', name: 'Cartão de visita · frente e verso', W: 2160, H: 600, keys: ['azul', 'vermelho', 'neutro'], wide: true, parts: [[0, 0, 1050, 600], [1110, 0, 1050, 600]],
    fields: { nome: 'Nome Sobrenome', cargo: 'direção criativa', email: 'nome@gelohub.com.br', tel: '+55 11 90000 0000' },
    draw(ctx, W, H, s, r) {
      const K = KEY[s.key], [[ax, , aw], [bx, , bw]] = this.parts;
      fill(ctx, '#fff', 0, 0, W, H);
      ctx.save(); ctx.beginPath(); ctx.rect(ax, 0, aw, H); ctx.clip();
      if (s.key === 'neutro') alpha(ctx, ax, 0, aw, H, aw / 64); else fill(ctx, K.bg, ax, 0, aw, H);
      logo(ctx, { version: ver(K), dark: K.dark, euler: angle(r, ['frontal', 'ascendente', 'oficial'], 1.2), cx: ax + aw * (.5 + jit(r, .2)), cy: H * (.5 + jit(r, .2)), width: aw * (1.3 + r() * .7) });
      ctx.restore();
      ctx.strokeStyle = C.calpha; ctx.lineWidth = 2; ctx.strokeRect(bx + 1, 1, bw - 2, H - 2);
      title(ctx, s.f.nome, bx + 56, 120, bw - 112, 52, '#000', { weight: 700 });
      mono(ctx, s.f.cargo, bx + 56, 176, 18, C.c70);
      mono(ctx, s.f.email, bx + 56, H - 120, 18, '#000', { tr: .06 });
      mono(ctx, s.f.tel, bx + 56, H - 82, 18, '#000', { tr: .06 });
      mono(ctx, 'gelohub.com.br', bx + 56, H - 44, 18, '#000', { tr: .06 });
      logo(ctx, { version: 'preto', dark: false, euler: E.frontal, cx: bx + bw - 170, cy: H - 96, width: 220 });
    },
  },
  {
    id: 'folder', name: 'Folder A5', W: 1240, H: 1748, keys: ['vermelho', 'neutro', 'azul'], note: 'no azul, a faixa de lava vira gelo (alpha)',
    fields: { texto: 'Somos a GELO, um hub de produção criativa autenticamente brasileiro que, desde 2022, conecta, cria, produz e dirige criativos e criações para desenvolver e realizar projetos artísticos, audiovisuais e culturais. Atuamos entre a concepção e a execução, reunindo pesquisas, repertórios, linguagens e profissionais para viabilizar novas experiências coletivas.' },
    draw(ctx, W, H, s, r) {
      const u = W / 1080;
      fill(ctx, '#fff', 0, 0, W, H);
      logo(ctx, { version: 'preto', dark: false, euler: angle(r, ['oficial', 'ascendente', 'frontal']), cx: W / 2, cy: 250 * u, width: W * .82 });
      const by = 470 * u, bh = 330 * u;
      if (s.key === 'azul') { alpha(ctx, 0, by, W, bh, W / 64); fill(ctx, C.azul, W * .18, by + bh * .18, W * .64, bh * .64); }
      else lava(ctx, 0, by, W, bh, r);
      para(ctx, s.f.texto, 120 * u, by + bh + 150 * u, W - 240 * u, 27 * u, '#000', { justify: true, lh: 1.6 });
      fill(ctx, s.key === 'vermelho' ? C.vermelho : s.key === 'azul' ? C.azul : '#000', 0, H - 120 * u, W, 120 * u);
      mono(ctx, 'gelohub.com.br', W / 2, H - 50 * u, 26 * u, '#fff', { align: 'center' });
    },
  },
];

// ---------- interface ----------
const host = document.getElementById('tpls');
const LABEL = { azul: 'azul', vermelho: 'vermelho', neutro: 'neutras', serie: 'azul · vermelho · alpha' };
const FIELD = { projeto: 'projeto', linhas: 'créditos (função: nome, um por linha)', e1: 'etapa 1', e2: 'etapa 2', e3: 'etapa 3', evento: 'evento', funcao: 'função (produção, artista, imprensa, equipe)', d1: 'data 1', d2: 'data 2', d3: 'data 3', d4: 'data 4', vol: 'volume', titulo: 'título', info: 'info', sub: 'subtítulo', data: 'data', hora: 'hora', local: 'local', entrada: 'entrada', destaques: 'destaques (vírgula)', num: 'nº', nome: 'nome', cargo: 'cargo', email: 'e-mail', tel: 'telefone', texto: 'texto' };
const cards = TPLS.map((T, i) => {
  const st = { key: T.keys[0], armFrom: 'off', armPose: 'auto', armCor: 'auto', armFlip: false, shape: 'off', lava: false, seed: 1000 + i * 77, f: { ...T.fields }, L: { q: new THREE.Quaternion(), dx: 0, dy: 0, s: 1 }, F: { dx: 0, dy: 0, s: 1 }, mode: 'girar' };
  const el = document.createElement('article');
  el.className = 'tpl' + (T.wide ? ' wide' : '');
  el.innerHTML = `
    <header><b>${T.name}</b><span class="mono">${T.sizeLabel || `${T.W} × ${T.H}${T.parts ? ' · ' + T.parts.length + ' peças' : ''}`}</span></header>
    <div class="tpl-cv"><canvas width="${T.W}" height="${T.H}" aria-label="${T.name}"></canvas></div>
    <div class="tpl-ctl">
      <div class="chips keys">${T.keys.map(k => `<button data-k="${k}" class="${k === st.key ? 'on' : ''}">${LABEL[k]}</button>`).join('')}</div>
      <div class="tpl-as"><span class="mono">assets</span>
        <label class="mono">braço <select data-as="armFrom"><option value="off">sem</option>${Object.entries(ENTRADAS).map(([k, e]) => `<option value="${k}">${e.nome}</option>`).join('')}</select></label>
        <label class="mono">pose <select data-as="armPose"><option value="auto">sorteada</option>${Object.entries(ARMS).map(([n, a]) => `<option value="${n}">${a.name}</option>`).join('')}</select></label>
        <button class="lvb" data-flip>espelhar</button>
        <label class="mono">cor <select data-as="armCor"><option value="auto">auto</option><option value="cinza">cinza</option><option value="branco">branco</option></select></label>
        <label class="mono">forma <select data-as="shape"><option value="off">sem</option><option value="barras">barras</option><option value="circulo">círculo</option><option value="botao">botão</option><option value="moldura">moldura</option><option value="onda">onda</option></select></label>
        <label class="mono">tamanho da forma <input type="range" min="30" max="300" value="100" data-fsize aria-label="Tamanho da forma"></label>
        <button class="lvb" data-lava>+ lava</button></div>
      <div class="tpl-f">${Object.keys(T.fields).map(k => `<label class="mono">${FIELD[k] || k}${k === 'texto' || k === 'linhas' ? `<textarea data-f="${k}" rows="3"></textarea>` : `<input data-f="${k}">`}</label>`).join('')}</div>
      <div class="tpl-mv"><span class="mono">logo · arraste na peça</span><div class="chips"><button data-mv="girar" class="on">girar</button><button data-mv="mover">mover</button><button data-mv="forma" title="arrastar move a forma do kit">forma</button><button data-zero>zerar</button></div><label class="mono">tamanho <input type="range" min="40" max="220" value="100" data-size aria-label="Tamanho do logo"></label></div>
      <div class="tpl-b"><button class="btn" data-remix>remixar</button><button class="btn ghost" data-exp>baixar PNG</button></div>
      ${T.note ? `<p class="mono small dim">${T.note}</p>` : ''}
    </div>`;
  host.appendChild(el);
  el.querySelectorAll('[data-f]').forEach(inp => { inp.value = st.f[inp.dataset.f]; });
  setTimeout(() => syncLava(), 0);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  let pending = 0;
  const draw = () => { ctx.clearRect(0, 0, T.W, T.H); st._done = false; CUR = st; T.draw(ctx, T.W, T.H, st, rng(st.seed)); CUR = null; };
  // lava só com vermelho ou neutras: no azul o botão desliga
  const syncLava = () => { const b = el.querySelector('[data-lava]'), off = st.key === 'azul' || st.key === 'serie'; b.disabled = off; b.title = off ? 'a lava não divide peça com o Azul Gelo' : ''; if (off && st.lava) { st.lava = false; b.classList.remove('on'); b.textContent = '+ lava'; } };
  const later = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(draw); };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { st.key = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); syncLava(); later(); }
    else if ('flip' in b.dataset) { st.armFlip = !st.armFlip; b.classList.toggle('on', st.armFlip); later(); }
    else if ('lava' in b.dataset) { if (b.disabled) return; st.lava = !st.lava; b.classList.toggle('on', st.lava); b.textContent = st.lava ? 'tirar lava' : '+ lava'; later(); }
    else if ('remix' in b.dataset) { st.seed = (Math.random() * 1e9) | 0; later(); }
    else if (b.dataset.mv) { st.mode = b.dataset.mv; el.querySelectorAll('[data-mv]').forEach(x => x.classList.toggle('on', x === b)); }
    else if ('zero' in b.dataset) { st.L = { q: new THREE.Quaternion(), dx: 0, dy: 0, s: 1 }; st.F = { dx: 0, dy: 0, s: 1 }; el.querySelector('[data-size]').value = 100; el.querySelector('[data-fsize]').value = 100; later(); }
    else if ('exp' in b.dataset) exportCard(T, cv, st);
  });
  el.addEventListener('input', e => {
    if ('size' in e.target.dataset) { st.L.s = e.target.value / 100; later(); return; }
    if ('fsize' in e.target.dataset) { st.F.s = e.target.value / 100; later(); return; }
    const as = e.target.dataset.as; if (as) {
      st[as] = e.target.value;
      // escolher a pose já define de onde o braço vem
      // escolher a pose ajusta a entrada para a família dela, mantendo o lado escolhido
      if (as === 'armPose' && st.armPose !== 'auto') { const side = ENTRADAS[st.armFrom] ? ENTRADAS[st.armFrom].side : 1; st.armFrom = entradaDe(ARMS[st.armPose].from, side); el.querySelector('[data-as="armFrom"]').value = st.armFrom; }
      if (as === 'armFrom' && st.armPose !== 'auto' && ENTRADAS[st.armFrom] && ARMS[st.armPose].from !== ENTRADAS[st.armFrom].v) { st.armPose = 'auto'; el.querySelector('[data-as="armPose"]').value = 'auto'; }
      st.arm = st.armFrom !== 'off'; later(); return;
    }
    const k = e.target.dataset.f; if (k) { st.f[k] = e.target.value; later(); }
  });
  // arrastar na peça: girar em 3D ou mover
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  let last = null;
  cv.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); cv.classList.add('grab'); });
  cv.addEventListener('pointermove', e => {
    if (!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
    if (st.mode === 'forma') { const k = 1 / cv.getBoundingClientRect().width; st.F.dx += dx * k; st.F.dy += dy * k; }
    else if (st.mode === 'mover' || e.shiftKey) { const k = 1 / cv.getBoundingClientRect().width; st.L.dx += dx * k; st.L.dy += dy * k; }
    else { qa.setFromAxisAngle(AY, dx * .012); qb.setFromAxisAngle(AX, dy * .012); st.L.q.premultiply(qa).premultiply(qb).normalize(); }
    later();
  });
  // regra do manual: o logo nunca fica ilegível. Se soltar de costas, de lado ou de cabeça para baixo, ele volta.
  const OFQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(...E.oficial)), _bq = new THREE.Quaternion(), _t = new THREE.Quaternion(), _f = new THREE.Vector3(), _u = new THREE.Vector3();
  const legible = () => { const base = st._base ? _bq.setFromEuler(new THREE.Euler(...st._base)) : OFQ; _t.copy(st.L.q).multiply(base); _f.set(0, 0, 1).applyQuaternion(_t); _u.set(0, 1, 0).applyQuaternion(_t); return _f.z > .45 && _u.y > .6; };
  const settle = () => {
    if (legible()) return;
    const from = st.L.q.clone(), to = new THREE.Quaternion(), t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 3); st.L.q.slerpQuaternions(from, to, e); draw(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const up = () => { if (!last) return; last = null; cv.classList.remove('grab'); if (st.mode === 'girar') settle(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return { draw, el, T };
});

function download(c, name) { const a = document.createElement('a'); a.download = name; a.href = c.toDataURL('image/png'); a.click(); }
function exportCard(T, cv, st) {
  const base = `gelo-${T.id}-${st.key}`;
  if (T.transparent) { const c = Object.assign(document.createElement('canvas'), { width: T.W, height: T.H }); const ex = { ...st, exporting: true, _done: false }; CUR = ex; T.draw(c.getContext('2d'), T.W, T.H, ex, rng(st.seed)); CUR = null; download(c, base + '.png'); toast('PNG transparente exportado'); return; }
  if (T.exportSquares) { T.exportSquares(st).forEach(({ c, label }, i) => setTimeout(() => download(c, `${base}-${String(label).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`), 250 * i)); toast('5 PNG quadrados exportados'); return; }
  if (!T.parts) download(cv, base + '.png');
  else T.parts.forEach(([x, y, w, h], i) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, w, h); download(c, `${base}-${i + 1}.png`); });
  toast('PNG exportado');
}

// desenha quando as fontes, a lava e os braços estiverem prontos; só quando a seção chega perto da tela
let started = false;
async function start() {
  if (started) return; started = true;
  await document.fonts.ready;
  await lavaReady;
  LAVA = await loadImg(LAVA_SRC);
  await Promise.all(Object.values(armImgs).map(im => im.decode().catch(() => {})));
  for (const c of cards) { c.draw(); await new Promise(r => setTimeout(r, 0)); }
}
new IntersectionObserver(([en]) => { if (en.isIntersecting) start(); }, { rootMargin: '600px' }).observe(host);

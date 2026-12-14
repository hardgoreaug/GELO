// GELO · MIV — kit "painel": formas em outline inspiradas nos sons automotivos dos anos 2000.
// Cada forma é uma lista de operações (traço, preenchimento, texto) que vira SVG (para baixar)
// ou é desenhada num canvas (templates). Só contorno: o único preenchimento é o LED aceso.

const TAN = Math.tan(14 * Math.PI / 180);
const f = n => +n.toFixed(2);

// retângulo com raios por canto [tl, tr, br, bl], opcionalmente inclinado (skew), como caminho SVG
function rrect(x, y, w, h, [tl, tr, br, bl], skew = 0) {
  const pts = [];
  const arc = (cx, cy, r, a0, a1) => { const n = Math.max(2, Math.ceil(r / 3)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  const P = Math.PI;
  arc(x + tl, y + tl, tl, P, P * 1.5);
  arc(x + w - tr, y + tr, tr, P * 1.5, P * 2);
  arc(x + w - br, y + h - br, br, 0, P * .5);
  arc(x + bl, y + h - bl, bl, P * .5, P);
  const cy = y + h / 2;
  return 'M' + pts.map(([px, py]) => `${f(px - (py - cy) * skew)},${f(py)}`).join('L') + 'Z';
}
const line = (x1, y1, x2, y2) => `M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}`;
const circ = (cx, cy, r) => `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0`;

// ---------- formas ----------
export const PANEL = {
  // botão de preset inclinado, com número e LED
  preset({ w = 120, h = 64, n = '1', on = false, label = '' } = {}) {
    const ops = [{ p: rrect(2, 2, w - 4, h - 4, [h * .42, h * .1, h * .42, h * .1], TAN) }];
    const lx = w * .56, ly = h / 2 - h * .045, lw = w * .2, lh = h * .09;
    ops.push({ t: n, x: w * .4, y: h / 2 + h * .17, size: h * .46, anchor: 'end', weight: 700, tr: 0 });
    ops.push(on ? { fp: rrect(lx, ly, lw, lh, [lh / 2, lh / 2, lh / 2, lh / 2]), glow: true } : { p: rrect(lx, ly, lw, lh, [lh / 2, lh / 2, lh / 2, lh / 2]), thin: true });
    if (label) ops.push({ t: label, x: w / 2, y: h + h * .42, size: h * .18, anchor: 'middle', dim: true });
    return { w, h: label ? h * 1.6 : h, ops };
  },
  // visor com rótulo pequeno à esquerda
  display({ w = 520, h = 70, label = 'mode', text = '01 · preto' } = {}) {
    return { w, h, ops: [
      { p: rrect(2, 2, w - 4, h - 4, [h * .14, h * .14, h * .14, h * .14]) },
      { t: label, x: h * .32, y: h / 2 + h * .08, size: h * .17, dim: true, tr: .2 },
      { t: text, x: w / 2 + h * .4, y: h / 2 + h * .15, size: h * .36, anchor: 'middle', tr: .32 },
    ] };
  },
  // equalizador de barras segmentadas, só contorno
  eq({ w = 520, h = 200, bars = 24, segs = 12, levels = null, seed = 7 } = {}) {
    const ops = [], gap = w / bars, bw = gap * .62, sh = h / segs, s = sh * .6;
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < bars; i++) {
      const lv = levels ? levels[i] : Math.round((.25 + .75 * Math.abs(Math.sin(i * .55 + 1)) * (.55 + .45 * rnd())) * segs);
      const x = i * gap + (gap - bw) / 2;
      for (let j = 0; j < lv; j++) ops.push({ p: rrect(x, h - (j + 1) * sh + (sh - s) / 2, bw, s, [1, 1, 1, 1]), thin: true });
      const pk = Math.min(segs - 1, lv + 1); ops.push({ p: line(x, h - pk * sh - sh / 2, x + bw, h - pk * sh - sh / 2), thin: true });
    }
    return { w, h, ops };
  },
  // knob de sintonia com setas
  knob({ d = 220, angle = -40, label = 'tune' } = {}) {
    const c = d / 2, R = d / 2 - 2, ops = [{ p: circ(c, c, R) }, { p: circ(c, c, R * .62) }, { p: circ(c, c, R * .52), thin: true }];
    for (let i = 0; i <= 20; i++) { const a = (135 + i * 13.5) * Math.PI / 180, r1 = R * .78, r2 = R * (i % 5 ? .84 : .9); ops.push({ p: line(c + r1 * Math.cos(a), c + r1 * Math.sin(a), c + r2 * Math.cos(a), c + r2 * Math.sin(a)), thin: true }); }
    const a = (angle - 90) * Math.PI / 180; ops.push({ p: line(c + R * .18 * Math.cos(a), c + R * .18 * Math.sin(a), c + R * .48 * Math.cos(a), c + R * .48 * Math.sin(a)) });
    const tri = (ang) => { const t = ang * Math.PI / 180, r0 = R * .7, s = R * .07, px = c + r0 * Math.cos(t), py = c + r0 * Math.sin(t), nx = Math.cos(t), ny = Math.sin(t);
      return `M${f(px + nx * s)},${f(py + ny * s)}L${f(px - ny * s - nx * s * .6)},${f(py + nx * s - ny * s * .6)}L${f(px + ny * s - nx * s * .6)},${f(py - nx * s - ny * s * .6)}Z`; };
    [0, 90, 180, 270].forEach(t => ops.push({ p: tri(t), thin: true }));
    ops.push({ t: label, x: c, y: c + R * .3, size: R * .13, anchor: 'middle', dim: true, tr: .2 });
    return { w: d, h: d, ops };
  },
  // ←—— CD 05  1'44 ——→
  track({ w = 640, h = 60, text = "CD 05  1'44" } = {}) {
    const y = h / 2, a = h * .22, size = Math.min(h * .55, (w * .66) / (text.length * .72)), tw = text.length * size * .72;
    return { w, h, ops: [
      { p: line(4, y, w / 2 - tw / 2 - h * .3, y) + `M${4 + a},${y - a}L4,${y}L${4 + a},${y + a}` },
      { p: line(w / 2 + tw / 2 + h * .3, y, w - 4, y) + `M${w - 4 - a},${y - a}L${w - 4},${y}L${w - 4 - a},${y + a}` },
      { t: text, x: w / 2, y: y + size * .36, size, anchor: 'middle', tr: .12 },
    ] };
  },
  // onda de sub/delay
  wave({ w = 260, h = 90, cycles = 2.5 } = {}) {
    let d = ''; for (let i = 0; i <= 120; i++) { const x = 6 + (w - 12) * i / 120, y = h / 2 - Math.sin(i / 120 * cycles * Math.PI * 2) * (h / 2 - 6); d += (i ? 'L' : 'M') + `${f(x)},${f(y)}`; }
    return { w, h, ops: [{ p: d }] };
  },
  // moldura frontal do aparelho, com janela do visor
  faceplate({ w = 1000, h = 300 } = {}) {
    const r = h * .16, b = h * .06;
    // topo e base levemente abaulados, sempre dentro do enquadramento (o pico da curva fica em y = 2)
    const c = 4 - b, cb = h - 4 + b;
    const outer = `M${r},${b}Q${w / 2},${c} ${w - r},${b}Q${w - 2},${b} ${w - 2},${b + r}L${w - 2},${h - b - r}Q${w - 2},${h - b} ${w - r},${h - b}Q${w / 2},${cb} ${r},${h - b}Q2,${h - b} 2,${h - b - r}L2,${b + r}Q2,${b} ${r},${b}Z`;
    return { w, h, ops: [
      { p: outer },
      { p: rrect(w * .16, h * .2, w * .68, h * .52, [h * .1, h * .1, h * .1, h * .1]) },
      { p: rrect(w * .035, h * .2, w * .085, h * .6, [h * .14, h * .03, h * .14, h * .03], TAN), thin: true },
      { p: rrect(w * .88, h * .2, w * .085, h * .6, [h * .03, h * .14, h * .03, h * .14], -TAN), thin: true },
      { p: line(w * .2, h * .84, w * .8, h * .84), thin: true },
      ...Array.from({ length: 6 }, (_, i) => ({ p: circ(w * (.26 + i * .096), h * .84, h * .028), thin: true })),
    ] };
  },
  // disco
  disc({ d = 160 } = {}) {
    const c = d / 2; return { w: d, h: d, ops: [{ p: circ(c, c, c - 2) }, { p: circ(c, c, c * .72), thin: true }, { p: circ(c, c, c * .5), thin: true }, { p: circ(c, c, c * .16) }] };
  },
  // barra de volume em degraus
  volume({ w = 420, h = 80, n = 16, v = 11 } = {}) {
    const gap = w / n, ops = [];
    for (let i = 0; i < n; i++) { const bh = h * (.25 + .75 * i / (n - 1)), x = i * gap + gap * .15; ops.push(i < v ? { p: rrect(x, h - bh, gap * .7, bh, [2, 2, 2, 2]) } : { p: rrect(x, h - bh, gap * .7, bh, [2, 2, 2, 2]), thin: true, dimStroke: true }); }
    return { w, h, ops };
  },
};

// ---------- saída ----------
export function toSVG(shape, { color = '#000', sw = 2.5, font = 'Geist Mono, monospace' } = {}) {
  const { w, h, ops } = shape;
  const body = ops.map(o => {
    if (o.p) return `<path d="${o.p}" stroke-width="${o.thin ? sw * .6 : sw}"${o.dimStroke ? ' stroke-opacity=".35"' : ''}/>`;
    if (o.fp) return `<path d="${o.fp}" fill="${color}" stroke="none"/>`;
    if (o.t != null) return `<text x="${f(o.x)}" y="${f(o.y)}" font-size="${f(o.size)}" font-weight="${o.weight || 400}" letter-spacing="${f((o.tr ?? .18) * o.size)}" text-anchor="${o.anchor || 'start'}" fill="${color}"${o.dim ? ' fill-opacity=".55"' : ''} stroke="none">${String(o.t).toUpperCase().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
    return '';
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-linecap="round" font-family="${font}">${body}</svg>`;
}

// desenha no canvas: x, y = canto superior esquerdo; scale multiplica o tamanho da forma
export function drawPanel(ctx, shape, x, y, scale, color, sw = 2.5) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const o of shape.ops) {
    if (o.p) { ctx.globalAlpha = o.dimStroke ? .35 : 1; ctx.lineWidth = (o.thin ? sw * .6 : sw); ctx.stroke(new Path2D(o.p)); ctx.globalAlpha = 1; }
    else if (o.fp) { if (o.glow) { ctx.shadowColor = color; ctx.shadowBlur = 10; } ctx.fill(new Path2D(o.fp)); ctx.shadowBlur = 0; }
    else if (o.t != null) {
      ctx.globalAlpha = o.dim ? .55 : 1;
      ctx.font = `${o.weight || 400} ${o.size}px "Geist Mono", monospace`; ctx.textBaseline = 'alphabetic';
      const t = String(o.t).toUpperCase(), tr = (o.tr ?? .18) * o.size, ws = [...t].map(c => ctx.measureText(c).width);
      const tot = ws.reduce((a, b) => a + b, 0) + tr * (ws.length - 1);
      let cx = o.anchor === 'middle' ? o.x - tot / 2 : o.anchor === 'end' ? o.x - tot : o.x;
      [...t].forEach((c, i) => { ctx.fillText(c, cx, o.y); cx += ws[i] + tr; });
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// ---------- biblioteca interativa (capítulo Assets) ----------
const host = document.getElementById('painel');
if (host) {
  const BG = { nevoa: ['#EEEEEE', '#000'], preto: ['#000', '#fff'], azul: ['#1801AB', '#fff'], vermelho: ['#E2231A', '#fff'] };
  let bg = 'nevoa', presetOn = 0, dispText = '01 · gelo', knobA = -40, eqLv = null, t0 = 0;
  const items = [
    { id: 'faceplate', name: 'moldura', make: () => PANEL.faceplate({ w: 900, h: 270 }), wide: true },
    { id: 'display', name: 'visor', make: () => PANEL.display({ w: 620, h: 80, label: 'mode', text: dispText }), edit: true },
    { id: 'presets', name: 'presets 1–4', make: () => {
      const ps = [0, 1, 2, 3].map(i => PANEL.preset({ w: 130, h: 70, n: String(i + 1), on: i === presetOn, label: ['projetos', 'agenda', 'sobre', 'contato'][i] }));
      return { w: 4 * 142, h: ps[0].h, ops: ps.flatMap((p, i) => p.ops.map(o => shift(o, i * 142, 0))) };
    }, presets: true },
    { id: 'eq', name: 'equalizador', make: () => PANEL.eq({ w: 620, h: 180, bars: 26, segs: 12, levels: eqLv }), wide: false },
    { id: 'knob', name: 'knob', make: () => PANEL.knob({ d: 220, angle: knobA }), knob: true },
    { id: 'track', name: 'faixa', make: () => PANEL.track({ w: 620, h: 60, text: "GELO 05  1'44" }) },
    { id: 'wave', name: 'onda', make: () => PANEL.wave({ w: 280, h: 100 }) },
    { id: 'volume', name: 'volume', make: () => PANEL.volume({ w: 420, h: 90 }) },
    { id: 'disc', name: 'disco', make: () => PANEL.disc({ d: 160 }) },
  ];
  host.innerHTML = `<div class="chips" id="painel-bg">${Object.keys(BG).map(k => `<button data-pbg="${k}" class="${k === bg ? 'on' : ''}">${k === 'nevoa' ? 'névoa' : k}</button>`).join('')}</div>
    <div class="painel-grid">${items.map(it => `<figure class="pn ${it.wide ? 'wide' : ''}" data-id="${it.id}"><div class="pn-art"></div><figcaption><span class="mono">${it.name}</span>${it.edit ? '<input class="pn-in" maxlength="18" aria-label="Texto do visor">' : ''}<button class="mono pn-dl">svg ↓</button></figcaption></figure>`).join('')}</div>`;
  const inp = host.querySelector('.pn-in'); inp.value = dispText;
  const render = id => {
    const it = items.find(x => x.id === id), [b, c] = BG[bg], fig = host.querySelector(`[data-id="${id}"]`);
    fig.querySelector('.pn-art').style.background = b;
    fig.querySelector('.pn-art').innerHTML = toSVG(it.make(), { color: c });
  };
  const all = () => items.forEach(it => render(it.id));
  all();
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pbg) { bg = b.dataset.pbg; host.querySelectorAll('[data-pbg]').forEach(x => x.classList.toggle('on', x === b)); all(); return; }
    if (b.classList.contains('pn-dl')) {
      const id = b.closest('figure').dataset.id, it = items.find(x => x.id === id);
      const blob = new Blob([toSVG(it.make(), { color: '#000' })], { type: 'image/svg+xml' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `gelo-painel-${id}.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
  });
  // presets: toque acende o LED
  host.querySelector('[data-id="presets"] .pn-art').addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect(); presetOn = Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4)); render('presets');
    dispText = `0${presetOn + 1} · ${['projetos', 'agenda', 'sobre', 'contato'][presetOn]}`; inp.value = dispText; render('display');
  });
  inp.addEventListener('input', () => { dispText = inp.value; render('display'); });
  // knob: arrastar gira
  const kn = host.querySelector('[data-id="knob"] .pn-art');
  kn.addEventListener('pointerdown', e => { kn.setPointerCapture(e.pointerId); const mv = ev => { const r = kn.getBoundingClientRect(); knobA = Math.max(-135, Math.min(135, Math.atan2(ev.clientX - r.left - r.width / 2, r.top + r.height / 2 - ev.clientY) * 180 / Math.PI)); render('knob'); }; mv(e); kn.onpointermove = mv; kn.onpointerup = () => { kn.onpointermove = null; }; });
  // equalizador vivo quando está na tela
  let eqVis = false; new IntersectionObserver(([en]) => { eqVis = en.isIntersecting; }).observe(host.querySelector('[data-id="eq"]'));
  const tick = now => {
    if (eqVis && now - t0 > 90 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      t0 = now; const s = now / 1000;
      eqLv = Array.from({ length: 26 }, (_, i) => Math.max(1, Math.round((.35 + .65 * Math.abs(Math.sin(i * .45 + s * 2.1) * Math.cos(i * .17 - s * 1.3))) * 12)));
      render('eq');
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function shift(o, dx, dy) {
  const mv = d => d.replace(/([ML])(-?[\d.]+),(-?[\d.]+)/g, (_, c, x, y) => `${c}${f(+x + dx)},${f(+y + dy)}`);
  if (o.p) return { ...o, p: mv(o.p) }; if (o.fp) return { ...o, fp: mv(o.fp) };
  return { ...o, x: o.x + dx, y: o.y + dy };
}
export { shift };

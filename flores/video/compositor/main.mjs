// Compositor 2.5D de "El ramo se arma" (Las Flores de Francisca). Canvas 2D, determinista: frame(t).
// Un solo mundo, una sola camara y un solo campo liquido; el liston es una polilinea de N puntos que
// nunca se corta: cambia de forma entre escenas interpolando punto a punto.
// Cada cuadro promedia SUBS subcuadros repartidos en el obturador (motion blur real).
import * as TL from '../timeline/timeline.mjs';
const { T, clamp, lerp, prog, easeInOut, easeOut, easeIn, easeOutExpo, easeWhip, smooth, spring } = TL;

const Q = new URLSearchParams(location.search);
const FORMAT = Q.get('format') || '916';
const SQ = FORMAT === '11';
const SUBS = Number(Q.get('subs') || 8), S = Number(Q.get('scale') || 1), SAFE = Q.get('safe') === '1';
const W = 1080, H = SQ ? 1080 : 1920;
const CX = 540, CY = SQ ? 470 : 900, Z0 = SQ ? 0.6 : 1;
const SHUTTER = 0.6;
const COL = { bosque: '#0E1A12', hoja: '#5E8C61', crema: '#F6EFE6', rosa: '#E58FA8', girasol: '#F2B705', lili: '#F28C28', liston: '#C9A227' };
const DEG = Math.PI / 180;
const ISO = 35.264;

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const out = mk(W * S, H * S); document.body.appendChild(out);
const octx = out.getContext('2d');
const cv = mk(W * S, H * S), c = cv.getContext('2d');
const acc = mk(W * S, H * S), actx = acc.getContext('2d');
const bl = mk(W * S / 4, H * S / 4), bctx = bl.getContext('2d');
const lq = mk(W / 6, H / 6), lctx = lq.getContext('2d');
const goo = mk(W / 6, H / 6), gctx = goo.getContext('2d');
const goo2 = mk(W / 6, H / 6), g2ctx = goo2.getContext('2d');
const mctx = mk(8, 8).getContext('2d');

// ---------- carga ----------
const IMG = {};
const loadImg = (k, src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IMG[k] = i; res(); }; i.onerror = () => rej(new Error('no carga ' + src)); i.src = src; });
const PHOTOS = ['rosas', 'crisantemos', 'girasoles', 'lilis', 'dalias', 'ramo_pastel', 'ramo_hortensia', 'statice', 'tulipanes', 'ramo_lila', 'ramo_colorido'];
let VO, RECT, KIN = {}, noisePat, grain;

async function init() {
  const fonts = [['Outfit', 500], ['Outfit', 600], ['Outfit', 700], ['Outfit', 800], ['Dancing Script', 700]];
  await Promise.all(fonts.map(([f, w]) => {
    const file = f === 'Outfit' ? `outfit-latin-${w}-normal.woff2` : 'dancing-script-latin-700-normal.woff2';
    const ff = new FontFace(f, `url(/site/fonts/${file})`, { weight: String(w) });
    return ff.load().then((x) => document.fonts.add(x));
  }));
  await Promise.all([
    ...PHOTOS.map((k) => loadImg(k, `/site/img/${k}.jpg`)), loadImg('logo', '/site/img/logo.png'),
    loadImg('pa', '/build/page/full_a.png'), loadImg('pb', '/build/page/full_b.png'),
  ]);
  VO = await (await fetch('/video/timeline/vo_words.json')).json();
  RECT = await (await fetch('/build/page/rects.json')).json();
  // ruido para el cristal y grano
  const n = mk(160, 160), nx = n.getContext('2d'), d = nx.createImageData(160, 160);
  let s = 12345;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < d.data.length; i += 4) { const v = rnd() > 0.5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.round(rnd() * 26); }
  nx.putImageData(d, 0, 0); grain = n; noisePat = c.createPattern(n, 'repeat');
  buildKinetic();
  buildDust();
  window.ready = true;
}

// ---------- camara y pistas ----------
const EASE = { io: easeInOut, out: easeOut, lin: (k) => k, whip: easeWhip, spring: (k) => spring(k, 0.7, 8.5), expo: easeOutExpo, sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k) };
function fillKeys(keys) { let prev = {}; for (const k of keys) { k[1] = { ...prev, ...k[1] }; prev = k[1]; } return keys; }
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], e = EASE[b[2] || 'io']((t - a[0]) / (b[0] - a[0])), o = {};
      for (const p in b[1]) o[p] = lerp(a[1][p], b[1][p], e);
      return o;
    }
  }
  return keys[keys.length - 1][1];
}
const CAM = fillKeys([
  [0.0, { x: 0, y: 0, zoom: 1.05 }],
  [2.0, { x: 0, y: 0, zoom: 1.0 }, 'out'],
  [3.0, { x: 0, y: -10, zoom: 1.0 }],
  [3.6, { x: 0, y: -30, zoom: 1.0 }],
  [5.5, { x: 12, y: -30, zoom: 1.03 }, 'lin'],
  [6.08, { x: 1455, y: -40, zoom: 1.0 }, 'whip'],
  [7.84, { x: 1565, y: -40, zoom: 1.04 }, 'lin'],
  [8.36, { x: 1500, y: 1500, zoom: 1.0 }, 'whip'],
  [9.84, { x: 1500, y: 1500, zoom: 1.05 }, 'lin'],
  [10.32, { x: 0, y: -20, zoom: 1.0 }, 'whip'],
  [12.0, { x: 0, y: -20, zoom: 1.03 }, 'lin'],
  [12.6, { x: 0, y: -10, zoom: 1.1 }],
  [13.72, { x: 0, y: -10, zoom: 1.14 }, 'lin'],
  [14.6, { x: 0, y: -40, zoom: 1.0 }],
  [15.98, { x: 0, y: -40, zoom: 1.03 }, 'lin'],
  [16.36, { x: 0, y: 2400, zoom: 1.0 }, 'whip'],
  [18.5, { x: 0, y: 2400, zoom: 1.03 }, 'lin'],
]);
const PS = SQ ? 1.14 : 1;      // el celular va un poco mas grande en 1:1
const PHONE = fillKeys([
  [2.0, { x: 0, y: -140, z: 0, s: 1.22 * PS, yaw: 0, pitch: 0, roll: 0, m: 0, d: 560 * PS }],
  [3.0, { x: 0, y: -140 }],
  [3.6, { x: -190, y: -80, yaw: 16, pitch: -3, roll: -1.5, m: 1 }, 'spring'],
  [5.5, { yaw: 9, pitch: -1, roll: -1 }, 'sine'],
  [9.0, { x: 0, y: -110, s: 1.16 * PS, yaw: -9, pitch: 2, roll: 0 }],
  [10.3, { yaw: -9 }],
  [12.0, { yaw: 5, pitch: 0 }, 'sine'],
  [12.6, { x: 0, y: -60, z: 420, yaw: 0, s: 1.0 * PS }],
  [13.72, { z: 420 }],
  [14.5, { x: 0, y: -150, z: 0, s: 1.0 * PS, d: 520 * PS }],
  [15.12, { x: 0, y: -170, m: 0 }, 'io'],
]);
const SHAKES = [[0.0, 10], [0.5, 6], [3.25, 8], [4.0, 8], [4.75, 8], [3.56, 3], [10.3, 4], [16.0, 14], [17.45, 7]];
let cam = { x: 0, y: 0, zoom: 1, sx: 0, sy: 0 };
function setCam(t) {
  const k = track(CAM, t);
  let sx = 0, sy = 0;
  for (const [ts, a] of SHAKES) { const u = t - ts; if (u >= 0 && u < 0.5) { const e = a * Math.exp(-u * 13); sx += e * Math.sin(u * 71 + ts); sy += e * Math.cos(u * 83 + ts * 2); } }
  cam = { ...k, sx, sy };
}
const P = (x, y, z = 0) => { const p = 1600 / (1600 + z), k = cam.zoom * Z0 * p; return [CX + (x - cam.x) * k + cam.sx, CY + (y - cam.y) * k + cam.sy, k]; };
function basis(yaw, pitch, roll) {
  const cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG), cr = Math.cos(roll * DEG), sr = Math.sin(roll * DEG);
  const R = ([x, y]) => [x * cr - y * sr, x * sr + y * cr];
  return { u: R([cy, sp * sy]), v: R([0, cp]), n: R([sy, -sp * cy]) };
}
const setT = (a, b, d, e, x, y) => c.setTransform(S * a, S * b, S * d, S * e, S * x, S * y);
const idT = () => c.setTransform(S, 0, 0, S, 0, 0);
function rr(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.roundRect(x, y, w, h, r); }
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };

// ---------- campo liquido (fondo) ----------
const BLOBS = [
  { x: -300, y: -500, r: 760, col: [94, 140, 97], a: 0.13, f: 0.21, ph: 0.3 },
  { x: 600, y: 300, r: 640, col: [94, 140, 97], a: 0.1, f: 0.17, ph: 1.9 },
  { x: 100, y: 800, r: 700, col: [229, 143, 168], a: 0.07, f: 0.13, ph: 4.0 },
  { x: -500, y: 200, r: 560, col: [242, 183, 5], a: 0.06, f: 0.19, ph: 2.6 },
  { x: 500, y: -700, r: 600, col: [40, 90, 60], a: 0.14, f: 0.15, ph: 5.2 },
];
const GOO = [[-380, -420, 250, 0.23, 0.4], [330, -150, 210, 0.19, 2.2], [-150, 380, 290, 0.16, 3.7], [420, 520, 230, 0.21, 5.1], [-460, 80, 170, 0.27, 1.3], [80, -640, 200, 0.18, 4.4], [200, 150, 150, 0.3, 0.9]];
const wrap = (v, p) => ((v % p) + p) % p;
function drawBG(t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = COL.bosque; c.fillRect(0, 0, cv.width, cv.height);
  const lw = lq.width, lh = lq.height, k = 1 / 6;
  lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.fillStyle = '#000'; lctx.fillRect(0, 0, lw, lh);
  lctx.globalCompositeOperation = 'lighter';
  const PXW = 2600, PYH = 3000;
  for (const b of BLOBS) {
    const px = wrap(b.x + 220 * Math.sin(t * b.f + b.ph) - cam.x * 0.3 * Z0 + PXW / 2, PXW) - PXW / 2;
    const py = wrap(b.y + 180 * Math.cos(t * b.f * 0.8 + b.ph) - cam.y * 0.3 * Z0 + PYH / 2, PYH) - PYH / 2;
    const x = (CX + px * Z0 + cam.sx) * k, y = (CY + py * Z0 + cam.sy) * k, r = b.r * k * (SQ ? 0.8 : 1);
    const g = lctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${b.col},${b.a})`); g.addColorStop(1, `rgba(${b.col},0)`);
    lctx.fillStyle = g; lctx.fillRect(0, 0, lw, lh);
  }
  // luz calida fija arriba a la izquierda
  const g = lctx.createRadialGradient(lw * 0.08, lh * 0.1, 0, lw * 0.08, lh * 0.1, lw * 1.05);
  g.addColorStop(0, 'rgba(255,214,150,0.13)'); g.addColorStop(1, 'rgba(255,214,150,0)');
  lctx.fillStyle = g; lctx.fillRect(0, 0, lw, lh);
  // liquido: metaballs (desenfoque + umbral) en el mismo campo
  gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.fillStyle = '#000'; gctx.fillRect(0, 0, lw, lh); gctx.fillStyle = '#fff';
  const GX = 2200, GY = 2600;
  for (const [bx, by, br, f, ph] of GOO) {
    const px = wrap(bx + 150 * Math.sin(t * f * 1.7 + ph) - cam.x * 0.55 * Z0 + GX / 2, GX) - GX / 2;
    const py = wrap(by + 130 * Math.cos(t * f * 1.3 + ph * 2) - cam.y * 0.55 * Z0 + GY / 2, GY) - GY / 2;
    gctx.beginPath(); gctx.arc((CX + px * Z0 + cam.sx) * k, (CY + py * Z0 + cam.sy) * k, br * k * Z0 * (0.92 + 0.08 * Math.sin(t * 1.1 + ph)), 0, 7); gctx.fill();
  }
  g2ctx.setTransform(1, 0, 0, 1, 0, 0); g2ctx.globalCompositeOperation = 'source-over'; g2ctx.filter = 'blur(11px) contrast(7)';
  g2ctx.drawImage(goo, 0, 0); g2ctx.filter = 'none';
  g2ctx.globalCompositeOperation = 'multiply'; g2ctx.fillStyle = '#132a1b'; g2ctx.fillRect(0, 0, lw, lh);
  lctx.globalAlpha = 0.38; lctx.drawImage(goo2, 0, 0); lctx.globalAlpha = 1;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.globalCompositeOperation = 'lighter'; c.drawImage(lq, 0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
}
let DUST = [];
function buildDust() {
  let s = 99; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 150; i++) DUST.push({ x: -1400 + rnd() * 4600, y: -1400 + rnd() * 5200, z: -350 + rnd() * 1300, r: 1.2 + rnd() * 3.2, ph: rnd() * 7, a: 0.2 + rnd() * 0.45, gold: rnd() > 0.45 });
}
function drawDust(t) {
  idT();
  for (const d of DUST) {
    const [x, y, k] = P(d.x + 30 * Math.sin(t * 0.5 + d.ph), d.y + 40 * Math.cos(t * 0.37 + d.ph), d.z);
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    c.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(t * 1.7 + d.ph));
    c.fillStyle = d.gold ? '#E7C65A' : COL.crema;
    c.beginPath(); c.arc(x, y, d.r * k / Z0 * (SQ ? 0.8 : 1), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function snap() {   // lo que hay detras, desenfocado de verdad (34 px, saturacion 140 %)
  bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.filter = 'none'; bctx.fillStyle = COL.bosque; bctx.fillRect(0, 0, bl.width, bl.height);
  bctx.filter = `blur(${(34 / 4 * S).toFixed(2)}px) saturate(140%)`;
  bctx.drawImage(cv, 0, 0, bl.width, bl.height); bctx.filter = 'none';
}

// ---------- losa de cristal con grosor ----------
function shadowOf(ux, uy, vx, vy, x, y, w, h, r, elev, alpha = 0.5) {
  c.save();
  setT(ux, uy, vx, vy, x - 30000, y);
  c.shadowColor = `rgba(2,8,4,${clamp(alpha - elev / 1400, 0.12, 0.6)})`;
  c.shadowBlur = (16 + elev * 0.3) * S; c.shadowOffsetX = (30000 + 10 + elev * 0.42) * S; c.shadowOffsetY = (16 + elev * 0.8) * S;
  rr(-w / 2, -h / 2, w, h, r); c.fillStyle = '#000'; c.fill();
  c.restore();
}
function slab(o, content) {
  const k = o.k * (o.scale ?? 1); if (k <= 0.002) return;
  const { u, v, n } = o.B, ux = u[0] * k, uy = u[1] * k, vx = v[0] * k, vy = v[1] * k, { w, h, r } = o, x = o.sx, y = o.sy;
  shadowOf(ux, uy, vx, vy, x, y, w, h, r, o.elev ?? 26);
  const tx = -n[0] * o.th * k, ty = -n[1] * o.th * k, K = Math.max(1, Math.min(22, Math.ceil(Math.hypot(tx, ty) / 1.1)));
  for (let i = K; i >= 1; i--) {
    setT(ux, uy, vx, vy, x + tx * i / K, y + ty * i / K); rr(-w / 2, -h / 2, w, h, r);
    c.fillStyle = mix(o.edgeA || '#2a4633', o.edgeB || '#e4ead9', Math.pow(1 - i / K, 1.6)); c.fill();
  }
  setT(ux, uy, vx, vy, x, y); rr(-w / 2, -h / 2, w, h, r);
  c.save(); c.clip();
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bl, 0, 0, cv.width, cv.height);
  c.fillStyle = o.tint || 'rgba(246,239,230,0.12)'; c.fillRect(0, 0, cv.width, cv.height);
  setT(ux, uy, vx, vy, x, y);
  content();
  // reflejo que recorre el cristal y brillo de la luz de arriba a la izquierda
  const sw = (o.sweep ?? 0.3) * (w + h) - h * 0.5;
  let g = c.createLinearGradient(-w / 2 + sw - 90, -h / 2, -w / 2 + sw + 90 + h * 0.35, h / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.46, 'rgba(255,255,255,0.03)'); g.addColorStop(0.5, 'rgba(255,255,255,0.2)'); g.addColorStop(0.56, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  g = c.createLinearGradient(-w / 2, -h / 2, w * 0.2, h * 0.3);
  g.addColorStop(0, 'rgba(255,250,235,0.16)'); g.addColorStop(1, 'rgba(255,250,235,0)');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  c.globalAlpha = 0.75; c.fillStyle = noisePat; c.fillRect(-w / 2, -h / 2, w, h); c.globalAlpha = 1;
  c.restore();
  setT(ux, uy, vx, vy, x, y); rr(-w / 2 + 0.6 / k, -h / 2 + 0.6 / k, w - 1.2 / k, h - 1.2 / k, r);
  c.lineWidth = 1.3 / k; c.strokeStyle = 'rgba(246,239,230,0.6)'; c.stroke();
}
function coverImg(img, x, y, w, h, r) {
  const ar = w / h, ir = img.width / img.height;
  let sw = img.width, sh = img.height;
  if (ir > ar) sw = sh * ar; else sh = sw / ar;
  c.save(); rr(x, y, w, h, r); c.clip();
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  c.restore();
}
function photoPanel(o) {
  slab(o, () => {
    const m = o.inset ?? 11, lh = o.label ? 62 : 0;
    coverImg(IMG[o.img], -o.w / 2 + m, -o.h / 2 + m, o.w - 2 * m, o.h - 2 * m - lh, o.r - m);
    if (o.label) {
      c.font = '700 29px Outfit'; c.letterSpacing = '4px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = COL.crema;
      c.fillText(o.label, 2, o.h / 2 - m - lh / 2 + 6); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    }
  });
}
const place = (o, x, y, z) => { const [sx, sy, k] = P(x, y, z); o.sx = sx; o.sy = sy; o.k = k; return o; };
const onScreen = (o, pad = 500) => o.sx > -pad && o.sx < W + pad && o.sy > -pad && o.sy < H + pad;

// ---------- celular (marco de cristal) ----------
const PWd = 414, PHt = 868, BEZ = 12;
let ph = null;
function phoneState(t) {
  const k = track(PHONE, t), [sx, sy, kk] = P(k.x, k.y, k.z);
  const e = k.m, s = k.s;
  ph = { ...k, sx, sy, k: kk, B: basis(k.yaw, k.pitch, k.roll), w: lerp(k.d, PWd * s, e), h: lerp(k.d, PHt * s, e), r: lerp(k.d / 2, 60 * s, e), bez: BEZ * s * e, scroll: scrollAt(t), t };
  return ph;
}
function scrollAt(t) {
  const btn = RECT.b.enviar.y - 520;
  if (t < T.scrollCat[0]) return 0;
  if (t < 10.3) return lerp(0, 760, easeInOut(prog(t, T.scrollCat)));
  if (t < T.scrollTemp[0]) return lerp(760, 800, easeOut(prog(t, [10.3, 10.9])));
  if (t < T.scrollBtn[0]) return lerp(800, 1150, easeInOut(prog(t, T.scrollTemp)));
  if (t < T.scrollTop[0]) return lerp(1150, btn, easeInOut(prog(t, T.scrollBtn)));
  return lerp(btn, 0, easeInOut(prog(t, T.scrollTop)));
}
// punto de la pagina (px CSS de documento) -> pantalla del video
function pageToScreen(px, py) {
  const s = ph.s, zz = lerp(ph.d / 196, s, ph.m), ay = lerp(0, -183 * s, ph.m);
  const lx = (px - 195) * zz, ly = ay + (py - ph.scroll - 239) * zz, { u, v } = ph.B;
  return [ph.sx + (lx * u[0] + ly * v[0]) * ph.k, ph.sy + (lx * u[1] + ly * v[1]) * ph.k, zz * ph.k];
}
function drawPhone(t) {
  if (!ph || t < T.iris[0] || !onScreen(ph, 700)) return;
  const { w, h, r, B, s, m } = ph, k = ph.k, { u, v, n } = B, ux = u[0] * k, uy = u[1] * k, vx = v[0] * k, vy = v[1] * k, x = ph.sx, y = ph.sy;
  const iris = t < 3 ? easeInOut(prog(t, T.iris)) : 1;      // el logo se abre como diafragma dentro del aro
  if (m > 0.02) {
    shadowOf(ux, uy, vx, vy, x, y, w, h, r, 40 * m, 0.55 * m);
    const th = 15 * s * m, tx = -n[0] * th * k, ty = -n[1] * th * k, K = Math.max(1, Math.ceil(Math.hypot(tx, ty) / 1.1));
    for (let i = K; i >= 1; i--) { setT(ux, uy, vx, vy, x + tx * i / K, y + ty * i / K); rr(-w / 2, -h / 2, w, h, r); c.fillStyle = mix('#1c2f22', '#cfd8c4', Math.pow(1 - i / K, 1.8)); c.fill(); }
    setT(ux, uy, vx, vy, x, y); rr(-w / 2, -h / 2, w, h, r);
    c.save(); c.clip(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bl, 0, 0, cv.width, cv.height);
    c.fillStyle = 'rgba(10,20,13,0.5)'; c.fillRect(0, 0, cv.width, cv.height); c.restore();
    setT(ux, uy, vx, vy, x, y); rr(-w / 2 + 0.7, -h / 2 + 0.7, w - 1.4, h - 1.4, r); c.lineWidth = 1.4; c.strokeStyle = 'rgba(246,239,230,0.55)'; c.stroke();
  }
  // pantalla: la pagina real (captura a 3x); en circulo es exactamente el logo de la portada
  const b = ph.bez, iw = (w - 2 * b), ih = (h - 2 * b), ir = Math.max(0, r - b);
  setT(ux, uy, vx, vy, x, y);
  c.save();
  if (iris < 1) { c.beginPath(); c.arc(0, 0, (w / 2) * iris, 0, 7); c.clip(); } else { rr(-iw / 2, -ih / 2, iw, ih, ir); c.clip(); }
  c.fillStyle = COL.bosque; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  const zz = lerp(ph.d / 196, s, m), ay = lerp(0, -183 * s, m), img = t < T.tapTab + 0.03 ? IMG.pa : IMG.pb;
  const y0 = Math.max(0, ph.scroll + 239 + (-ih / 2 - ay) / zz), y1 = Math.min(img.height / 3, ph.scroll + 239 + (ih / 2 - ay) / zz);
  if (y1 > y0) {
    c.save(); c.translate(0, ay); c.scale(zz, zz); c.translate(-195, -239 - ph.scroll);
    c.drawImage(img, 0, y0 * 3, 1170, (y1 - y0) * 3, 0, y0, 390, y1 - y0);
    // toques
    for (const [tt, px, py] of [[T.tapTab, RECT.b.tabTemporada.x + RECT.b.tabTemporada.w / 2, RECT.b.tabTemporada.y + RECT.b.tabTemporada.h / 2], [T.tapBtn, 195, RECT.b.enviar.y + 29]]) {
      const q = (t - tt + 0.05) / 0.4; if (q <= 0 || q >= 1) continue;
      c.beginPath(); c.arc(px, py, 8 + 30 * easeOut(q), 0, 7); c.lineWidth = 7 * (1 - q); c.strokeStyle = 'rgba(246,239,230,0.9)'; c.stroke();
      c.beginPath(); c.arc(px, py, 13 * (1 - q), 0, 7); c.fillStyle = 'rgba(246,239,230,0.8)'; c.fill();
    }
    c.restore();
  }
  if (m > 0.6) {   // isla y reflejo de la pantalla
    const e = smooth(0.6, 1, m);
    c.fillStyle = '#000'; rr(-62.5 * s * e, (11 - 422) * s, 125 * s * e, 37 * s, 18.5 * s); c.fill();
    const g = c.createLinearGradient(-iw / 2, -ih / 2, iw * 0.25, ih * 0.15);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.55, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  }
  c.restore();
  if (ph.z > 1) { setT(ux, uy, vx, vy, x, y); rr(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, r); c.fillStyle = `rgba(14,26,18,${0.5 * clamp(ph.z / 420)})`; c.fill(); }
}

// ---------- liston ----------
const N = 260;
function resample(pts, n = N) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1] || 1, o = []; let j = 0;
  for (let i = 0; i < n; i++) {
    const d = tot * i / (n - 1); while (j < pts.length - 2 && L[j + 1] < d) j++;
    const k = clamp((d - L[j]) / ((L[j + 1] - L[j]) || 1)), a = pts[j], b = pts[j + 1];
    o.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k), k < 0.5 ? a[2] ?? 1 : b[2] ?? 1]);
  }
  return o;
}
function catmull(p, per = 14) {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < per; j++) {
      const s = j / per, s2 = s * s, s3 = s2 * s, f = (a, b, d, e) => 0.5 * ((2 * b) + (-a + d) * s + (2 * a - 5 * b + 4 * d - e) * s2 + (-a + 3 * b - 3 * d + e) * s3);
      o.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), p1[2] ?? 1]);
    }
  }
  o.push(p[p.length - 1]); return o;
}
const world = (pts, z = 0) => pts.map(([x, y, f]) => { const q = P(x, y, z); return [q[0], q[1], f ?? 1]; });
const SH = {
  cross(t) {
    const hp = easeOut(prog(t, T.cross)), y0 = SQ ? 540 : 900, pts = [];
    for (let i = 0; i <= 80; i++) { const x = -160 + (W + 320) * hp * i / 80; pts.push([x, y0 + 52 * Math.sin(x / 190 + 0.8) + 16 * Math.sin(x / 61), 1]); }
    return pts;
  },
  wrap(t) {
    const ci = easeInOut(prog(t, T.cinch)), rx = lerp(400, 318, ci), ry = lerp(64, 52, ci), cx0 = 14, cy0 = -18, kx = 10, ky = cy0 + ry + 6, pts = [];
    for (let i = 0; i <= 10; i++) pts.push([lerp(-95, kx, i / 10) - 22 * Math.sin(i / 10 * 3.1), lerp(ky + 215, ky, i / 10)]);
    for (let i = 0; i <= 64; i++) { const a = Math.PI / 2 + (i / 64) * Math.PI * 2; pts.push([cx0 + rx * Math.cos(a), cy0 + ry * Math.sin(a), Math.sin(a) > -0.12 ? 1 : 0]); }
    const bs = easeOut(ci) * 135;
    for (let i = 0; i <= 48; i++) { const s = (i / 48) * Math.PI * 2 + Math.PI / 2, d = 1 + Math.cos(s) ** 2; pts.push([kx + bs * 1.25 * Math.cos(s) / d, ky + bs * 1.1 * Math.sin(s) * Math.cos(s) / d - Math.abs(Math.cos(s)) * bs * 0.18]); }
    for (let i = 0; i <= 10; i++) pts.push([lerp(kx, 130, i / 10) + 20 * Math.sin(i / 10 * 3.1), lerp(ky, ky + 235, i / 10)]);
    return world(pts);
  },
  phone() {
    const { w, h, r, B, k } = ph, { u, v } = B, g = 7, W2 = w / 2 + g, H2 = h / 2 + g, R = Math.min(r + g, W2, H2), pts = [];
    const add = (lx, ly) => pts.push([ph.sx + (lx * u[0] + ly * v[0]) * k, ph.sy + (lx * u[1] + ly * v[1]) * k, 1]);
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * Math.PI / 2; add(cx + R * Math.cos(a), cy + R * Math.sin(a)); } };
    add(0, H2); arc(-W2 + R, H2 - R, Math.PI / 2); arc(-W2 + R, -H2 + R, Math.PI); arc(W2 - R, -H2 + R, -Math.PI / 2); arc(W2 - R, H2 - R, 0); add(0, H2);
    return pts;
  },
  gallery() {
    return world(catmull([[900, -700, 1], [1100, -560, 0], [1300, -330, 0], [1500, -300, 1], [1700, -470, 1], [1960, -330, 1], [1990, -60, 1], [1790, 110, 1], [1560, 120, 1], [1300, 230, 1], [1180, 420, 1], [1000, 560, 1]]));
  },
  wall() {
    const pts = [], R = 292;
    for (let i = 0; i <= 90; i++) { const a = -2.4 + (i / 90) * Math.PI * 2, gx = R * Math.cos(a), gz = R * Math.sin(a); pts.push([1500 + (gx - gz) * 0.866, 1360 + 140 + (gx + gz) * 0.5, gx + gz > -60 ? 1 : 0]); }
    return world(pts);
  },
  chips() {
    return world(catmull([[-620, -700], [-430, -520], [-250, -330], [40, -300], [330, -260], [420, -60], [200, 30], [-150, 60], [-400, 130], [-380, 330], [-100, 400], [330, 470], [560, 600]]), -60);
  },
  under(t) {
    const pts = [], [bx, by, k] = P(0, 112, -120); let amp = 0, phs = 0;
    for (const tp of T.pulses) { const u = t - tp; if (u >= 0 && u < 0.5) { amp += 20 * Math.exp(-u * 8); phs = u * 34; } }
    for (let i = 0; i <= 60; i++) { const x = -285 + 570 * i / 60; pts.push([bx + x * k, by + (7 * Math.sin(i / 60 * Math.PI * 2 + 0.5) + amp * Math.sin(i / 60 * Math.PI * 3 - phs) * Math.sin(i / 60 * Math.PI)) * k, 1]); }
    return pts;
  },
  end() {
    const [ox, oy, kE] = endXform(), pts = [];
    for (let i = 0; i <= 20; i++) pts.push([lerp(-360, -34, i / 20), 84 + 5 * Math.sin(i / 20 * 5)]);
    for (let i = 0; i <= 30; i++) { const a = Math.PI * 0.75 - (i / 30) * Math.PI * 2.5; pts.push([34 * Math.cos(a), 84 - 30 + 30 * Math.sin(a)]); }
    for (let i = 0; i <= 20; i++) pts.push([lerp(34, 360, i / 20), 84 - 5 * Math.sin(i / 20 * 5)]);
    return pts.map(([x, y]) => [ox + x * kE, oy + y * kE, 1]);
  },
};
const RSEG = [['cross', 0, 0.5], ['wrap', 0.98, 2.0], ['phone', 2.46, 5.3], ['gallery', 5.95, 7.86], ['wall', 8.42, 9.84], ['chips', 10.5, 12.0], ['under', 12.96, 13.72], ['phone', 14.3, 15.98], ['end', 16.56, 99]];
function ribbonAt(t) {
  let i = 0; while (i < RSEG.length - 1 && t > RSEG[i][2] && t >= RSEG[i + 1][1]) i++;
  if (t > RSEG[i][2] && i < RSEG.length - 1) i++;
  // i = segmento activo o el siguiente (si estamos en transicion)
  const cur = RSEG[i], A = resample(SH[cur[0]](t));
  if (t >= cur[1] || i === 0) return A;
  const prev = RSEG[i - 1], B = resample(SH[prev[0]](t)), k = easeInOut(prog(t, [prev[2], cur[1]]));
  return A.map((a, j) => [lerp(B[j][0], a[0], k), lerp(B[j][1], a[1], k), lerp(B[j][2], a[2], k)]);
}
function drawRibbon(R, t, pass) {
  idT();
  const hw = (SQ ? 5 : 7) * (t < 0.7 ? lerp(2.4, 1, easeInOut(prog(t, [0.3, 0.7]))) : 1);
  const front = new Path2D(), back = new Path2D(), hi = new Path2D(), sh = new Path2D(); let any = false;
  const nrm = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  const tw = (i) => Math.cos(i * 0.085 + t * 1.3);
  let pn = nrm(0), pc = tw(0);
  for (let i = 0; i < N - 1; i++) {
    const nn = nrm(i + 1), nc = tw(i + 1);
    if ((R[i][2] >= 0.5) === (pass === 1)) {
      const a = R[i], b = R[i + 1], wa = hw * (0.28 + 0.72 * Math.abs(pc)), wb = hw * (0.28 + 0.72 * Math.abs(nc)), p = pc + nc > 0 ? front : back;
      p.moveTo(a[0] + pn[0] * wa, a[1] + pn[1] * wa); p.lineTo(b[0] + nn[0] * wb, b[1] + nn[1] * wb); p.lineTo(b[0] - nn[0] * wb, b[1] - nn[1] * wb); p.lineTo(a[0] - pn[0] * wa, a[1] - pn[1] * wa); p.closePath();
      if (pc + nc > 0.6) { hi.moveTo(a[0] - pn[0] * wa * 0.45, a[1] - pn[1] * wa * 0.45); hi.lineTo(b[0] - nn[0] * wb * 0.45, b[1] - nn[1] * wb * 0.45); }
      sh.moveTo(a[0] + 4, a[1] + 7); sh.lineTo(b[0] + 4, b[1] + 7); any = true;
    }
    pn = nn; pc = nc;
  }
  if (!any) return;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (pass === 1) { c.strokeStyle = 'rgba(3,10,5,0.28)'; c.lineWidth = hw * 1.7; c.stroke(sh); }
  c.fillStyle = '#8C6C15'; c.strokeStyle = '#8C6C15'; c.lineWidth = 0.7; c.fill(back); c.stroke(back);
  c.fillStyle = COL.liston; c.strokeStyle = COL.liston; c.fill(front); c.stroke(front);
  c.strokeStyle = 'rgba(255,238,180,0.75)'; c.lineWidth = 1.3; c.stroke(hi);
}
function spark(x, y, t, t0, n = 9, len = 70) {
  const q = (t - t0) / 0.32; if (q <= 0 || q >= 1) return;
  idT(); c.strokeStyle = '#F4DC8A'; c.lineCap = 'round'; c.lineWidth = 3.4 * (1 - q);
  c.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.4, r0 = len * (0.25 + 0.75 * easeOut(q)), r1 = len * easeOut(Math.min(1, q * 1.7)) * 1.25; c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
  c.stroke();
}

// ---------- tipografia cinetica ----------
const FONTS = { sans: ['800', 'Outfit', -0.012], script: ['700', '"Dancing Script"', 0], sansTrack: ['600', 'Outfit', 0.34], sans6: ['600', 'Outfit', 0.02], sans7: ['700', 'Outfit', 0.02], sans5: ['500', 'Outfit', 0.01] };
function layoutLine(text, font, size, maxW) {
  const [wt, fam, ls] = FONTS[font];
  const meas = (sz) => { mctx.font = `${wt} ${sz}px ${fam}`; mctx.letterSpacing = (ls * sz) + 'px'; const xs = [0]; for (let i = 1; i <= text.length; i++) xs.push(mctx.measureText(text.slice(0, i)).width); return xs; };
  let xs = meas(size), wd = xs[text.length] - ls * size;
  if (maxW && wd > maxW) { size *= maxW / wd; xs = meas(size); wd = xs[text.length] - ls * size; }
  return { xs, width: wd, size, fontStr: `${wt} ${size}px ${fam}` };
}
function buildGroup(def, lay) {    // lay: {cx, lines:[{y,size,maxW}]}
  let gi = 0; const first = [];
  const lines = def.lines.map((ln, li) => {
    const text = ln.parts.map((p) => p[0]).join(' '), L = layoutLine(text, ln.font, lay.lines[li].size, lay.lines[li].maxW ?? W - 150), x0 = lay.cx - L.width / 2;
    const glyphs = []; let ci = 0;
    for (const [word, ref, style] of ln.parts) {
      const t0 = typeof ref === 'number' ? ref : VO.find((l) => l.id === ref[0]).words[ref[1]].t0;
      first.push(t0);
      [...word].forEach((ch, k) => { glyphs.push({ ch, x: x0 + L.xs[ci], w: L.xs[ci + 1] - L.xs[ci], t0: t0 - 0.12 + k * 0.027, style, i: gi++, cxl: lay.cx }); ci++; });
      ci++;
    }
    return { ...L, x0, y: lay.lines[li].y, color: COL[ln.color] || ln.color, glyphs, script: ln.font === 'script' };
  });
  return { lines, out: def.out, tFirst: Math.min(...first) - 0.14 };
}
function drawGroup(G, t) {
  if (t < G.tFirst || (G.out && t > G.out[1] + 0.25)) return;
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.letterSpacing = '0px';
  for (const L of G.lines) {
    c.font = L.fontStr; c.fillStyle = L.color;
    const sz = L.size, box = [L.x0 - sz * 0.6, L.y - sz * (L.script ? 1.0 : 0.86), L.width + sz * 1.2, sz * (L.script ? 1.42 : 1.0)];
    for (const clipped of [false, true]) {
      let open = false;
      for (const g of L.glyphs) {
        const p = clamp((t - g.t0) / 0.4); if (p <= 0) continue;
        const q = G.out ? clamp((t - (G.out[0] + g.i * 0.011)) / 0.2) : 0; if (q >= 1) continue;
        const st = q > 0 ? 'sink' : g.style, needs = st === 'rise' || st === 'slide' || st === 'sink';
        if (needs !== clipped) continue;
        if (clipped && !open) { c.save(); c.beginPath(); c.rect(...box); c.clip(); open = true; }
        let dx = 0, dy = 0, rot = 0, sc = 1, al = 1;
        if (st === 'rise') dy = (1 - easeOutExpo(p)) * sz * 1.2;
        else if (st === 'sink') dy = easeIn(q) * sz * 1.3;
        else if (st === 'slide') { dx = -(1 - easeOutExpo(p)) * (g.x - box[0] + sz * 0.9); }
        else if (st === 'drop') { dy = -(1 - spring(p, 0.5, 10)) * sz * 0.95; rot = (1 - easeOut(p)) * -0.3; al = clamp(p / 0.22); }
        else if (st === 'pop') { sc = spring(p, 0.48, 10.5); al = clamp(p / 0.18); }
        else if (st === 'track') { dx = (g.x + g.w / 2 - g.cxl) * (1 - easeOutExpo(p)) * 1.1; sc = lerp(1.25, 1, easeOutExpo(p)); al = clamp(p / 0.35); }
        c.save(); c.globalAlpha = al; c.translate(g.x + g.w / 2 + dx, L.y + dy); if (rot) c.rotate(rot);
        if (sc !== 1) { c.translate(0, -sz * 0.33); c.scale(sc, sc); c.translate(0, sz * 0.33); }
        c.fillText(g.ch, -g.w / 2, 0); c.restore();
      }
      if (open) c.restore();
    }
  }
  c.globalAlpha = 1;
}
const HUD = SQ ? { cx: 540, y1: 902, s1: 104, y2: 1000, s2: 86, maxW: 940 } : { cx: 540, y1: 1392, s1: 156, y2: 1528, s2: 122, maxW: 930 };
function buildKinetic() {
  for (const k of TL.KINETIC) {
    const small = k.small;
    KIN[k.id] = buildGroup(k, { cx: HUD.cx, lines: small
      ? [{ y: HUD.y1 - (SQ ? 14 : 24), size: SQ ? 88 : 122, maxW: HUD.maxW }, { y: HUD.y2 - (SQ ? 12 : 22), size: SQ ? 40 : 54, maxW: HUD.maxW }]
      : [{ y: HUD.y1, size: HUD.s1, maxW: HUD.maxW }, { y: HUD.y2, size: HUD.s2, maxW: HUD.maxW }] });
  }
  // boton de WhatsApp (coordenadas locales del boton, centro en 0,0)
  KIN.btn = buildGroup({ out: null, lines: [
    { font: 'sans6', color: 'crema', parts: [['PIDE', ['L6', 0], 'rise'], ['POR', ['L6', 1], 'rise']] },
    { font: 'sans', color: 'crema', parts: [['WHATSAPP', ['L6', 2], 'rise']] },
  ] }, { cx: 78, lines: [{ y: -22, size: 44 }, { y: 62, size: 90, maxW: 470 }] });
  // end card (coordenadas locales, centro en 0,0)
  const E = TL.ENDCARD, e = T.end;
  KIN.end = [
    buildGroup({ lines: [{ font: 'sansTrack', color: 'liston', parts: [[E.over, e.over + 0.12, 'track']] }] }, { cx: 0, lines: [{ y: -430, size: 34, maxW: 880 }] }),
    buildGroup({ lines: [{ font: 'sans7', color: 'crema', parts: [[E.desde, e.desde + 0.12, 'rise']] }] }, { cx: 0, lines: [{ y: -318, size: 66 }] }),
    buildGroup({ lines: [{ font: 'sans', color: 'crema', parts: [[E.precio, e.precio + 0.12, 'pop']] }] }, { cx: 0, lines: [{ y: -108, size: 250, maxW: 900 }] }),
    buildGroup({ lines: [{ font: 'script', color: 'rosa', parts: E.script.split(' ').map((w, i) => [w, e.script + 0.12 + i * 0.07, 'rise']) }] }, { cx: 0, lines: [{ y: -2, size: 96, maxW: 880 }] }),
    buildGroup({ lines: [{ font: 'sans6', color: 'crema', parts: [[E.pill, e.pill + 0.2, 'rise']] }] }, { cx: 0, lines: [{ y: 236, size: 41, maxW: 800 }] }),
    buildGroup({ lines: [{ font: 'sansTrack', color: 'crema', parts: [[E.elevate, e.elevate + 0.12, 'track']] }] }, { cx: 0, lines: [{ y: 396, size: 30, maxW: 900 }] }),
    buildGroup({ lines: [{ font: 'sans5', color: '#CFC8BC', parts: [[E.legal, e.legal + 0.12, 'rise']] }] }, { cx: 0, lines: [{ y: 512, size: 29, maxW: 900 }] }),
  ];
}
function endXform() {
  const kE = SQ ? 0.86 : 1, cy = SQ ? 548 : 985;
  return [540 + (0 - cam.x) * cam.zoom * Z0 + cam.sx, cy + (2400 - cam.y) * cam.zoom * Z0 + cam.sy, kE * cam.zoom / (SQ ? 1 : 1)];
}

// ---------- icono de WhatsApp ----------
const WA = new Path2D('M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.8 2 6.800L3 29l6.700-1.900c1.900 1 4 1.600 6.300 1.600 7.200 0 13-5.700 13-12.800S23.200 3 16 3zm0 23.300c-2 0-3.900-.6-5.500-1.600l-.4-.2-4 1.100 1.100-3.800-.3-.4c-1.100-1.700-1.700-3.600-1.700-5.600C5.200 10 10 5.300 16 5.300S26.800 10 26.800 15.800 22 26.300 16 26.300zm5.900-7.800c-.3-.2-1.900-.9-2.200-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.200-.2.2-.4.2-.7.1-.3-.2-1.400-.5-2.600-1.600-1-.9-1.600-1.900-1.800-2.200-.2-.3 0-.5.100-.7l.5-.6c.2-.2.2-.3.3-.5.100-.2.100-.4 0-.6-.1-.2-.7-1.700-1-2.300-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.100-.9.4-.3.3-1.200 1.100-1.200 2.800s1.200 3.200 1.400 3.500c.2.2 2.400 3.700 5.900 5.100 2.900 1.200 3.500.9 4.100.9.600-.1 1.900-.8 2.200-1.500.3-.8.3-1.400.2-1.500-.1-.2-.3-.3-.6-.4z');

// ---------- escenas ----------
function sceneBouquet(t) {
  if (t < T.panelA[0] - 0.02 || t > T.collapse[1]) return;
  const ci = easeInOut(prog(t, T.cinch)), co = easeIn(prog(t, T.collapse));
  const mkp = (img, w, h, tx, ty, z, yaw, pitch, roll, tin, fromX, fromY, lean) => {
    const p = spring(prog(t, tin), 0.66, 8), x = lerp(lerp(fromX, tx, p) + lean * ci, 0, co), y = lerp(lerp(fromY, ty, p), -140, co);
    const o = place({ img, w, h, r: 34, th: 16, B: basis(yaw * (0.4 + 0.6 * p), pitch, roll + (1 - p) * (fromX < 0 ? -34 : 34) + lean * 0.1 * ci), scale: (1 - co), elev: 30 + 60 * (1 - p), sweep: 0.15 + 0.5 * prog(t, [tin[0], tin[0] + 1.6]) }, x, y, z);
    if (t >= tin[0]) photoPanel(o);
  };
  mkp('girasoles', 480, 464, -165, -300, 40, -16, 5, -6, T.panelA, -1100, -260, 30);
  mkp('lilis', 400, 475, 195, -160, -60, 18, 3, 7, T.panelB, 1100, -60, -30);
}
function sceneCards(t) {
  if (t < T.stamps[0] - 0.32 || t > 6.4) return;
  const POS = [[262, -455], [330, -75], [262, 305]], B = basis(-45, ISO, 0), CW = 292, CH = 366;
  TL.CARDS.forEach((cd, i) => {
    const ts = T.stamps[i]; if (t < ts - 0.3) return;
    const e = easeIn(prog(t, [ts - 0.3, ts])), u = t - ts;
    const sq = u > 0 ? 1 - 0.07 * Math.exp(-u * 15) * Math.cos(u * 38) : 1, elev = lerp(460, 3, e);
    const o = place({ img: cd.img, label: cd.label, w: CW, h: CH, r: 30, th: 17, B, scale: lerp(1.75, 1, e) * sq, elev, sweep: 0.1 + 0.55 * prog(t, [ts, ts + 1.4]) }, POS[i][0] - elev * 0.32, POS[i][1] - elev * 0.6, 0);
    if (u > 0 && u < 0.5) {   // onda de cristal al estamparse
      const q = u / 0.5, k = o.k * (1 + 0.5 * easeOut(q));
      setT(B.u[0] * k, B.u[1] * k, B.v[0] * k, B.v[1] * k, o.sx, o.sy); rr(-CW / 2, -CH / 2, CW, CH, 30);
      c.lineWidth = 5 * (1 - q) / k * o.k; c.strokeStyle = 'rgba(246,239,230,0.85)'; c.stroke();
    }
    photoPanel(o);
  });
}
function sceneGallery(t) {
  if (t < T.whip1[0] || t > T.whip2[1]) return;
  const G = [['ramo_hortensia', 1410, 150, 300, 380, 368, 10, -2], ['ramo_colorido', 1790, -150, 60, 430, 424, -20, 3], ['ramo_lila', 1345, -335, -220, 420, 470, 18, -4]];
  const order = [2, 1, 0];
  G.forEach(([img, x, y, z, w, h, yaw, roll], i) => {
    const tin = T.galleryIn[order[i]], p = spring(prog(t, [tin, tin + 0.62]), 0.6, 8);
    const o = place({ img, w, h, r: 34, th: 17, B: basis(yaw + (1 - p) * 62, 4, roll + (1 - p) * 8), scale: lerp(0.78, 1, p), elev: 40, sweep: 0.05 + 0.6 * prog(t, [tin, tin + 1.7]) }, x, y + (1 - p) * 60 + 8 * Math.sin(t * 1.4 + i), z);
    photoPanel(o);
  });
}
function sceneWall(t) {
  if (t < T.whip2[0] || t > T.whip3[1]) return;
  const IM = [['rosas', 322, 356], ['crisantemos', 322, 356], ['dalias', 340, 308], ['statice', 330, 322]], B = basis(45, ISO, 0), R = 258;
  const a0 = 0.5 + 0.5 * (t - 8), list = IM.map(([img, w, h], i) => {
    const a = a0 + i * Math.PI / 2, gx = R * Math.cos(a), gz = R * Math.sin(a), p = spring(prog(t, [T.wallIn[i], T.wallIn[i] + 0.5]), 0.5, 10);
    return { d: gx + gz, o: place({ img, w, h, r: 30, th: 15, B, scale: p, elev: 24, sweep: 0.2 + 0.25 * Math.sin(a) + 0.2 }, 1500 + (gx - gz) * 0.866, 1360 + (gx + gz) * 0.5, 0) };
  });
  list.sort((a, b) => a.d - b.d).forEach(({ o }) => photoPanel(o));
}
function sceneChips(t) {
  if (t < T.chipsIn[0] || t > T.chipsOut[2] + 0.4) return;
  const POS = [[-275, -470, -6], [300, -170, 5], [-262, 230, -4]];
  let snapped = false;
  TL.CHIPS.forEach((label, i) => {
    const p = spring(prog(t, [T.chipsIn[i], T.chipsIn[i] + 0.5]), 0.5, 10), q = easeIn(prog(t, [T.chipsOut[i], T.chipsOut[i] + 0.3]));
    if (p <= 0 || q >= 1) return;
    if (!snapped) { snap(); snapped = true; }
    const dir = i === 1 ? 1 : -1, wd = [208, 262, 284][i] * 1.18;
    const o = place({ w: wd, h: 98, r: 49, th: 13, B: basis(dir * -14, 6, POS[i][2] * (1 + q * 3)), scale: p, elev: 46, sweep: 0.2 + 0.6 * prog(t, [T.chipsIn[i], T.chipsIn[i] + 1.5]), tint: 'rgba(246,239,230,0.16)' },
      POS[i][0] + dir * q * 900, POS[i][1] + 6 * Math.sin(t * 1.9 + i * 2) - q * 80, -150);
    slab(o, () => {
      c.font = '700 37px Outfit'; c.letterSpacing = '4px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = COL.crema;
      c.fillText(label, 2, 2); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    });
  });
}
function sceneButton(t) {
  if (t < T.btnUp[0] || t > T.btnDown[1]) return;
  const e = t < T.btnDown[0] ? spring(prog(t, T.btnUp), 0.62, 8.5) : 1 - easeInOut(prog(t, T.btnDown));
  const [px, py, pk] = pageToScreen(195, RECT.b.enviar.y + 29), [bx, by, bk] = P(0, -60, -120);
  let pulse = 0; for (const tp of T.pulses) { const u = t - tp; if (u >= 0 && u < 0.4) pulse += 0.035 * Math.exp(-u * 10) * Math.cos(u * 30); }
  const BW = 770, BH = 214, k = lerp(pk * 312 / BW, bk, e) * (1 + pulse);
  snap();
  const o = { sx: lerp(px, bx, e), sy: lerp(py, by, e), k, w: BW, h: lerp(58 * BW / 312, BH, clamp(e)), r: 107, th: 18, B: basis(lerp(0, -7, clamp(e)) + 3 * Math.sin(t * 1.2), 5 * clamp(e), 0), elev: 70 * clamp(e), sweep: prog(t, [T.btnUp[0], T.btnUp[0] + 1.1]), tint: 'rgba(246,239,230,0.15)' };
  slab(o, () => {
    // icono
    c.save(); c.translate(-BW / 2 + 116, 0);
    const ip = spring(prog(t, [T.btnUp[0] + 0.1, T.btnUp[0] + 0.6]), 0.5, 10);
    c.scale(ip, ip); c.beginPath(); c.arc(0, 0, 70, 0, 7); c.fillStyle = '#25D366'; c.fill();
    c.scale(3.1, 3.1); c.translate(-16, -16); c.fillStyle = '#fff'; c.fill(WA); c.restore();
    drawGroup(KIN.btn, t);
  });
}
function sceneEnd(t) {
  if (t < 16.0) return;
  const [ox, oy, kE] = endXform(), e = T.end;
  // placa de cristal del paquete
  const p = spring(prog(t, [e.pill, e.pill + 0.55]), 0.62, 8.5);
  if (p > 0) { snap(); slab({ sx: ox, sy: oy + 222 * kE, k: kE, w: 900, h: 112, r: 56, th: 12, B: basis(0, 7, 0), scale: p, elev: 30, sweep: prog(t, [e.pill + 0.1, e.pill + 1.5]), tint: 'rgba(246,239,230,0.13)' }, () => {}); }
  setT(kE, 0, 0, kE, ox, oy);
  for (const g of KIN.end) drawGroup(g, t);
  const [sx, sy] = [ox, oy - 190 * kE];
  spark(sx - 330 * kE, sy - 30 * kE, t, e.precio, 7, 60); spark(sx + 340 * kE, sy + 20 * kE, t, e.precio + 0.05, 7, 50);
}

// ---------- cuadro ----------
function renderSub(t) {
  setCam(t);
  drawBG(t);
  drawDust(t);
  phoneState(Math.max(2, t));
  const R = ribbonAt(t);
  if (t < 0.75) {   // golpe: destello calido que viaja con la punta del liston
    const hd = R[N - 1], q = 1 - easeIn(prog(t, [0.25, 0.75])), rad = (SQ ? 300 : 420);
    idT(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(hd[0], hd[1], 0, hd[0], hd[1], rad);
    g.addColorStop(0, `rgba(255,214,120,${0.5 * q})`); g.addColorStop(0.25, `rgba(242,183,5,${0.16 * q})`); g.addColorStop(1, 'rgba(242,183,5,0)');
    c.fillStyle = g; c.fillRect(hd[0] - rad, hd[1] - rad, rad * 2, rad * 2); c.globalCompositeOperation = 'source-over';
  }
  drawRibbon(R, t, 0);
  snap();
  sceneBouquet(t);
  sceneCards(t);
  sceneGallery(t);
  sceneWall(t);
  drawPhone(t);
  drawRibbon(R, t, 1);
  // chispas en golpes
  spark(SQ ? 600 : 620, SQ ? 540 : 905, t, T.cut, 10, 90);
  { const [kx, ky] = P(14, 46); spark(kx, ky, t, T.cinch[1] - 0.05, 8, 60); }
  sceneChips(t);
  sceneButton(t);
  idT();
  for (const id of ['k1', 'k3', 'k4', 'k5', 'k7']) drawGroup(KIN[id], t);
  sceneEnd(t);
  // viñeta y grano
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createRadialGradient(cv.width / 2, cv.height * 0.46, cv.height * 0.25, cv.width / 2, cv.height * 0.5, cv.height * 0.78);
  g.addColorStop(0, 'rgba(4,10,6,0)'); g.addColorStop(1, 'rgba(4,10,6,0.5)');
  c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
}
window.renderFrame = (f) => {
  actx.setTransform(1, 0, 0, 1, 0, 0);
  // mas subcuadros cuando la camara o el scroll van rapido (latigazos), para que el barrido sea continuo
  let n = SUBS;
  if (SUBS > 1) {
    const ta = Math.max(0, (f - SHUTTER / 2) / TL.FPS), tb = (f + SHUTTER / 2) / TL.FPS, a = track(CAM, ta), b = track(CAM, tb);
    const d = Math.hypot(a.x - b.x, a.y - b.y) * Z0, ds = Math.abs(scrollAt(ta) - scrollAt(tb)) * 1.3;
    n = Math.round(clamp(Math.max(d, ds) / 5, SUBS, SUBS * 4));
  }
  for (let i = 0; i < n; i++) {
    const t = (f + (n === 1 ? 0 : ((i + 0.5) / n - 0.5) * SHUTTER)) / TL.FPS;
    renderSub(Math.max(0, t));
    actx.globalAlpha = 1 / (i + 1); actx.drawImage(cv, 0, 0);
  }
  actx.globalAlpha = 1;
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.drawImage(acc, 0, 0);
  // grano fino (cambia cada cuadro, determinista)
  octx.globalAlpha = 0.5; octx.save(); octx.translate(-((f * 37) % 160), -((f * 53) % 160)); octx.fillStyle = octx.createPattern(grain, 'repeat'); octx.fillRect(0, 0, out.width + 160, out.height + 160); octx.restore(); octx.globalAlpha = 1;
  if (SAFE && !SQ) { octx.fillStyle = 'rgba(255,0,0,0.16)'; octx.fillRect(0, 0, out.width, 250 * S); octx.fillRect(0, out.height - 340 * S, out.width, 340 * S); }
  return true;
};
init().catch((e) => { console.error(String(e && e.stack || e)); window.initError = String(e); });

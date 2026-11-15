// Linea de tiempo maestra (segundos de video). La comparten el compositor (navegador) y el audio (via timeline.json).
// 60 fps, 120 BPM (1 beat = 0.5 s), 16 s + 2.5 s de end card = 18.5 s = 1110 cuadros.
// El end card dura 2.5 s (no 2.0) porque la toma real de voz no cabia: asi nada se acelera.

export const FPS = 60;
export const DUR = 18.5;
export const FRAMES = 1110;
export const BPM = 120;
export const BEAT = 0.5;

export const SCENES = [
  { id: 'golpe', t0: 0.0, t1: 0.5, name: 'Golpe: el listón cruza y se corta' },
  { id: 'ramo', t0: 0.5, t1: 2.0, name: 'El listón ata el ramo (girasoles y lilis)' },
  { id: 'logo', t0: 2.0, t1: 3.0, name: 'El nudo se vuelve el círculo del logo' },
  { id: 'telefono', t0: 3.0, t1: 6.0, name: 'El círculo se vuelve teléfono; tres tarjetas' },
  { id: 'temporada', t0: 6.0, t1: 8.0, name: 'Paneles en profundidad: flores de temporada' },
  { id: 'color', t0: 8.0, t1: 10.0, name: 'Muro de color en isométrico' },
  { id: 'catalogo', t0: 10.0, t1: 12.0, name: 'Catálogo en su página' },
  { id: 'whatsapp', t0: 12.0, t1: 13.75, name: 'Botón: pide por WhatsApp' },
  { id: 'cierre', t0: 13.75, t1: 16.0, name: 'El teléfono se cierra al logo' },
  { id: 'endcard', t0: 16.0, t1: 18.5, name: 'End card' },
];

// ---------- Momentos ----------
export const T = {
  cross: [0.0, 0.34], cut: 0.5,
  panelA: [0.56, 1.06], panelB: [0.8, 1.3],
  wrap: [0.56, 1.5], cinch: [1.5, 1.9],
  collapse: [2.0, 2.42], ring: [2.0, 2.5], iris: [2.2, 2.78],
  k1out: [2.52, 2.8],
  toPhone: [3.0, 3.6],
  stamps: [3.25, 4.0, 4.75],
  scrollCat: [4.9, 5.6],
  ribbonLeave: [5.3, 5.95],
  whip1: [5.5, 6.08],
  galleryIn: [5.92, 6.2, 6.48],
  k3out: [7.72, 7.98],
  whip2: [7.84, 8.36],
  wallIn: [8.18, 8.3, 8.42, 8.54],
  k4out: [9.74, 9.98],
  whip3: [9.84, 10.32],
  chipsIn: [10.36, 10.56, 10.76],
  tapTab: 10.95,
  scrollTemp: [11.05, 11.95],
  k5out: [12.0, 12.24],
  chipsOut: [12.0, 12.1, 12.2],
  scrollBtn: [12.0, 12.48],
  tapBtn: 12.48,
  btnUp: [12.5, 12.92],
  underline: [12.56, 12.96],
  pulses: [13.0, 13.5],
  btnDown: [13.72, 14.02],
  scrollTop: [13.8, 14.42],
  close: [14.5, 15.12],
  k7out: [15.94, 16.18],
  whip4: [15.98, 16.36],
  hit16: 16.0,
  end: { over: 16.28, script: 16.3, legal: 16.4, divider: [16.36, 16.9], pill: 16.62, elevate: 16.86, desde: 17.05, precio: 17.45 },
};

// ---------- Tipografia cinetica: cada palabra aterriza en su palabra de la locucion ----------
// part: [texto, [frase, indice de palabra en vo_words.json], coreografia]
export const KINETIC = [
  { id: 'k1', out: T.k1out, lines: [
    { font: 'sans', color: 'crema', parts: [['TU', ['L1', 0], 'drop'], ['RAMO', ['L1', 1], 'pop']] },
    { font: 'script', color: 'rosa', parts: [['como', ['L1', 2], 'rise'], ['tú', ['L1', 3], 'rise'], ['lo', ['L1', 4], 'rise'], ['quieres', ['L1', 5], 'rise']] },
  ] },
  { id: 'k3', out: T.k3out, lines: [
    { font: 'sans', color: 'crema', parts: [['FLORES', ['L3', 0], 'track']] },
    { font: 'script', color: 'girasol', parts: [['de', ['L3', 1], 'rise'], ['temporada', ['L3', 2], 'rise']] },
  ] },
  { id: 'k4', out: T.k4out, lines: [
    { font: 'sans', color: 'crema', parts: [['TODO', ['L4', 1], 'slide'], ['EL', ['L4', 2], 'drop'], ['COLOR', ['L4', 3], 'pop']] },
    { font: 'script', color: 'rosa', parts: [['de', ['L4', 4], 'rise'], ['tu', ['L4', 5], 'rise'], ['puesto', ['L4', 6], 'rise']] },
  ] },
  { id: 'k5', out: T.k5out, lines: [
    { font: 'sans', color: 'crema', parts: [['EN', ['L5', 3], 'rise'], ['TU', ['L5', 4], 'drop'], ['PROPIA', ['L5', 5], 'slide']] },
    { font: 'script', color: 'girasol', parts: [['página', ['L5', 6], 'pop']] },
  ] },
  { id: 'k7', out: T.k7out, small: true, lines: [
    { font: 'script', color: 'crema', parts: [['Las', ['L7', 0], 'rise'], ['Flores', ['L7', 1], 'rise'], ['de', ['L7', 2], 'rise'], ['Francisca', ['L7', 3], 'rise']] },
    { font: 'sansTrack', color: 'liston', parts: [['NARVARTE', ['L7', 4], 'track']] },
  ] },
];

export const CARDS = [
  { img: 'ramo_pastel', label: 'RAMOS' },
  { img: 'tulipanes', label: 'TULIPANES' },
  { img: 'girasoles', label: 'GIRASOLES' },
];
export const CHIPS = ['RAMOS', 'ARREGLOS', 'TEMPORADA'];

export const ENDCARD = {
  over: 'PRECIOS ACCESIBLES',
  desde: 'DESDE',
  precio: '$1,000',
  script: 'pesos por tu página',
  pill: 'Paquete de 3 videos promocionales: $1,500',
  elevate: 'ELEVATE NEGOCIOS · AGUASCALIENTES',
  legal: 'Demo de cortesía de Elevate Negocios · pieza no oficial',
};

// ---------- Eventos de sonido: uno por cada movimiento visible ----------
export function events(vo) {
  const w = (id, i) => vo.find((l) => l.id === id).words[i].t0;
  const E = [];
  const add = (t, type, extra = {}) => E.push({ t: Math.round(t * 1000) / 1000, type, ...extra });
  add(0.0, 'sub_hit'); add(0.02, 'ribbon_whoosh', { pan: [-0.8, 0.8] }); add(T.cut, 'snip');
  add(T.panelA[0], 'panel_in', { pan: -0.4 }); add(T.panelA[0] + 0.3, 'glass_set', { pan: -0.3 });
  add(T.panelB[0], 'panel_in', { pan: 0.4 }); add(T.panelB[0] + 0.3, 'glass_set', { pan: 0.3 });
  add(T.wrap[0] + 0.25, 'silk', { dur: 0.8 }); add(T.cinch[0], 'cinch'); add(T.cinch[1] - 0.06, 'knot');
  add(T.collapse[0], 'suck'); add(T.ring[0] + 0.2, 'ring_form'); add(T.iris[0] + 0.1, 'shimmer'); add(T.k1out[0], 'text_out');
  add(T.toPhone[0], 'lift'); add(T.toPhone[0] + 0.04, 'glass_morph'); add(T.toPhone[1] - 0.1, 'click');
  T.stamps.forEach((t, i) => { add(t - 0.24, 'stamp_whoosh', { pan: 0.5 }); add(t, 'stamp', { pan: 0.5, n: i }); add(t + 0.03, 'glass_ring', { pan: 0.5, n: i }); add(t + 0.1, 'tick', { pan: 0.5 }); });
  add(T.scrollCat[0], 'swipe', { pan: -0.3 }); add(T.ribbonLeave[0], 'silk', { dur: 0.5 }); add(T.whip1[0], 'whip', { pan: [-0.6, 0.6] });
  T.galleryIn.forEach((t, i) => { add(t, 'panel_in', { pan: [-0.5, 0.5, 0][i] }); add(t + 0.3, 'glass_set', { pan: [-0.5, 0.5, 0][i] }); });
  add(6.3, 'silk', { dur: 0.9 }); add(6.9, 'air', { dur: 0.9 }); add(T.k3out[0], 'text_out');
  add(T.whip2[0], 'whip', { pan: [0.5, -0.5] });
  T.wallIn.forEach((t, i) => add(t, 'pop', { pan: [-0.5, 0.5, 0.3, -0.3][i], n: i }));
  add(8.7, 'air', { dur: 1.0 }); add(8.55, 'silk', { dur: 0.7 }); add(T.k4out[0], 'text_out');
  add(T.whip3[0], 'whip', { pan: [0.6, -0.2] }); add(T.whip3[1] - 0.04, 'glass_set');
  T.chipsIn.forEach((t, i) => add(t, 'chip', { pan: [-0.5, 0.5, -0.4][i], n: i }));
  add(10.66, 'silk', { dur: 0.6 }); add(T.tapTab, 'tap'); add(T.tapTab + 0.04, 'click'); add(T.scrollTemp[0], 'swipe', { dur: 0.5 });
  add(T.k5out[0], 'text_out'); T.chipsOut.forEach((t, i) => add(t, 'chip_out', { pan: [-0.5, 0.5, -0.4][i] }));
  add(T.scrollBtn[0], 'swipe'); add(T.tapBtn, 'tap'); add(T.btnUp[0], 'glass_bloom'); add(T.underline[0], 'silk', { dur: 0.4 });
  T.pulses.forEach((t) => add(t, 'pulse'));
  add(T.btnDown[0], 'glass_set'); add(T.scrollTop[0], 'swipe', { dur: 0.6 }); add(14.02, 'air', { dur: 0.7 });
  add(T.close[0], 'glass_morph'); add(T.close[1] - 0.1, 'ring_form'); add(T.close[1], 'shimmer'); add(T.k7out[0], 'text_out');
  add(T.whip4[0], 'whip', { pan: [0, 0] }); add(T.hit16, 'sub_hit', { big: true });
  add(T.end.over, 'tick'); add(T.end.script, 'silk', { dur: 0.4 }); add(T.end.legal, 'tick'); add(T.end.divider[0], 'silk', { dur: 0.5 });
  add(T.end.pill, 'glass_set'); add(T.end.elevate, 'tick'); add(T.end.desde, 'pop', { n: 1 }); add(T.end.precio, 'stamp', { n: 3 }); add(T.end.precio + 0.04, 'shimmer');
  add(18.0, 'air', { dur: 0.5 });
  // un toque por cada palabra de texto cinetico que entra
  for (const k of KINETIC) for (const line of k.lines) for (const p of line.parts) add(w(...p[1]) - 0.03, 'word', { script: line.font === 'script' });
  for (const [i, id] of [[0, 0], [1, 1], [2, 2]]) add(w('L6', id) - 0.03, 'word', { n: i });
  return E.sort((a, b) => a.t - b.t);
}

// ---------- Utilidades deterministas ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, [a, b]) => clamp((t - a) / (b - a));
export const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOut = (k) => 1 - Math.pow(1 - k, 3);
export const easeIn = (k) => k * k * k;
export const easeOutExpo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
export const easeWhip = (k) => (k < 0.5 ? 16 * k ** 5 : 1 - Math.pow(-2 * k + 2, 5) / 2);
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export function spring(k, zeta = 0.62, omega = 9.5) {
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const v = 1 - Math.exp(-zeta * omega * k) * (Math.cos(wd * k) + (zeta * omega / wd) * Math.sin(wd * k));
  const e = 1 - Math.exp(-zeta * omega) * (Math.cos(wd) + (zeta * omega / wd) * Math.sin(wd));
  return v / e;
}

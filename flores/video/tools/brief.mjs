// Genera el brief con tiempos exactos por fotograma a partir de la linea de tiempo real.
// node video/tools/brief.mjs  ->  video/BRIEF.md
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as TL from '../timeline/timeline.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const vo = J('video/timeline/vo_words.json'), sfx = J('video/timeline/sfx_cues.json'), mix = J('video/audio/mix_report.json');
const f = (t) => `f${String(Math.round(t * TL.FPS)).padStart(4, '0')}`;
const r = (a) => (Array.isArray(a) ? `${a[0].toFixed(2)}–${a[1].toFixed(2)} s (${f(a[0])}–${f(a[1])})` : `${a.toFixed(2)} s (${f(a)})`);
const T = TL.T, out = [];
out.push('# Las Flores de Francisca · Brief del video por fotograma', '');
out.push(`60 fps · ${TL.FRAMES} cuadros · ${TL.DUR} s (16 s de pieza + 2.5 s de end card) · 120 BPM (1 beat = 0.5 s, compás = 2.0 s).`);
out.push('Todo sale de `video/timeline/timeline.mjs`; este documento se genera desde ahí.', '');
out.push('Idea: **"El ramo se arma"**. Un solo listón dorado cruza la pantalla, ata el ramo, se vuelve el aro del logo, el marco del teléfono, el hilo entre las flores, el subrayado del botón de WhatsApp y el divisor del end card.', '');
out.push('## Escenas', '', '| Escena | Tiempo | Cuadros |', '|---|---|---|');
for (const s of TL.SCENES) out.push(`| ${s.name} | ${s.t0.toFixed(2)}–${s.t1.toFixed(2)} s | ${f(s.t0)}–${f(s.t1)} |`);
out.push('', '## Locución (ElevenLabs, voz Hope, 1 toma)', '');
out.push('La línea de tiempo se ajustó a la toma real, sin acelerar nada: "Imagina todo esto…" y "Pide por WhatsApp" se movieron 0.3 s, "Las Flores de Francisca" se adelantó a 13.80 s y el end card creció de 2.0 a 2.5 s. Las dos frases centrales se intercambiaron respecto al guion original para que cada texto caiga con su voz.', '');
out.push('Las frases se cortaron por silencios; el inicio de cada palabra dentro de la frase es estimado con la envolvente de energía (no hubo transcripción automática).', '');
out.push('| Frase | Entra | Palabras (aterrizaje) |', '|---|---|---|');
for (const l of vo) out.push(`| ${l.text} | ${r([l.t0, l.t1])} | ${l.words.map((w) => `${w.w} ${f(w.t0)}`).join(' · ')} |`);
const names = [
  ['cross', 'El listón cruza la pantalla'], ['cut', 'Corte del listón (chispa)'], ['panelA', 'Entra el panel de girasoles'], ['panelB', 'Entra el panel de lilis'],
  ['wrap', 'El listón rodea el ramo'], ['cinch', 'Aprieta y hace el moño'], ['collapse', 'El ramo se recoge en el nudo'], ['ring', 'El listón se vuelve aro'],
  ['iris', 'El logo se abre dentro del aro'], ['toPhone', 'El círculo se vuelve teléfono (la portada real)'], ['stamps', 'Se estampan RAMOS, TULIPANES y GIRASOLES'],
  ['scrollCat', 'Scroll al catálogo'], ['whip1', 'Latigazo de cámara a los ramos'], ['galleryIn', 'Entran los tres paneles en profundidad'],
  ['whip2', 'Latigazo al muro de color'], ['wallIn', 'Entran rosas, crisantemos, dalias y flor de temporada'], ['whip3', 'Regreso al teléfono'],
  ['chipsIn', 'Chips RAMOS · ARREGLOS · TEMPORADA'], ['tapTab', 'Toque en la pestaña Temporada'], ['scrollTemp', 'Scroll por las flores de temporada'],
  ['scrollBtn', 'Scroll al pedido'], ['tapBtn', 'Toque en "Pide por WhatsApp"'], ['btnUp', 'El botón se levanta como cristal'], ['underline', 'El listón se vuelve subrayado'],
  ['pulses', 'Pulsos del subrayado con el bombo'], ['btnDown', 'El botón regresa a la página'], ['scrollTop', 'Scroll a la portada'], ['close', 'El teléfono se cierra al círculo del logo'],
  ['whip4', 'Latigazo al end card'], ['hit16', 'Golpe grave'],
];
out.push('', '## Momentos clave', '', '| Momento | Tiempo |', '|---|---|');
for (const [k, n] of names) { const v = T[k]; out.push(`| ${n} | ${Array.isArray(v) && v.length !== 2 ? v.map((x) => r(x)).join(' · ') : Array.isArray(v) && v[1] - v[0] < 0.2 && k === 'pulses' ? v.map((x) => r(x)).join(' · ') : r(v)} |`); }
out.push('', '## Tipografía cinética (por glifo, stagger 27 ms; cada palabra con su coreografía)', '');
for (const g of TL.KINETIC) out.push(`- ${g.lines.map((l) => l.parts.map((p) => `${p[0]} (${p[2]})`).join(' ')).join(' / ')} · sale ${r(g.out)}`);
out.push('- PIDE POR / WHATSAPP dentro del botón de cristal, sobre las palabras de la locución.');
out.push('', '## End card', '');
const E = TL.ENDCARD, e = T.end;
out.push(`- "${E.over}" ${r(e.over)} · "${E.script}" ${r(e.script)} · "${E.desde}" ${r(e.desde)} · "${E.precio}" ${r(e.precio)}`);
out.push(`- "${E.pill}" ${r(e.pill)} · "${E.elevate}" ${r(e.elevate)} · "${E.legal}" ${r(e.legal)}`);
out.push('', '## Sonido', '');
out.push(`- ${sfx.length} cues de efectos sintetizados en código (${new Set(sfx.map((s) => s.sfx)).size} sonidos distintos): listón, nudo, entradas de paneles, estampados, cristal, latigazos, toques, pulsos y un toque por palabra.`);
out.push('- Música original en código, 120 BPM, Re mayor: guitarra, pizzicato, celesta y cuerdas; lift en 3.00 s, respiro en 14.00–16.00 s y golpe grave en 16.00 s.');
out.push(`- Mezcla: master ${mix.master_LUFS} LUFS / ${mix.master_dBTP} dBTP · voz ${mix.voz_LUFS} LUFS · música al menos ${mix.palabra_peor.dif} dB por debajo de cada palabra (la más justa: "${mix.palabra_peor.w}").`);
fs.writeFileSync(path.join(ROOT, 'video/BRIEF.md'), out.join('\n') + '\n');
console.log('BRIEF.md', out.length, 'lineas');

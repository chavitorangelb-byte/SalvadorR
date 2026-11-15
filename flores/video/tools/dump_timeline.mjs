// Vuelca la linea de tiempo a JSON para las herramientas de audio y el brief. Uso: node video/tools/dump_timeline.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as TL from '../timeline/timeline.mjs';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../timeline');
const vo = JSON.parse(fs.readFileSync(path.join(dir, 'vo_words.json'), 'utf8'));
const events = TL.events(vo);
fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ FPS: TL.FPS, DUR: TL.DUR, BPM: TL.BPM, SCENES: TL.SCENES, T: TL.T, KINETIC: TL.KINETIC, ENDCARD: TL.ENDCARD, events }, null, 1));
console.log('eventos de sonido:', events.length);

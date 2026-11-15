// Abre la pagina de un solo archivo sin servidor y confirma que carga fotos y fuentes. Uso: node tools/check_single.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('requestfailed', (r) => errs.push('falla ' + r.url().slice(0, 80)));
  await p.goto('file://' + path.resolve(__dirname, '../dist/las-flores-de-francisca-demo.html'));
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await p.click('.chip[data-tab="temporada"]');
  const r = await p.evaluate(async () => { await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); return { imgs: document.images.length, ok: [...document.images].filter((i) => i.naturalWidth > 0).length, fonts: [...document.fonts].filter((f) => f.status === 'loaded').length }; });
  console.log(r, errs); await b.close();
})();

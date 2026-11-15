// Capturas de la pagina a 390x844 y 3x. Uso: node tools/shoot_page.js
//   build/page/full_a.png (recien abierta) y full_b.png (pestana Temporada + pedido escrito): pagina completa, modo captura, para el video
//   build/page/rects.json (posiciones de elementos en px CSS de documento)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'build/page');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2' };
const serve = () => new Promise((res) => {
  const s = http.createServer((req, rs) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404); rs.end(); return; }
    rs.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rs);
  }); s.listen(0, '127.0.0.1', () => res(s));
});
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-MX' });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(base + '/site/index.html?capture=1', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0))));
  const rects = async () => page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; };
    return { doc: document.documentElement.scrollHeight, logo: r('#hero-logo'), heroCta: r('#hero-cta'), catalogo: r('#catalogo'), chips: r('#catalogo .chips'), grid: r('#grid'),
      pedido: r('#pedido'), order: r('#order'), enviar: r('#o-enviar'), visitanos: r('#visitanos'), h1: r('h1') };
  });
  const all = {};
  // A: pagina recien abierta (pestana Ramos)
  await page.screenshot({ path: path.join(OUT, 'full_a.png'), fullPage: true }); all.a = await rects();
  // B: pestana Temporada y el pedido ya escrito
  await page.tap('.chip[data-tab="temporada"]'); await page.waitForTimeout(300);
  await page.tap('label.opt:has(input[value="Girasoles"])'); await page.tap('label.opt:has(input[value="Tulipanes"])');
  await page.fill('#o-nota', 'En tonos rosas, es para un cumpleaños.');
  await page.evaluate(() => { document.activeElement.blur(); return Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'full_b.png'), fullPage: true }); all.b = await rects();
  all.b.tabTemporada = await page.evaluate(() => { const b = document.querySelector('.chip[data-tab="temporada"]').getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; });
  fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(all, null, 1));
  console.log(JSON.stringify(all), errs);
  await browser.close(); srv.close();
})();

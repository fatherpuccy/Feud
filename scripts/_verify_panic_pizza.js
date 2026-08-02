/* Dev harness: boot Panic Pizza in a headless Edge, auto-play it, capture
   console errors and screenshots, and confirm the completion postMessage.
   Usage: node scripts/_verify_panic_pizza.js   */
const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 5599;
const OUT = path.join(os.tmpdir(), 'panic-pizza-shots');
fs.mkdirSync(OUT, { recursive: true });

const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:#111}iframe{border:0;width:100%;height:100%;display:block}
</style></head><body>
<iframe id="f" src="/public/games/panic-pizza/index.html"></iframe>
<script>
window.__done = null;
window.addEventListener('message', function (e) { if (e.data && e.data.type === 'feud_game_complete') window.__done = e.data; });
</script></body></html>`;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/__host') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(HOST_HTML); }
  const file = path.join(ROOT, decodeURIComponent(url));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end('nope'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const fileMode = process.argv.includes('--file');
  if (!fileMode) await new Promise((r) => server.listen(PORT, r));

  if (process.argv.includes('--serve')) {
    console.log(`Panic Pizza: http://127.0.0.1:${PORT}/public/games/panic-pizza/index.html`);
    console.log('Press Ctrl+C to stop the server.');
    return;
  }

  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    pipe: true,
    args: ['--force-device-scale-factor=1', '--no-first-run', '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      '--no-proxy-server', '--proxy-bypass-list=*', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      `--user-data-dir=${path.join(os.tmpdir(), 'pp-verify-' + Date.now())}`],
  });

  const problems = [];
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 1240, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.type() + ': ' + m.text()); });

  // Block the Google Fonts request so an offline/blocked CDN can't stall load.
  if (!fileMode) {
    await page.setRequestInterception(true);
    page.on('request', (r) => (r.url().includes('fonts.googleapis.com') ? r.abort() : r.continue()));
  }

  await page.goto(
    fileMode
      ? 'file:///' + path.join(ROOT, 'public/games/panic-pizza/index.html').replace(/\\/g, '/')
      : `http://127.0.0.1:${PORT}/__host`,
    { waitUntil: 'domcontentloaded', timeout: 20000 }
  ).catch((e) => console.log('goto warning:', e.message));
  await sleep(3000);

  // Simple bot: hold a direction for a while, then swap. Good enough to cover
  // steering, collisions, spin-outs and level transitions.
  await page.evaluate(() => {
    const f = document.getElementById('f');
    const w = f ? f.contentWindow : window;
    let key = 'ArrowLeft';
    const press = (k, type) => w.dispatchEvent(new w.KeyboardEvent(type, { key: k, bubbles: true }));
    setInterval(() => {
      press(key, 'keyup');
      key = Math.random() < 0.5 ? 'ArrowLeft' : 'ArrowRight';
      press(key, 'keydown');
      setTimeout(() => press(key, 'keyup'), 220 + Math.random() * 380);
    }, 700);
  });

  const grab = async (name) => {
    const data = await page.evaluate(() => {
      const f = document.getElementById('f');
      const d = f ? f.contentDocument : document;
      const c = d.getElementById('stage');
      return c ? c.toDataURL('image/png') : null;
    });
    if (!data) return console.log('no canvas for', name);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
  };

  const shots = [2000, 12000, 26000, 44000];
  let elapsed = 0;
  for (let i = 0; i < shots.length; i++) {
    await sleep(shots[i] - elapsed);
    elapsed = shots[i];
    await grab(`shot${i + 1}`);
    const hud = await page.evaluate(() => {
      const f = document.getElementById('f');
      const d = f ? f.contentDocument : document;
      return {
        timer: d.getElementById('timer').textContent,
        delivery: d.getElementById('delivery').textContent,
        slices: d.getElementById('slice-count').textContent,
      };
    });
    console.log(`t=${elapsed}ms`, JSON.stringify(hud));
  }

  const deadline = Date.now() + (fileMode ? 1 : 200000);
  let done = null;
  while (Date.now() < deadline) {
    done = await page.evaluate(() => window.__done);
    if (done) break;
    await sleep(2000);
  }
  await grab('shot-final');

  console.log('completion:', JSON.stringify(done));
  console.log('problems:', problems.length ? JSON.stringify(problems, null, 2) : 'none');
  console.log('shots in:', OUT);

  await browser.close();
  server.close();
  process.exit(0);
})().catch((e) => { console.error('FAILED', e); process.exit(1); });

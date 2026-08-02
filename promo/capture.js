/* Capture pixel-exact feuds.ca screens for the promo spot.
   Usage: node promo/capture.js  */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.join(__dirname, 'assets');
const BLOCK = ['protrafficinspector', 'sleepoverlimitprofound', 'doubleclick', 'googlesyndication'];

async function newPage(browser, w, h) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2 });
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  await page.setRequestInterception(true);
  page.on('request', r => BLOCK.some(b => r.url().includes(b)) ? r.abort() : r.continue());
  return page;
}

async function settle(page, ms = 6000) {
  await new Promise(r => setTimeout(r, ms));
  // dismiss any tooltip/popup with a close button
  await page.evaluate(() => {
    document.querySelectorAll('button, [role="button"], svg, span').forEach(el => {
      const t = (el.textContent || '').trim();
      if ((t === '×' || t === '✕' || t === 'X' || t === '✖') && el.offsetParent) el.click();
    });
  }).catch(() => {});
  await new Promise(r => setTimeout(r, 800));
}

async function fullShot(page, url, file, scrollPrime = 0) {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await settle(page);
  if (scrollPrime) { // trigger lazy content, then back to top
    for (let y = 0; y <= scrollPrime; y += 600) {
      await page.evaluate(v => window.scrollTo(0, v), y);
      await new Promise(r => setTimeout(r, 300));
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise(r => setTimeout(r, 1000));
  }
  await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  console.log('saved', file);
}

async function viewShot(page, url, file, scrollToText = null) {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await settle(page);
  if (scrollToText) {
    await page.evaluate(txt => {
      const els = Array.from(document.querySelectorAll('h1,h2,h3,h4'));
      const t = els.find(e => e.textContent.toLowerCase().includes(txt));
      if (t) t.scrollIntoView({ block: 'start' });
    }, scrollToText);
    await new Promise(r => setTimeout(r, 1500));
  }
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('saved', file);
}

(async () => {
  const os = require('os');
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    pipe: true, // stdio transport — avoids blocked remote-debugging port
    args: ['--force-device-scale-factor=1', '--lang=en-US', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${path.join(os.tmpdir(), 'feud-promo-' + Date.now())}`],
  });
  const meta = {};

  // phone 390x844
  let ph = await newPage(browser, 390, 844);
  await fullShot(ph, 'https://feuds.ca/', 'phone-home.png', 3000);
  meta.homeHeight = await ph.evaluate(() => document.documentElement.scrollHeight);
  await fullShot(ph, 'https://feuds.ca/feud/f-1781487040268', 'phone-feud.png', 2500);
  meta.feudHeight = await ph.evaluate(() => document.documentElement.scrollHeight);
  meta.leaderboardTop = await ph.evaluate(() => {
    const els = Array.from(document.querySelectorAll('h1,h2,h3,h4'));
    const t = els.find(e => e.textContent.toLowerCase().includes('leaderboard'));
    return t ? Math.round(t.getBoundingClientRect().top + window.scrollY) : null;
  });
  await viewShot(ph, 'https://feuds.ca/games/tilt-maze/', 'phone-game.png');
  await ph.close();

  // laptop 1440x900
  let lp = await newPage(browser, 1440, 900);
  await viewShot(lp, 'https://feuds.ca/marketplace', 'laptop-market.png');
  await lp.close();

  // tablet 820x1180
  let tb = await newPage(browser, 820, 1180);
  await viewShot(tb, 'https://feuds.ca/feud/f-1783195531524', 'tablet-feud.png');
  await tb.close();

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
  console.log('meta', JSON.stringify(meta));
  console.log('all captures done');
})();

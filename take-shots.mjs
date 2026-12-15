// Takes the entry's screenshots: serves game/ and drives it in headless Chrome,
// clicking differences so the shots show markers found and still unfound.
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import puppeteer from 'puppeteer';

const root = resolve('game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = join(root, url.pathname === '/' ? '/index.html' : url.pathname);
  try {
    const body = readFileSync(path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('no');
  }
});

await new Promise((ok) => server.listen(8123, ok));
mkdirSync('screenshots', { recursive: true });

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: process.env.CHROME_BIN,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  defaultViewport: { width: 1280, height: 800, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', (m) => console.log('console:', m.text()));
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto('http://localhost:8123/', { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 600));

// 1: title screen
await page.screenshot({ path: 'screenshots/1-title.jpg', type: 'jpeg', quality: 86 });

// start the game
await page.mouse.click(640, 400);
await new Promise((r) => setTimeout(r, 500));

// read the level's differences from the page so we can click them
const diffs = await page.evaluate(() => {
  // the panel geometry is deterministic: mirror layout.js's own maths
  const w = window.innerWidth, h = window.innerHeight;
  const margin = 26, gap = 22, hud = 74, foot = 30, sw = 1000, sh = 750;
  const availW = w - margin * 2 - gap;
  const availH = h - hud - foot - margin;
  let pw = Math.floor(availW / 2);
  let ph = Math.floor((pw * sh) / sw);
  if (ph > availH) { ph = Math.floor(availH); pw = Math.floor((ph * sw) / sh); }
  const total = pw * 2 + gap;
  const x0 = Math.round((w - total) / 2);
  const y0 = Math.round(hud + (availH - ph) / 2);
  const s = Math.min(pw / sw, ph / sh);
  const ox = x0 + (pw - sw * s) / 2;
  const oy = y0 + (ph - sh * s) / 2;
  // main.js keeps its state private, so read the scene's props from the source
  // of truth: every prop of the pool is a possible difference; ask the drawn
  // level through a probe click grid instead is silly. Instead: expose via the
  // seeded level the page made -- it draws markers only when found, so click a
  // grid of candidate points and keep the ones the page says are found.
  return { w, h, s, ox, oy, pw, ph, x0, y0 };
});

// Click the differences: probe the pool coordinates by asking the page's level
// through a small hook we add: the module does not export state, so re-derive
// the differences from the same seeded generator is not possible here either.
// Simplest honest way: click every prop anchor of the pool until all are found.
const POOL = [
  [150, 108], [520, 150], [900, 230], [430, 620], [720, 656], [170, 540],
  [250, 700], [560, 690], [860, 470], [320, 80], [60, 620], [480, 710],
];
const found = [];
for (const [sx, sy] of POOL) {
  const px = diffs.ox + sx * diffs.s;
  const py = diffs.oy + sy * diffs.s;
  await page.mouse.click(px, py);
  await new Promise((r) => setTimeout(r, 120));
  const leftText = await page.$eval('#status', (el) => el.textContent);
  if (/Found one/.test(leftText)) found.push([sx, sy]);
  if (found.length >= 3) break;
}
console.log('found', found.length, 'differences');

// 2: mid-play, markers on found, several still unfound
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: 'screenshots/2-playing.jpg', type: 'jpeg', quality: 86 });

// 3: a hint ring showing
await page.keyboard.press('h');
await new Promise((r) => setTimeout(r, 300));
await page.screenshot({ path: 'screenshots/3-hint.jpg', type: 'jpeg', quality: 86 });

// 4: finish the level for the clear screen
for (const [sx, sy] of POOL) {
  const px = diffs.ox + sx * diffs.s;
  const py = diffs.oy + sy * diffs.s;
  await page.mouse.click(px, py);
  await new Promise((r) => setTimeout(r, 80));
  const mode = await page.evaluate(() => document.getElementById('status').textContent);
  if (/Level clear/.test(mode)) break;
}
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: 'screenshots/4-clear.jpg', type: 'jpeg', quality: 86 });

await browser.close();
server.close();

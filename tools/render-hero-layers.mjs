// Renders the migration hero (terrain.html) into see-through picture layers for the portfolio.
// Usage: node render-hero-layers.mjs <hero url> <out folder> [pixel ratio]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, out, dpr = '2'] = process.argv.slice(2);
const H = 480;   // the hero's height for a 1080 width: 540 less its --sky-cut (60 since 2026-12-20)
const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), 'hero-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let ws;
  for (let i = 0; i < 75 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(200); }
  const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
  let id = 0; const wait = new Map();
  sock.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); sock.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: H, deviceScaleFactor: +dpr, mobile: false });
  const load = async (address) => {
  await send('Page.navigate', { url: address });
  const ready = await run(`new Promise((done) => { const t0 = Date.now(); (function tick() {
    const h = document.getElementById('hero');
    if (window.RELIGHT_REPORT && h && !h.classList.contains('is-building') && document.getElementById('sf-skyline-baked') && !document.getElementById('sf-skyline')) done('ready');
    else if (Date.now() - t0 > 60000) done('timed out'); else setTimeout(tick, 100); })(); })`);
  console.log(ready); if (ready !== 'ready') throw new Error('the hero never finished drawing');
  console.log(await run(`(() => {
    document.head.insertAdjacentHTML('beforeend', '<style>html,body{margin:0!important;padding:0!important;overflow:hidden;background:transparent!important}.hero{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;max-width:none!important;border-radius:0!important}.hero .scene,.hero .baked{transition:none!important}</style>');
    const own = { annapurna: 'annapurna', shasta: 'shasta', 'tunnel-view': 'yosemite', 'diablo-back-haze': 'diablo', diablo: 'diablo', fog: 'fog', 'fog-veil': 'fog', water: 'water' };
    const night = ['kopan','swayambhunath','boudhanath','boudhanath-fade','ghantaghar','pashupatinath','kaal-bhairav','dharahara','indrapur','pyre-layer'];
    const heavens = ['stars', 'moon-halo', 'moon', 'sun-halo', 'sun'];
    const parts = [];
    const add = (el, layer) => parts.push([el, layer]);
    for (const el of document.querySelectorAll('#hero > *')) {
      if (el.id === 'scene' || el.tagName === 'SCRIPT') continue;
      const key = el.id || [...el.classList].find((c) => c !== 'layer');
      add(el, heavens.includes(key) ? 'heavens' : night.includes(key) ? 'night' : 'none');
    }
    const place = (el, side) => {
      const id = el.id || '';
      if (el.querySelector?.(':scope > #annapurna')) return add(el, 'annapurna');
      if (id === 'mid-hills') {   // three ridges: the far one with its haze, then each nearer one with the mist before it
        let ridge = 1;
        for (const c of el.firstElementChild.children) {
          if (c.getAttribute('filter') === 'url(#midhills-mist)') ridge++;
          add(c, 'hills' + ridge);
        }
        return;
      }
      add(el, own[id] || (el.tagName === 'use' ? 'fog' : night.includes(id) ? 'night' : side ? (side === 'night' ? 'night' : 'bay') : 'finish'));
    };
    for (const top of document.getElementById('world').children) {
      if (top.id !== 'lit-world') { place(top, null); continue; }
      for (const g of top.children) {
        const side = g.classList.contains('side-night') ? 'night' : g.classList.contains('side-day') ? 'day' : null;
        if (side) [...g.children].forEach((c) => place(c, side)); else place(g, null);
      }
    }
    window.only = (layers) => parts.forEach(([el, l]) => { el.style.display = layers.includes(l) ? '' : 'none'; });
    return parts.map(([el, l]) => l + ': ' + (el.id || el.className.baseVal || el.className || el.tagName)).join('\\n');
  })()`));
  };
  await load(url);
  writeFileSync(join(out, '..', 'sky.txt'), await run(`document.getElementById('sky').style.background`));
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const ranges = ['annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'yosemite', 'diablo', 'fog'], all = [...ranges, 'water', 'night', 'bay', 'finish'];
  const settle = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`;
  const size = (ratio) => send('Emulation.setDeviceMetricsOverride', { width: 1080, height: H, deviceScaleFactor: ratio, mobile: false });
  // ends the whole hero hides (behind Yosemite, in the middle's haze), softened so each layer can stand alone
  const fade = { diablo: 'linear-gradient(to right, #000 80%, transparent 92%)', fog: 'linear-gradient(to right, transparent 49%, #000 64%)' };
  const boxes = [];
  let total = 0;
  // saves what is showing, trimmed; x0: the banner x at the picture's left edge
  const snap = async (file, quality, x0 = 0, trim = true) => {
    let box = [0, 0, 1080, H];
    if (trim) {
      const png = (await send('Page.captureScreenshot', { format: 'png' })).result.data;
      box = await run(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${png}'; await i.decode();
        const c = document.createElement('canvas'); c.width = 1080; c.height = ${H}; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1080, ${H});
        const d = x.getImageData(0, 0, 1080, ${H}).data; let l = 1080, t = ${H}, r = 0, b = 0;
        for (let y = 0; y < ${H}; y++) for (let X = 0; X < 1080; X++) if (d[(y * 1080 + X) * 4 + 3] > 1) { if (X < l) l = X; if (X > r) r = X; if (y < t) t = y; if (y > b) b = y; }
        return [Math.max(0, l - 2), Math.max(0, t - 2), Math.min(1080, r + 3), Math.min(${H}, b + 3)]; })()`);
    }
    const [l, t, r, b] = box, pct = (v, of) => +(v / of * 100).toFixed(3) + '%';
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality, clip: { x: l, y: t, width: r - l, height: b - t, scale: 1 } });
    const buf = Buffer.from(shot.result.data, 'base64'); writeFileSync(join(out, `${file}.webp`), buf); total += buf.length;
    boxes.push([file, `left:${pct(l + x0, 1080)};top:${pct(t, H)};width:${pct(r - l, 1080)};height:${pct(b - t, H)}`]);
    console.log(file, Math.round(buf.length / 1024) + ' KB', boxes.at(-1)[1]);
  };
  const mask = (css) => run(`document.getElementById('hero').style.maskImage = ${JSON.stringify(css || '')}; ${settle}`);
  for (const [name, layers] of [['heavens', ['heavens']], ...['water', 'night', 'bay', ...ranges].map((n) => [n, [n]]), ['scene', all]]) {
    await run(`only(${JSON.stringify(layers)})`);
    await mask(fade[name]);
    await snap(name, 82, 0, name !== 'scene');
  }
  writeFileSync(join(out, 'boxes.json'), JSON.stringify(Object.fromEntries(boxes), null, 1));
  console.log('total', Math.round(total / 1024) + ' KB');
  sock.close();
} finally { chrome.kill(); await sleep(500); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }

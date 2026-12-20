/* ═══════════════════════════════════════════════════════════
   Dark mode, switched by the sun and the moon.

   Click the sun: it sets behind the mountains on the right, the
   horizon glows, the stars come out and the moon rises on the left
   and crosses to the sun's place. Click the moon and
   it sets and the sun rises. Clicked half-way, it turns back.

   One number, k, drives it: even, the sun is up; odd, the moon is.
   As the page scrolls the one that is up shrinks and glides into the
   nav bar, so the switch is always in reach. The choice is remembered.
   script.js calls layout() on resize and render(p) on every frame.
═══════════════════════════════════════════════════════════ */
window.dayNight = ({ ease, clamp01, reduceMotion, phone }) => {
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const button = $('#day-night'), bodies = [$('.sun'), $('.moon')];
  const night = $('.night-sky'), dusk = $('.dusk'), nightRange = $('.range-night'), nav = $('#site-nav');
  const MS = 2600;        // a sunset and a moonrise
  const DOCKED = 24;      // px, the sun and moon in the nav bar

  let k = root.classList.contains('night') ? 1 : 0, goal = k, p = 0, S = {}, D = {}, size = 64, frame = 0;

  // the stars: two canvases over the upper sky, so they come out in turn (and kept small: big ones made the first play stall)
  const stars = [0, 1].map(() => { const c = document.createElement('canvas'); night.append(c); return c; });
  function drawStars() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
    let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const cx = stars.map((c) => { c.width = w * dpr; c.height = h * 0.72 * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); return x; });
    // none behind the words: the photo, name and title in the middle, and the two ends of the nav bar
    const wordy = (x, y) => (Math.abs(x - w / 2) < Math.min(230, w * 0.33) && y > h * 0.2 && y < h * 0.62) || (y < 96 && (x < (w <= 760 ? 215 : 320) || x > w - (w <= 760 ? 60 : 400))) || Math.hypot(x - S.x, y - S.y) < size * 0.75;
    const count = Math.round(Math.min(230, 60 + (w * h) / 8500));
    for (let i = 0; i < count; i++) {
      const x = rnd() * w, y = rnd() ** 1.35 * h * 0.72, bright = rnd() < 0.08;
      if (wordy(x, y)) continue;
      const r = bright ? 1.1 + rnd() * 0.5 : 0.45 + rnd() * 0.6, a = (bright ? 0.95 : 0.35 + rnd() * 0.5) * (1 - (y / (h * 0.78)) ** 2), g = cx[i % 2];
      if (bright) { const halo = g.createRadialGradient(x, y, 0, x, y, r * 5); halo.addColorStop(0, `rgba(200,215,255,${0.4 * a})`); halo.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = halo; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); }
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }

  let drawnFor = '';
  function layout() {
    const w = innerWidth, h = innerHeight;
    size = bodies[0].offsetWidth;
    S = { x: w <= 760 ? w - size / 2 - 24 : w * 0.85, y: Math.max(size / 2 + 18, h * (w <= 760 ? 0.1 : 0.2)) };
    const css = getComputedStyle(root), v = (n) => parseFloat(css.getPropertyValue(n));
    const right = phone.matches ? w - v('--dock-side') - 22 - 35 : w - v('--dock-side') - nav.offsetWidth - 34;
    D = { x: right, y: v('--dock-top') + v('--photo-dock') / 2 };
    if (drawnFor !== `${w}x${h}`) { drawnFor = `${w}x${h}`; drawStars(); }
  }

  const bezier = (a, b, c, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
  // u: 0, below the hills on the left; 1, up in its place; 2, down behind the mountains on the right
  function path(u) {
    const w = innerWidth, h = innerHeight, low = h + size;
    if (u <= 1) return { x: bezier(w * 0.04, w * 0.22, S.x, u), y: bezier(low, -h * 0.22, S.y, u) };
    return { x: bezier(S.x, S.x + w * 0.05, S.x + w * 0.02, u - 1), y: bezier(S.y, S.y + h * 0.16, low, u - 1) };
  }

  function paint() {
    const f = k - Math.floor(k), dark = Math.floor(k) % 2 ? 1 - f : f;   // dark: 0, day; 1, night
    const n = ease(0.12, 0.8, dark);
    night.style.opacity = nightRange.style.opacity = String(n);
    dusk.style.opacity = String(Math.sin(Math.PI * clamp01(dark / 0.9)) ** 1.5 * 0.85 * (1 - ease(0, 0.3, p)));
    stars.forEach((c, i) => { const o = ease(0.48 + i * 0.2, 0.78 + i * 0.2, dark); c.style.opacity = String(o); c.style.display = o ? '' : 'none'; });

    const d = ease(0.1, 1, p);
    bodies.forEach((el, b) => {
      // the nearest time this one is up, and how far from it we are: − rising, + setting
      const off = k - (2 * Math.round((k - b) / 2) + b);
      const u = reduceMotion ? 1 : 1 + (off > 0 ? Math.min(1, off * 1.35) : Math.max(-1, off * 1.3));
      const a = path(u), x = a.x + (D.x - a.x) * d, y = a.y + (D.y + (u - 1) * 16 - a.y) * d;
      const up = Math.max(0, 1 - Math.abs(off) * (reduceMotion ? 1 : 1.35));
      const seen = reduceMotion ? up : (Math.abs(u - 1) >= 1 ? 0 : 1) * (1 - d) + up * d;
      el.style.transform = `translate(${x}px, ${y}px) scale(${1 + (DOCKED / size - 1) * d})`;
      el.style.opacity = String(seen);
      el.style.visibility = seen > 0.001 ? 'visible' : 'hidden';
    });
    const hit = Math.max(44, (size + 16) * (1 - d) + 44 * d);
    button.style.width = button.style.height = `${hit}px`;
    button.style.transform = `translate(${S.x + (D.x - S.x) * d - hit / 2}px, ${S.y + (D.y - S.y) * d - hit / 2}px)`;
  }

  // the words, and everything else that isn't sky
  function words(isNight) {
    root.classList.toggle('night', isNight);
    document.querySelector('meta[name="theme-color"]').content = isNight ? '#0A0F2D' : '#2F8AE4';
  }
  const state = () => { const on = goal % 2 === 1; button.setAttribute('aria-checked', String(on)); button.title = on ? 'Switch to light mode' : 'Switch to dark mode'; return on; };

  // the night mountains are fetched once the page has settled, or at once if dark mode is on
  let fetched = null;
  const fetchNight = () => (fetched ??= Promise.all([...nightRange.children].map((img) => { img.src = img.dataset.src; return img.decode().catch(() => {}); })));
  if (k) fetchNight(); else addEventListener('load', fetchNight);

  button.addEventListener('click', async () => {
    const from = k;
    goal = goal !== k && frame ? (goal > k ? goal - 1 : goal + 1) : goal + 1;   // half-way: turn back
    const isNight = state(), to = goal;
    try { localStorage.setItem('mode', isNight ? 'dark' : 'light'); } catch {}
    cancelAnimationFrame(frame); frame = 0;
    await Promise.race([fetchNight(), new Promise((r) => setTimeout(r, 800))]);
    if (to !== goal) return;   // clicked again meanwhile
    const ms = (reduceMotion ? 500 : p > 0.5 ? 1100 : MS) * Math.max(0.35, Math.abs(to - from)), t0 = performance.now();
    let changed = false;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(function step(now) {
      const t = clamp01((now - t0) / ms);
      k = from + (to - from) * ease(0, 1, t);
      if (!changed && t > (isNight ? 0.38 : 0.45)) { changed = true; words(isNight); }
      if (t < 1) frame = requestAnimationFrame(step); else { frame = 0; k = goal = to % 2; }
      paint();
    });
  });

  words(k === 1); state();
  return { layout, render(to) { p = to; paint(); } };
};

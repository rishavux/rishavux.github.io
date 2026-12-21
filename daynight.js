/* ═══════════════════════════════════════════════════════════
   Dark mode.

   As in the hero, the sun stands on the right and the moon on the
   left, at the same height. Both ride one wheel turning about a
   point low in the middle of the screen: going dark, it turns
   clockwise, so the sun sets behind the mountains on the right as
   the moon rises from behind them on the left; going light, it
   turns back. Meanwhile the horizon glows and the stars come out.

   The switch (#day-night) is a faded glyph at the top of the screen,
   on the side of the missing one: by day the moon's, on the left,
   "Dark mode"; by night the sun's, on the right, "Light mode". On
   the scroll it fades out there and fades back in, small and
   without its words, in the nav bar beside the links (or the menu
   button on phones); the sun and moon fade with the opening
   mountains. The choice is remembered.

   One number, dark (0, day; 1, night), drives everything.
   script.js calls layout() on resize and render(p) on every frame.
═══════════════════════════════════════════════════════════ */
window.dayNight = ({ ease, clamp01, reduceMotion, phone }) => {
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const button = $('#day-night'), label = button.querySelector('.dn-label'), bodies = [$('.sun'), $('.moon')];
  const night = $('.night-sky'), dusk = $('.dusk'), range = $('.range'), nightRange = $('.range-night'), nav = $('#site-nav');
  const MS = 2600;        // a sunset and a moonrise
  const GAP = 20;         // px, between the docked glyph and the links (or the menu button)
  const DOCKED = 24;      // px, the glyph in the nav bar

  // W: the wheel (centre, radii, the sun's angle when up, how far it turns); HOME: [sun, moon] when up; D: the glyph docked
  let dark = root.classList.contains('night') ? 1 : 0, goal = dark, p = 0, W = {}, HOME = [], D = {}, TOP = 24, size = 64, frame = 0;

  // the stars: two canvases over the upper sky, so they come out in turn (and kept small: big ones made the first play stall)
  const stars = [0, 1].map(() => { const c = document.createElement('canvas'); night.append(c); return c; });
  function drawStars() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1), moon = HOME[1];
    let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const cx = stars.map((c) => { c.width = w * dpr; c.height = h * 0.72 * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); return x; });
    // none behind the words: the photo, name and title in the middle, and the two ends of the nav bar; none on the moon or the switch
    const wordy = (x, y) => (Math.abs(x - w / 2) < Math.min(230, w * 0.33) && y > h * 0.2 && y < h * 0.62) || (y < 96 && (x < (w <= 760 ? 215 : 320) || x > w - (w <= 760 ? 110 : 440))) || HOME.some((o) => Math.hypot(x - o.x, y - o.y) < size * 0.9);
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
    const w = innerWidth, h = innerHeight, small = w <= 760;
    size = bodies[0].offsetWidth;
    // up: the same height for both, mirrored about the middle
    const y = Math.max(size / 2 + (small ? 96 : 18), h * (small ? 0.16 : 0.2)), x = small ? size / 2 + 24 : w * 0.15;
    HOME = [{ x: w - x, y }, { x, y }];
    // the wheel: centred in the middle, down among the mountains, so what goes below its centre is behind them;
    // as round as the screen allows (a tall phone stretches it upright)
    const cy = h - range.offsetHeight * 0.42, rx = w * 0.47, a = Math.acos(Math.min(1, (w / 2 - x) / rx)), ry = (cy - y) / Math.sin(a);
    W = { cx: w / 2, cy, rx, ry, a, turn: a + Math.asin(Math.min(1, (size * 1.3) / ry)) };
    const css = getComputedStyle(root), v = (n) => parseFloat(css.getPropertyValue(n));
    const right = phone.matches ? w - v('--dock-side') + 11 - 44 - GAP : w - v('--dock-side') - nav.offsetWidth - GAP;
    D = { x: right - DOCKED / 2, y: v('--dock-top') + v('--photo-dock') / 2 };
    TOP = v('--dock-top');   // the glyph's top at rest
    if (drawnFor !== `${w}x${h}`) { drawnFor = `${w}x${h}`; drawStars(); }
  }

  // where each is on the wheel: the sun up at a, the moon up at π − a; going dark turns it clockwise by `turn`
  function onWheel(b, t) {
    const th = b === 0 ? W.a - t * W.turn : Math.PI - W.a + (1 - t) * W.turn;
    return { x: W.cx + W.rx * Math.cos(th), y: W.cy - W.ry * Math.sin(th), up: Math.sin(th) > -0.02 };
  }

  const s0 = () => { const m = /scale\(([\d.]+)\)/.exec(button.style.transform); return m ? +m[1] : 1; };   // the glyph's size undoes the switch's own scale
  function paint() {
    const n = ease(0.12, 0.8, dark);
    night.style.opacity = nightRange.style.opacity = String(n);
    dusk.style.opacity = String(Math.sin(Math.PI * clamp01(dark / 0.9)) ** 1.5 * 0.85 * (1 - ease(0, 0.3, p)));
    stars.forEach((c, i) => { const o = ease(0.48 + i * 0.2, 0.78 + i * 0.2, dark); c.style.opacity = String(o); c.style.display = o ? '' : 'none'; });

    // the sun and moon fade and sink a little with the opening mountains as the page scrolls
    const gone = ease(0.1, 0.8, p);
    bodies.forEach((el, b) => {
      const at = onWheel(b, reduceMotion ? Math.round(goal) : dark);
      const up = reduceMotion ? (b ? dark : 1 - dark) : at.up ? 1 : 0;
      const seen = up * (1 - gone);
      el.style.transform = `translate(${at.x}px, ${at.y + gone * innerHeight * 0.06}px)`;
      el.style.opacity = String(seen);
      el.style.visibility = seen > 0.001 ? 'visible' : 'hidden';
    });

    // the switch: at the top of the screen, above where the missing one would stand (the moon's side by day, the sun's by night),
    // shown once the wheel has settled. On the scroll it doesn't travel: it fades out there and fades in, small, in the nav bar.
    const toDark = goal === 0, spot = HOME[toDark ? 1 : 0], docked = p > 0.5;
    const half = button.offsetWidth / 2, gh = Math.max(...[...button.querySelectorAll('.dn-glyph')].map((g) => g.getBoundingClientRect().height)) / s0() / 2;
    const x = docked ? D.x : spot.x, y = docked ? D.y : TOP + gh, s = docked ? DOCKED / (gh * 2) : 1;
    button.style.transform = `translate(${x - half}px, ${y - gh}px) scale(${s})`;
    const shown = docked ? ease(0.75, 1, p) : 1 - ease(0, 0.25, p);
    button.style.opacity = String(ease(0.75, 1, 1 - Math.abs(goal - dark)) * shown);
    button.style.visibility = Math.abs(goal - dark) < 0.25 && shown > 0.001 ? 'visible' : 'hidden';
    button.classList.toggle('is-docked', docked);
  }

  // the words, and everything else that isn't sky
  function words(isNight) {
    root.classList.toggle('night', isNight);
    document.querySelector('meta[name="theme-color"]').content = isNight ? '#0A0F2D' : '#2F8AE4';
  }
  const state = () => {
    const toDark = goal === 0;
    button.dataset.to = toDark ? 'dark' : 'light';
    label.textContent = toDark ? 'Dark mode' : 'Light mode';
    button.setAttribute('aria-label', toDark ? 'Switch to dark mode' : 'Switch to light mode');
  };

  // the night mountains are fetched once the page has settled, or at once if dark mode is on
  let fetched = null;
  const fetchNight = () => (fetched ??= Promise.all([...nightRange.children].map((img) => { img.src = img.dataset.src; return img.decode().catch(() => {}); })));
  if (dark) fetchNight(); else addEventListener('load', fetchNight);

  button.addEventListener('click', async () => {
    goal = 1 - goal;
    const isNight = goal === 1, to = goal;
    try { localStorage.setItem('mode', isNight ? 'dark' : 'light'); } catch {}
    cancelAnimationFrame(frame); frame = 0;
    paint();   // the switch goes at once
    await Promise.race([fetchNight(), new Promise((r) => setTimeout(r, 800))]);
    if (to !== goal) return;   // clicked again meanwhile
    state();
    const from = dark, ms = (reduceMotion ? 500 : p > 0.5 ? 1100 : MS) * Math.max(0.35, Math.abs(to - from)), t0 = performance.now();
    let changed = false;
    frame = requestAnimationFrame(function step(now) {
      const t = clamp01((now - t0) / ms);
      dark = from + (to - from) * ease(0, 1, t);
      if (!changed && t > (isNight ? 0.38 : 0.45)) { changed = true; words(isNight); }
      if (t < 1) frame = requestAnimationFrame(step); else { frame = 0; dark = to; }
      paint();
    });
  });

  words(dark === 1); state();
  return { layout, render(to) { p = to; paint(); } };
};

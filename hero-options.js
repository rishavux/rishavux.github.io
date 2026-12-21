/* ═══════════════════════════════════════════════════════════
   The hero after the scroll. Loaded by script.js once the opening
   screen is up (?hero=0 leaves it out). Everything is a function of
   q, 0 → 1, and nothing ever covers the screen:
     • the opening mountains sink a little and fade away
     • the hero's frame fades in where it belongs, only its sky
     • its pieces arrive in pairs, back to front, both sides in step,
       each lifting gently into place; the landmarks last, together
   ?hero=1 adds a thin drift of mist where the mountains were;
   ?hero=2 has none. With ?hero= in the address a picker compares them.
═══════════════════════════════════════════════════════════ */
window.heroOptions = async ({ which, play, ease, jump }) => {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'hero-options.css';
  const loads = [new Promise((r) => { css.onload = r; })];
  document.head.append(css);

  const lockup = document.getElementById('lockup'), range = document.querySelector('.range');
  const make = (tag, cls) => { const el = document.createElement(tag); el.className = cls; el.style.visibility = 'hidden'; lockup.before(el); return el; };   // hidden until everything is ready

  // the hero's frame, with its pieces back to front (tools/render-hero-layers.mjs)
  const boxes = await (await fetch('images/hero/boxes.json')).json();
  const stage = make('div', 'stage');
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', 'Kathmandu at night on the left and the San Francisco Bay by day on the right, under one sky');
  const sky = document.createElement('div'); sky.className = 'stage-sky'; stage.append(sky);
  const L = {};
  for (const n of ['heavens', 'annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'diablo', 'yosemite', 'water', 'fog', 'bay', 'night', 'scene']) {
    const i = L[n] = new Image(); i.alt = ''; i.src = `images/hero/${n}.webp`; i.style.cssText = boxes[n];
    loads.push(i.decode()); stage.append(i);
  }

  // the mist: three long, thin, soft streaks, drawn once
  const mist = [0, 1, 2].map((n) => {
    const c = make('canvas', 'mist'); c.width = 1200; c.height = 200;
    const x = c.getContext('2d'); let s = 23 + n * 57;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 6; i++) rnd();
    for (let i = 0; i < 46; i++) {
      const t = rnd(), px = 170 + t * 860, rx = 90 + rnd() * 150, ry = 9 + rnd() * 24 * Math.sin(t * Math.PI), py = 100 + (rnd() - 0.5) * 70 * Math.sin(t * Math.PI);
      x.save(); x.translate(px, py); x.scale(rx, ry);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,255,255,0.26)'); g.addColorStop(0.5, 'rgba(250,253,255,0.12)'); g.addColorStop(1, 'rgba(250,253,255,0)');
      x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
    }
    return c;
  });
  await Promise.all(loads);

  /* ── The frame, under the header: as wide as the hero (2.25:1 since 2026-12-20, with the top of its sky left off; was 2:1) ── */
  const RATIO = 1080 / 480;
  let F = {}, M = {};   // the frame; the mist
  function layout() {
    const px = (v) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;height:${v}`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; };
    const side = Math.max(16, px('var(--dock-side)')), gap = px('var(--dock-top)'), top = px('var(--nav-rule-top)');
    // edge to edge between the page's side margins, the same as the docked name and the links (2026-12-20, Rishav; tried 80% of it,
    // too narrow), and just under the nav bar; a short window makes it narrower instead, centred
    const room = innerHeight - top - 2 * gap, w = Math.min(innerWidth - 2 * side, RATIO * room), h = w / RATIO;
    F = { w, h };
    stage.style.left = `${(innerWidth - w) / 2}px`; stage.style.top = `${top + gap}px`; stage.style.width = `${w}px`; stage.style.height = `${h}px`;
    M = { w: Math.max(innerWidth * 1.1, 760), range: range.offsetHeight };
    mist.forEach((el) => { el.style.width = `${M.w}px`; el.style.height = `${M.w / 6}px`; });
  }

  const put = (el, transform, opacity = 1) => { el.style.transform = transform; el.style.opacity = String(opacity); el.style.visibility = opacity > 0.001 ? 'visible' : 'hidden'; };
  // both sides in step: the great mountains, then the ranges before them, then every landmark at once
  // (the water and the fog come early, so nothing stands on air)
  const PAIRS = [['annapurna', 'shasta', 'water'], ['hills1', 'yosemite', 'fog'], ['hills2', 'diablo'], ['hills3'], ['night', 'bay']];

  let way = which;
  function render(q) {
    const go = ease(0.02, 0.4, q);
    put(range, `translateY(${go * 9}%)`, 1 - ease(0.06, 0.4, q));
    put(stage, `translateY(${(1 - ease(0.32, 0.6, q)) * 14}px)`, ease(0.32, 0.45, q));   // a short fade: half-way through, night over blue looks murky
    put(L.heavens, 'none', ease(0.4, 0.62, q));
    PAIRS.forEach((pair, i) => pair.forEach((n) => {
      const a = 0.38 + i * 0.085, t = ease(a, a + 0.26, q);
      put(L[n], n === 'water' ? 'none' : `translateY(${(1 - t) * (i === 4 ? 0.05 : 0.035) * F.h / L[n].offsetHeight * 100}%)`, ease(a, a + 0.2, q));
    }));
    put(L.scene, 'none', ease(0.88, 1, q));   // the finished picture: lamps, reflections, the haze in the middle
    mist.forEach((el, n) => {
      const seen = way === 1 ? ease(0.03 + n * 0.02, 0.2 + n * 0.02, q) * (1 - ease(0.2 + n * 0.02, 0.38 + n * 0.02, q)) : 0;
      const dir = n % 2 ? -1 : 1, x = (innerWidth - M.w) / 2 + dir * innerWidth * (0.1 - q * 0.26);
      put(el, `translate(${x}px, ${innerHeight - M.range * (0.34 + n * 0.2 + q * 0.3) - M.w / 12}px)`, seen * (document.documentElement.classList.contains('night') ? 0.22 : 0.6))   // gone before the frame is in, so it never lies over the hero;
    });
  }

  /* ── The picker ── */
  const picker = document.createElement('div'); picker.className = 'picker'; picker.setAttribute('role', 'group'); picker.setAttribute('aria-label', 'Compare');
  const CHOICES = [[1, 'Light mist'], [2, 'No clouds']];
  const mark = () => [...picker.children].forEach((b, i) => b.setAttribute('aria-pressed', String(CHOICES[i][0] === way)));
  CHOICES.forEach(([n, name]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; picker.append(b);
    b.onclick = () => {
      way = n; mark();
      const u = new URL(location); u.searchParams.set('hero', n); history.replaceState(null, '', u);
      jump(); setTimeout(() => play(true), 450);
    };
  });
  if (new URLSearchParams(location.search).has('hero')) { document.body.append(picker); mark(); }
  return { layout, render };
};

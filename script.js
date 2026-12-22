/* ═══════════════════════════════════════════════════════════
   The opening screen's one animation, driven by scroll.

   One number, p (0 → 1), says how far the move has got. It comes
   from how far the page has scrolled through .track. From p:
     • size   (0 → 1):    photo, name and title shrink the whole way.
     • turn   (0 → 0.6):  the photo and name are two ends of one arm;
                          it turns so the photo swings from above the
                          name to its left.
     • travel (0.3 → 1):  the pair glides into the top-left corner.
   The turn and the glide overlap, so the move never stalls between
   them; on phones and tablets both run the whole way (see SETTINGS). The title rides under the name.

   You don't scroll by hand: the arrow, a scroll or swipe, or the
   arrow keys play the scroll for you (down 1.9 s, back 1.4 s), so
   the move always takes the same time. The scroll plays at an even
   speed; the easing comes only from the turn and the glide, once.
═══════════════════════════════════════════════════════════ */

/* ── Settings (each can be overridden from the URL, e.g. ?down=4000) */
const SETTINGS = {
  down: 1900,        // ms, rest → corner
  back: 1400,        // ms, corner → rest
  turnEnd: 0.6,      // when the arm has finished turning
  travelFrom: 0.3,   // when the glide to the corner starts (overlaps the turn)
  // Phones and tablets (1024px and under): the glide is shorter, so a
  // partial overlap lets the photo's downward swing cancel its upward
  // glide and the move dips mid-way. Turning and gliding the whole way
  // keeps it one smooth curve.
  turnEndCompact: 1,
  travelFromCompact: 0,
  dockAt: 0.94,      // how far down the track the move is complete
  navFrom: 0.7,      // when the nav bar starts to slide in
  centre: 1,         // 1: at rest, photo to arrow sits in the middle of the screen; 0: near the top
  hero: 1,           // the hero after the scroll (hero-options.js); 0, only the sky
  form: 3800,        // ms, rest → the whole hero in place (the dock move still takes `down` of it)
  unform: 2500,      // ms, and back
  raise: 0.08,       // then the whole group sits this much higher (share of the screen's height)
};
new URLSearchParams(location.search).forEach((v, k) => {
  if (k in SETTINGS) SETTINGS[k] = Number(v);
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('track');
  const lockup = document.getElementById('lockup');
  const photo = lockup.querySelector('.lockup-photo');
  const name = lockup.querySelector('.lockup-name');
  const title = lockup.querySelector('.lockup-title');
  const button = document.getElementById('scroll-btn');
  const nav = document.getElementById('site-nav');
  const menuBtn = document.getElementById('menu-btn'), sideBtn = document.getElementById('side-btn');
  const scene = document.getElementById('scene'), next = document.getElementById('next');
  const compact = matchMedia('(max-width: 1024px)');  // phones and tablets: the whole-way move
  const phone = matchMedia('(max-width: 760px)');     // phones only: the menu button

  // The menu (phones only): the button opens and closes the
  // links; a link, Escape or a tap elsewhere closes them.
  const inert = (el, v) => { if (el.inert !== v) el.inert = v; };
  function setMenu(open) {
    // (only what changes is written: render() calls this on every frame of the arrival)
    document.body.classList.toggle('menu-open', open);
    if (menuBtn.getAttribute('aria-expanded') !== String(open)) { menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); }
    inert(nav, phone.matches ? !open : !document.body.classList.contains('is-docked'));
  }
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && phone.matches) setMenu(false); });
  addEventListener('click', (e) => { if (!e.target.closest('#site-nav, #menu-btn')) setMenu(false); });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Measure the rest layout and the docked spot ── */
  let m = {};
  const sky = window.heroSky({ ease });   // the background: the hero's sky (hero-sky.js)
  let hero = null;   // set once hero-options.js has loaded its pictures
  function measure() {
    [photo, name, title].forEach((el) => { el.style.transform = 'none'; });
    sky.layout();
    const S = sky.place();
    scene.style.width = `${S.w}px`; scene.style.height = `${S.h}px`;
    next.style.marginTop = `${S.h - innerHeight}px`;   // the next section starts right under the hero's area
    sideBtn.setAttribute('aria-pressed', String(sky.side() === 1));
    sideBtn.setAttribute('aria-label', sky.side() ? 'Show Kathmandu by night' : 'Show the Bay by day');
    const css = getComputedStyle(document.documentElement);
    const px = (v) => parseFloat(css.getPropertyValue(v));

    // At rest, the photo, name, title and arrow together sit in the
    // middle of the screen: as much space above the photo as below
    // the arrow. Then the whole group is raised a little.
    lockup.style.top = '';
    if (SETTINGS.centre) {
      const gapPN = name.getBoundingClientRect().top - photo.getBoundingClientRect().bottom;
      const groupH = lockup.offsetHeight + gapPN + button.offsetHeight;
      const room = sky.place().h;   // (the hero's area, which on a tall screen is shorter than the screen)
      const centred = Math.max(16, (room - groupH) / 2);
      const top = Math.max(16, centred - SETTINGS.raise * room);
      lockup.style.top = `${top}px`;
    }
    const P = photo.getBoundingClientRect();
    const N = name.getBoundingClientRect();
    const T = title.getBoundingClientRect();

    const photoScale = px('--photo-dock') / P.width;
    const nameScale = px('--name-dock') / parseFloat(getComputedStyle(name).fontSize);
    const titleScale = px('--title-dock') / parseFloat(getComputedStyle(title).fontSize);

    // Rest: centres of photo and name, and the arm between them.
    const restP = { x: P.left + P.width / 2, y: P.top + P.height / 2 };
    const restN = { x: N.left + N.width / 2, y: N.top + N.height / 2 };

    // Docked: photo in the corner, name beside it, the name and title
    // together centred on the photo.
    const dockPhoto = px('--photo-dock');
    const gap = px('--dock-gap');
    const blockH = N.height * nameScale + T.height * titleScale;
    const dockP = { x: px('--dock-side') + dockPhoto / 2, y: px('--dock-top') + dockPhoto / 2 };
    const dockN = {
      x: dockP.x + dockPhoto / 2 + gap + (N.width * nameScale) / 2,
      y: dockP.y - blockH / 2 + (N.height * nameScale) / 2,
    };

    const angle = (a, b) => Math.atan2(a.y - b.y, a.x - b.x);
    const restAngle = angle(restP, restN);
    let turn = angle(dockP, dockN) - restAngle;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;

    m = {
      P, N, T, photoScale, nameScale, titleScale, gap, restAngle, turn,
      restHub: { x: (restP.x + restN.x) / 2, y: (restP.y + restN.y) / 2 },
      dockHub: { x: (dockP.x + dockN.x) / 2, y: (dockP.y + dockN.y) / 2 },
      restGap: N.top - P.bottom,
    };

    // The arrow sits under the title at rest.
    button.style.transform = `translate(${restN.x - 32}px, ${T.bottom + (N.top - P.bottom)}px)`;   // the same gap as photo to name

    hero?.layout();
    render(progress());
  }

  /* ── How far the scroll has got (0 → 1) ── */
  const END = () => track.offsetHeight - innerHeight;   // where the hero is all in; past it the page scrolls by hand into the next section
  function progress() {
    return clamp01(scrollY / END() / SETTINGS.dockAt);
  }

  /* ── Place everything for a given p ── */
  function render(q) {
    // (--pan is passed down to everything in the scene, so it is written only when it changes)
    const pan = `${sky.pan()}px`, sceneAt = `translate3d(${-sky.pan()}px, ${-Math.max(0, scrollY - END())}px, 0)`;
    if (scene.style.getPropertyValue('--pan') !== pan) scene.style.setProperty('--pan', pan);
    if (scene.style.transform !== sceneAt) scene.style.transform = sceneAt;
    sky.render(q);
    hero?.render(q);
    const p = hero ? clamp01(q * SETTINGS.form / SETTINGS.down) : q;
    const size = ease(0, 1, p);
    const small = compact.matches;
    const turn = ease(0, small ? SETTINGS.turnEndCompact : SETTINGS.turnEnd, p);
    const travel = ease(small ? SETTINGS.travelFromCompact : SETTINGS.travelFrom, 1, p);
    const lerp = (a, b, t) => a + (b - a) * t;

    const ps = lerp(1, m.photoScale, size);
    const ns = lerp(1, m.nameScale, size);
    const ts = lerp(1, m.titleScale, size);
    const r = (m.P.width * ps) / 2;
    const nw = (m.N.width * ns) / 2;
    const nh = (m.N.height * ns) / 2;

    // The arm: hub moves, the angle turns, and its length always keeps
    // a real gap between the photo's circle and the name's box.
    const a = m.restAngle + m.turn * turn;
    const reach = nw * Math.abs(Math.cos(a)) + nh * Math.abs(Math.sin(a));
    const half = (r + reach + lerp(m.restGap, m.gap, size)) / 2;
    const hx = lerp(m.restHub.x, m.dockHub.x, travel);
    const hy = lerp(m.restHub.y, m.dockHub.y, travel);
    const px = hx + Math.cos(a) * half, py = hy + Math.sin(a) * half;
    const nx = hx - Math.cos(a) * half, ny = hy - Math.sin(a) * half;

    move(photo, m.P, px - r, py - r, ps);
    move(name, m.N, nx - nw, ny - nh, ns);
    // Title: under the name; centred at rest, left-aligned docked.
    const tw = m.T.width * ts;
    const tx = lerp(nx - tw / 2, nx - nw, travel);
    move(title, m.T, tx, ny + nh, ts);

    // The nav bar (or, on phones and tablets, the menu button) slides
    // in from the right as the lockup lands, and can only be reached
    // once docked.
    const arrive = ease(SETTINGS.navFrom, 1, p);
    const slide = `translate(calc(var(--nav-slide) * ${1 - arrive}), -50%)`;
    const [shown, other] = phone.matches ? [menuBtn, nav] : [nav, menuBtn];
    shown.style.transform = sideBtn.style.transform = slide;
    shown.style.opacity = sideBtn.style.opacity = String(arrive);
    other.style.transform = other.style.opacity = '';
    inert(menuBtn, p < 1); inert(sideBtn, p < 1);
    document.body.classList.toggle('is-docked', p >= 1);
    if (p < 1 || !phone.matches) setMenu(false); else inert(nav, !document.body.classList.contains('menu-open'));

    button.style.opacity = String(1 - ease(0, 0.04, p));
    button.style.pointerEvents = p > 0 ? 'none' : 'auto';
  }
  // Moves an element whose rest box is `rest` so its top-left lands at (x, y).
  function move(el, rest, x, y, s) {
    el.style.transform = `translate(${x - rest.left}px, ${y - rest.top}px) scale(${s})`;
  }

  /* ── Play the scroll ── */
  let playing = false, loading = Boolean(SETTINGS.hero), queued = false;
  let docked = false;   // the hero is all in, and scrolling on is by hand
  function play(toEnd) {
    const end = toEnd ? END() : 0;
    if (!toEnd && !playing) docked = false;
    if (playing || Math.abs(scrollY - end) < 2) return;
    if (loading && toEnd) { if (!queued) { queued = true; setTimeout(() => { if (loading) { loading = false; play(true); } }, 2500); } return; }   // the hero's pictures are still on their way: wait a moment, then go without
    if (reduceMotion) { scrollTo(0, end); return; }
    playing = true;
    const start = scrollY;
    const ms = hero ? (toEnd ? SETTINGS.form : SETTINGS.unform) : toEnd ? SETTINGS.down : SETTINGS.back;
    document.body.classList.add('is-moving');
    const t0 = performance.now();
    requestAnimationFrame(function step(now) {
      const t = clamp01((now - t0) / ms);
      scrollTo(0, start + (end - start) * t);
      render(progress());   // same frame as the scroll, not one behind
      if (t < 1) requestAnimationFrame(step);
      else { playing = false; docked = toEnd; document.body.classList.remove('is-moving'); }
    });
  }

  button.addEventListener('click', () => play(true));
  lockup.addEventListener('click', (e) => {
    e.preventDefault();
    if (document.body.classList.contains('is-docked')) play(false);
  });

  // Night or day (phones): the hero's area slides to its other half
  sideBtn.addEventListener('click', () => {
    sky.side(1 - sky.side());
    if (!reduceMotion) { scene.classList.add('panning'); setTimeout(() => scene.classList.remove('panning'), 1150); }
    measure();
  });

  // Hand scrolling is held, and its direction plays the move instead; once the hero is in, scrolling down (and back up, as far
  // as the hero) is by hand, into the next section.
  const byHand = (down) => docked && !playing && (down || scrollY > END() + 2);
  addEventListener('wheel', (e) => {
    if (byHand(e.deltaY > 0)) {
      // up, in the next section: done here, so it stops exactly at the hero (a smooth scroll would run on into it)
      if (e.deltaY < 0) { e.preventDefault(); scrollTo({ top: Math.max(END(), scrollY + e.deltaY * (e.deltaMode === 1 ? 40 : 1)), behavior: 'instant' }); }
      return;
    }
    e.preventDefault();
    if (Math.abs(e.deltaY) >= 4) play(e.deltaY > 0);
  }, { passive: false });
  let touchY = null;
  addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!e.target.closest('a, button') && !(docked && !playing)) e.preventDefault();
    if (touchY === null) return;
    const dy = touchY - e.touches[0].clientY;
    if (byHand(dy > 0)) return;
    if (Math.abs(dy) > 30) { play(dy > 0); touchY = null; }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && e.target.tagName !== 'BUTTON') { if (byHand(true)) return; e.preventDefault(); play(true); }
    if (e.key === 'Escape') { setMenu(false); return; }
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) { if (e.key !== 'Home' && byHand(false)) return; e.preventDefault(); play(false); }
  });

  addEventListener('scroll', () => {
    if (playing) return;   // play() has already drawn this frame, for this very scroll position (drawing it twice cost time)
    if (docked && scrollY < END() - 1) scrollTo(0, END());   // scrolling back up by hand stops at the hero; the next stroke plays it back
    render(progress());
  }, { passive: true });
  addEventListener('resize', measure);
  document.fonts.ready.then(measure);
  if (SETTINGS.hero) {
    const js = document.createElement('script');
    js.src = 'hero-options.js';
    const without = () => { loading = false; if (queued) play(true); };   // a picture or the script failed: the page works without the hero
    js.onerror = without;
    js.onload = async () => {
      const ready = await window.heroOptions({ ease, sky }).catch(() => null);
      if (!loading) return;   // too late: the move has played without it
      if (!ready) { without(); return; }
      hero = ready; loading = false; measure(); document.body.classList.add('hero-ready');
      if (queued) play(true);
    };
    document.head.append(js);
  }
  measure();
});

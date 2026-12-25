/* ═══════════════════════════════════════════════════════════
   The opening screen's one animation, driven by scroll.

   One number, p (0 → 1), says how far the move has got. It comes
   from how far the page has scrolled through .track. From p:
     • size   (0 → 1):    photo, name and title shrink the whole way.
     • turn   (0 → 1):    the photo and name are two ends of one arm;
                          it turns so the photo swings from above the
                          name to its left.
     • travel (0 → 1):    the pair glides into the top-left corner.
   All three run the whole way together, so it is one smooth move,
   quickest half way. The title rides under the name.

   You don't scroll by hand: the arrow, a scroll or swipe, or the
   arrow keys play the scroll for you (down 1.9 s, back 1.4 s), so
   the move always takes the same time. The scroll plays at an even
   speed; the easing comes only from the turn and the glide, once.

   While it plays, the photo, name, title and buttons are not moved
   by this script frame by frame: their whole way is handed to the
   browser before it starts (fly()), which moves them on its own, so
   nothing the landscape needs can hold them up.
═══════════════════════════════════════════════════════════ */

/* ── Settings (each can be overridden from the URL, e.g. ?down=4000) */
const SETTINGS = {
  down: 1900,        // ms, rest → corner
  back: 1400,        // ms, corner → rest
  // Turning and gliding the whole way keeps it one smooth curve. (On wide
  // screens the turn used to end at 0.6 and the glide to start at 0.3: the
  // photo rose, sank and rose again, sped up twice, and landed abruptly.)
  turnEnd: 1,        // when the arm has finished turning
  travelFrom: 0,     // when the glide to the corner starts
  dockAt: 0.94,      // how far down the track the move is complete
  navFrom: 0.7,      // when the nav bar starts to slide in
  centre: 1,         // 1: at rest, photo to arrow sits in the middle of the screen; 0: near the top
  hero: 1,           // the hero after the scroll (hero-options.js); 0, only the sky
  form: 3800,        // ms, rest → the whole hero in place (the dock move still takes `down` of it)
  unform: 2500,      // ms, and back
  turn: 4200,        // ms, night → day or back, on phones: the moon sets, it goes dark, the sun rises
  hue: 1800,         // ms, the same on the opening screen, where only the sky's colour changes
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
  const menuBtn = document.getElementById('menu-btn'), sideBtn = document.getElementById('side-btn'), glass = document.getElementById('nav-glass');
  const scene = document.getElementById('scene'), next = document.getElementById('next');
  const phone = matchMedia('(max-width: 640px)');     // phones only: the menu button, the switch, one side at a time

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
  nav.addEventListener('click', (e) => {
    const link = e.target.closest('a'); if (!link) return;
    if (phone.matches) setMenu(false);
    if (link.hash === '#top') { e.preventDefault(); play(false); }   // (Home: back to the opening screen, the way the lockup goes)
  });
  addEventListener('click', (e) => { if (!e.target.closest('#site-nav, #menu-btn')) setMenu(false); });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Measure the rest layout and the docked spot ── */
  let m = {}, navH = 0, sideH = 0, slideBy = 0;
  const sky = window.heroSky({ ease });   // the background: the hero's sky (hero-sky.js)
  let hero = null;   // set once hero-options.js has loaded its pictures
  const labelSide = () => {
    sideBtn.setAttribute('aria-pressed', String(sky.side() === 1));
    sideBtn.setAttribute('aria-label', sky.side() ? 'Show Kathmandu by night' : 'Show the Bay by day');
  };
  function measure() {
    const air = flight && { way: flight.way, at: flight.at() };   // (a new size while it moves: on from the same moment, along the new way)
    ground();
    [photo, name, title].forEach((el) => { el.style.transform = 'none'; });
    sky.layout();
    const S = sky.place(), room = Math.min(innerHeight, S.h + sky.drop());   // (room: how much of the screen is sky at rest: all of it, but on a tall tablet)
    // (`.below`, under the hero's foot: the hero's reflection, fading into the next section's colour. It starts lower with the hero, by drop())
    scene.style.width = `${S.view}px`; scene.style.height = `${Math.max(S.h + Math.max(S.height * 0.8, sky.drop() + S.height * 0.3), S.phone ? innerHeight : 0)}px`;
    scene.querySelector('.below').style.top = `${S.h - S.lap}px`;
    scene.style.setProperty('--area', `${room}px`);   // (what is laid over the whole sky is this tall)
    next.style.marginTop = `${S.h - innerHeight}px`;   // the next section starts right under the hero's area
    labelSide();
    const css = getComputedStyle(document.documentElement);
    const px = (v) => parseFloat(css.getPropertyValue(v));

    // At rest, the photo, name, title and arrow together sit in the
    // middle of the screen: as much space above the photo as below
    // the arrow. Then the whole group is raised a little.
    lockup.style.top = '';
    if (SETTINGS.centre) {
      const gapPN = name.getBoundingClientRect().top - photo.getBoundingClientRect().bottom;
      const groupH = lockup.offsetHeight + gapPN + button.offsetHeight;
      const centred = Math.max(16, (room - groupH) / 2);
      const top = Math.max(16, Math.min(centred, 40), centred - SETTINGS.raise * room);   // (raised, but not to within 40px of the edge where there is room: Rishav)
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
      restGap: N.top - P.bottom, room: 0,
    };
    // The photo swings up round the name while both rise, so in some window shapes it went past its docked height, nearly to the
    // screen's edge (Rishav). How much lower the pair has to go on the way for it never to be nearer the edge than where it lands:
    const least = Math.min(P.top, dockP.y - dockPhoto / 2);
    const highest = () => { let t = 1e9; for (let i = 0; i <= 40; i++) { const c = path(i / 40); t = Math.min(t, c.py - c.r); } return t; };
    while (highest() < least - 0.5 && m.room < 160) m.room += 2;

    // The arrow sits under the title at rest.
    button.style.transform = `translate(${restN.x - 32}px, ${T.bottom + (N.top - P.bottom)}px)`;   // the same gap as photo to name

    navH = (phone.matches ? menuBtn : nav).offsetHeight; sideH = sideBtn.offsetHeight; slideBy = px('--nav-slide');
    hero?.layout();
    if (air) fly(air.way, air.at);
    render(progress());
  }

  /* ── How far the scroll has got (0 → 1) ── */
  const END = () => track.offsetHeight - innerHeight;   // where the hero is all in; past it the page scrolls by hand into the next section
  function progress() {
    return clamp01(scrollY / END() / SETTINGS.dockAt);
  }

  // Where the photo and the name are at a given p: their centres, sizes and the arm between them
  const lerp = (a, b, t) => a + (b - a) * t;
  function path(p) {
    const size = ease(0, 1, p);
    const turn = ease(0, SETTINGS.turnEnd, p);
    const travel = ease(SETTINGS.travelFrom, 1, p);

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
    const hy = lerp(m.restHub.y, m.dockHub.y, travel) + m.room * Math.sin(Math.PI * p) ** 2;   // (lower on the way, where the photo needs it: measure())
    const px = hx + Math.cos(a) * half, py = hy + Math.sin(a) * half;
    const nx = hx - Math.cos(a) * half, ny = hy - Math.sin(a) * half;
    return { size, travel, ps, ns, ts, r, nw, nh, px, py, nx, ny };
  }

  // The nav bar's glass: nothing while the bar stands in the open sky it docked on; as the page moves on and the moon or the sun comes up to it, the bar takes
  // that sky's colours along, a little see-through, what passes under it diffused (Rishav, 2026-12-24). On a phone it is there behind the open menu too.
  let glassy = '', inked = '';
  function tint() {
    const at = hero ? hero.orb() : { top: sky.place().nav + 60, size: 40 }, room = at.top - sky.place().nav, past = scrollY - END();   // (room: how far under the bar the moon or the sun hangs; past: how far they have come up)
    const from = Math.max(0, room - 1.15 * at.size), much = ease(from, Math.max(from + 0.6 * at.size, room - 0.15 * at.size), past).toFixed(3);   // (it comes with their glow, never before the page moves, and is whole as they touch the bar: any later, and the sun's glow washed the links out)
    if (much !== glassy) { glassy = much; glass.style.setProperty('--much', much); glass.classList.toggle('on', much > 0); }
    const { paint, solid } = sky.glass();
    if (paint !== inked) { inked = paint; glass.style.background = paint; nav.style.backgroundColor = solid || ''; }   // (the phone's menu, let down from the bar, in the bar's colour)
  }

  /* ── Place everything for a given p ── */
  function render(q) {
    const sceneAt = `translate3d(0, ${-Math.max(0, scrollY - END())}px, 0)`;
    if (scene.style.transform !== sceneAt) scene.style.transform = sceneAt;
    sky.render(q);
    hero?.render(q);
    tint();
    const p = dockOf(q);
    if (!flight) for (const [el, transform, opacity] of places(p)) {   // (in flight, the browser has them)
      if (el.style.transform !== transform) el.style.transform = transform;
      if (opacity !== undefined && el.style.opacity !== String(opacity)) el.style.opacity = String(opacity);
    }
    // The nav bar (or, on phones, the menu button) can only be reached once docked.
    const other = phone.matches ? nav : menuBtn;
    if (other.style.transform) other.style.transform = other.style.opacity = '';
    inert(menuBtn, p < 1);
    document.body.classList.toggle('is-docked', p >= 1);
    if (p < 1 || !phone.matches) setMenu(false); else inert(nav, !document.body.classList.contains('menu-open'));
    button.style.pointerEvents = p > 0 ? 'none' : 'auto';
  }
  // How far the dock move has got, of the whole arrival's q (it takes the first `down` ms of it)
  const dockOf = (q) => (hero ? clamp01(q * SETTINGS.form / SETTINGS.down) : q);
  // Where each piece of the dock move is at p: [element, transform, opacity]
  function places(p) {
    const { travel, ps, ns, ts, r, nw, nh, px, py, nx, ny } = path(p);
    // (from its box at rest to a top-left corner at x, y)
    const to = (rest, x, y, s) => `translate(${(x - rest.left).toFixed(3)}px, ${(y - rest.top).toFixed(3)}px) scale(${s.toFixed(5)})`;
    // Title: under the name; centred at rest, left-aligned docked.
    const tx = lerp(nx - m.T.width * ts / 2, nx - nw, travel);
    // The nav bar (or menu button) slides in from the right as the lockup lands.
    const arrive = ease(SETTINGS.navFrom, 1, p);
    return [
      [photo, to(m.P, px - r, py - r, ps)],
      [name, to(m.N, nx - nw, ny - nh, ns)],
      [title, to(m.T, tx, ny + nh, ts)],
      [phone.matches ? menuBtn : nav, `translate(${(slideBy * (1 - arrive)).toFixed(3)}px, ${-navH / 2}px)`, Math.max(READY, arrive)],
      [sideBtn, `translate(${(37 * (1 - arrive)).toFixed(3)}px, ${-sideH / 2}px)`],   // (at the margin until the menu button comes)
      [button, button.style.transform, 1 - ease(0, 0.04, p)],
    ];
  }

  /* ── The dock move, handed to the browser ──
     Before a play starts, the whole way is worked out as keyframes, which the browser plays by itself (the graphics card moves the
     pieces; this script is not needed). Moved from here frame by frame, they stood still whenever the landscape held a frame up,
     and that is what showed as lag as they docked (Rishav, 2026-12-25). The landscape follows the same clock (play()). */
  const READY = sky.READY;   // (all but invisible: painted before it is needed)
  const STEPS = 110;
  let flight = null;
  function fly(way, at = 0) {
    if (!photo.animate) return;
    const { start, end, ms } = way, p = (t) => dockOf(clamp01((start + (end - start) * t) / END() / SETTINGS.dockAt));
    // the part of the time in which the pieces move: the first (down) or the last (back) of it
    const full = SETTINGS.dockAt * (hero ? SETTINGS.down / SETTINGS.form : 1) * END(), cut = clamp01((full - start) / (end - start));
    const [a, b] = end > start ? [0, cut] : [cut, 1], times = [];
    if (a > 0) times.push(0);
    for (let i = 0; i <= STEPS; i++) times.push(a + (b - a) * i / STEPS);
    if (b < 1) times.push(1);
    const at0 = places(p(0)), frames = at0.map(() => []);
    for (const offset of times) places(p(offset)).forEach(([, transform, opacity], i) => frames[i].push(opacity === undefined ? { offset, transform } : { offset, transform, opacity }));
    const anims = at0.map(([el], i) => el.animate(frames[i], { duration: ms, fill: 'both' }));
    if (at) anims.forEach((x) => { x.currentTime = at; });
    flight = { way, anims, at: () => anims[0].currentTime ?? 0 };
  }
  // …and back to this script (whoever calls it draws the frame next)
  function ground() { const was = flight; flight = null; was?.anims.forEach((x) => x.cancel()); }

  /* ── Play the scroll ── */
  let playing = false, loading = Boolean(SETTINGS.hero), queued = false, late = false;
  let docked = false;   // the hero is all in, and scrolling on is by hand
  function play(toEnd) {
    const end = toEnd ? END() : 0;
    if (!toEnd && !playing) docked = false;
    if (playing || Math.abs(scrollY - end) < 2) return;
    if (loading && toEnd) { if (!queued) { queued = true; setTimeout(() => { if (loading) { loading = false; play(true); } }, 2500); } return; }   // the hero's pictures are still on their way: wait a moment, then go without
    if (toEnd && hero && phone.matches && !hero.has(sky.side()) && !late) {   // the side just switched to is still on its way: the same
      if (!queued) { queued = true; const t0 = performance.now(); (function look() { if (hero.has(sky.side()) || performance.now() - t0 > 2500) { late = true; queued = false; play(true); late = false; } else setTimeout(look, 60); })(); }
      return;
    }
    if (reduceMotion) { scrollTo(0, end); return; }
    playing = true;
    const start = scrollY;
    const ms = hero ? (toEnd ? SETTINGS.form : SETTINGS.unform) : toEnd ? SETTINGS.down : SETTINGS.back;
    document.body.classList.add('is-moving');
    fly({ start, end, ms });
    const t0 = performance.now();
    requestAnimationFrame(function step(now) {
      const t = clamp01((flight ? flight.at() : now - t0) / ms);   // (the browser's own clock for the move, so the landscape keeps in step with it)
      scrollTo(0, start + (end - start) * t);
      if (t === 1) ground();
      render(progress());   // same frame as the scroll, not one behind
      if (t < 1) requestAnimationFrame(step);
      else { playing = false; docked = toEnd; if (toEnd && Math.abs(scrollY - END()) > 1) scrollTo(0, END());   // (the size changed on the way)
        document.body.classList.remove('is-moving'); }
    });
  }

  button.addEventListener('click', () => play(true));
  lockup.addEventListener('click', (e) => {
    e.preventDefault();
    if (document.body.classList.contains('is-docked')) play(false);
  });

  // Night or day (phones): the moon sets, all goes dark, the sun rises over the Bay; and the same way back (hero-sky.js, light()).
  // On the opening screen there is only sky, so only its colour changes, through the dawn's.
  // Tapped again half way, it turns back from where it is. While the hero arrives or leaves, the switch does nothing.
  let turning = false, plain = false;
  function turnTo() {
    if (turning) return;
    plain = scrollY < 2; sky.plain(plain);
    if (reduceMotion || (!hero && !plain)) { sky.turn(sky.side()); render(progress()); return; }
    turning = true;
    let last = performance.now();
    requestAnimationFrame(function step(now) {
      const dt = Math.min(50, now - last); last = now;
      const from = sky.turn(), to = sky.side(), next = from + Math.sign(to - from) * dt / (plain ? SETTINGS.hue : SETTINGS.turn);
      const far = to > from ? Math.min(to, next) : Math.max(to, next);
      // (in the dark, it waits for the other side's pictures, should they still be on their way)
      if (plain || (from < sky.SWAP) === (far < sky.SWAP) || hero.has(to)) sky.turn(far);
      if (!playing) render(progress());   // (while it plays, play() draws every frame)
      if (sky.turn() !== sky.side()) requestAnimationFrame(step); else turning = false;
    });
  }
  sideBtn.addEventListener('click', () => { if (playing) return; sky.side(1 - sky.side()); labelSide(); turnTo(); });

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
  // A new size (a tablet turned round): the scroll distance changes with it, so stay where the page was: at the hero, or as far into the next section.
  let wasEnd = END(), wasWide = innerWidth;
  addEventListener('resize', () => {
    const past = scrollY - wasEnd, turned = innerWidth !== wasWide;
    measure();
    wasEnd = END(); wasWide = innerWidth;
    if (docked && !playing && (past <= 2 || turned)) { scrollTo(0, wasEnd + (past > 2 ? past : 0)); render(progress()); }
  });
  document.fonts.ready.then(measure);
  if (SETTINGS.hero) {
    const js = document.createElement('script');
    js.src = 'hero-options.js';
    const without = () => { loading = false; if (queued) play(true); };   // a picture or the script failed: the page works without the hero
    js.onerror = without;
    js.onload = async () => {
      const ready = await window.heroOptions({ ease, sky }).catch(() => null);
      if (!ready) { without(); return; }
      if (!loading) {   // late (a slow connection): the move has played without it, so once that is over it simply fades in
        (function look() {
          if (playing) { setTimeout(look, 100); return; }
          hero = ready; measure(); document.body.classList.add('hero-ready');
          for (const el of scene.querySelectorAll(':scope > :not(.sky, .phone-sky, .nav-shade, .rest-shade, .below)')) el.animate([{ opacity: 0 }, {}], { duration: 1400, easing: 'ease-out' });
        })();
        return;
      }
      hero = ready; loading = false; measure(); document.body.classList.add('hero-ready');
      if (queued) { queued = false; play(true); } else hero.prepare();
    };
    document.head.append(js);
  }
  measure();
});

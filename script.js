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
  plane: 1,          // the plane as the arrow (plane.js); 0, the round arrow, and the plane gliding in over the hero
  hero: 1,           // the hero after the scroll (hero-options.js); 0, only the sky
  form: 3800,        // ms, rest → the whole hero in place (the dock move still takes `down` of it)
  early: 2000,       // ms: from when the page can be scrolled on, the hero still forming (never before the name has docked); 3800, only once it is whole
  unform: 2500,      // ms, and back
  turn: 4200,        // ms, night → day or back, on phones: the moon sets, it goes dark, the sun rises
  turnRest: 1800,    // ms, the same on the opening screen, where only the sky turns (Rishav, 2026-12-29: "should be quicker. once scrolled, the time is fine"; it was 4200 there too)
  give: 36,          // px: how far the page gives, at most, when it is scrolled while the hero is still arriving, before it springs back (0: not at all)
  snap: 9,           // section by section, once docked: how quickly the page goes on to the next (higher: quicker); 0, it scrolls freely
  hold: 150,         // px: how far one has to scroll before a section lets go (a finger, 0.7 of it)
  lift: 72,          // px: how far it gives meanwhile, at most
  stays: 1,          // how much of the hero's reflection stays at the top of Projects, once the page is there (Rishav, 2026-12-27: "right now it just disappears in the fold"; 0: none, as before)
  planeGapWide: 3.7, // the same on wide screens (a tad lower since 2027-01-01, Rishav; it was 3.2. Rishav, 2026-12-26: "more distance between the title box and the airplane in the desktop view"; it was 2.1)
  planeGap: 2.1,     // on phones, the same, at the least (1: the same as between the photo and the name, as the round arrow has)…
  planeDrop: 0.5,    // (0.45 until 2027-01-01: a tad lower, Rishav) …but as a rule this much of the room between the title (or the quick links under it) and the night/day switch is over the plane, the rest under it (Rishav, 2026-12-27, asked for more space there several times; it was 51 px of 296 on a 375 x 812 phone)
  switchUp: 32,      // px, phones: how far the night/day switch sits from the foot of the opening screen
  links: 0,          // the quick links (LinkedIn, GitHub), between the title and the plane: 0, not there (Rishav, 2027-01-01: "remove the links entirely for now"); 1, there (?links=1 shows the page with them)
  linksUnder: 1,     // how far the links stand under the title (1: as far as the name under the photo)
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
  const title = lockup.querySelector('.lockup-title'), box = title.querySelector('.lockup-box');
  const button = document.getElementById('scroll-btn');
  const nav = document.getElementById('site-nav');
  const menuBtn = document.getElementById('menu-btn'), sideBtn = document.getElementById('side-btn'), words = document.getElementById('side-words'), glass = document.getElementById('nav-glass'), links = document.getElementById('quick');
  const scene = document.getElementById('scene'), below = scene.querySelector('.below'), next = document.getElementById('next'), foot = document.getElementById('contact');
  links.hidden = !SETTINGS.links; document.documentElement.classList.toggle('quick-links', !links.hidden);
  const phone = window.ONE_SIDE, menu = window.MENU;     // (hero-sky.js) upright phones and tablets: the switch, one side at a time; the narrower of them: the menu button

  // The menu (phones only): the button opens and closes the
  // links; a link, Escape or a tap elsewhere closes them.
  const inert = (el, v) => { if (el.inert !== v) el.inert = v; };
  function setMenu(open) {
    // (only what changes is written: render() calls this on every frame of the arrival)
    document.body.classList.toggle('menu-open', open);
    if (menuBtn.getAttribute('aria-expanded') !== String(open)) { menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); }
    inert(nav, menu.matches ? !open : !document.body.classList.contains('is-docked'));
  }
  menuBtn.addEventListener('click', () => { setMenu(!document.body.classList.contains('menu-open')); });
  nav.addEventListener('click', (e) => {
    const link = e.target.closest('a'); if (!link) return;
    if (menu.matches) setMenu(false);
    e.preventDefault();
    if (link.hash === '#top') top(); else goTo(document.querySelector(link.hash));
  });
  addEventListener('click', (e) => { if (!e.target.closest('#site-nav, #menu-btn')) setMenu(false); });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Measure the rest layout and the docked spot ── */
  let m = {}, navH = 0, sideH = 0, slideBy = 0;
  const sky = window.heroSky({ ease });   // the background: the hero's sky (hero-sky.js)
  const flyer = SETTINGS.plane ? window.openingPlane({ ease }) : null;   // the plane that is the arrow (plane.js)
  if (flyer) { document.body.classList.add('plane-arrow'); flyer.failed(() => document.body.classList.remove('plane-arrow')); }   // (its picture didn't come: the round arrow)
  let hero = null, heavens = null;   // hero-options.js: the hero, once its pictures are there; the stars, the moon and the sun, out well before that
  const labelSide = () => {
    sideBtn.setAttribute('aria-pressed', String(sky.side() === 1)); sideBtn.setAttribute('aria-label', sky.side() ? 'Show Kathmandu by night' : 'Show the Bay by day');
    words.classList.toggle('by-day', sky.side() === 1);
  };
  const SLOWS = 0.2;   // (from when on, in screens scrolled)
  let sinks = 0, lags = 0;   // (sinks: how far on the page is when the hero's foot, and the sky's ground behind it, have gone under the nav bar; lags: how much less than the page the scene moves on the way to Projects, px)
  function measure(rough = false) {   // (rough: the window is still being dragged; true if what takes long to draw was only stretched to fit)
    went(); tracked();
    if (forming) flyer?.set('hero');
    const air = flight && !forming && { way: flight.way, at: flight.at() };   // (a new size while it moves: on from the same moment, along the new way)
    ground();
    [photo, name, title].forEach((el) => { el.style.transform = 'none'; });
    let left = sky.layout(rough);
    const S = sky.place(), room = Math.min(screenHigh(), S.h + sky.drop());   // (room: how much of the screen is sky at rest: all of it, but on a tall tablet)
    // (`.below`, under the hero's foot: the hero's reflection, fading into the next section's colour. It starts lower with the hero, by drop())
    scene.style.width = `${S.view}px`; scene.style.height = `${Math.max(S.h + Math.max(S.height * sky.DEPTH, sky.drop() + S.height * 0.3), S.phone ? screenHigh() * 1.62 : 0)}px`;   // (phones: as far down as .below still has colour, hero-sky.js)
    scene.querySelector('.below').style.top = `${S.h - S.lap}px`;
    scene.style.setProperty('--area', `${room}px`);   // (what is laid over the whole sky is this tall)
    // every section fills the screen (Rishav, 2026-12-25): the hero, with its reflection under it, then the next ones
    document.documentElement.style.setProperty('--screen', `${screenHigh()}px`);
    next.style.marginTop = `${Math.max(0, S.h - screenHigh())}px`;
    labelSide();
    const css = getComputedStyle(document.documentElement);
    const px = (v) => parseFloat(css.getPropertyValue(v));
    sinks = Math.min(Math.max(S.h, room), screenHigh()) - 2 * px('--dock-top') - px('--photo-dock');   // (room: on an upright tablet the sky's ground ends lower than the hero does)
    // (Projects opens on the reflection from this deep on, where there is still something of it to see: where the hero ends higher up the screen, as on phones, only its last faint end was left)
    const DEEP = 0.12, bar = 2 * px('--dock-top') + px('--photo-dock');
    lags = Math.max(0, Math.min(screenHigh() * (1 - SLOWS) * 0.4, Math.max(screenHigh(), S.h) + bar - S.h - DEEP * S.height));   // (0.4: at its slowest, still going up at 0.4 of the page's pace)

    // At rest, the photo, name, title and arrow together sit in the
    // middle of the screen: as much space above the photo as below
    // the arrow. Then the whole group is raised a little.
    lockup.style.top = '';
    const gapPN = name.getBoundingClientRect().top - photo.getBoundingClientRect().bottom;
    // The arrow stands under the title as far as the name under the photo; the plane further down (Rishav), as far as there is room for it and its nod. The quick links
    // stand between the two (Rishav, 2026-12-31), and the plane as much lower
    const nod = flyer ? flyer.nod(button.offsetWidth) : 0, NEAR = Math.min(18, gapPN), EDGE = Math.min(16, gapPN);   // (NEAR: the plane is never closer to the links; EDGE: nor to the screen's edge)
    const between = links.hidden ? 0 : gapPN * SETTINGS.linksUnder + links.offsetHeight;   // (the links, and the room over them)
    const spare = room - 32 - lockup.offsetHeight - gapPN - button.offsetHeight - nod;
    let under = gapPN + (flyer ? Math.max(0, Math.min(spare, gapPN * ((phone.matches ? SETTINGS.planeGap : SETTINGS.planeGapWide) - 1))) : 0);
    const groupH = lockup.offsetHeight + under + button.offsetHeight;
    sideH = sideBtn.offsetHeight;
    const sideTop = screenHigh() - SETTINGS.switchUp - sideH;
    if (SETTINGS.centre) {
      const centred = Math.max(16, (room - groupH) / 2);
      let top = Math.max(16, Math.min(centred, 40), centred - SETTINGS.raise * room);   // (raised, but not to within 40px of the edge where there is room: Rishav)
      // (with the links: the photo, the name and the title stay where they were without them, but in a low window)
      if (between) top = Math.max(EDGE, Math.min(top, (phone.matches ? sideTop - NEAR : room - EDGE) - lockup.offsetHeight - between - button.offsetHeight - nod - NEAR));
      lockup.style.top = `${top}px`;
    }
    if (between) under = between + Math.max(NEAR, Math.min(under, room - lockup.offsetTop - lockup.offsetHeight - between - button.offsetHeight - nod - EDGE));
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
    const pad = getComputedStyle(title), padX = parseFloat(pad.paddingLeft), padY = parseFloat(pad.paddingTop), tuck = px('--dock-tuck'), boxX = px('--dock-box-x'), boxY = px('--dock-box-y');   // (the title's words stand in a box, which draws in round them as it docks)
    const text = { width: T.width - padX - parseFloat(pad.paddingRight), height: T.height - 2 * padY };
    const blockH = N.height * nameScale + text.height * titleScale + 2 * boxY - tuck;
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
      under: [T.top - N.bottom, boxY - tuck - padY * titleScale], inset: padX * titleScale - boxX,   // (the title under the name, at rest and docked; how far its left side stands out past the box's)
      draws: [padY - boxY / titleScale, padX - boxX / titleScale],   // (how far the box draws in, docked)
    };
    // The photo swings up round the name while both rise, so in some window shapes it went past its docked height, nearly to the
    // screen's edge (Rishav). How much lower the pair has to go on the way for it never to be nearer the edge than where it lands:
    const least = Math.min(P.top, dockP.y - dockPhoto / 2);
    const highest = () => { let t = 1e9; for (let i = 0; i <= 40; i++) { const c = path(i / 40); t = Math.min(t, c.py - c.r); } return t; };
    while (highest() < least - 0.5 && m.room < 160) m.room += 2;

    // The arrow sits under the title at rest.
    button.style.transform = `translate(${restN.x - button.offsetWidth / 2}px, ${T.bottom + under}px)`;

    navH = (menu.matches ? menuBtn : nav).offsetHeight; slideBy = px('--nav-slide');
    // Phones: on the opening screen the switch stands at the foot of the screen, in the middle (Rishav). In a window too low
    // for it to fit under the arrow there, at the right margin instead.
    const fits = button.getBoundingClientRect().bottom + 16 <= sideTop;
    if (flyer && phone.matches && fits) {   // (the plane further down, in the room there is; the photo, the name and the title stay where they are)
      under = Math.max(under, between + SETTINGS.planeDrop * (sideTop - T.bottom - between - button.offsetHeight));
      button.style.transform = `translate(${restN.x - button.offsetWidth / 2}px, ${T.bottom + under}px)`;
    }
    m.links = { x: restN.x - links.offsetWidth / 2, y: T.bottom + between - links.offsetHeight };
    m.side = { x: fits ? (S.view - sideBtn.offsetWidth) / 2 - sideBtn.offsetLeft : S.view - px('--dock-side') - sideBtn.offsetWidth - sideBtn.offsetLeft, y: sideTop - sideBtn.offsetTop };
    // …and docked, beside the menu button, level with the photo's centre, 16 px from its bars; on a tablet, before the links, as far from them as they are from each other
    m.beside = { x: (menu.matches ? menuBtn.offsetLeft + 11 - 16 : nav.offsetLeft - px('--nav-gap')) - sideBtn.offsetWidth - sideBtn.offsetLeft, y: dockP.y - sideH / 2 - sideBtn.offsetTop };
    m.words = { x: (S.view - words.offsetWidth) / 2, y: sideTop + (sideH - words.offsetHeight) / 2 }; words.classList.toggle('alone', !fits);   // (its two words, either side; at the margin there is no room for them)
    const behind = (x, y, w, h) => [x - 4, y - 3, x + w + 4, y + h + 3].map(Math.round);
    const tiles = links.hidden ? [] : [behind(m.links.x, m.links.y, links.offsetWidth, links.offsetHeight)];
    heavens?.layout(!phone.matches ? [behind(N.left, N.top, N.width, N.height), behind(T.left, T.top, T.width, T.height), ...tiles] : [behind(T.left, T.top, T.width, T.height), ...tiles, ...(fits ? [behind(m.words.x, sideTop + 4, words.offsetWidth, sideH - 8)] : [])]);
    if (hero?.layout(rough)) left = true;
    if (flyer) { flyer.light(dark()); flyer.layout({ x: restN.x, y: T.bottom + under + button.offsetHeight / 2, long: button.offsetWidth }, SETTINGS.hero ? window.planeSpot(S) : null); }
    if (air) fly(air.way, air.at);
    render(progress());
    return left;
  }

  /* ── How far the scroll has got (0 → 1) ── */
  // Where the page is and where the hero is all in are remembered, not asked for: asked in the middle of a frame, once things had been moved, the browser worked out all its styles
  // again there and then, two or three times a frame (a third of a phone's work as night turned to day, 2026-12-30). After anything that scrolls the page: went(); that changes the track: tracked()
  let page = 0, ends = 0;
  const went = () => { page = scrollY; }, tracked = () => { ends = track.offsetHeight - screenHigh(); };
  const END = () => ends;   // where the hero is all in; past it the page scrolls by hand into the next section
  // While the move plays, how far it has got is only counted (played): all there is to see hangs on that, none of it on the page's own scroll, which follows once, at the end
  let played = 0;
  const reached = () => (playing ? played : page);
  function progress() {
    return docked ? (forming ? forming.q : 1) : clamp01(reached() / END() / SETTINGS.dockAt);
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
    const at = heavens ? heavens.orb() : { top: sky.place().nav + 60, size: 40 }, room = at.top - sky.place().nav, past = reached() - END();   // (room: how far under the bar the moon or the sun hangs; past: how far they have come up)
    const from = Math.max(0, room - 1.15 * at.size), much = ease(from, Math.max(from + 0.6 * at.size, room - 0.15 * at.size), past).toFixed(3);   // (it comes with their glow, never before the page moves, and is whole as they touch the bar: any later, and the sun's glow washed the links out)
    if (much !== glassy) { glassy = much; glass.style.setProperty('--much', much); glass.classList.toggle('on', much > 0); }
    const { paint, solid } = sky.glass(), sheet = (menu.matches && solid) || '';
    if (paint + sheet !== inked) { inked = paint + sheet; glass.style.background = paint; nav.style.backgroundColor = sheet; }   // (the phone's menu, let down from the bar, in the bar's colour)
  }

  /* ── A little give ── (Rishav, 2026-12-25)
     While the hero arrives, scrolling can't take the page anywhere yet, and doing nothing at all with it felt stiff, like a page that
     hangs. So the page gives: it lifts a little under the scroll, less the further it goes, and springs back when that stops; the arrival plays
     on untouched. Should the page still be pushed as the hero lands, the lift simply becomes the start of the real scroll (play()). */
  let give = 0, speed = 0, pull = 0, finger = false, giving = false, pushed = 0;   // (pull: how hard it is being scrolled, running out by itself, unless a finger holds it)
  // the hero's area, the sections under it and the footer, for how far the page has scrolled and how much it gives
  function stand() {
    // (the hero, the sky and the reflection are one piece, which goes up a little slower than the page, so more of the reflection is still there under the nav bar)
    const past = Math.max(0, reached() - END()), gone = ease(sinks, screenHigh(), past), sceneAt = `translate3d(0, ${(SETTINGS.stays * lags * ease(SLOWS * screenHigh(), screenHigh(), past) - past - give).toFixed(2)}px, 0)`;
    if (scene.style.transform !== sceneAt) { scene.style.transform = sceneAt; sky.lifted(SETTINGS.stays * lags * ease(SLOWS * screenHigh(), screenHigh(), past) - past - give); }
    const sunk = String(+(1 - (1 - SETTINGS.stays) * gone).toFixed(3));   // (what is under the hero's foot, its reflection, goes on into the top of Projects, its waterline under the nav bar. Anything it loses, it loses as that passes under there: any sooner and a line would show)
    if (below.style.opacity !== sunk) below.style.opacity = sunk;
    const by = give ? `0 ${-give}px` : '';
    for (const el of [next, foot]) if (el.style.translate !== by) el.style.translate = by;
  }
  function push(by, held) {
    if (!SETTINGS.give || reduceMotion) return;
    pull = held ? by : Math.min(700, pull + by); finger = Boolean(held); pushed = performance.now();
    if (giving) return;
    giving = true;
    let last = pushed;
    requestAnimationFrame(function step(now) {
      const dt = Math.min(33, Math.max(0, now - last)) / 1000, w = 15; last = now;
      if (!finger) pull *= Math.exp(-dt / 0.16);
      const want = SETTINGS.give * (1 - Math.exp(-pull / 220));
      speed += (w * w * (want - give) - 2 * w * speed) * dt; give += speed * dt;   // (a spring that comes to rest without swinging past)
      if (pull < 1 && Math.abs(give) < 0.2 && Math.abs(speed) < 3) letGo();
      stand();
      if (giving) requestAnimationFrame(step);
    });
  }
  function letGo() { give = speed = pull = 0; giving = finger = false; }

  /* ── Place everything for a given p ── */
  function render(q) {
    stand();
    sky.render(q);
    if (flyer) { const there = flyer.at() === 'hero' || (flyer.at() === 'flying' && arriving && flight?.at() >= flyer.FLY.in); flyer.light(dark()); hero?.aloft(there); if (hero) flyer.gone(there); }   // (the hero's own plane takes over as this one gets there)
    heavens?.render(q); hero?.render(q);
    tint();
    const p = dockOf(q);
    if (!flight) for (const [el, transform, opacity, draws] of places(p)) {   // (in flight, the browser has them)
      const inset = draws && draws.map((v) => `${v.toFixed(2)}px`).join(' ');
      if (el.style.transform !== transform) el.style.transform = transform;
      if (opacity !== undefined && el.style.opacity !== String(opacity)) el.style.opacity = String(opacity);
      if (inset !== undefined && el.style.inset !== inset) el.style.inset = inset;
    }
    // The nav bar (or, on phones, the menu button) can only be reached once docked.
    const other = menu.matches ? nav : menuBtn;
    if (other.style.transform) other.style.transform = other.style.opacity = '';
    inert(menuBtn, p < 1); inert(words, p > 0); inert(links, p > 0); inert(sideBtn, p > 0 && p < 1);
    document.body.classList.toggle('is-docked', p >= 1);
    if (p < 1 || !menu.matches) setMenu(false); else inert(nav, !document.body.classList.contains('menu-open'));
    button.style.pointerEvents = p > 0 ? 'none' : 'auto';
    inert(next, p < 1); inert(foot, p < 1);   // (or the Tab key would jump past the hero into them)
  }
  const dark = () => (sky.place().phone ? Number((1 - sky.light().day).toFixed(3)) : 0);   // (the moonlit plane, on a phone's night side)
  // How far the dock move has got, of the whole arrival's q (it takes the first `down` ms of it)
  const dockOf = (q) => (hero ? clamp01(q * SETTINGS.form / SETTINGS.down) : q);
  // Where each piece of the dock move is at p: [element, transform, opacity]
  function places(p) {
    const { size, travel, ps, ns, ts, r, nw, nh, px, py, nx, ny } = path(p);
    // (from its box at rest to a top-left corner at x, y)
    const to = (rest, x, y, s) => `translate(${(x - rest.left).toFixed(3)}px, ${(y - rest.top).toFixed(3)}px) scale(${s.toFixed(5)})`;
    // Title: under the name; centred at rest, left-aligned docked.
    const tx = lerp(nx - m.T.width * ts / 2, nx - nw - m.inset, travel);
    // The nav bar (or menu button) slides in from the right as the lockup lands.
    const arrive = ease(SETTINGS.navFrom, 1, p);
    return [
      [photo, to(m.P, px - r, py - r, ps)],
      [name, to(m.N, nx - nw, ny - nh, ns)],
      [title, to(m.T, tx, ny + nh + lerp(m.under[0], m.under[1], size), ts)],
      [box, 'none', 1, [m.draws[0] * size, m.draws[1] * size]],
      [menu.matches ? menuBtn : nav, `translate(${(slideBy * (1 - arrive)).toFixed(3)}px, ${-navH / 2}px)`, Math.max(READY, arrive)],
      // the switch (phones): slides down off the foot of the screen as the scroll starts, and comes in beside the menu button, with it
      [sideBtn, p < 0.4 ? `translate(${m.side.x.toFixed(3)}px, ${(m.side.y + ease(0, 0.26, p) * (SETTINGS.switchUp + sideH + 14)).toFixed(3)}px)` : `translate(${(m.beside.x + slideBy * (1 - arrive)).toFixed(3)}px, ${m.beside.y.toFixed(3)}px)`, p < 0.26 ? 1 : p < 0.4 ? READY : Math.max(READY, arrive)],
      [words, `translate(${m.words.x.toFixed(3)}px, ${(m.words.y + ease(0, 0.26, p) * (SETTINGS.switchUp + sideH + 14)).toFixed(3)}px)`, p < 0.26 ? 1 : READY],
      // the quick links rise a little, with the title, and are gone before the plane turns
      ...(links.hidden ? [] : [[links, `translate(${m.links.x.toFixed(3)}px, ${(m.links.y - ease(0, 0.28, p) * 16).toFixed(3)}px)`, Math.max(READY, 1 - ease(0, 0.26, p))]]),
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
    // (the title's box draws in by growing smaller on the way, and gets its own edges back at the end: drawn in by them, the page was laid out and the box painted again on every frame)
    const drawn = ([y, x]) => `scale(${(1 - 2 * x / m.T.width).toFixed(5)}, ${(1 - 2 * y / m.T.height).toFixed(5)})`; box.style.inset = '0px';
    const at0 = places(p(0)), frames = at0.map(() => []);
    for (const offset of times) places(p(offset)).forEach(([, transform, opacity, draws], i) => frames[i].push(draws ? { offset, transform: drawn(draws) } : opacity === undefined ? { offset, transform } : { offset, transform, opacity }));
    const anims = at0.map(([el], i) => el.animate(frames[i], { duration: ms, fill: 'both' }));
    if (at) anims.forEach((x) => { x.currentTime = at; });
    if (flyer && SETTINGS.hero) flyer.fly(end > start, (at) => sky.shift(clamp01((start + (end - start) * at / ms) / END() / SETTINGS.dockAt)), ms, at, end > start || !hero ? null : hero.drift());
    flight = { way, anims, at: () => anims[0].currentTime ?? 0 };
  }
  // …and back to this script (whoever calls it draws the frame next)
  function ground() { const was = flight; flight = null; was?.anims.forEach((x) => x.cancel()); }

  /* ── Play the scroll ── */
  let playing = false, arriving = false, flick = {}, loading = Boolean(SETTINGS.hero), queued = false, late = false;
  let docked = false;   // the hero is all in, and scrolling on is by hand
  // Once docked, the hero is the top of the page: the track above it, which the arrival is played along, folds away, so no scroll, flick or key can go
  // back up into the opening screen. Only the photo, name or title in the nav bar does that (Rishav, 2026-12-25): home() unfolds it and plays it back.
  function dock(v) { if (docked !== v) { docked = v; fold(); } }
  // The track as tall as the window while docked, or its own height, whatever is on the screen staying where it is
  function fold() {
    const past = Math.max(0, scrollY - END());
    track.style.height = docked ? `${screenHigh()}px` : ''; tracked();
    wasEnd = END(); if (Math.abs(scrollY - wasEnd - past) > 0.5) scrollTo({ top: wasEnd + past, behavior: 'instant' });
    went();
  }
  const over = () => (hero || !SETTINGS.hero ? 'hero' : 'waits');   // (the plane, once it is there: the hero's own takes over; or, that still to come, it hovers on and waits)
  function play(toEnd) {
    if (toEnd && docked) return;
    if (forming) { forming.rate = 4; forming.then = () => home(); return; }   // (sent back before the hero is whole: that first, quickly)
    if (!toEnd && !playing) dock(false);
    const end = toEnd ? END() : 0;
    if (playing || Math.abs(scrollY - end) < 2) return;
    if (loading && toEnd) { if (!queued) { queued = true; setTimeout(() => { if (loading) { loading = false; play(true); } }, 2500); } return; }   // the hero's pictures are still on their way: wait a moment, then go without
    if (toEnd && hero && phone.matches && !hero.has(sky.side()) && !late) {   // the side just switched to is still on its way: the same
      if (!queued) { queued = true; const t0 = performance.now(); (function look() { if (hero.has(sky.side()) || performance.now() - t0 > 2500) { late = true; queued = false; play(true); late = false; } else setTimeout(look, 60); })(); }
      return;
    }
    if (reduceMotion) { flyer?.set(toEnd ? over() : 'rest'); scrollTo(0, end); went(); dock(toEnd); render(progress()); return; }   // (docked: or the sections below could not be scrolled to)
    playing = true; played = scrollY; arriving = toEnd; flick = { from: performance.now(), top: 0, at: 0, over: false };
    const start = scrollY;
    const ms = hero ? (toEnd ? SETTINGS.form : SETTINGS.unform) : toEnd ? SETTINGS.down : SETTINGS.back;
    document.body.classList.add('is-moving');
    if (flyer && !SETTINGS.hero) flyer.set(toEnd ? 'hero' : 'rest');   // (no hero to fly to, ?hero=0: it goes, and comes back, at once)
    fly({ start, end, ms });
    const t0 = performance.now();
    requestAnimationFrame(function step(now) {
      const t = clamp01((flight ? flight.at() : now - t0) / ms);
      if (toEnd && hero && t < 1 && t * ms >= Math.max(SETTINGS.early, SETTINGS.down, flyer ? flyer.FLY.in : 0)) { release(t * ms, start, end, ms); return; }   // (the browser's own clock for the move, so the landscape keeps in step with it)
      played = start + (end - start) * t;
      if (Math.abs(page - start) > 0.5 && t < 1) { scrollTo({ top: start, behavior: 'instant' }); went(); }   // (nothing else may scroll it meanwhile: a flick already under way)
      if (t === 1) { scrollTo(0, end); went(); ground(); flyer?.set(toEnd ? over() : 'rest'); }
      render(progress());
      if (t < 1) requestAnimationFrame(step);
      else { playing = arriving = false; if (toEnd) dock(true);
        if (toEnd) land();
        document.body.classList.remove('is-moving'); }
    });
  }

  /* ── Let go early ── (Rishav, 2026-12-25: scrolling still met resistance until the hero was whole; "people who try to scroll too fast still get a glimpse of the
     hero but are able to move to the next section"). Once the name has docked the page is free, and the hero goes on forming by the clock, wherever the page is. */
  let forming = null;   // (q: how far it has got; rate: how fast it goes on; then: what waits for it)
  function release(at, start, end, ms) {
    const q = () => clamp01((start + (end - start) * at / ms) / end / SETTINGS.dockAt);
    forming = { q: q(), rate: 1, then: null }; playing = arriving = false;
    flyer?.set('hero'); dock(true); render(forming.q); land();
    let last = performance.now();
    requestAnimationFrame(function step(now) {
      at = Math.min(ms, at + Math.max(0, now - last) * Math.max(forming.rate, 1 + 2.5 * clamp01(page / screenHigh() / 0.15)));   // (left early, the rest comes in up to 3.5 times as fast: whole before it is out of sight, its reflection too)
      last = now; forming.q = q();
      if (at < ms) { render(forming.q); requestAnimationFrame(step); return; }
      const f = forming.then; forming = null; ground(); render(1); document.body.classList.remove('is-moving'); f?.();
    });
  }

  /* ── Section by section ── (Rishav, 2026-12-25)
     Once docked, the page rests in one section at a time: the hero, Projects, About, the footer. Scrolled, a section holds on, giving a little (`lift`), and
     springs back if that is all; scrolled further than `hold`, it lets go and the page snaps on to the next. One spring moves it, so the hold, the way on and
     the way back are one motion. A section taller than the screen scrolls freely inside, and holds at its two ends. */
  const parts = [...next.querySelectorAll('.part')];
  let on = 0, spot = [0, 0];   // the section it rests in, or is on its way to, and from where to where it can stand there
  let pos = 0, speed2 = 0, aim = 0, stiff = 8, moving = false, load = 0, loaded = 0, held = false, tail = null, then = null, settling = 0;   // (load: how far it has been scrolled against the hold; tail: what is left of the flick that got it going)
  function sections() {   // (by the window as it is now: a phone's bars gone, it shows more)
    const end = document.documentElement.scrollHeight - innerHeight, y = scrollY;
    const list = [[0, Math.max(0, sky.place().h - innerHeight)], ...parts.map((el) => { const r = el.getBoundingClientRect(), t = Math.round(r.top + y); return [Math.min(end, t), Math.max(Math.min(end, t), Math.round(Math.min(end, t + r.height - innerHeight)))]; })];
    if (end > list.at(-1)[1] + 1) list.push([end, end]);   // (the footer, under the last)
    return list;
  }
  function put(y) { scrollTo({ top: y, behavior: 'instant' }); went(); stand(); tint(); }   // (the hero moves in the same frame as the page, not one behind)
  function run() {
    if (moving) return;
    moving = true; pos = scrollY; speed2 = 0;
    let last = performance.now();
    requestAnimationFrame(function step(now) {
      if (!moving) return;
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
      if (load && !held && now - loaded > 90) { load *= Math.exp(-dt / 0.09); if (Math.abs(load) < 2) load = 0; lean(); }
      const x = pos - aim, c = speed2 + stiff * x, e = Math.exp(-stiff * dt);   // (a spring that comes to rest without swinging past, worked out exactly, however long the frame)
      pos = aim + (x + c * dt) * e; speed2 = (speed2 - stiff * c * dt) * e;
      const there = !load && !held && Math.abs(pos - aim) < 0.4 && Math.abs(speed2) < 6;
      if (there) { pos = aim; moving = false; }
      put(pos);
      if (moving) requestAnimationFrame(step); else { const f = then; then = null; f?.(); }
    });
  }
  // how far the section gives under what it is scrolled by: less the further it goes
  function lean() { aim = (load > 0 ? spot[1] : load < 0 ? spot[0] : Math.min(spot[1], Math.max(spot[0], aim))) + Math.sign(load) * SETTINGS.lift * (1 - Math.exp(-Math.abs(load) / SETTINGS.hold)); }
  // on to section i: to its top, or, coming up from below, to its foot
  function go(i, up = false, done = null) {
    const list = sections(); on = Math.min(list.length - 1, Math.max(0, i)); spot = list[on];
    load = 0; held = false; then = done; aim = spot[up ? 1 : 0]; stiff = SETTINGS.snap || 9;
    if (reduceMotion) { moving = false; put(aim); then = null; done?.(); } else if (!moving && Math.abs(scrollY - aim) < 1) { then = null; done?.(); } else run();
  }
  // scrolled against the hold by d more (or, by a finger, `all` of it so far); true once it has let go
  function against(d, finger = false) {
    const list = sections(), way = Math.sign(d); spot = list[on]; then = null;
    if (!list[on + way]) { load = 0; if (moving) lean(); return false; }   // (nothing more that way)
    if (!moving && performance.now() - loaded > 400) load = 0;
    load = finger ? d : (Math.sign(load) === way ? load : 0) + d; loaded = performance.now(); held = finger;
    if (Math.abs(load) >= SETTINGS.hold * (finger ? 0.7 : 1)) { go(on + way, way < 0); return true; }
    if (!reduceMotion) { stiff = finger ? 26 : 16; lean(); run(); }
    return false;
  }
  // is there more of this section to see that way, before its end? (px)
  function room(way) { spot = sections()[on]; return moving ? 0 : way > 0 ? spot[1] - scrollY : scrollY - spot[0]; }
  function wheel(e) {
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? screenHigh() : 1), way = Math.sign(d), big = Math.abs(d), now = performance.now();
    if (!SETTINGS.snap) { moving = false; then = null; return; }
    if (e.ctrlKey || !d || Math.abs(e.deltaX) > big) return;   // (a pinch on a trackpad; a stroke sideways)
    // What is left of the flick that let go doesn't count towards the next hold: a trackpad goes on sending that for a second or more, fading evenly. Whatever
    // comes in harder than it would have by then, or after a pause, is a new push (as shove() has it)
    if (tail && (now - tail.last > 180 || way !== tail.way)) tail = null;
    if (tail) {
      tail.last = now;
      const rising = now - tail.from < 250, near = !moving || Math.abs(pos - aim) < screenHigh() * 0.12;
      if (rising && big >= tail.top) { tail.top = big; tail.at = now; }
      if (rising || !near || big <= tail.top * Math.exp(-(now - tail.at) / 350) * 1.3 + 6) { e.preventDefault(); return; }
      tail = null;
    }
    const left = room(way), flicked = () => { tail = { way, top: big, at: now, from: now, last: now }; };
    if (left > 1) {   // (inside a section taller than the screen: freely, as far as its end)
      if (big >= left) { e.preventDefault(); put(spot[way > 0 ? 1 : 0]); flicked(); }
      return;
    }
    e.preventDefault();
    if (against(d)) flicked();
  }
  // the hero has just landed: what the page still gives (push()) is where the hold starts from
  function land() {
    on = 0; spot = sections()[0]; tail = null; load = 0;
    if (give < 1 || !SETTINGS.snap) { letGo(); return; }
    const was = Math.min(give, SETTINGS.lift * 0.6), by = finger; letGo(); put(was);
    run(); load = -SETTINGS.hold * Math.log(1 - was / SETTINGS.lift); loaded = performance.now(); stiff = by ? 26 : 16; lean();
    if (by) { const y = lastY, t = loaded; held = true; touch = { y: y + load, x: 0, free: false, done: false, last: { y, t }, before: { y, t } }; }   // (a finger already pushing: the same push goes on)
  }
  // Something else has scrolled the page (the keyboard's focus, a search in the page, a section taller than the screen): once that is over, it settles where it is nearest
  function settle() {
    if (!docked || playing || moving || !SETTINGS.snap) return;
    if (touch) { settling = setTimeout(settle, 140); return; }
    const y = scrollY, list = sections(), off = ([a, b]) => Math.max(a - y, y - b, 0), i = list.reduce((best, s, n) => (off(s) < off(list[best]) ? n : best), 0);
    if (off(list[i]) < 1) { on = i; spot = list[i]; } else go(i, y > list[i][1]);
  }
  next.addEventListener('focusin', reach); foot.addEventListener('focusin', reach);
  function reach(e) { if (!docked || playing) return; const n = parts.findIndex((el) => el.contains(e.target)), i = n < 0 ? sections().length - 1 : n + 1, [a, b] = sections()[i]; if (i !== on && b - a < 1) go(i); }

  // a section, from the nav bar
  function goTo(part) {
    if (playing) { setTimeout(() => goTo(part), 80); return; }   // (the links are there before the hero is all in: once it is)
    if (docked) go(parts.indexOf(part) + 1, false, () => part.focus({ preventScroll: true }));
  }
  // Home, in the nav bar: up to the hero, the top of the page
  function top() { if (docked && !playing) go(0); }
  // the opening screen: from further down, up to the hero first, so its leaving takes the time it always does
  function home() {
    if (docked && !playing && scrollY > 2) go(0, false, () => play(false)); else { moving = false; play(false); }
  }

  button.addEventListener('click', () => play(true));
  lockup.addEventListener('click', (e) => {
    e.preventDefault();
    if (document.body.classList.contains('is-docked')) home();
  });

  // Night or day (phones): the moon sets, Kathmandu gives way to the Bay in the half light, the sun rises; and the same way back (hero-sky.js, light()).
  // On the opening screen too (Rishav, 2026-12-27), where only the sky turns, without a moon or a sun (Rishav, 2026-12-29); the hero, still to come, is the new side's from the start.
  // Tapped again half way, it turns back from where it is. While the hero arrives or leaves, the switch does nothing.
  let turning = false, opened = false;
  function turnTo() {
    if (turning) return;
    opened = !docked && reached() < 2; sky.opened(opened);
    if (reduceMotion || (!hero && !opened)) { sky.turn(sky.side()); render(progress()); return; }
    turning = true;
    let last = performance.now();
    requestAnimationFrame(function step(now) {
      const dt = Math.min(50, now - last); last = now;
      const from = sky.turn(), to = sky.side(), next = from + Math.sign(to - from) * dt / (opened ? SETTINGS.turnRest : SETTINGS.turn / (playing ? 2.5 : 1));   // (scrolled on half way, it is done by the time the name has docked)
      const far = to > from ? Math.min(to, next) : Math.max(to, next);
      // (it waits for the other side's pictures, should they still be on their way, before that side starts to show)
      if (opened || !sky.meets(far, to) || hero.has(to)) sky.turn(far);
      if (!playing) render(progress());   // (while it plays, play() draws every frame)
      if (sky.turn() !== sky.side()) requestAnimationFrame(step); else turning = false;
    });
  }
  const choose = (side) => {
    if (playing || side === sky.side() || (turning && opened && reached() > 2)) return;
    if (forming) { if (!forming.then) { forming.rate = 4; forming.then = () => choose(side); } return; }   // (the hero not whole yet: that first, quickly)
    sky.side(side); labelSide(); turnTo();
  };
  sideBtn.addEventListener('click', () => choose(1 - sky.side()));
  words.addEventListener('click', (e) => { const word = e.target.closest('span'); if (word) choose(Number(word.dataset.side)); });

  // Hand scrolling is held on the opening screen, and down plays the move instead; once the hero is in, the page scrolls as any page does, the hero its top.
  const byHand = () => docked && !playing;
  // Scrolled down while the hero arrives, the page gives a little (push()). But not for what is left of the flick that started it: a trackpad
  // goes on sending that for a second or more, fading evenly. Whatever comes in harder than it would have by then is a new push.
  function shove(d) {
    const now = performance.now();
    if (now - flick.from < 250) { if (d >= flick.top) { flick.top = d; flick.at = now; } return; }
    if (d > flick.top * Math.exp(-(now - flick.at) / 350) * 1.3 + 6) flick.over = true;
    if (flick.over) push(d);
  }
  addEventListener('wheel', (e) => {
    if (byHand()) { wheel(e); return; }
    e.preventDefault();
    if (arriving && e.deltaY > 0) shove(e.deltaY * (e.deltaMode === 1 ? 40 : 1));
    if (e.deltaY >= 4) play(true);
  }, { passive: false });
  let touchY = null, lastY = null, touch = null;   // (touch: a finger on the docked page: where it came down, whether the browser scrolls with it (free), whether it has turned the page already (done))
  for (const by of ['touchend', 'touchcancel']) addEventListener(by, (e) => {
    finger = false;
    if (!touch || e.touches.length) return;
    const { y, last, before, free, done } = touch, gone = y - last.y; touch = null;
    if (free || done || !byHand()) return;
    // let go of early, but flicked: that counts as well
    const pace = (before.y - last.y) / Math.max(8, last.t - before.t), way = Math.sign(gone);
    if (Math.abs(gone) > 24 && pace * way > 0.3 && performance.now() - last.t < 120 && sections()[on + way]) go(on + way, way < 0);
    else { held = false; loaded = 0; }
  }, { passive: true });
  addEventListener('touchstart', (e) => {
    touchY = lastY = e.touches[0].clientY;
    if (!byHand()) { touch = null; return; }
    if (!SETTINGS.snap) { moving = false; then = null; return; }
    const t = performance.now(), y = touchY;
    touch = e.touches.length > 1 ? { free: true } : { y, x: e.touches[0].clientX, free: null, done: false, last: { y, t }, before: { y, t } };
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (byHand()) {
      if (!SETTINGS.snap || touch?.free) return;
      if (e.cancelable) e.preventDefault();
      if (!touch || touch.done) return;   // (it came down while the hero was arriving, or has turned the page: the next one counts)
      const y = e.touches[0].clientY, gone = touch.y - y, t = performance.now();
      if (touch.free === null) { if (!gone) return; if (room(Math.sign(gone)) > 1) { touch.free = true; return; } touch.free = false; }
      if (t - touch.before.t > 90) touch.before = touch.last;
      touch.last = { y, t };
      if (gone) touch.done = against(gone, true);
      return;
    }
    // (a swipe that starts on the plane too: the browser scrolled the page along with it, against the move, a jitter. A tap may tremble a little and still be a tap)
    if (e.cancelable && (!e.target.closest('a, button') || Math.abs(lastY - e.touches[0].clientY) > 6 || touchY === null)) e.preventDefault();
    if (touchY === null) return;
    const dy = touchY - e.touches[0].clientY;
    lastY = e.touches[0].clientY;
    if (arriving) { push(Math.max(0, dy) * 1.4, true); return; }   // (a new finger while the hero arrives: the page follows it a little; the one that started it is done with, touchY null)
    if (dy > 30) { play(true); touchY = null; }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setMenu(false); return; }
    const press = e.key === ' ' && e.target.closest?.('a, button'), down = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey), up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (press || e.metaKey || e.ctrlKey || e.altKey) return;
    if (byHand()) {
      if (!SETTINGS.snap) return;
      if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(9); }
      else if ((down || up) && room(down ? 1 : -1) <= 1) { e.preventDefault(); if (!e.repeat || !moving) go(on + (down ? 1 : -1), up); }
      return;
    }
    if (down || e.key === 'End') { e.preventDefault(); play(true); }
    if (up || e.key === 'Home') e.preventDefault();
  });

  addEventListener('scroll', () => {
    went();
    if (playing || moving) return;   // play() and run() have already drawn this frame, for this very scroll position (drawing it twice cost time)
    render(progress());
    if (docked) { clearTimeout(settling); settling = setTimeout(settle, 140); }
  }, { passive: true });
  // A new size (a tablet turned round): the scroll distance changes with it, so stay where the page was: at the hero, or as far into the next section.
  // While a window is dragged what takes long to draw is only stretched to fit, and drawn once it holds still. (Drawn at every step it took 70 to 80 ms each time: Rishav, 2026-12-30: "things are resizing")
  went(); tracked();
  let wasEnd = END(), wasWide = innerWidth, wasSize = '', stills = 0;
  const size = () => `${document.documentElement.clientWidth}x${screenHigh(true)}x${devicePixelRatio}`;
  function resized(rough) {
    const turned = innerWidth !== wasWide, inside = moving ? 0 : Math.max(0, scrollY - spot[0]);
    if (docked) { track.style.height = `${screenHigh()}px`; tracked(); }
    const left = measure(rough);
    wasEnd = END(); wasWide = innerWidth;
    if (docked && !playing) { spot = sections()[on] || spot; moving = false; load = 0; put(turned ? spot[0] : Math.min(spot[1], spot[0] + inside)); render(progress()); }   // (still in the same section)
    clearTimeout(stills); if (left) stills = setTimeout(resized, 140, false);
  }
  addEventListener('resize', () => {
    const now = size(); if (now === wasSize) return;   // (only a phone's own bars, coming or going: nothing moves)
    wasSize = now; resized(true);
  });
  // The name and the title wait for their letters (never longer than 1.5 s): shown in another font first, they changed width when their own came
  const letters = () => { measure(); document.body.classList.add('lettered'); };
  Promise.race([Promise.all(['600 40px "Baloo 2"', '600 18px "Nunito Sans"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]).then(letters, letters);
  document.fonts.ready.then(() => measure());
  if (SETTINGS.hero) {
    const js = document.createElement('script');
    js.src = `hero-options.js${window.CODE}`;
    const without = () => { loading = false; if (queued) play(true); };   // a picture or the script failed: the page works without the hero
    js.onerror = without;
    js.onload = async () => {
      // the stars, the moon and the sun are out as soon as they can be, long before the hero's pictures are there
      const out = (h) => { if (playing) { setTimeout(out, 100, h); return; } heavens = h; measure(); document.body.classList.add('sky-ready'); };
      const ready = await window.heroOptions({ ease, sky, out }).catch(() => null);
      if (!ready) { without(); return; }
      if (!loading) {   // late (a slow connection): the move has played without it, so once that is over it simply fades in
        (function look() {
          if (playing) { setTimeout(look, 100); return; }
          hero = ready; if (flyer?.at() === 'waits') flyer.set('hero'); measure(); document.body.classList.add('hero-ready');   // (the hero's own plane is there at once, in its place; all else fades in round it)
          for (const el of scene.querySelectorAll(':scope > :not(.sky, .phone-sky, .nav-shade, .rest-shade, .below, .stars, .orb, .flyer, .plane)')) el.animate([{ opacity: 0 }, {}], { duration: 1400, easing: 'ease-out' });
        })();
        return;
      }
      hero = ready; loading = false; measure(); document.body.classList.add('hero-ready');
      if (queued) { queued = false; play(true); } else hero.prepare();
    };
    document.head.append(js);
  }
  wasSize = size(); measure(); document.body.classList.add('set');   // (set: everything is in its place, and can show)
});

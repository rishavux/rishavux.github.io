/* Three layouts to choose from for Projects (2026-12-25), on the page itself: ?projects=1, 2 or 3, with a small picker at the foot of the screen. Without it the page is
   as it was, and none of this is loaded. Once Rishav has chosen: that one's markup into index.html, its rules into style.css, and this file and its .css go. */
(() => {
  const NAMES = ['Two shores', 'One at a time', 'Index'];
  const WORK = [
    { key: 'ez', name: 'EZ Brow &amp; Beauty', line: 'Brand and UX system for a family-run salon', role: 'Design Lead', href: 'https://rishavux.github.io/ez-case-study/',
      img: 'images/projects/ez-brow.webp', size: [900, 620], alt: 'Three phones showing the EZ Brow &amp; Beauty app: its services, its home page and a facial being added to the basket' },
    { key: 'pp', name: 'PropertyPixel', line: 'UX audit and redesign of an AI-native SaaS product', role: 'UX Designer', href: 'https://rishavux.github.io/pp-case-study/',
      img: 'images/projects/propertypixel.webp', size: [1600, 875], alt: 'PropertyPixel on a desktop, a laptop and a phone: the photo studio and the home page' },
  ];
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'projects-options.css'; document.head.append(css);
  const part = document.getElementById('projects'), list = document.createElement('div'); part.append(list);
  const card = ({ key, name, line, role, href, img, size, alt }) => `
    <article class="work work-${key}">
      <div class="work-text">
        <h3><a href="${href}">${name}</a></h3>
        <p class="work-line">${line}</p>
        <p class="work-facts">${role}<span>Solo</span><span>2026</span></p>
        <p class="work-go" aria-hidden="true">View case study <i>→</i></p>
      </div>
      <div class="work-pic"><img src="${img}" width="${size[0]}" height="${size[1]}" alt="${alt}" loading="lazy" decoding="async"></div>
    </article>`;
  list.innerHTML = WORK.map(card).join('');

  const picker = document.createElement('div'); picker.className = 'works-picker'; picker.setAttribute('role', 'group'); picker.setAttribute('aria-label', 'Layout of Projects');
  picker.innerHTML = NAMES.map((n, i) => `<button type="button"><b>${i + 1}</b> ${n}</button>`).join(''); document.body.append(picker);
  function show(n) {
    list.className = `works works-${n}`; [...picker.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === n)));
    const u = new URL(location); if (u.searchParams.get('projects') !== String(n)) { u.searchParams.set('projects', n); history.replaceState(null, '', u); }
  }
  [...picker.children].forEach((b, i) => { b.onclick = () => { show(i + 1); const top = part.querySelector('h2').getBoundingClientRect().top; if (top < 0) scrollBy(0, top - 160); }; });
  show(Math.min(3, Math.max(1, Math.round(Number(new URLSearchParams(location.search).get('projects'))) || 1)));

  // 3: the picture stays beside the pointer
  list.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = list.getBoundingClientRect(); list.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); list.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
})();

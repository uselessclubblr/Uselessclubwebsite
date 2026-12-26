// Shared helpers. Everything that comes from the sheet goes through esc() before it touches the page.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rs = (n) => '₹' + Number(n).toLocaleString('en-IN');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const link = (u) => (/^https:\/\//i.test(u || '') ? u : '');
const KIND = {
  rave: { one: 'Rave', many: 'Raves', img: 'disco', l: 'eyex', r: 'eyex' },
  party: { one: 'House party', many: 'House parties', img: 'balloon', l: 'eyearc', r: 'eyearc', light: true },
  dinner: { one: 'Dinner', many: 'Dinners', img: 'cloche', l: 'eyefork', r: 'eyeknife' },
  games: { one: 'Game night', many: 'Game nights', img: 'die', l: 'eyed3', r: 'eyed4', light: true },
};
const kind = (e) => KIND[e.format] || KIND.party;
const when = (e) => [e.date, e.time].filter(Boolean).join(', ') || 'Date coming soon';
const where = (e) => [e.venue, e.area].filter(Boolean).join(', ');
const post = async (url, data) => {
  try { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); }
  catch { return { ok: false, offline: true, error: 'No internet. Check your connection and try again.' }; }
};
const site = async () => { try { const r = await fetch('/api/site'); return await r.json(); } catch { return { ok: false, events: [], settings: {}, gallery: [] }; } };
let touched = 0;
const look = (cx, cy) => {
  $$('.eye').forEach((el) => { const b = el.getBoundingClientRect(), x = cx - b.left - b.width / 2, y = cy - b.top - b.height / 2, d = Math.hypot(x, y) || 1, r = Math.min(b.width * .1, d / 12); el.style.transform = `translate(${x / d * r}px,${y / d * r}px)`; });
  const f = $('.stage .face'); if (f) f.style.transform = `perspective(1400px) rotateY(${(cx / innerWidth * 2 - 1) * 7}deg) rotateX(${-(cy / innerHeight * 2 - 1) * 5}deg)`;
};
addEventListener('pointermove', (e) => { if (!calm()) { touched = Date.now(); look(e.clientX, e.clientY); } });
addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t && !calm()) { touched = Date.now(); look(t.clientX, t.clientY); } }, { passive: true });
addEventListener('pointerdown', (e) => { if (!calm()) { touched = Date.now(); look(e.clientX, e.clientY); } });
// Phones have no mouse, so the mascot looks around by itself until someone touches the screen
if (matchMedia('(hover: none)').matches && !calm() && $('.eye')) {
  const roam = (t) => { requestAnimationFrame(roam); if (document.hidden || Date.now() - touched < 1400 || (scrollY > innerHeight * 1.2 && scrollY < document.body.scrollHeight - innerHeight * 2)) return;
    look(innerWidth * (.5 + .7 * Math.sin(t / 1100) + .25 * Math.sin(t / 430)), innerHeight * (.45 + .42 * Math.sin(t / 1700 + 1))); };
  requestAnimationFrame(roam);
}
// One pop-up form for the waitlist and for hosting enquiries
function openForm({ title, note, kind: k, event, fields = '', done, button }) {
  const d = document.createElement('dialog');
  d.innerHTML = `<button class="x" type="button">Close</button><form><h2>${esc(title)}</h2><p style="margin:0">${esc(note)}</p><div><label for="f1">Your name</label><input id="f1" name="name" autocomplete="name" required maxlength="80"></div><div><label for="f2">WhatsApp number or email</label><input id="f2" name="contact" required maxlength="120"></div>${fields}<input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="err" role="alert"></p><button class="pill">${esc(button)}</button></form>`;
  document.body.append(d); d.showModal(); $('.x', d).onclick = () => d.close(); d.onclose = () => d.remove(); d.onclick = (e) => { if (e.target === d) d.close(); };
  $('form', d).onsubmit = async (e) => {
    e.preventDefault(); const b = $('.pill', d); b.disabled = true; $('.err', d).textContent = '';
    const r = await post('/api/say', { ...Object.fromEntries(new FormData(e.target)), kind: k, event }); b.disabled = false;
    if (!r.ok) { $('.err', d).textContent = r.error || 'That didn\'t send. Try again.'; return; }
    $('form', d).innerHTML = `<h2>${esc(done)}</h2><button type="button" class="pill">Close</button>`; $('.pill', d).onclick = () => d.close();
  };
}
const waitlist = (e) => openForm({ title: 'Be first to know', note: `We'll message you when tickets for ${e.name} open.`, kind: 'waitlist', event: e.id, done: 'Done. You\'ll hear from us first.', button: 'Tell me first' });
function foot(s) {
  const f = $('.base span:last-child'); if (!f) return;
  const ig = link(s.instagram); f.insertAdjacentHTML('afterbegin', (ig ? `<a href="${esc(ig)}" rel="noopener">Instagram</a>` : ''));
}
// Photos and reels live in Google Drive
const pic = (g) => `<button type="button" class="pic${g.video ? ' v' : ''}" aria-label="${g.video ? 'Play video' : 'Open photo'}${g.caption ? ': ' + esc(g.caption) : ''}"><img loading="lazy" alt="" referrerpolicy="no-referrer" src="https://drive.google.com/thumbnail?id=${encodeURIComponent(g.id)}&sz=w900"></button>`;
function wirePics(root, list) {
  $$('.pic', root).forEach((b, i) => { b.onclick = () => {
    const d = document.createElement('dialog'); d.id = 'view'; let n = i;
    const show = () => { const g = list[n], id = encodeURIComponent(g.id); d.innerHTML = `<button class="x" type="button">Close</button>${g.video ? `<iframe src="https://drive.google.com/file/d/${id}/preview" allow="autoplay; fullscreen" title="Video"></iframe>` : `<img alt="${esc(g.caption || 'Photo from the night')}" referrerpolicy="no-referrer" src="https://drive.google.com/thumbnail?id=${id}&sz=w1600">`}<div class="row"><button class="pill grey" type="button" data-d="-1">Back</button><a class="pill" href="https://drive.google.com/uc?export=download&id=${id}" rel="noopener">Download</a><button class="pill grey" type="button" data-d="1">Next</button></div>`;
      $('.x', d).onclick = () => d.close(); $$('[data-d]', d).forEach((x) => { x.onclick = () => { n = (n + +x.dataset.d + list.length) % list.length; show(); }; }); };
    show(); document.body.append(d); d.showModal(); d.onclose = () => d.remove(); d.onclick = (e) => { if (e.target === d) d.close(); };
    d.onkeydown = (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { n = (n + k + list.length) % list.length; show(); } };
  }; });
}

// Bottom dock: the mascot's eyes are the home button
if (($('.nav') || $('#pass')) && !/^\/(door|money)/.test(location.pathname)) {
  const items = [['/#nights', 'Nights'], ['/about', 'About'], ['/partners', 'Partner'], ['/find', 'My ticket']];
  document.body.insertAdjacentHTML('beforeend', `<nav class="dock" aria-label="Quick links"><a class="peek" href="/" aria-label="Home"><img class="eye" src="/assets/eyex.webp" alt=""><img class="eye" src="/assets/eyex.webp" alt=""></a>${items.map(([u, n]) => `<a href="${u}"${location.pathname === u ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`);
}

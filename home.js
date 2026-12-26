(async () => {
  // The slider: every face melts into the next, wherever the ball is
  const PARTS = [
    ['You know nobody.', 'Neither does anyone else.', 'dot', ['M70 136h60', 'M130 136h-60']],
    ['We break the ice.', 'Awkward for one minute. Then somebody says something ridiculous.', 'x', ['M64 126q36 26 74 -4', 'M138 122q-38 30 -74 4']],
    ['The games get silly.', 'A new one every 20 to 30 minutes. Nobody is good at them.', 'arc', ['M58 118h84', 'M142 118q-42 56 -84 0']],
    ['One of you wins cash.', 'Last round: how much did you learn about each other?', 'ring', ['M82 136a18 20 0 0 1 36 0', 'M118 136a18 20 0 0 1 -36 0']],
    ['You know everybody.', 'Goodies for all of you, and a reel of the whole night.', 'arc', ['M48 112h104', 'M152 112q-52 84 -104 0']]];
  const EYES = { dot: (x) => [`M${x} 80h.01`, `M${x} 80h.01`], x: (x) => [`M${x - 11} 90l22 -22`, `M${x - 11} 68l22 22`], arc: (x) => [`M${x - 14} 86q7 -12 14 -12`, `M${x} 74q7 0 14 12`], ring: (x) => [`M${x} 90a14 14 0 0 1 0 -28`, `M${x} 62a14 14 0 0 1 0 28`] };
  const pen = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dots = (d) => { pen.setAttribute('d', d); const l = pen.getTotalLength(); return Array.from({ length: 21 }, (_, i) => { const p = pen.getPointAtLength(l * i / 20); return [p.x, p.y]; }); };
  const SHAPES = PARTS.map((p) => [...EYES[p[2]](65), ...EYES[p[2]](135), ...p[3]].map(dots)), draw = (p) => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('');
  const range = $('input[type=range]'), box = $('#n-words'), ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t));
  box.innerHTML = PARTS.map((p) => `<div><h2 class="big">${p[0]}</h2><p>${p[1]}</p></div>`).join('');
  const face = (v) => {
    const i = Math.min(3, Math.floor(v)), t = ease(v - i), s = SHAPES[i].map((l, n) => l.map((q, m) => [q[0] + (SHAPES[i + 1][n][m][0] - q[0]) * t, q[1] + (SHAPES[i + 1][n][m][1] - q[1]) * t]));
    $('#n-eyes').setAttribute('d', s.slice(0, 4).map(draw).join('')); $('#n-mouth').setAttribute('d', draw([...s[4], ...s[5]]) + 'Z');
    [...box.children].forEach((el, n) => { const d = v - n, a = ease(clamp((.51 - Math.abs(d)) / .1)); el.style.opacity = a; el.style.transform = `translateY(${(-d * 56).toFixed(1)}px)`; el.setAttribute('aria-hidden', Math.round(v) !== n); });
  };
  // The ball leads, the face follows on a soft spring, so it squashes and leans as you drag
  let goal = 1, pos = 1, vel = 0, run = false, then = 0; const blob = $('.blob');
  const roll = (now) => {
    const dt = Math.min(.034, (now - then) / 1000 || .016); then = now; for (let n = 0; n < 4; n++) { vel += ((goal - pos) * 70 - vel * 13) * dt / 4; pos += vel * dt / 4; }
    const p = Math.max(0, Math.min(4, pos)), over = pos - p, sq = Math.min(.09, Math.abs(vel) * .03), hop = Math.abs(Math.sin(p * Math.PI)); face(p); if (!calm()) blob.style.transform = `translateY(${(-hop * 16).toFixed(1)}px) rotate(${(Math.max(-9, Math.min(9, vel * 2.4)) + over * 20).toFixed(2)}deg) scale(${(1 + sq).toFixed(3)},${(1 - sq + hop * .03).toFixed(3)})`;
    $('#n-face').setAttribute('transform', `translate(${(25 + (p - 2) * 3 + Math.max(-7, Math.min(7, vel * 2))).toFixed(2)} ${(6 - hop * 3).toFixed(2)})`);
    if (Math.abs(goal - pos) < .0005 && Math.abs(vel) < .002) { pos = goal; vel = 0; run = false; return; } requestAnimationFrame(roll);
  };
  const go = (v) => { goal = v; range.setAttribute('aria-valuetext', PARTS[Math.round(v)][0]); if (calm()) { pos = v; vel = 0; } if (!run) { run = true; then = performance.now(); requestAnimationFrame(roll); } };
  range.oninput = () => go(+range.value);
  // Let go between two lines and the ball glides on to the nearer one, so there is always something to read
  range.onchange = () => { const v = +range.value, n = Math.round(v); if (Math.abs(v - n) < .4) return; const a = v, b = n + Math.sign(v - n) * .36, t0 = performance.now(), f = (now) => { if (+range.value !== +lastv) return; const t = clamp((now - t0) / 320); range.value = a + (b - a) * ease(t); lastv = range.value; go(+lastv); if (t < 1) requestAnimationFrame(f); }; let lastv = range.value; requestAnimationFrame(f); };
  range.onkeydown = (e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); range.value = Math.max(0, Math.min(4, Math.round(+range.value) + k)); go(+range.value); };
  go(1); face(1);

  let data = { events: [], settings: {}, gallery: [] }, mood = 'rave';
  const act = (e, small) => e.status === 'open' ? { t: small ? 'Get it' : 'Tear it off', go: () => { location.href = '/book?e=' + encodeURIComponent(e.id); } } : { t: small && e.status === 'soldout' ? 'Join waitlist' : 'Tell me first', go: () => waitlist(e) };
  const next = (k) => { const l = data.events.filter((e) => e.format === k && e.status !== 'past'); return l.find((e) => e.status === 'open') || l[0] || { id: k, format: k, status: 'soon', name: KIND[k].one }; };
  function setMood(k, feed) {
    mood = k; const m = KIND[k], e = next(k), a = act(e);
    $('.stage').classList.toggle('light', !!m.light); $('.prop').src = `/assets/${m.img}.webp`;
    $('.stage .eye.l').src = `/assets/${m.l}.webp`; $('.stage .eye.r').src = `/assets/${m.r}.webp`;
    $('#t-name').textContent = e.name; $('#t-when').textContent = e.status === 'soldout' ? 'Sold out' : when(e) + (e.venue ? ' at ' + e.venue : ''); $('#t-go').textContent = a.t; $('#t-go').onclick = a.go;
    $$('.moods button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
    if (feed && !calm()) $('.tick').animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  $('.moods').innerHTML = Object.entries(KIND).map(([k, m]) => `<button type="button" data-k="${k}">${m.many}</button>`).join('');
  $$('.moods button').forEach((b) => { b.onclick = () => setMood(b.dataset.k, true); });
  Object.values(KIND).forEach((m) => [m.img, m.l, m.r].forEach((n) => { new Image().src = `/assets/${n}.webp`; }));
  setMood('rave');
  $('#hostbtn').onclick = () => openForm({ title: 'Host a night', note: 'Tell us about your place and we\'ll get back to you.', kind: 'enquire', button: 'Send it', done: 'Sent. We\'ll talk soon.',
    fields: '<div><label for="f3">Where is it?</label><input id="f3" name="place" maxlength="120"></div><div><label for="f4">Anything else?</label><textarea id="f4" name="message" rows="3" maxlength="1500"></textarea></div>' });

  data = await site(); const s = data.settings || {};
  if (!data.events.length) data.events = Object.entries(KIND).map(([k, m]) => ({ id: k, status: 'soon', format: k, name: 'Useless ' + ({ rave: 'Rave', party: 'House Party', dinner: 'Dinner', games: 'Game Night' })[k] }));
  if (s.headline) $('#headline').textContent = s.headline;
  const live = data.events.filter((e) => e.status !== 'past').sort((a, b) => (b.status === 'open') - (a.status === 'open'));
  $('.cards').innerHTML = live.map((e, i) => {
    const m = kind(e), left = (e.passes || []).filter((p) => !p.soldout), min = left.length ? Math.min(...left.map((p) => p.price)) : null, w = where(e);
    const top = e.status === 'soldout' ? 'Sold out' : e.status !== 'open' ? 'Soon' : (left.length > 1 ? '<small>from</small>' : '') + (min ? rs(min) : 'Free');
    return `<article class="card ${KIND[e.format] ? e.format : 'party'}"><div class="main"><div class="kind">${esc(m.one)}${e.few ? ', last few' : ''}</div><div><h3>${esc(e.name)}</h3>${e.line ? `<p>${esc(e.line)}</p>` : ''}<p>${esc(when(e))}${w ? ' at ' + esc(w) : ''}</p></div></div><img class="obj" src="/assets/${m.img}.webp" alt="" loading="lazy"><div class="stub"><div>${top}</div><button class="pill" type="button" data-i="${i}" aria-label="${esc(act(e, true).t + ': ' + e.name)}">${act(e, true).t}</button></div></article>`;
  }).join('') || '<p>New nights are on the way.</p>';
  $$('.cards .pill').forEach((b) => { b.onclick = act(live[b.dataset.i], true).go; });
  setMood(mood);
  if (data.gallery.length) {
    $$('[data-photos],#photos').forEach((x) => { x.hidden = false; });
    const g = data.gallery, pick = [...g.filter((x) => x.video).slice(0, 1), ...g.filter((x) => !x.video)].slice(0, 3);
    $('.pics').innerHTML = pick.map(pic).join(''); wirePics($('.pics'), pick);
  }
  const faq = [['Do I need to bring friends?', 'No. Most people come alone.'], ['How do the games work?', 'A new silly one every 20 to 30 minutes. Joining in is up to you.'], s.ticket_covers && ['What does a ticket cover?', s.ticket_covers], ['How do I win the cash?', 'Stand out in the games, then show how much you learned about everyone.' + (s.prize ? ` The prize is ${s.prize}.` : '')], s.refund_rule && ['Can I get a refund?', s.refund_rule]].filter(Boolean);
  $('#faq').innerHTML = faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  foot(s);
})();

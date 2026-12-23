(async () => {
  const PARTS = [
    ['You know nobody.', 'Neither does anyone else.', 'M66 80h.1M134 80h.1', 'M70 136h60', 0],
    ['We break the ice.', 'Awkward for one minute. Then somebody says something ridiculous.', 'M54 68l22 22M76 68l-22 22M124 68l22 22M146 68l-22 22', 'M64 126q36 26 74 -4', 0],
    ['The games get silly.', 'A new one every 20 to 30 minutes. Nobody is good at them.', 'M52 86q14 -24 28 0M120 86q14 -24 28 0', 'M58 118q42 56 84 0z', 1],
    ['One of you wins cash.', 'Last round: how much did you learn about each other?', 'M66 62a14 14 0 1 0 .1 0M134 62a14 14 0 1 0 .1 0', 'M100 116a18 20 0 1 0 .1 0', 1],
    ['You know everybody.', 'Goodies for all of you, and a reel of the whole night.', 'M52 86q14 -24 28 0M120 86q14 -24 28 0', 'M48 112q52 84 104 0z', 1]];
  const part = (i) => { const p = PARTS[i]; $('#n-title').textContent = p[0]; $('#n-text').textContent = p[1]; $('#n-eyes').setAttribute('d', p[2]); $('#n-mouth').setAttribute('d', p[3]); $('#n-mouth').setAttribute('fill', p[4] ? '#111' : 'none'); };
  const range = $('input[type=range]'); range.oninput = () => part(+range.value); part(1);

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

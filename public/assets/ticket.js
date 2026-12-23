(async () => {
  const t = new URLSearchParams(location.search).get('t') || '', B = $('#body'), say = (x) => { $('#say').textContent = x; };
  const msg = (h, a, b) => { say(h); B.innerHTML = `<div class="acts" style="margin-top:20px"><p>${a}</p>${b}</div>`; };
  let r; try { r = await (await fetch('/api/ticket?t=' + encodeURIComponent(t))).json(); } catch { r = { error: 'later' }; }
  if (!r.ok) return r.error === 'later' ? (msg('Hmm.', 'We couldn\'t load your ticket. Your booking is safe.', '<button class="pill" type="button">Try again</button>'), $('.pill', B).onclick = () => location.reload()) : msg('Nope.', 'We don\'t know this ticket. Use the link from your email.', '<a class="pill" href="/contact">Send my ticket again</a>');
  const k = r.ticket, all = k.used >= k.people, some = k.used > 0 && !all;
  if (k.status !== 'PAID') return msg('Not valid', k.status === 'PENDING' ? 'This ticket hasn\'t been paid for.' : 'This ticket was cancelled.', '<a class="pill" href="/">See all nights</a>');
  $('.test').hidden = !k.test; say(all ? 'Yum.' : 'You\'re in!'); if (all) { $('#pass').classList.add('used'); $$('.eye').forEach((e) => { e.src = '/assets/eyearc.webp'; }); }
  const url = location.origin + '/ticket?t=' + t, q = qrcode(0, 'M'); q.addData(url); q.make();
  const people = `${k.people} ${k.people > 1 ? 'people' : 'person'}`;
  B.innerHTML = `<div class="paper"><div class="p1"><div class="d">${esc(k.event)}</div><div style="margin-top:6px">${esc(when(k))}${where(k) ? '<br>' + esc(where(k)) : ''}</div></div><div class="p2">${all ? `<div class="torn"><div class="d">Torn. You're inside.</div><p style="margin:12px 0 0;font-weight:400">Checked in ${esc(k.at)}</p></div>` : `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`}${esc(k.name)}<br>${esc(k.pass)}, ${people}${some ? `<br>${k.used} of ${k.people} already in` : ''}<small>Ticket ${esc(k.id)}</small></div></div>
  <div class="acts">${all ? '<a class="pill" href="/#nights">Book the next one</a><p>This ticket can\'t be used again.</p>' : '<a class="pill" rel="noopener" target="_blank">Share on WhatsApp</a><button class="pill grey" type="button">Save to phone</button><p>Show this at the door. One scan and he eats it.</p>'}</div>`;
  const svg = $('.qr svg'); if (svg) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code for the door'); }
  if (all) return;
  $('.acts .pill').href = 'https://wa.me/?text=' + encodeURIComponent(`My ${k.event} ticket: ${url}`);
  $('.acts button').onclick = async () => {
    await Promise.all(['60px Bagel', '500 38px Figtree', '600 44px Figtree'].map((f) => document.fonts.load(f, 'Aa₹'))); const c = document.createElement('canvas'); c.width = 1080; c.height = 1500; const x = c.getContext('2d');
    x.fillStyle = '#D4FF00'; x.fillRect(0, 0, 1080, 1500); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(90, 90, 900, 1320, 60); x.fill(); x.fillStyle = '#111'; x.textAlign = 'center';
    const line = (s, y, f, max = 800) => { x.font = f; x.fillText(s, 540, y, max); };
    line('useless club', 190, '52px Bagel'); line(k.event, 310, '80px Bagel'); line(when(k), 380, '500 38px Figtree'); line(where(k), 432, '500 38px Figtree');
    const n = q.getModuleCount(), z = Math.floor(660 / n), o = (1080 - z * n) / 2; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(o + j * z, 490 + i * z, z, z);
    line(k.name, 1240, '600 44px Figtree'); line(`${k.pass}, ${people}`, 1296, '500 38px Figtree'); line(k.test ? 'TEST TICKET' : k.id, 1350, '500 34px Figtree');
    c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `useless-club-${k.id}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  };
})();

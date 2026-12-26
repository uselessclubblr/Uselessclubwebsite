(async () => {
  let timer = 0;
  // Step 1: pay the UPI QR, then type the reference number
  function payUp(k) {
    const p = k.pay, again = k.status === 'REJECTED', u = 'upi://pay?' + [['pa', p.upi], ['pn', p.name], ['am', p.amount.toFixed(2)], ['cu', 'INR'], ['tn', k.id]].map(([a, b]) => a + '=' + encodeURIComponent(b)).join('&').replace('%40', '@');
    const q = qrcode(0, 'M'); q.addData(u); q.make(); say(again ? 'Hmm.' : 'Pay me');
    B.innerHTML = `<div class="paper"><div class="p1"><div class="d">${rs(p.amount)}</div><div style="margin-top:6px">${esc(k.event)}<br>${esc(k.pass)}, ${k.people} ${k.people > 1 ? 'people' : 'person'}</div></div><div class="p2"><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>Paying ${esc(p.name)}<small style="overflow-wrap:anywhere">${esc(p.upi)}</small></div></div>
    <form class="acts" style="gap:16px">${again ? '<p class="err">We couldn\'t find that payment. Check the 12-digit number and send it again. Don\'t pay twice.</p>' : '<p id="hold"></p>'}
    ${p.merchant ? `<a class="pill" id="app" href="${esc(u)}">Open my UPI app</a>` : `<p>1. Copy the UPI ID. 2. Open your UPI app and pay ${rs(p.amount)} to it. 3. Come back and type the reference number.</p>`}<p>Your ticket ID is <strong>${esc(k.id)}</strong>. Keep it.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="pill grey" type="button" id="cp" style="padding:16px 8px">Copy UPI ID</button><button class="pill grey" type="button" id="sv" style="padding:16px 8px">Save QR</button></div>
    <p style="font-size:16px">You can also save the QR and scan it, or scan it from another phone. Pay exactly ${rs(p.amount)}.</p>
    <div style="text-align:left"><label for="utr">Paid? Type the 12-digit UPI reference number</label><input id="utr" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="Also called UTR"></div><p class="err" role="alert" id="ue" style="color:#FFB4A8"></p><button class="pill" id="done">I've paid</button></form>`;
    const svg = $('.qr svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'UPI payment QR code');
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(p.upi); $('#cp').textContent = 'Copied'; } catch { $('#cp').textContent = p.upi; } };
    $('#sv').onclick = () => { const n = q.getModuleCount(), z = Math.floor(900 / (n + 8)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = z * (n + 8); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * z, (i + 4) * z, z, z); const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'pay-useless-club.png'; a.click(); };
    const end = Date.now() + p.left * 1000, H = $('#hold');
    if (H) { const show = () => { const m = Math.ceil((end - Date.now()) / 60000); H.textContent = m > 0 ? `We're holding your spot for ${m} more minute${m > 1 ? 's' : ''}.` : 'Your hold ran out. If you haven\'t paid yet, go back and book again. If you have, send the number below.'; if ($('#app')) $('#app').hidden = m <= 0; }; show(); timer = setInterval(show, 10000); }
    $('form', B).onsubmit = async (e) => {
      e.preventDefault(); const v = $('#utr').value.replace(/\s/g, ''), b = $('#done'), er = $('#ue');
      if (!/^\d{12}$/.test(v)) { er.textContent = 'It has exactly 12 digits. Look for "UPI ref", "UTR" or "UPI transaction ID" in your app.'; return; }
      b.disabled = true; er.textContent = ''; const r = await post('/api/claim', { t, utr: v }); b.disabled = false;
      if (!r.ok) { er.textContent = r.error; return; } clearInterval(timer); location.reload();
    };
  }
  // Step 2: wait for a person to confirm it. The page checks by itself.
  function waiting(k) {
    say('Checking');
    B.innerHTML = `<div class="paper"><div class="p1"><div class="d">${esc(k.event)}</div><div style="margin-top:6px">${esc(k.pass)}, ${rs(k.amount)}</div></div><div class="p2" role="status"><div class="torn"><div class="d">We're checking your payment.</div></div>${esc(k.name)}<small>UPI reference ${esc(k.utr)}</small><small>Ticket ${esc(k.id)}</small></div></div><div class="acts"><p>Your spot is safe. A real person checks this, so it can take a little while. Your QR ticket opens here, and we'll email it too. You can close this page.</p></div>`;
    const look = async () => { if (!document.hidden) try { const r = await (await fetch('/api/ticket?t=' + encodeURIComponent(t))).json(); if (r.ok && r.ticket.status !== 'CHECK') return location.reload(); } catch {} setTimeout(look, 20000); };
    setTimeout(look, 20000);
  }
  const t = new URLSearchParams(location.search).get('t') || '', B = $('#body'), say = (x) => { $('#say').textContent = x; };
  const msg = (h, a, b) => { say(h); B.innerHTML = `<div class="acts" style="margin-top:20px"><p>${a}</p>${b}</div>`; };
  let r; try { r = await (await fetch('/api/ticket?t=' + encodeURIComponent(t))).json(); } catch { r = { error: 'later' }; }
  if (!r.ok) return r.error === 'later' ? (msg('Hmm.', 'We couldn\'t load your ticket. Your booking is safe.', '<button class="pill" type="button">Try again</button>'), $('.pill', B).onclick = () => location.reload()) : msg('Nope.', 'We don\'t know this ticket. Use the link from your email.', '<a class="pill" href="/contact">Send my ticket again</a>');
  const k = r.ticket, all = k.used >= k.people, some = k.used > 0 && !all;
  if (k.pay) return payUp(k);
  if (k.status === 'CHECK') return waiting(k);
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

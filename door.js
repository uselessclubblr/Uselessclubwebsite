(() => {
  const D = $('#door'); let pin = '', events = [], ev = null, stream = null, busy = false, last = '', lastAt = 0, pass = 0, cash = 'UPI';
  try { pin = sessionStorage.getItem('uc-pin') || ''; } catch {}
  const call = (o) => post('/api/door', { pin, event: ev && ev.id, ...o });
  function login(msg = '') {
    stop(); D.innerHTML = `<h1>Door</h1><form style="display:grid;gap:14px"><div><label for="p">Door PIN</label><input id="p" type="password" inputmode="numeric" autocomplete="off" required></div><p class="err" role="alert">${esc(msg)}</p><button class="pill">Open the door</button></form>`;
    $('form').onsubmit = (e) => { e.preventDefault(); pin = $('#p').value.trim(); start(); }; $('#p').focus();
  }
  async function start() {
    const r = await call({ do: 'start' }); if (!r.ok) return login(r.error);
    try { sessionStorage.setItem('uc-pin', pin); } catch {}
    events = r.events; if (!events.length) return login('There are no nights in the sheet yet.'); ev = ev || events[0]; draw(); stats();
  }
  function draw() {
    D.innerHTML = `<div class="bar"><select aria-label="Night">${events.map((e) => `<option value="${esc(e.id)}"${e === ev ? ' selected' : ''}>${esc(e.name)}${e.date ? ', ' + esc(e.date) : ''}</option>`).join('')}</select><button class="pill grey" id="out" type="button">Lock</button></div>
    <div class="count"><div><b id="in">0</b>inside</div><div><b id="sold">0</b>sold</div></div><div class="hit" id="hit" role="status" hidden></div>
    <div class="cam"><video playsinline muted hidden></video><p><button class="pill" id="cam" type="button">Start scanning</button></p></div>
    <div><label for="q">Phone died? Find them by name, number or ticket ID</label><input id="q" type="search" autocomplete="off"><div class="list"></div></div>
    <details id="new"><summary style="font-size:24px">Sell a ticket at the door</summary><form style="margin-top:16px"><div class="seg" id="ps" role="group" aria-label="Ticket"></div><div class="seg" id="ms" role="group" aria-label="Paid with"></div><div><label for="nn">Name</label><input id="nn" maxlength="80" autocomplete="off"></div><label style="display:flex;gap:10px;align-items:center;margin:0"><input type="checkbox" id="li" checked style="width:24px;height:24px">Let them in now</label><p class="err" role="alert"></p><button class="pill">Make ticket</button></form></details>`;
    $('select').onchange = (e) => { ev = events.find((x) => x.id === e.target.value); pass = 0; draw(); stats(); if (stream) { stop(); cam(); } };
    $('#out').onclick = () => { pin = ''; try { sessionStorage.removeItem('uc-pin'); } catch {} login(); };
    $('#cam').onclick = cam; let tm; $('#q').oninput = () => { clearTimeout(tm); tm = setTimeout(search, 350); };
    segs(); $('#new form').onsubmit = make;
  }
  function segs() {
    const p = ev.passes; $('#ps').innerHTML = p.length ? p.map((x, i) => `<button type="button" aria-pressed="${i === pass}">${esc(x.name)}<br>${rs(x.price)}</button>`).join('') : '<span>Add prices in the Passes tab first.</span>';
    $('#ms').innerHTML = ['UPI', 'Cash'].map((x) => `<button type="button" aria-pressed="${x === cash}">${x}</button>`).join('');
    $$('#ps button').forEach((b, i) => { b.onclick = () => { pass = i; segs(); }; }); $$('#ms button').forEach((b) => { b.onclick = () => { cash = b.textContent; segs(); }; });
  }
  const count = (s) => { if (s && s.ok && $('#in')) { $('#in').textContent = s.inside; $('#sold').textContent = s.sold; } };
  const stats = async () => count(await call({ do: 'stats' }));
  function hit(r, ref) {
    const H = $('#hit'), t = r.ticket; H.hidden = false; H.className = 'hit ' + (r.ok ? r.state : 'bad');
    H.innerHTML = `<h2>${esc(r.ok ? r.title : r.error)}</h2>${t ? `<p><strong>${esc(t.name)}</strong>, ${esc(t.pass)}<br>${t.used} of ${t.people} in${r.state === 'used' && t.at ? ', at ' + esc(t.at) : ''}${r.title === 'Wrong night' ? '<br>This is for ' + esc(t.event) : ''}</p>` : ''}<div class="btns"></div>`;
    const B = $('.btns', H);
    if (r.state === 'ask') { const left = t.people - t.used; for (let n = 1; n <= Math.min(left, 8); n++) { const b = document.createElement('button'); b.className = 'pill'; b.type = 'button'; b.textContent = n === left ? `All ${n}` : `Just ${n}`; b.onclick = () => { $$('button', B).forEach((x) => { x.disabled = true; }); admit({ ...ref, n }); }; B.append(b); } }
    if (r.token) { const a = document.createElement('a'); a.className = 'pill dark'; a.rel = 'noopener'; a.target = '_blank'; a.textContent = 'Send ticket on WhatsApp'; a.href = 'https://wa.me/?text=' + encodeURIComponent(`Your ${t.event} ticket: ${location.origin}/ticket?t=${r.token}`); B.append(a); }
    count(r.stats); if (navigator.vibrate) navigator.vibrate(r.state === 'in' ? 80 : [80, 60, 80]); H.scrollIntoView({ block: 'nearest' });
  }
  async function admit(ref) { if (busy) return; busy = true; const r = await call({ do: 'admit', ...ref }); busy = false; if (r.auth) return login(r.error); hit(r, ref); }
  async function search() {
    const q = $('#q').value, r = await call({ do: 'search', q }), L = $('.list'); if (q !== $('#q').value) return;
    L.innerHTML = r.ok ? r.list.map((t) => `<button type="button"><span>${esc(t.name)}<br><small>${esc(t.pass)}, ${esc(t.id)}</small></span><span>${t.used} of ${t.people} in</span></button>`).join('') || (q.length > 1 ? '<p>Nobody by that name tonight.</p>' : '') : esc(r.error);
    $$('button', L).forEach((b, i) => { b.onclick = () => admit({ id: r.list[i].id }).then(search); });
  }
  let key = '';
  async function make(e) {
    e.preventDefault(); const f = e.target, b = $('.pill', f), er = $('.err', f), p = ev.passes[pass]; er.textContent = ''; if (!p) return; b.disabled = true;
    key = key || crypto.randomUUID(); const r = await call({ do: 'create', key, pass: p.name, name: $('#nn').value, pay: cash, letin: $('#li').checked }); b.disabled = false;
    if (!r.ok) { er.textContent = r.error; return; } key = ''; $('#nn').value = ''; hit(r);
  }
  function stop() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; }
  async function cam() {
    const v = $('.cam video'), P = $('.cam p');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { P.innerHTML = 'The camera is blocked. Allow it in the browser settings, or find people by name below.'; return; }
    v.srcObject = stream; v.hidden = false; P.hidden = true; await v.play();
    let det = null; if ('BarcodeDetector' in window) try { det = new BarcodeDetector({ formats: ['qr_code'] }); } catch {}
    if (!det && !window.jsQR) await new Promise((ok) => { const s = document.createElement('script'); s.src = '/assets/jsqr.js'; s.onload = s.onerror = ok; document.head.append(s); });
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), mine = stream;
    (async function loop() {
      if (stream !== mine) return;
      if (!busy && v.readyState > 1) { let s = '';
        try { if (det) { const f = await det.detect(v); s = f[0] ? f[0].rawValue : ''; } else if (window.jsQR) { const k = Math.min(1, 640 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; x.drawImage(v, 0, 0, c.width, c.height); const f = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); s = f ? f.data : ''; } } catch {}
        if (s && (s !== last || Date.now() - lastAt > 6000)) { last = s; lastAt = Date.now(); await admit({ t: s }); } else if (s) lastAt = Date.now(); }
      setTimeout(loop, 160);
    })();
  }
  if (pin) start(); else login();
})();

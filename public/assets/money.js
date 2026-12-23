(() => {
  const D = $('#door'); let pin = ''; try { pin = sessionStorage.getItem('uc-money') || ''; } catch {}
  const call = (o) => post('/api/money', { pin, ...o });
  function login(m = '') {
    D.innerHTML = `<h1>Payments</h1><form style="display:grid;gap:14px"><div><label for="p">Payments PIN</label><input id="p" type="password" inputmode="numeric" autocomplete="off" required></div><p class="err" role="alert">${esc(m)}</p><button class="pill">Open</button></form>`;
    $('form').onsubmit = (e) => { e.preventDefault(); pin = $('#p').value.trim(); load(); }; $('#p').focus();
  }
  async function load(note = '') {
    const r = await call({ do: 'list' }); if (!r.ok) return r.auth || !$('#list') ? login(r.error) : ($('#say').textContent = r.error);
    try { sessionStorage.setItem('uc-money', pin); } catch {}
    D.innerHTML = `<div class="bar" style="justify-content:space-between"><h1>${r.list.length ? r.list.length + ' to check' : 'All checked'}</h1><button class="pill grey" type="button" id="re">Refresh</button></div><p style="margin:0">Open your bank or UPI app and find the same amount and reference number. Don't trust a screenshot.</p><p class="err" id="say" role="status" style="color:#D4FF00">${esc(note)}</p><div id="list" style="display:grid;gap:14px">${r.list.map((x) => `<article class="hit"><h2>${rs(x.amount)}</h2><p style="font-size:22px;font-weight:600;letter-spacing:.04em">${esc(x.utr)}</p><p>${esc(x.name)}, ${esc(x.phone)}<br>${esc(x.event)}, ${esc(x.pass)}<br>Payment note: ${esc(x.id)}</p>${x.note ? `<p class="err">${esc(x.note)}</p>` : ''}<div class="btns"><button class="pill" type="button" data-do="yes">Money is in</button><button class="pill grey" type="button" data-do="no">Can't find it</button></div></article>`).join('')}</div>`;
    $('#re').onclick = () => load();
    $$('article').forEach((a, i) => $$('button', a).forEach((b) => { b.onclick = async () => {
      const x = r.list[i], yes = b.dataset.do === 'yes';
      if (!yes && b.textContent !== 'Tap again to refuse') { b.textContent = 'Tap again to refuse'; return; }
      $$('button', a).forEach((z) => { z.disabled = true; }); const q = await call({ do: b.dataset.do, id: x.id });
      load(q.ok ? (yes ? `Ticket sent to ${x.name}.` : `${x.name} was asked to check the number.`) : q.error);
    }; }));
  }
  if (pin) load(); else login();
})();

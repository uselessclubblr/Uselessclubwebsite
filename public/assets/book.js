(async () => {
  const id = new URLSearchParams(location.search).get('e') || '', d = await site(), e = d.events.find((x) => x.id.toLowerCase() === id.toLowerCase());
  if (!e || e.status !== 'open' || !d.sales) { $('#no').hidden = false; if (e && e.status === 'soldout') $('#no-t').textContent = 'That night sold out.'; if (!d.ok && !d.events.length) { $('#no-t').textContent = 'We couldn\'t load that.'; $('#no-p').textContent = 'Check your internet and reload the page.'; } return; }
  const F = $('.form'), err = $('.err'), pay = $('#pay'); let p = e.passes.find((x) => !x.soldout) || e.passes[0], code = '', cost = p.price, busy = false;
  $('#b-img').src = `/assets/${kind(e).img}.webp`; $('#b-name').textContent = e.name; $('#b-when').innerHTML = esc(when(e)) + (where(e) ? '<br>' + esc(where(e)) : ''); document.title = `${e.name}. Useless Club`;
  const draw = () => {
    $('.types').innerHTML = e.passes.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${x === p}"${x.soldout ? ' disabled' : ''}>${esc(x.name)}<small>${x.soldout ? 'Sold out' : x.price ? rs(x.price) : 'Free'}</small></button>`).join('');
    $$('.types button').forEach((b) => { b.onclick = async () => { p = e.passes[b.dataset.i]; cost = p.price; draw(); if (code) await apply(); }; });
    $('#b-line').textContent = `${p.name} ticket, ${p.people} ${p.people > 1 ? 'people' : 'person'}`; $('#b-price').textContent = cost ? rs(cost) : 'Free'; if (!busy) pay.textContent = cost ? 'Pay ' + rs(cost) : 'Get my ticket';
  };
  async function apply() {
    code = F.coupon.value.trim(); if (!code) { cost = p.price; $('#cp-say').textContent = ''; draw(); return true; }
    const r = await post('/api/order', { quote: true, event: e.id, pass: p.name, coupon: code });
    if (r.ok) { cost = r.amount; $('#cp-say').textContent = cost < p.price ? `Nice. You save ${rs(p.price - cost)}.` : 'That code works.'; } else { code = ''; cost = p.price; $('#cp-say').textContent = r.error; }
    draw(); return r.ok;
  }
  $('#apply').onclick = apply; F.coupon.onkeydown = (x) => { if (x.key === 'Enter') { x.preventDefault(); apply(); } };
  try { const s = JSON.parse(sessionStorage.getItem('uc-me') || '{}'); ['name', 'phone', 'email'].forEach((k) => { if (s[k]) F[k].value = s[k]; }); } catch {}
  const rest = () => { busy = false; pay.disabled = false; draw(); }, wait = (t) => { busy = true; pay.disabled = true; pay.textContent = t; };
  const loadPay = () => new Promise((ok, no) => { if (window.Razorpay) return ok(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const go = (t) => { location.href = '/ticket?t=' + encodeURIComponent(t); };
  async function confirm(res) {                        // paid: keep trying until our server has made the ticket
    wait('Making your ticket');
    for (let i = 0; i < 6; i++) { const r = await post('/api/verify', res); if (r.ok) return go(r.token); if (!r.offline && r.error !== 'later') break; await new Promise((z) => setTimeout(z, 2500)); }
    err.textContent = `Your payment went through (${res.razorpay_payment_id}) but the ticket is taking longer than usual. It will be emailed to you. Don't pay again. If it isn't there in 15 minutes, write to us from the contact page.`; pay.textContent = 'Paid';
  }
  F.oninput = () => { if (!busy) err.textContent = ''; };
  F.onsubmit = async (ev) => {
    ev.preventDefault(); if (busy) return; err.textContent = '';
    if (F.coupon.value.trim() !== code && !(await apply())) return;
    const me = { name: F.name.value.trim(), phone: F.phone.value.trim(), email: F.email.value.trim() };
    const bad = me.name.length < 2 ? ['name', 'Type your name.'] : !/^[6-9]\d{9}$/.test(me.phone.replace(/\D/g, '').slice(-10)) ? ['phone', 'Type a 10-digit mobile number.'] : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(me.email) ? ['email', 'Check your email address.'] : 0;
    if (bad) { err.textContent = bad[1]; F[bad[0]].focus(); return; }
    try { sessionStorage.setItem('uc-me', JSON.stringify(me)); } catch {}
    wait('One second');
    const o = await post('/api/order', { ...me, event: e.id, pass: p.name, coupon: code });
    if (!o.ok) { err.textContent = o.error; return rest(); }
    if (o.token) return go(o.token);
    try { await loadPay(); } catch { err.textContent = 'The payment window didn\'t load. You were not charged. Try again.'; return rest(); }
    let paid = false;
    const rz = new Razorpay({ key: o.key, order_id: o.order, amount: o.amount, currency: 'INR', name: 'Useless Club', description: o.title, image: location.origin + '/assets/icon.png', prefill: { name: me.name, email: me.email, contact: '+91' + me.phone.replace(/\D/g, '').slice(-10) }, theme: { color: '#111111' }, retry: { enabled: true }, handler: (res) => { paid = true; confirm(res); }, modal: { ondismiss: () => { if (!paid) { err.textContent = 'Payment closed. You were not charged.'; rest(); } } } });
    rz.open();
  };
  if (d.upi) $('#how').textContent = 'You pay by UPI on the next screen. We check the payment, then your QR ticket opens and we email it too.';
  $('#book').hidden = false; draw();
})();

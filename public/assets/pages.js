(async () => {
  const w = $('#write'); if (w) w.onclick = () => openForm({ title: 'Write to us', note: 'Tell us what\'s up.', kind: 'enquire', button: 'Send it', done: 'Sent. We\'ll get back to you.', fields: '<div><label for="f4">Message</label><textarea id="f4" name="message" rows="4" required maxlength="1500"></textarea></div>' });
  const a = $('#again'); if (a) a.onsubmit = async (e) => { e.preventDefault(); const r = await post('/api/say', { kind: 'resend', email: a.email.value }); $('.err', a).textContent = r.ok ? 'If we have a ticket for that email, it\'s on its way.' : r.error; $('.err', a).style.color = r.ok ? '#D4FF00' : ''; };
  const s = (await site()).settings || {}; foot(s);
  $$('[data-s]').forEach((x) => { if (s[x.dataset.s]) x.textContent = s[x.dataset.s]; });
  const c = $('#contact'); if (c) { const l = []; if (s.legal_name) l.push(`<strong>${esc(s.legal_name)}</strong>`); if (s.address) l.push(esc(s.address)); if (s.email) l.push(`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`); if (s.phone) l.push(`<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a>`); if (l.length) c.innerHTML = `<p>${l.join('<br>')}</p>`; }
})();

import { json, fail, body, text, sheet, razorpay, keys, mode, who, hasSheet } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('Something looked wrong. Reload and try again.'); }
  if (!hasSheet()) return fail('Tickets aren\'t on sale yet.', 503);
  const d = { event: text(b.event, 40), pass: text(b.pass, 40), coupon: text(b.coupon, 30), ip: who(req), mode: mode(), gateway: !!keys().id };
  try {
    if (b.quote) return json(await sheet('hold', { ...d, quote: true }));
    d.name = text(b.name, 80); d.email = text(b.email); d.phone = text(b.phone, 20).replace(/\D/g, '').slice(-10);
    if (d.name.length < 2) return fail('Type your name.');
    if (!/^[6-9]\d{9}$/.test(d.phone)) return fail('Type a 10-digit mobile number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return fail('Check your email address.');
    const h = await sheet('hold', d);
    if (!h.ok) return fail(h.error, 409);
    if (h.free || h.upi) return json({ ok: true, token: h.token });
    let o;
    try {
      o = await razorpay('/orders', { amount: Math.round(h.amount * 100), currency: 'INR', receipt: h.id, notes: { ticket: h.id, night: d.event },
        payment: { capture: 'automatic', capture_options: { automatic_expiry_period: 12, manual_expiry_period: 7200, refund_speed: 'normal' } } });
      const a = await sheet('attach', { id: h.id, order: o.id }); if (!a.ok) throw new Error('attach');
    } catch (e) { console.error(e); await sheet('release', { id: h.id }).catch(() => {}); return fail('Payments are down for a moment. You were not charged. Try again.', 502); }
    return json({ ok: true, order: o.id, key: keys().id, amount: o.amount, title: h.event + ', ' + h.pass });
  } catch (e) { console.error(e); return fail('We couldn\'t reach the ticket desk. You were not charged. Try again.', 502); }
}

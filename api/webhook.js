// Razorpay calls this by itself, so a ticket is made even if the guest closes the page after paying.
import { json, fail, goodSignature, keys, settle } from '../lib/core.js';
export async function POST(req) {
  const raw = await req.text();
  if (!goodSignature(raw, req.headers.get('x-razorpay-signature'), keys().hook)) return fail('signature', 400);
  let e; try { e = JSON.parse(raw); } catch { return fail('bad'); }
  const p = e.payload?.payment?.entity;
  if (!['payment.captured', 'order.paid'].includes(e.event) || !p?.order_id) return json({ ok: true, skipped: true });
  try {
    const r = await settle(p.order_id, p.id);
    if (!r.ok) console.error('ticket not made', p.id, r.error);
    return r.ok || r.error !== 'server' ? json({ ok: true }) : fail('retry', 500);
  } catch (x) { console.error(x); return fail('retry', 500); }
}

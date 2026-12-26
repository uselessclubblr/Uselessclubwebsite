import { json, fail, body, text, goodSignature, keys, settle } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('bad'); }
  const o = text(b.razorpay_order_id, 60), p = text(b.razorpay_payment_id, 60);
  if (!goodSignature(o + '|' + p, b.razorpay_signature, keys().secret)) return fail('This payment could not be confirmed.', 400);
  try { const r = await settle(o, p); return r.ok ? json({ ok: true, token: r.token }) : fail(r.error, 409); }
  catch (e) { console.error(e); return fail('later', 502); }
}

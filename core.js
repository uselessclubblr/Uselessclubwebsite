import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const env = (k) => (process.env[k] || '').trim();
export const keys = () => ({ id: env('RAZORPAY_KEY_ID'), secret: env('RAZORPAY_KEY_SECRET'), hook: env('RAZORPAY_WEBHOOK_SECRET') });
export const mode = () => (keys().id.startsWith('rzp_live_') ? 'LIVE' : 'TEST');
export const hasSheet = () => !!(env('SHEET_URL') && env('SHEET_SECRET'));

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (error, status = 400) => json({ ok: false, error }, status);

// Ask the Google Sheet. The secret never reaches the browser.
export async function sheet(action, data = {}) {
  const r = await fetch(env('SHEET_URL'), {
    method: 'POST', redirect: 'follow', headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ ...data, action, secret: env('SHEET_SECRET') }), signal: AbortSignal.timeout(25000),
  });
  const t = await r.text();
  try { return JSON.parse(t); } catch { throw new Error('The sheet did not answer properly (' + r.status + ')'); }
}

export async function razorpay(path, body) {
  const k = keys();
  const r = await fetch((env('RAZORPAY_API_BASE') || 'https://api.razorpay.com/v1') + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: 'Basic ' + Buffer.from(k.id + ':' + k.secret).toString('base64'), 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Razorpay ' + r.status + ': ' + (j.error?.description || ''));
  return j;
}

export function goodSignature(text, signature, secret) {
  if (!secret || typeof signature !== 'string') return false;
  const a = Buffer.from(createHmac('sha256', secret).update(text).digest('hex')), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

// A short hash of the visitor's address, used only to slow down repeated tries.
export const who = (req) => createHash('sha256').update((req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim()).digest('hex').slice(0, 16);

export async function body(req) {
  const o = req.headers.get('origin'), h = req.headers.get('host');
  if (o && new URL(o).host !== h) throw new Error('origin');
  const t = await req.text();
  if (t.length > 8000) throw new Error('size');
  return JSON.parse(t);
}
export const text = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Called once Razorpay's signature checked out. Asks Razorpay itself what was paid before making a ticket.
export async function settle(orderId, paymentId) {
  const order = await razorpay('/orders/' + encodeURIComponent(orderId));
  let pay = await razorpay('/payments/' + encodeURIComponent(paymentId));
  if (pay.order_id !== order.id) throw new Error('payment does not belong to order');
  if (pay.status === 'authorized') pay = await razorpay('/payments/' + encodeURIComponent(paymentId) + '/capture', { amount: pay.amount, currency: pay.currency });
  if (pay.status !== 'captured' || pay.currency !== 'INR' || pay.amount < order.amount) return { ok: false, error: 'unpaid' };
  return sheet('issue', { id: order.receipt, order: order.id, payment: pay.id, paise: pay.amount, mode: mode() });
}

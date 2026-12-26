// "I've paid" with the UPI reference number. A person still has to confirm the money arrived.
import { json, fail, body, text, sheet, hasSheet, who } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('Reload and try again.'); }
  if (!hasSheet()) return fail('Try again in a moment.', 503);
  try { return json(await sheet('claim', { ip: who(req), t: text(b.t, 60), utr: text(b.utr, 30) })); }
  catch (e) { console.error(e); return fail('That didn\'t send. Your payment is safe. Try again.', 502); }
}

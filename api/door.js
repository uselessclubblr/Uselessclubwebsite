import { json, fail, body, text, sheet, hasSheet, who } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('bad'); }
  if (!hasSheet()) return fail('The Google Sheet isn\'t connected yet.', 503);
  if (!['start', 'stats', 'search', 'admit', 'create'].includes(b.do)) return fail('bad');
  try {
    return json(await sheet('door', { ip: who(req), pin: text(b.pin, 12), do: b.do, event: text(b.event, 40), t: text(b.t, 200), id: text(b.id, 20), n: Number(b.n) || 0, q: text(b.q, 60), pass: text(b.pass, 40), name: text(b.name, 80), pay: text(b.pay, 6), letin: !!b.letin, key: text(b.key, 40) }));
  } catch (e) { console.error(e); return fail('No answer from the sheet. Check the internet and try again.', 502); }
}

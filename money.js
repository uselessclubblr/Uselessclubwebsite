import { json, fail, body, text, sheet, hasSheet, who } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('bad'); }
  if (!hasSheet()) return fail('The Google Sheet isn\'t connected yet.', 503);
  if (!['list', 'yes', 'no'].includes(b.do)) return fail('bad');
  try { return json(await sheet('money', { ip: who(req), pin: text(b.pin, 12), do: b.do, id: text(b.id, 20) })); }
  catch (e) { console.error(e); return fail('No answer from the sheet. Check the internet and try again.', 502); }
}

import { json, fail, text, sheet, hasSheet } from '../lib/core.js';
export async function GET(req) {
  const t = text(new URL(req.url, 'http://x').searchParams.get('t') || '', 60);
  if (!hasSheet() || !/^UC-[A-Z0-9]{7}\.[\w-]{20}$/.test(t)) return fail('not found', 404);
  try { const r = await sheet('ticket', { t }); return json(r, r.ok ? 200 : 404); } catch (e) { console.error(e); return fail('later', 502); }
}

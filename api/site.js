import { json, sheet, hasSheet, keys } from '../lib/core.js';
import sample from '../lib/sample.js';
export async function GET() {
  let d = sample;
  if (hasSheet()) try { const r = await sheet('public'); if (r.ok) d = r; else console.error('sheet', r.error); } catch (e) { console.error(e); }
  return json({ ...d, sales: hasSheet() && !d.sample && (!!d.upi || !!keys().id) }, 200, { 'cache-control': d.sample ? 'public, s-maxage=10' : 'public, s-maxage=30, stale-while-revalidate=300' });
}

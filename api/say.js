// Waitlist, "host a night" enquiries, and "send me my ticket again".
import { json, fail, body, text, sheet, hasSheet, who } from '../lib/core.js';
export async function POST(req) {
  let b; try { b = await body(req); } catch { return fail('Reload and try again.'); }
  if (b.website) return json({ ok: true });                 // hidden field only bots fill in
  if (!hasSheet()) return fail('Sign-ups open very soon. Try again in a bit.', 503);
  const ip = who(req), name = text(b.name, 80), contact = text(b.contact);
  try {
    if (b.kind === 'resend') { const email = text(b.email); if (!email.includes('@')) return fail('Check your email address.'); return json(await sheet('resend', { ip, email })); }
    if (b.kind === 'find') return json(await sheet('find', { ip, id: text(b.id, 20), who: text(b.who) }));
    if (name.length < 2) return fail('Type your name.');
    if (contact.length < 6) return fail('Type a number or email we can reach you on.');
    if (b.kind === 'waitlist') return json(await sheet('waitlist', { ip, name, contact, event: text(b.event, 60) }));
    if (b.kind === 'enquire') return json(await sheet('enquire', { ip, name, contact, place: text(b.place), message: text(b.message, 1500) }));
    return fail('bad');
  } catch (e) { console.error(e); return fail('That didn\'t send. Try again.', 502); }
}

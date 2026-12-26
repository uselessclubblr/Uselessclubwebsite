/**
 * USELESS CLUB: the control panel (Google Sheet + Apps Script)
 *
 * FIRST TIME: run "setup" once, then Deploy > New deployment > Web app
 *             (Execute as: Me, Who has access: Anyone).
 * The website talks to this script with a secret key. See the "Useless Club" menu > Show website keys.
 *
 * Tabs: Events, Passes, Tickets, Coupons, Waitlist, Enquiries, Gallery, Settings, Reports
 */
var TZ = 'Asia/Kolkata', HOLD_MIN = 20;
var TABS = {
  Events: ['id', 'status', 'format', 'name', 'date', 'time', 'venue', 'area', 'capacity', 'line'],
  Passes: ['event_id', 'pass', 'people', 'price', 'max_tickets', 'show'],
  Tickets: ['Ticket ID', 'Created', 'Status', 'Event', 'Pass', 'People', 'Name', 'WhatsApp', 'Email', 'Amount', 'Coupon', 'Payment ID', 'Order ID', 'Ticket link', 'Entries used', 'Checked in at', 'Mode', 'Notes'],
  Coupons: ['code', 'percent_off', 'rupees_off', 'max_uses', 'event_id', 'active'],
  Waitlist: ['When', 'Name', 'Contact', 'Event'],
  Enquiries: ['When', 'Name', 'Contact', 'Place', 'Message'],
  Gallery: ['event_id', 'type', 'link', 'caption', 'show', 'added'],
  Settings: ['setting', 'value', 'what it does'],
  Reports: []
};

/* ---------- menu and setup ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Useless Club')
    .addItem('Make tickets for new guest-list rows', 'issueGuestRows')
    .addItem('Email the ticket again (selected row)', 'emailSelected')
    .addSeparator()
    .addItem('Photos: import from a Drive folder', 'importDriveFolder')
    .addItem('Photos: check that folder again', 'importNowMenu')
    .addSeparator()
    .addItem('Set the door PIN', 'setPin')
    .addItem('Set the payments PIN', 'setMoneyPin')
    .addItem('Set the website address', 'setSite')
    .addItem('Show website keys', 'showKeys')
    .addItem('Set up / repair the tabs', 'setup')
    .addToUi();
}
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), fresh = {};
  Object.keys(TABS).forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) { sh = ss.insertSheet(n); fresh[n] = 1; }
    if (TABS[n].length && sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, TABS[n].length).setValues([TABS[n]]).setFontWeight('bold').setBackground('#111111').setFontColor('#D4FF00');
      sh.setFrozenRows(1);
    }
  });
  if (fresh.Events) {
    ss.getSheetByName('Events').getRange(2, 1, 4, 10).setValues([
      ['RAVE01', 'soon', 'rave', 'Useless Rave', '', '', '', '', '', ''],
      ['PARTY01', 'soon', 'party', 'Useless House Party', '', '', '', '', '', ''],
      ['DINNER01', 'soon', 'dinner', 'Useless Dinner', '', '', '', '', '', ''],
      ['GAMES01', 'soon', 'games', 'Useless Game Night', '', '', '', '', '', '']]);
    ss.getSheetByName('Events').getRange('E2:F200').setNumberFormat('@');
    rule_(ss.getSheetByName('Events').getRange('B2:B200'), ['open', 'soon', 'soldout', 'past', 'hidden']);
    rule_(ss.getSheetByName('Events').getRange('C2:C200'), ['rave', 'party', 'dinner', 'games']);
  }
  if (fresh.Passes) ss.getSheetByName('Passes').getRange(2, 1, 3, 6).setValues([
    ['all', 'Solo', 1, '', '', 'yes'], ['all', 'Couple', 2, '', '', 'yes'], ['all', 'Group', 4, '', '', 'no']]);
  rule_(ss.getSheetByName('Tickets').getRange('C2:C5000'), ['PENDING', 'CHECK', 'PAID', 'REJECTED', 'CANCELLED', 'REFUNDED']);
  if (fresh.Tickets) {
    ss.getSheetByName('Tickets').getRange('H2:H5000').setNumberFormat('@');
  }
  if (fresh.Settings) ss.getSheetByName('Settings').getRange(2, 1, 10, 3).setValues([
    ['headline', 'Parties, but make it useless.', 'Big line on the first screen'],
    ['prize', '', 'Cash prize, e.g. ₹2,000. Leave empty to hide it'],
    ['ticket_covers', '', 'Answer to "What does a ticket cover?"'],
    ['refund_rule', '', 'Your refund rule. Shown on the refund page and at checkout'],
    ['instagram', '', 'Full link to the Instagram page'],
    ['email', '', 'Public contact email'],
    ['phone', '', 'Public phone or WhatsApp number'],
    ['legal_name', '', 'Name of the person or business that sells the tickets'],
    ['address', '', 'Business address, needed on the contact page'],
    ['city', 'Bengaluru', 'Shown on the site']]);
  var have = settings_();                                               // added later, so older sheets get them too
  [['upi_id', '', 'UPI ID the ticket money goes to, e.g. name@okaxis. Fill this in to take payments by UPI QR'],
   ['upi_merchant', '', 'Type yes ONLY if the UPI ID above is a business (merchant) ID. Shows the Open my UPI app button'],
   ['upi_name', '', 'Name guests see when they pay, exactly as the bank shows it'],
   ['alert_email', '', 'Gets an email when a guest says they paid. Never shown on the site']].forEach(function (r) { if (!(r[0] in have)) ss.getSheetByName('Settings').appendRow(r); });
  if (fresh.Reports) {
    var r = ss.getSheetByName('Reports');
    r.getRange('A1').setValue('Sales per night (real tickets only, tests are left out)').setFontWeight('bold');
    r.getRange('A3').setFormula('=IFERROR(QUERY(Tickets!A:R,"select D, count(A), sum(F), sum(J), sum(O) where C = \'PAID\' and Q <> \'TEST\' group by D label D \'Night\', count(A) \'Tickets\', sum(F) \'People\', sum(J) \'Money in\', sum(O) \'Came in\'",1),"No sales yet")');
  }
  var p = props_();
  ['API_SECRET', 'SIGN_KEY'].forEach(function (k) { if (!p.getProperty(k)) p.setProperty(k, (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '')); });
  flush_();
}
function rule_(range, list) { range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build()); }
function ask_(title, text) { var ui = SpreadsheetApp.getUi(), a = ui.prompt(title, text, ui.ButtonSet.OK_CANCEL); return a.getSelectedButton() === ui.Button.OK ? a.getResponseText().trim() : null; }
function say_(t) { SpreadsheetApp.getUi().alert(t); }
function setMoneyPin() { savePin_('MONEY_PIN', 'Payments PIN', 'Choose a PIN of 6 digits or more for the /money page. Only the person who checks the bank account should know it. Don\'t reuse the door PIN.'); }
function setPin() { savePin_('DOOR_PIN', 'Door PIN', 'Choose a PIN of 6 digits or more. Only door staff should know it.'); }
function savePin_(key, title, text) {
  var v = ask_(title, text), other = key === 'DOOR_PIN' ? 'MONEY_PIN' : 'DOOR_PIN';
  if (v === null) return;
  if (!/^\d{6,12}$/.test(v)) return say_('Use 6 to 12 digits, numbers only.');
  if (v === props_().getProperty(other)) return say_('The door PIN and the payments PIN must be different.');
  props_().setProperty(key, v); say_(title + ' saved.');
}
function setSite() {
  var v = ask_('Website address', 'For example https://uselessclub.in');
  if (v === null) return;
  if (!/^https:\/\/[^\s\/]+\/?$/.test(v)) return say_('It should look like https://uselessclub.in');
  props_().setProperty('SITE_URL', v.replace(/\/$/, '')); say_('Saved. Ticket links will use this address.');
}
function showKeys() {
  var s = props_().getProperty('API_SECRET');
  say_(s ? 'Put this in Vercel as SHEET_SECRET. Keep it private, never share it or put it in a chat:\n\n' + s : 'Run "Set up / repair the tabs" first.');
}

/* ---------- small helpers ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
function cache_() { return CacheService.getScriptCache(); }
function flush_() { cache_().remove('public'); }
function onEdit() { flush_(); }
function sheet_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) { v = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 120); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function num_(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n; }
function same_(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'd MMM, h:mm a'); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function rows_(n) {
  var sh = sheet_(n); if (!sh || sh.getLastRow() < 2) return [];
  var d = sh.getDataRange().getDisplayValues(), h = d[0].map(function (x) { return String(x).trim(); });
  return d.slice(1).map(function (r) { var o = {}; h.forEach(function (k, j) { if (k) o[k] = String(r[j]).trim(); }); return o; });
}
function tickets_() {                                                   // every ticket row, with its row number
  var sh = sheet_('Tickets'); if (sh.getLastRow() < 2) return [];
  var d = sh.getDataRange().getValues(), h = d[0].map(function (x) { return String(x).trim(); });
  return d.slice(1).map(function (r, i) { var o = { _row: i + 2 }; h.forEach(function (k, j) { if (k) o[k] = r[j]; }); return o; });
}
function put_(row, obj) {                                               // write named columns of one ticket row
  var sh = sheet_('Tickets'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
  Object.keys(obj).forEach(function (k) { var c = h.indexOf(k); if (c >= 0) sh.getRange(row, c + 1).setValue(obj[k]); });
}
function append_(obj) {
  var sh = sheet_('Tickets'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
  sh.appendRow(h.map(function (k) { return obj[k] === undefined ? '' : obj[k]; }));
}
function newId_(list) {
  var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', used = {}, id; list.forEach(function (t) { used[t['Ticket ID']] = 1; });
  do {
    var hex = Utilities.getUuid().replace(/-/g, ''); id = 'UC-';
    for (var i = 0; i < 7; i++) id += A.charAt(parseInt(hex.substr(i * 2, 2), 16) % A.length);
  } while (used[id]);
  return id;
}
function sig_(id) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(id), props_().getProperty('SIGN_KEY'))).slice(0, 20); }
function token_(id) { return id + '.' + sig_(id); }
function idFrom_(t) { var m = String(t || '').trim().match(/(UC-[A-Z0-9]{7})\.([\w-]{20})/); return m && sig_(m[1]) === m[2] ? m[1] : ''; }
function link_(id) { return (props_().getProperty('SITE_URL') || '') + '/ticket?t=' + token_(id); }
function byId_(list, id) { return list.filter(function (t) { return t['Ticket ID'] === id; })[0]; }
function limited_(key, max, secs) { var c = cache_(), n = Number(c.get(key) || 0) + 1; c.put(key, String(n), secs); return n > max; }
function locked_(fn) { var l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }

/* ---------- the website calls this ---------- */
function doGet() { return json_({ ok: true, hello: 'Useless Club' }); }
function doPost(e) {
  var p; try { p = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'bad' }); }
  var secret = props_().getProperty('API_SECRET');
  if (!secret || p.secret !== secret) return json_({ ok: false, error: 'secret' });
  var fn = { public: public_, hold: hold_, attach: attach_, release: release_, issue: issue_, ticket: ticket_, resend: resend_, waitlist: waitlist_, enquire: enquire_, door: door_, claim: claim_, find: find_, money: money_ }[p.action];
  if (!fn) return json_({ ok: false, error: 'action' });
  try { return json_(fn(p)); } catch (err) { console.error(err); return json_({ ok: false, error: 'server' }); }
}

/* ---------- what the site shows ---------- */
function live_(t) { return t.Status === 'PAID' || t.Status === 'CHECK' || (t.Status === 'PENDING' && t.Created && Date.now() - new Date(t.Created).getTime() < HOLD_MIN * 60000); }
function counted_(list) { return list.filter(function (t) { return live_(t) && t.Mode !== 'TEST'; }); }
function people_(list, ev) { return list.reduce(function (n, t) { return n + (same_(t.Event, ev) ? num_(t.People) : 0); }, 0); }
function passesFor_(ev) {
  var all = rows_('Passes').filter(function (p) { return !/^(no|hide|false)$/i.test(p.show || '') && p.pass; });
  var own = all.filter(function (p) { return same_(p.event_id, ev); });
  return (own.length ? own : all.filter(function (p) { return !p.event_id || same_(p.event_id, 'all'); })).map(function (p) {
    return { name: p.pass, people: Math.max(1, num_(p.people)), price: num_(p.price), priced: p.price !== '', max: num_(p.max_tickets) };
  }).filter(function (p) { return p.priced; });
}
function settings_() { var o = {}; rows_('Settings').forEach(function (r) { if (r.setting) o[r.setting] = r.value; }); return o; }
function public_() {
  var hit = cache_().get('public'); if (hit) return JSON.parse(hit);
  var used = counted_(tickets_());
  var events = rows_('Events').filter(function (e) { return e.id && e.name && !same_(e.status, 'hidden'); }).map(function (e) {
    var cap = num_(e.capacity), n = people_(used, e.id), left = cap ? cap - n : 999, st = String(e.status || 'soon').toLowerCase();
    var ps = passesFor_(e.id).map(function (p) {
      var sold = used.filter(function (t) { return same_(t.Event, e.id) && same_(t.Pass, p.name); }).length;
      return { name: p.name, people: p.people, price: p.price, soldout: p.people > left || (p.max > 0 && sold >= p.max) };
    });
    if (st === 'open' && !ps.length) st = 'soon';
    if (st === 'open' && ps.every(function (p) { return p.soldout; })) st = 'soldout';
    return { id: e.id, status: st, format: String(e.format || 'party').toLowerCase(), name: e.name, date: e.date, time: e.time, venue: e.venue, area: e.area, line: e.line, few: !!cap && st === 'open' && left <= Math.max(3, cap * .15), passes: ps };
  });
  var gallery = rows_('Gallery').filter(function (g) { return g.link && !/^(no|hide|false|0)$/i.test(g.show || ''); }).map(function (g) { return { event: g.event_id, video: /video/i.test(g.type), id: fileId_(g.link), caption: g.caption }; }).filter(function (g) { return g.id; });
  var s = settings_(), out = { ok: true, events: events, upi: !!upi_(), gallery: gallery, settings: s };
  ['upi_id', 'upi_name', 'alert_email'].forEach(function (k) { delete s[k]; });
  try { cache_().put('public', JSON.stringify(out), 60); } catch (x) {}
  return out;
}

/* ---------- booking ---------- */
function coupon_(code, ev, list) {
  code = String(code || '').trim(); if (!code) return null;
  var c = rows_('Coupons').filter(function (r) { return same_(r.code, code) && /^(yes|true|1)$/i.test(r.active) && (!r.event_id || same_(r.event_id, 'all') || same_(r.event_id, ev)); })[0];
  if (!c) return { error: 'That code doesn\'t work for this night.' };
  var used = list.filter(function (t) { return live_(t) && same_(t.Coupon, code); }).length;
  if (num_(c.max_uses) && used >= num_(c.max_uses)) return { error: 'That code has been used up.' };
  return { code: c.code, pct: Math.min(100, num_(c.percent_off)), off: num_(c.rupees_off) };
}
function price_(price, c) { return c ? Math.max(0, Math.round(price * (1 - c.pct / 100) - c.off)) : price; }
function hold_(p) {
  if (limited_((p.quote ? 'quote-' : 'hold-') + p.ip, p.quote ? 30 : 8, 600)) return { ok: false, error: 'Too many tries. Wait ten minutes and try again.' };
  return locked_(function () {
    var ev = rows_('Events').filter(function (e) { return same_(e.id, p.event) && same_(e.status, 'open'); })[0];
    if (!ev) return { ok: false, error: 'Tickets for this night aren\'t on sale.' };
    var pass = passesFor_(ev.id).filter(function (x) { return same_(x.name, p.pass); })[0];
    if (!pass) return { ok: false, error: 'Pick a ticket type.' };
    var list = tickets_(), used = counted_(list), cap = num_(ev.capacity);
    var sold = used.filter(function (t) { return same_(t.Event, ev.id) && same_(t.Pass, pass.name); }).length;
    if ((cap && people_(used, ev.id) + pass.people > cap) || (pass.max && sold >= pass.max)) return { ok: false, error: 'Those just sold out. Try another ticket type.' };
    var c = coupon_(p.coupon, ev.id, list); if (c && c.error) return { ok: false, error: c.error };
    var amount = price_(pass.price, c);
    if (p.quote) return { ok: true, amount: amount };
    var id = newId_(list), free = amount === 0, upi = upi_();
    if (!free && !upi && !p.gateway) return { ok: false, error: 'Tickets aren\'t on sale yet.' };
    append_({ 'Ticket ID': id, 'Created': new Date(), 'Status': 'PENDING', 'Event': ev.id, 'Pass': pass.name, 'People': pass.people, 'Name': clean_(p.name, 80), 'WhatsApp': clean_(p.phone, 20), 'Email': clean_(p.email, 120), 'Amount': amount, 'Coupon': c ? c.code : '', 'Entries used': 0, 'Mode': free || !upi ? (p.mode === 'LIVE' ? 'LIVE' : free && upi ? 'UPI' : 'TEST') : 'UPI' });
    flush_();
    if (free) { var made = finish_(id, { 'Notes': 'Free with a code' }); return { ok: true, free: true, id: id, token: made.token }; }
    if (upi) return { ok: true, upi: true, token: token_(id) };
    return { ok: true, id: id, amount: amount, event: ev.name, pass: pass.name };
  });
}
function attach_(p) { return locked_(function () { var t = byId_(tickets_(), p.id); if (!t) return { ok: false }; put_(t._row, { 'Order ID': p.order }); return { ok: true }; }); }
function release_(p) { return locked_(function () { var t = byId_(tickets_(), p.id); if (t && t.Status === 'PENDING') put_(t._row, { 'Status': 'CANCELLED', 'Notes': 'Payment could not start' }); flush_(); return { ok: true }; }); }
function finish_(id, extra) {                                           // inside the lock
  var list = tickets_(), t = byId_(list, id); if (!t) return { ok: false, error: 'missing' };
  if (t.Status === 'PAID') return { ok: true, token: token_(id), again: true };
  var note = extra.Notes || '';
  if (t.Status !== 'PENDING' && t.Status !== 'CHECK') return { ok: false, error: 'cancelled' };
  if (!live_(t)) {                                                      // paid after the 20-minute hold ran out
    var ev = rows_('Events').filter(function (e) { return same_(e.id, t.Event); })[0], cap = ev ? num_(ev.capacity) : 0;
    if (cap && people_(counted_(list), t.Event) + num_(t.People) > cap) note = 'CHECK: paid late, night is over capacity. ' + note;
  }
  extra.Notes = note; extra.Status = 'PAID'; extra['Ticket link'] = link_(id);
  put_(t._row, extra); flush_();
  t = byId_(tickets_(), id);
  try { mail_(t); } catch (x) { put_(t._row, { 'Notes': (note + ' Email not sent: ' + x.message).trim() }); }
  return { ok: true, token: token_(id) };
}
function issue_(p) {                                                    // the server has already checked the payment with Razorpay
  return locked_(function () {
    var t = byId_(tickets_(), p.id); if (!t) return { ok: false, error: 'missing' };
    if (t['Order ID'] && p.order && t['Order ID'] !== p.order) return { ok: false, error: 'order' };
    if (Number(p.paise) < Math.round(num_(t.Amount) * 100)) { put_(t._row, { 'Notes': 'CHECK: paid less than the price', 'Payment ID': p.payment }); return { ok: false, error: 'amount' }; }
    return finish_(p.id, { 'Payment ID': p.payment, 'Order ID': p.order, 'Mode': p.mode === 'LIVE' ? 'LIVE' : 'TEST' });
  });
}
function info_(t) {
  var ev = rows_('Events').filter(function (e) { return same_(e.id, t.Event); })[0] || {};
  return { id: t['Ticket ID'], status: t.Status, name: String(t.Name), pass: t.Pass, people: num_(t.People), used: num_(t['Entries used']), at: String(t['Checked in at'] || ''), test: t.Mode === 'TEST', eventId: t.Event, event: ev.name || t.Event, format: ev.format, date: ev.date, time: ev.time, venue: ev.venue, area: ev.area };
}
function ticket_(p) { var id = idFrom_(p.t), t = id && byId_(tickets_(), id); 
  if (!t) return { ok: false, error: 'not found' };
  var i = info_(t), u = upi_();
  if (t.Mode === 'UPI' && u && /^(PENDING|REJECTED)$/.test(t.Status)) i.pay = { upi: u.id, name: u.name, merchant: u.merchant, amount: num_(t.Amount), left: t.Status === 'PENDING' ? Math.max(0, Math.round(HOLD_MIN * 60 - (Date.now() - new Date(t.Created).getTime()) / 1000)) : 0 };
  if (t.Status === 'CHECK') { i.utr = utr_(t); i.amount = num_(t.Amount); }
  return { ok: true, ticket: i };
}

/* ---------- UPI: the guest pays the QR, a person confirms the money arrived ---------- */
function upi_() { var s = settings_(), id = String(s.upi_id || '').trim(); return /^[\w.\-]{2,}@[A-Za-z]\w+$/.test(id) ? { id: id, name: s.upi_name || 'Useless Club', merchant: /^yes$/i.test(s.upi_merchant || '') } : null; }
function utr_(t) { var m = String(t['Payment ID'] || '').match(/^UPI (\d{12})$/); return m ? m[1] : ''; }
function claim_(p) {                                                    // "I've paid". This never makes a ticket by itself.
  if (limited_('claim-' + p.ip, 12, 1800)) return { ok: false, error: 'Too many tries. Wait a while and try again.' };
  var utr = String(p.utr || '').replace(/\s/g, ''); if (!/^\d{12}$/.test(utr)) return { ok: false, error: 'The UPI reference number has 12 digits.' };
  var done = locked_(function () {
    var list = tickets_(), id = idFrom_(p.t), t = id && byId_(list, id);
    if (!t || t.Mode !== 'UPI') return { ok: false, error: 'We don\'t know this booking.' };
    if (t.Status === 'PAID') return { ok: true };
    if (!/^(PENDING|CHECK|REJECTED)$/.test(t.Status)) return { ok: false, error: 'This booking was cancelled. Write to us from the contact page.' };
    if (list.some(function (x) { return x !== t && x['Ticket ID'] !== id && utr_(x) === utr; })) return { ok: false, error: 'That reference number is already on another ticket.' };
    var note = '';
    if (!live_(t)) {                                                    // the 20-minute hold ran out first
      var ev = rows_('Events').filter(function (e) { return same_(e.id, t.Event); })[0], cap = ev ? num_(ev.capacity) : 0;
      if (cap && people_(counted_(list), t.Event) + num_(t.People) > cap) note = 'CHECK: paid late, night is over capacity.';
    }
    var first = t.Status !== 'CHECK';
    put_(t._row, { 'Status': 'CHECK', 'Payment ID': 'UPI ' + utr, 'Notes': note }); flush_();
    return { ok: true, tell: first ? { name: String(t.Name), amount: num_(t.Amount), event: info_(t).event, utr: utr } : null };
  });
  var to = settings_().alert_email, x = done.tell; delete done.tell;
  if (x && /@/.test(to || '')) try {
    MailApp.sendEmail({ to: to, name: 'Useless Club', subject: 'Check payment: Rs ' + x.amount + ' from ' + x.name, body: x.name + ' says they paid Rs ' + x.amount + ' for ' + x.event + '.\nUPI reference: ' + x.utr + '\n\nLook for it in your bank or UPI app, then confirm here:\n' + (props_().getProperty('SITE_URL') || '') + '/money' });
  } catch (e) {}
  return done;
}
function pin_(p, key, what) {                                           // shared by /door and /money
  var pin = props_().getProperty(key), k = key + p.ip, bad = Number(cache_().get(k) || 0);
  if (!pin) return { ok: false, auth: true, error: 'Set the ' + what + ' PIN in the sheet menu first.' };
  if (bad >= 8) return { ok: false, error: 'Too many wrong PINs. Wait 10 minutes.', auth: true };
  if (String(p.pin) !== pin) { cache_().put(k, String(bad + 1), 600); return { ok: false, error: 'Wrong PIN.', auth: true }; }
  return null;
}
function money_(p) {
  var no = pin_(p, 'MONEY_PIN', 'payments'); if (no) return no;
  if (p.do === 'list') return { ok: true, list: tickets_().filter(function (t) { return t.Status === 'CHECK'; }).map(function (t) { var i = info_(t); return { id: i.id, name: i.name, phone: String(t.WhatsApp), event: i.event, pass: i.pass, people: i.people, amount: num_(t.Amount), utr: utr_(t), note: String(t.Notes || '') }; }) };
  return locked_(function () {
    var t = byId_(tickets_(), p.id); if (!t) return { ok: false, error: 'That booking is gone.' };
    if (p.do === 'yes') { if (t.Status === 'PAID') return { ok: true }; if (t.Status !== 'CHECK') return { ok: false, error: 'That booking changed. Reload the list.' }; return finish_(t['Ticket ID'], { 'Notes': String(t.Notes || '') }).ok ? { ok: true } : { ok: false, error: 'That didn\'t work. Try again.' }; }
    if (p.do === 'no') {
      if (t.Status !== 'CHECK') return { ok: false, error: 'That booking changed. Reload the list.' };
      put_(t._row, { 'Status': 'REJECTED', 'Payment ID': '', 'Notes': 'Payment not found: ' + utr_(t) }); flush_();
      try { if (t.Email) MailApp.sendEmail({ to: String(t.Email), name: 'Useless Club', subject: 'We couldn\'t find your payment', body: 'Hi ' + t.Name + ',\n\nWe looked for UPI reference ' + utr_(t) + ' and couldn\'t find it. If you did pay, check the 12-digit number and send it again here:\n' + link_(t['Ticket ID']) }); } catch (x) {}
      return { ok: true };
    }
    return { ok: false, error: 'action' };
  });
}
function mail_(t) {
  if (!t.Email) return;
  var i = info_(t), u = link_(i.id), when = [i.date, i.time].filter(String).join(', '), where = [i.venue, i.area].filter(String).join(', ');
  MailApp.sendEmail({
    to: String(t.Email).replace(/^'/, ''), name: 'Useless Club', subject: (i.test ? '[TEST] ' : '') + 'You\'re in! ' + i.event + ' (' + i.id + ')',
    body: 'You\'re in, ' + i.name + '.\n\n' + i.event + '\n' + when + '\n' + where + '\n' + i.pass + ' ticket\nTicket ID: ' + i.id + '\n\nYour QR ticket: ' + u + '\n\nShow it at the door.',
    htmlBody: '<div style="background:#0c0c0c;padding:32px 16px;font-family:Arial,sans-serif"><div style="max-width:440px;margin:auto;background:#fff;border-radius:22px;padding:30px;color:#111"><h1 style="margin:0 0 6px;font-size:30px">You\'re in, ' + esc_(i.name) + '.</h1><p style="font-size:17px;line-height:1.5;margin:0 0 22px"><b>' + esc_(i.event) + '</b><br>' + esc_(when) + '<br>' + esc_(where) + '<br>' + esc_(i.pass) + ' ticket<br>Ticket ID: <b>' + esc_(i.id) + '</b></p><a href="' + esc_(u) + '" style="display:block;text-align:center;background:#D4FF00;color:#111;text-decoration:none;font-weight:bold;font-size:18px;padding:16px;border-radius:99px">Open my QR ticket</a><p style="font-size:14px;color:#555;margin:20px 0 0">Show it at the door. Ticket ' + esc_(i.id) + (i.test ? '. This is a TEST ticket and won\'t get anyone in.' : '') + '</p></div></div>'
  });
}
function resend_(p) {
  if (limited_('re-' + p.ip, 5, 3600)) return { ok: true };
  tickets_().filter(function (t) { return /^(PAID|CHECK|PENDING|REJECTED)$/.test(t.Status) && t.Email && same_(t.Email, p.email); }).slice(-5).forEach(function (t) {
    try {
      if (t.Status === 'PAID') mail_(t);
      else MailApp.sendEmail({ to: String(t.Email), name: 'Useless Club', subject: 'Your booking ' + t['Ticket ID'], body: 'Ticket ID: ' + t['Ticket ID'] + '\nSee where it stands: ' + link_(t['Ticket ID']) });
    } catch (x) { put_(t._row, { 'Notes': (String(t.Notes || '') + ' Email not sent: ' + x.message).trim() }); }
  });
  return { ok: true };                                                  // same answer either way, so nobody can fish for emails
}
function find_(p) {                                                     // the ticket ID alone opens the ticket
  if (limited_('find-' + p.ip, 8, 3600)) return { ok: false, error: 'Too many tries. Try again in an hour.' };
  var m = String(p.id || '').toUpperCase().match(/UC[\s-]*([A-Z0-9]{7})(?![A-Z0-9])/), id = m ? m[1] : String(p.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var t = byId_(tickets_(), 'UC-' + id);
  return t ? { ok: true, token: token_(t['Ticket ID']) } : { ok: false, error: 'We don\'t know that ticket ID. Check it, or write to us.' };
}
function waitlist_(p) {
  if (limited_('w-' + p.ip, 10, 3600)) return { ok: false, error: 'Too many tries. Try again later.' };
  sheet_('Waitlist').appendRow([now_(), clean_(p.name, 80), clean_(p.contact, 120), clean_(p.event, 60)]); return { ok: true };
}
function enquire_(p) {
  if (limited_('q-' + p.ip, 5, 3600)) return { ok: false, error: 'Too many tries. Try again later.' };
  sheet_('Enquiries').appendRow([now_(), clean_(p.name, 80), clean_(p.contact, 120), clean_(p.place, 120), clean_(p.message, 1500)]); return { ok: true };
}

/* ---------- the door ---------- */
function door_(p) {
  var no = pin_(p, 'DOOR_PIN', 'door'); if (no) return no;
  if (p.do === 'start') return { ok: true, events: rows_('Events').filter(function (e) { return e.id && !/^(hidden|past)$/i.test(e.status); }).map(function (e) { return { id: e.id, name: e.name, date: e.date, passes: passesFor_(e.id) }; }) };
  if (p.do === 'stats') return stats_(p.event);
  if (p.do === 'search') {
    var q = String(p.q || '').trim().toLowerCase(); if (q.length < 2) return { ok: true, list: [] };
    return { ok: true, list: tickets_().filter(function (t) { return t.Status === 'PAID' && same_(t.Event, p.event) && (String(t.Name) + ' ' + t.WhatsApp + ' ' + t['Ticket ID']).toLowerCase().indexOf(q) >= 0; }).slice(0, 12).map(info_) };
  }
  if (p.do === 'admit') return locked_(function () {
    var id = p.t ? idFrom_(p.t) : String(p.id || ''), t = id && byId_(tickets_(), id);
    if (!t) return { ok: true, state: 'bad', title: 'Not a real ticket' };
    var i = info_(t), left = i.people - i.used;
    if (i.test) return { ok: true, state: 'bad', title: 'Test ticket', ticket: i };
    if (t.Status !== 'PAID') return { ok: true, state: 'bad', title: t.Status === 'CHECK' ? 'Payment not confirmed' : /^(PENDING|REJECTED)$/.test(t.Status) ? 'Not paid' : 'Cancelled ticket', ticket: i };
    if (!same_(t.Event, p.event)) return { ok: true, state: 'bad', title: 'Wrong night', ticket: i };
    if (left <= 0) return { ok: true, state: 'used', title: 'Already used', ticket: i };
    var n = Math.floor(Number(p.n) || 0);
    if (!n && left > 1) return { ok: true, state: 'ask', title: 'How many are here?', ticket: i };
    n = Math.max(1, Math.min(left, n || 1));
    put_(t._row, { 'Entries used': i.used + n, 'Checked in at': now_() });
    i.used += n; i.at = now_();
    return { ok: true, state: 'in', title: n > 1 ? 'Let ' + n + ' in' : 'Let them in', ticket: i, stats: stats_(p.event) };
  });
  if (p.do === 'create') return locked_(function () {
    var again = p.key && cache_().get('mk-' + p.key); if (again) return JSON.parse(again);
    var pass = passesFor_(p.event).filter(function (x) { return same_(x.name, p.pass); })[0]; if (!pass) return { ok: false, error: 'Set a price for that ticket in the Passes tab.' };
    var name = clean_(p.name, 80); if (!name) return { ok: false, error: 'Type their name.' };
    var id = newId_(tickets_());
    append_({ 'Ticket ID': id, 'Created': new Date(), 'Status': 'PAID', 'Event': p.event, 'Pass': pass.name, 'People': pass.people, 'Name': name, 'Amount': pass.price, 'Payment ID': 'Door, ' + (p.pay === 'UPI' ? 'UPI' : 'cash'), 'Ticket link': link_(id), 'Entries used': p.letin ? pass.people : 0, 'Checked in at': p.letin ? now_() : '', 'Mode': 'DOOR', 'Notes': '' });
    flush_();
    var out = { ok: true, state: 'in', title: p.letin ? 'Ticket made, let them in' : 'Ticket made', token: token_(id), ticket: info_(byId_(tickets_(), id)), stats: stats_(p.event) };
    if (p.key) cache_().put('mk-' + p.key, JSON.stringify(out), 900);
    return out;
  });
  return { ok: false, error: 'action' };
}
function stats_(ev) {
  var l = tickets_().filter(function (t) { return t.Status === 'PAID' && t.Mode !== 'TEST' && same_(t.Event, ev); });
  return { ok: true, sold: l.reduce(function (n, t) { return n + num_(t.People); }, 0), inside: l.reduce(function (n, t) { return n + num_(t['Entries used']); }, 0) };
}

/* ---------- guest list: type Event, Name (Pass and People optional) in Tickets, then use the menu ---------- */
function issueGuestRows() {
  if (!props_().getProperty('SITE_URL')) return say_('Set the website address first (Useless Club menu).');
  var made = locked_(function () {
    var n = 0, list = tickets_(), ids = rows_('Events').map(function (e) { return e.id; });
    list.forEach(function (t) {
      if (t['Ticket ID'] || !t.Name || !t.Event) return;
      var ev = ids.filter(function (x) { return same_(x, t.Event); })[0]; if (!ev) return;
      var id = newId_(list); t['Ticket ID'] = id;
      put_(t._row, { 'Ticket ID': id, 'Created': new Date(), 'Status': 'PAID', 'Event': ev, 'Pass': t.Pass || 'Guest list', 'People': num_(t.People) || 1, 'Amount': num_(t.Amount), 'Ticket link': link_(id), 'Entries used': 0, 'Mode': 'GUEST' }); n++;
      if (t.Email) try { mail_(byId_(tickets_(), id)); } catch (x) {}
    });
    flush_(); return n;
  });
  say_(made ? 'Made ' + made + ' ticket' + (made > 1 ? 's' : '') + '. The links are in the Ticket link column. Rows with an email were emailed.' : 'No new rows found. Fill in Event (the id) and Name, and leave Ticket ID empty.');
}
function emailSelected() {
  var sh = SpreadsheetApp.getActiveSheet(), r = sh.getActiveRange().getRow(), t = sh.getName() === 'Tickets' && tickets_().filter(function (x) { return x._row === r; })[0];
  if (!t || t.Status !== 'PAID' || !t.Email) return say_('Click a paid ticket row that has an email, in the Tickets tab.');
  mail_(t); say_('Sent.');
}

/* ---------- photos from Drive ---------- */
function fileId_(u) { var m = String(u || '').match(/(?:\/d\/|[?&]id=)([\w-]{20,})/); return m ? m[1] : ''; }
function importDriveFolder() {
  var link = ask_('Import photos', 'Paste the Google Drive folder link:'); if (!link) return;
  var m = link.match(/folders\/([\w-]{20,})/); if (!m) return say_('That doesn\'t look like a Drive folder link.');
  var ev = ask_('Which night?', 'Event id from the Events tab, e.g. RAVE01:'); if (!ev) return;
  var k = link.match(/resourcekey=([\w-]+)/i), p = props_();
  p.setProperty('G_FOLDER', m[1]); p.setProperty('G_KEY', k ? k[1] : ''); p.setProperty('G_EVENT', ev);
  importNowMenu();
}
function importNowMenu() {
  if (!props_().getProperty('G_FOLDER')) return importDriveFolder();
  var r = importNow_();
  say_(r.error ? 'Could not open that folder. Share it with this Google account, then try again.\n\nGoogle said: ' + r.error : 'Added ' + r.added + ' new photos and videos.' + (r.more ? ' The rest carry on by themselves in the background.' : '') + '\n\nType "no" in the show column to hide any.');
}
function importNow_() {
  var p = props_(), f, t0 = Date.now(), sh = sheet_('Gallery'), have = {}, add = [], total = 0, more = false;
  try { f = p.getProperty('G_KEY') ? DriveApp.getFolderByIdAndResourceKey(p.getProperty('G_FOLDER'), p.getProperty('G_KEY')) : DriveApp.getFolderById(p.getProperty('G_FOLDER')); f.getName(); } catch (e) { return { error: String(e.message || e) }; }
  rows_('Gallery').forEach(function (r) { have[fileId_(r.link)] = 1; });
  function save() { if (!add.length) return; sh.getRange(sh.getLastRow() + 1, 1, add.length, 6).setValues(add); total += add.length; add = []; SpreadsheetApp.flush(); flush_(); }
  var it = f.getFiles();
  while (it.hasNext()) {
    if (Date.now() - t0 > 240000) { more = true; break; }
    var x = it.next(), mt = String(x.getMimeType()), id = x.getId();
    if (have[id] || !/^(image|video)\//.test(mt)) continue;
    try { x.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    add.push([p.getProperty('G_EVENT'), /^video/.test(mt) ? 'video' : 'photo', 'https://drive.google.com/file/d/' + id + '/view', '', 'yes', now_()]); have[id] = 1;
    if (add.length >= 20) save();
  }
  save();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'continueImport_') ScriptApp.deleteTrigger(t); });
  if (more) ScriptApp.newTrigger('continueImport_').timeBased().after(60000).create();
  return { added: total, more: more };
}
function continueImport_() { importNow_(); }

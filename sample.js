// Shown until the Google Sheet is connected.
const e = (id, format, name) => ({ id, status: 'soon', format, name, date: '', time: '', venue: '', area: '', passes: [] });
export default { ok: true, sample: true, settings: { headline: 'Parties, but make it useless.', city: 'Bengaluru' }, gallery: [],
  events: [e('RAVE01', 'rave', 'Useless Rave'), e('PARTY01', 'party', 'Useless House Party'), e('DINNER01', 'dinner', 'Useless Dinner'), e('GAMES01', 'games', 'Useless Game Night')] };

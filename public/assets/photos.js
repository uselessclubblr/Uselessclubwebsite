(async () => {
  const d = await site(), all = $('#all'); foot(d.settings || {});
  if (!d.gallery.length) { all.innerHTML = '<p>The first photos land here after the first night.</p>'; return; }
  const groups = new Map(); d.gallery.forEach((g) => { const k = String(g.event || '').toLowerCase(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(g); });
  all.innerHTML = '';
  groups.forEach((list, k) => {
    const ev = d.events.find((e) => e.id.toLowerCase() === k), box = document.createElement('section'); box.style.marginBottom = '70px';
    box.innerHTML = `<h2 style="font-size:36px;margin-bottom:20px">${esc(ev ? ev.name : 'Useless night')}</h2><div class="wall"></div>`; all.append(box);
    const w = $('.wall', box); let n = 0;
    const more = () => { n = Math.min(list.length, n + 24); w.innerHTML = list.slice(0, n).map(pic).join(''); wirePics(w, list); b.hidden = n >= list.length; b.textContent = `Show more (${list.length - n} left)`; };
    const b = document.createElement('button'); b.className = 'pill grey'; b.style.marginTop = '20px'; b.onclick = more; box.append(b); more();
  });
})();

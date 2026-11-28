'use strict';
/* Подробности продукта (15.11). Клик по карточке → справа настоящий снимок продукта целиком. Ничего само не движется и не приближается
   (его слова: «тебя сразу кидает непонятно куда… не можешь разглядеть изображение», «не видишь полностью панель»). Навёл на кнопку →
   она подсвечена, под снимком два-три слова и одна строка. Вкладки и меню на снимке открываются кликом, как в самой панели.
   Вид (view): снимок + зоны. Зона: [название, строка, x, y, ширина, высота, куда ведёт клик] в точках снимка. Карточки рисует app.js. */
(function () {
  // 17.11: все продукты показываются живыми (live.js), снимки с зонами (ui/info) убраны. Код снимков ниже остался на случай продукта без живого показа
  const INFO = {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pane = document.querySelector('.pane[data-pane="apps"]');
  const box = document.createElement('aside'); box.id = 'info'; box.hidden = true; pane.appendChild(box);
  let cur = null, view = null, zoomed = -1, tour = null;
  // 17.11: живые предпоказы (live.js: настоящая панель в демо-режиме, эффекты с ручками). ext = подробности рисует live.js,
  // снимок с зонами остаётся только там, где живого показа нет (Glassload)
  let ext = false;
  const LIVE = () => window.KE_LIVE;
  const V = () => INFO[cur].views[view];

  function mark() { for (const c of document.querySelectorAll('.card')) c.classList.toggle('sel', c.dataset.id === cur); }
  function fit() {                                  // снимок целиком в отведённое место, зоны в тех же долях
    if (!cur) return; if (ext) return LIVE().fit();
    const d = V(), st = box.querySelector('.stage'), sh = box.querySelector('.shot');
    const PAD = 16, k = Math.min((st.clientWidth - PAD * 2) / d.w, (st.clientHeight - PAD * 2) / d.h);   // 17.11: поле вокруг снимка со всех сторон, как у живого показа
    sh.style.width = Math.floor(d.w * k) + 'px'; sh.style.height = Math.floor(d.h * k) + 'px';
    // 17.11 его слова: «в Glassload вообще никакого интервала нет, хотя он должен быть такой же, как у ClodexCut»: такое же тёмное окно вокруг снимка
    const w = st.querySelector('.win'); w.style.width = Math.floor(d.w * k) + PAD * 2 + 'px'; w.style.height = Math.floor(d.h * k) + PAD * 2 + 'px';
    zoom(zoomed);
  }
  // Увеличение по клику (его слова 15.11: «в свёрнутом окне нажимаешь на паузы — увеличивалось бы, а на весь экран и так видно, раскрывать не надо»):
  // снимок подъезжает к кнопке до её настоящего размера. Если снимок уже почти в натуральную величину, ничего не двигается.
  function zoom(i) {
    if (!cur) return; const d = V(), z = d.zones[i], st = box.querySelector('.stage'), sh = box.querySelector('.shot');
    const W = sh.clientWidth, H = sh.clientHeight, SW = st.querySelector('.win').clientWidth, SH = st.querySelector('.win').clientHeight, f = W / d.w;   // увеличение внутри окна показа
    const k = z ? Math.min(1 / f, SW * .92 / (z[4] * f), SH * .86 / (z[5] * f)) : 1;
    if (!z || k < 1.15) { zoomed = -1; sh.style.transform = 'none'; sh.style.setProperty('--k', 1); return; }
    zoomed = i;
    const side = (S, L, c) => { const o = (S - L) / 2, t = S / 2 - o - k * c; return k * L >= S ? Math.min(-o, Math.max(S - o - k * L, t)) : (S - k * L) / 2 - o; };   // не показывать пустоту за краем снимка
    sh.style.transform = `translate(${side(SW, W, (z[2] + z[4] / 2) * f)}px, ${side(SH, H, (z[3] + z[5] / 2) * f)}px) scale(${k})`; sh.style.setProperty('--k', k);
  }
  function cap(z) {
    const c = box.querySelector('.cap'), d = INFO[cur];
    c.innerHTML = z ? `<b>${esc(z[0])}</b><span>${esc(z[1])}</span>` : `<b>${esc(d.title)}</b><span>${esc(d.hint)}</span>`;
  }
  function pick(i) {                                // i < 0: ничего не выбрано, снимок чистый
    const d = V();
    box.querySelectorAll('.hot').forEach((h, n) => h.classList.toggle('on', n === i));
    cap(d.zones[i]);
  }
  function go(v) {
    view = v; zoomed = -1; const d = V(), sh = box.querySelector('.shot');
    sh.style.transform = 'none';
    sh.innerHTML = `<img src="${d.img}" alt="">` + d.zones.map((z, i) =>
      `<button class="hot${z[6] ? ' go' : ''}" data-z="${i}" aria-label="${esc(z[0] + ': ' + z[1])}" style="left:${z[2] / d.w * 100}%;top:${z[3] / d.h * 100}%;width:${z[4] / d.w * 100}%;height:${z[5] / d.h * 100}%"></button>`).join('');
    fit(); pick(-1);
  }
  // Показ по порядку (его слова 15.11: «кнопку, которая автоматически воспроизводила всё по порядку, такую презентацию по панели»).
  // Только по кнопке, сам не запускается. Идёт по всем вкладкам; общие кнопки (шапка, чат) показывает один раз.
  function steps() {
    const seen = new Set(), out = [];
    for (const [v, d] of Object.entries(INFO[cur].views)) d.zones.forEach((z, i) => { const key = z.slice(0, 6).join('|'); if (!seen.has(key) && !(d.back && z[6])) { seen.add(key); out.push([v, i]); } });
    return out;
  }
  function stopTour(reset) {
    if (!tour) return; clearTimeout(tour.t); tour = null;
    const b = box.querySelector('.tour'); if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Показать всё'; }
    if (reset && cur) go(INFO[cur].first);
  }
  function startTour() {
    const list = steps(); let n = 0; tour = { t: 0 };
    const b = box.querySelector('.tour'); b.classList.add('on'); b.querySelector('span').textContent = 'Стоп';
    const next = () => {
      if (!tour || !cur) return; if (n >= list.length) return stopTour(true);
      const [v, i] = list[n++]; if (v !== view) go(v);
      pick(i); zoom(i); tour.t = setTimeout(next, 2000);
    };
    next();
  }
  function open(id) {
    const live = LIVE() && LIVE().has(id);
    const d = INFO[id]; if (!d && !live) return; stopTour();
    if (ext) LIVE().close();
    const card = document.querySelector(`.card[data-id="${id}"]`);
    cur = id; ext = !!live; document.body.classList.add('has-info'); box.hidden = false;
    if (live) { view = null; zoomed = -1; LIVE().open(id, box, card ? card.querySelector('.head').outerHTML : ''); mark(); return; }
    box.innerHTML = `<header><div class="who">${card ? card.querySelector('.head').outerHTML : ''}</div>
      <div class="tools"><button class="tour" title="Показать всё по порядку"><svg viewBox="0 0 12 12"><path class="p" d="M3.5 2.2v7.6l6-3.8z"/><path class="s" d="M3 3h6v6H3z"/></svg><span>Показать всё</span></button>
      <button class="x" title="Закрыть" aria-label="Закрыть подробности"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3 3 9"/></svg></button></div></header>
      <div class="stage"><div class="win"><div class="shot"></div></div></div><div class="cap"></div>`;
    for (const v of Object.values(d.views)) new Image().src = v.img;   // вкладки открываются без мигания
    mark(); go(d.first);
  }
  function close() { stopTour(); if (ext) LIVE().close(); ext = false; cur = view = null; zoomed = -1; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('has-info'); mark(); }

  document.addEventListener('click', (e) => {
    if (e.target.closest('#info .x')) return close();
    if (ext && e.target.closest('#info')) return;                 // внутри живого показа клики свои
    if (e.target.closest('#info .tour')) return tour ? stopTour(true) : startTour();
    const hot = e.target.closest('#info .hot');
    if (hot) {
      stopTour(); const i = +hot.dataset.z, z = V().zones[i];
      if (z[6]) { if (z[6] !== view) go(z[6]); return; }
      pick(i); zoom(zoomed === i ? -1 : i); return;
    }
    if (e.target.closest('#info .stage')) { stopTour(); if (V().back) return go(V().back); zoom(-1); return; }   // клик мимо: меню закрывается, увеличение снимается
    const card = e.target.closest('.card');
    if (!card || e.target.closest('[data-act]')) return;          // кнопки «Установить» и «Удалить» работают как раньше
    card.dataset.id === cur ? close() : open(card.dataset.id);
  });
  const over = (e) => { if (!cur || tour || ext) return; const h = e.target.closest && e.target.closest('#info .hot'); pick(h ? +h.dataset.z : zoomed); };
  box.addEventListener('mouseover', over); box.addEventListener('focusin', over);
  box.addEventListener('mouseleave', () => { if (cur && !tour && !ext) { zoom(-1); pick(-1); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) { if (ext) close(); else if (tour) stopTour(true); else if (zoomed >= 0) zoom(-1); else close(); } });
  addEventListener('resize', fit);
  new MutationObserver(mark).observe(document.getElementById('apps'), { childList: true });   // app.js перерисовывает карточки: вернуть выделение
  for (const b of document.querySelectorAll('#tabs button')) b.addEventListener('click', () => { if (b.dataset.tab !== 'apps' && cur) close(); });
})();

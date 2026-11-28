/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Настройки стиля», добавки 14.11.2026 (его слова): 1) «ползунок размеров… мельче, обычнее, крупнее и под ним шкала, двигаешь, и всё
 * увеличивается или уменьшается»; 2) «переставлять цвета… лазурь бац и в начало… во всех цветах». Один файл на обе панели
 * (копия в ae-panel/js/look-x.js), грузится после main.js (в AE после extras.js). Берёт из main.js: look, SIZES. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = location.pathname.indexOf('claudecut.ae') >= 0 || document.title.indexOf('After') >= 0 ? 'cc' : 'chk';
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };
  // 15.11 аудит: перерисовка вида при смене масштаба не выбор темы. Раньше щёлкали по кружку темы, и его обработчики (more.js, tools2.js в AE) сбрасывали «Фон превью» и цвет кликов
  const reapply = () => { if (typeof applyLook === 'function') applyLook(typeof themeKey === 'function' ? look[themeKey()] || look.theme : undefined, look.size); };

  /* ---------- 1. размер: три кнопки + шкала 80–130 % ---------- */
  const row = document.createElement('div');
  row.className = 'zoom-row';
  row.innerHTML = '<input type="range" id="zoomR" min="0.8" max="1.3" step="0.01" title="Свой размер"><output id="zoomV"></output>';
  $('sizes').after(row);
  const css = document.createElement('style');
  css.textContent = `.zoom-row { display: flex; align-items: center; gap: 8px; padding: 0 10px 8px; }
  .zoom-row input { flex: 1; accent-color: var(--accent); }
  .zoom-row output { font: 10.5px var(--mono); color: var(--soft); min-width: 34px; text-align: right; }
  #themes.reorder, #pvs.reorder { user-select: none; }
  .swatch.sw-drag { opacity: .35; }
  #themes.reorder .swatch, #pvs.reorder .swatch { cursor: grabbing; }
  /* 15.11 его слова: «увеличиваю масштаб, а панель закрывает, не вижу, как увеличивается»: пока тянешь шкалу или жмёшь размер,
     меню почти прозрачное, видна сама шкала и панель под ним */
  .zp-clear { background: transparent !important; border-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; }
  .zp-clear::before, .zp-clear::after { opacity: 0 !important; }
  .zp-dim { opacity: 0 !important; transition: opacity .15s; }`;
  document.head.appendChild(css);
  const cur = () => look.zoom || (SIZES[look.size] || SIZES.m)[1];
  // прозрачное меню на время смены масштаба (его просьба 15.11): шкала — пока держишь, кнопки размера — на секунду после нажатия
  const peek = (on) => {
    const m = $('menu'); if (!m) return;
    for (const el of document.querySelectorAll('.zp-dim, .zp-clear')) el.classList.remove('zp-dim', 'zp-clear');
    m.classList.toggle('zoom-peek', on);
    if (!on) return;
    const keep = [row, $('sizes')];
    m.classList.add('zp-clear');
    for (const k of keep) for (let n = k; n && n !== m; n = n.parentElement) {
      if (n.parentElement !== k.parentElement || n === k) for (const sib of n.parentElement.children) if (!keep.some((x) => sib.contains(x))) sib.classList.add('zp-dim');
      if (n !== k) n.classList.add('zp-clear');
    }
  };
  let peekT = 0;
  $('zoomR').addEventListener('pointerdown', () => peek(true));
  addEventListener('pointerup', () => { if ($('menu') && $('menu').classList.contains('zoom-peek')) { clearTimeout(peekT); peekT = setTimeout(() => peek(false), 700); } });
  // 17.11 его слова: «нажимаешь мельче либо крупнее… просто пропадает интерфейс»: прозрачное меню после кнопок размера выглядело поломкой.
  // Кнопки размера меню не прячут (масштаб виден и так), прозрачным меню остаётся только пока тянешь шкалу
  const show = () => { $('zoomR').value = cur(); $('zoomV').textContent = Math.round(cur() * 100) + '%'; };
  $('zoomR').addEventListener('input', () => {
    store(KEY + '.x.zoomManual', 1);              // 15.11 Mac: выбрал руками — до перерисовки, иначе маленькое окно урезает (layout.js)
    look.zoom = +$('zoomR').value;
    let near = null;                              // шкала встала на значение кнопки: подсветить её, иначе ни одной
    for (const [id, [, z]] of Object.entries(SIZES)) if (Math.abs(z - look.zoom) < 0.005) near = id;
    if (near) { look.size = near; delete look.zoom; }
    reapply();
    for (const b of document.querySelectorAll('#sizes button')) b.classList.toggle('on', !look.zoom && b.dataset.size === look.size);
    show();
  });
  for (const b of document.querySelectorAll('#sizes button')) b.addEventListener('click', () => { delete look.zoom; store(KEY + '.x.zoomManual', 1); }, true);   // до обработчика main.js
  document.querySelector('#sizes').addEventListener('click', () => setTimeout(show));
  show();
  if (look.zoom) for (const b of document.querySelectorAll('#sizes button')) b.classList.remove('on');

  // 15.11 Mac, его слова: «экран вообще ни на что не влияет… эту настройку убрать, она бесполезная»: кнопки «Экран» убраны
  // (13–14″, 15–16″, 24–27″ = масштаб 84/92/100 %, то же даёт шкала). Подбор по экрану при первом открытии остался ниже.
  const markScreen = () => {};
  // 15.11 его слова: «изначально уменьшать масштаб под диагональ, чтобы человек с 14 дюймами сразу видел панель нормальной».
  // Диагональ браузеру не видна, видна ширина экрана в точках интерфейса (с учётом масштаба Windows/macOS): ноутбук 13–14″ ≈ 1280–1536,
  // 15–16″ ≈ 1536–1800, монитор ≥ 1800. 15.11 его слова: «подбирать размер только в первое открытие… если настроил под себя, чтобы в следующий раз
  // не было исходного размера и цветов»: подбор один раз за всё время, дальше панель открывается такой, какой её оставили
  const MAN = KEY + '.x.screenManual';
  const autoZ = () => { const w = screen.width || 1920, h = screen.height || 1080; return (w < 1540 || h < 860) ? 0.84 : w < 1800 ? 0.92 : 1; };
  if (!store(MAN)) {
    const z = autoZ();
    if (Math.abs(cur() - z) > 0.005) {
      look.zoom = z;
      for (const [id, [, zz]] of Object.entries(SIZES)) if (Math.abs(zz - z) < 0.005) { look.size = id; delete look.zoom; }
      reapply(); show(); markScreen();
    }
    store(MAN, 1);
  }
  $('sizes').addEventListener('click', () => store(MAN, 1));
  $('zoomR').addEventListener('change', () => store(MAN, 1));
  // 15.11 Mac, его слова: «нажимаешь увеличить масштаб, ничего не происходит, только уменьшить»: в маленьком окне layout.js урезал
  // масштаб до 80/86 %; выбранный им руками масштаб теперь главнее
  window.ccZoomManual = () => !!store(KEY + '.x.zoomManual');
  $('zoomR').addEventListener('input', markScreen);
  $('sizes').addEventListener('click', () => setTimeout(markScreen));

  /* ---------- 2. перестановка кружков мышью: темы и подложки стилей. Порядок помнится ---------- */
  const keyOf = (b) => b.dataset.theme !== undefined ? b.dataset.theme : b.dataset.pv !== undefined ? 'pv:' + b.dataset.pv : null;
  function restore(box) {
    // исходный порядок (14.11 его слова: «порядок цветов изначально должен быть вот такой… если сброс нажать, должно быть так»)
    const DEF = { themes: ['ios', 'roza', 'rubin', 'iris', 'les', 'amber', 'temnaya', 'zakat', 'lazur', 'native'],
      pvs: ['pv:', 'pv:#f2f2f2', 'pv:#44505f', 'pv:#624656', 'pv:#44524a', 'pv:#554c41', 'pv:#5c4441', 'pv:#4b4269', 'pv:#3a4e64', 'pv:#623c3e'] };
    const order = store(KEY + '.x.swatch.' + box.id) || DEF[box.id];
    if (!order) return;
    // 20.11 его слова: «тема Premiere самой последней, а чёрная под основной» и снимок: «Тёмная» первой во втором ряду, прямо под «ClodexCut»
    // (седьмой кружок, в ряду по шесть). Один раз переставляем и в сохранённом порядке
    if (box.id === 'themes' && !store(KEY + '.x.swatch.mig2011c')) {   // c: 20.11 «Стекло» убрано
      for (const k of ['temnaya', 'native', 'steklo']) { const i = order.indexOf(k); if (i >= 0) order.splice(i, 1); }
      order.splice(Math.min(6, order.length), 0, 'temnaya'); order.push('native');
      store(KEY + '.x.swatch.' + box.id, order); store(KEY + '.x.swatch.mig2011c', 1);
    }
    // новый кружок (14.11 вечер: фирменная ClodexCut) встаёт на своё место из исходного порядка, а не в конец сохранённого
    const pi = order.indexOf('premiere');   // серая убрана: её место в его порядке занимает ClodexCut
    if (pi >= 0) { order.splice(pi, 1, 'ios'); if (order.lastIndexOf('ios') > pi) order.splice(order.lastIndexOf('ios'), 1); }
    if (order !== DEF[box.id] && DEF[box.id]) DEF[box.id].forEach((k, i) => { if (!order.includes(k)) order.splice(i, 0, k); });
    const tail = [...box.children].filter((b) => keyOf(b) === null);          // «свой цвет» всегда последним
    const items = [...box.children].filter((b) => keyOf(b) !== null);
    items.sort((a, b) => { const i = order.indexOf(keyOf(a)), j = order.indexOf(keyOf(b)); return (i < 0 ? 1e3 : i) - (j < 0 ? 1e3 : j); });
    for (const b of items.concat(tail)) box.appendChild(b);
  }
  function sortable(box) {
    if (!box) return;
    restore(box);
    let src = null, x0 = 0, y0 = 0, moved = false;
    box.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.swatch');
      if (!b || keyOf(b) === null || e.button !== 0) return;
      src = b; x0 = e.clientX; y0 = e.clientY; moved = false;
    });
    document.addEventListener('pointermove', (e) => {
      if (!src) return;
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!moved) { moved = true; box.classList.add('reorder'); src.classList.add('sw-drag'); }
      const over = document.elementFromPoint(e.clientX, e.clientY);
      const t = over && over.closest && over.closest('.swatch');
      if (!t || t === src || t.parentNode !== box || keyOf(t) === null) return;
      const r = t.getBoundingClientRect();
      box.insertBefore(src, e.clientX < r.left + r.width / 2 ? t : t.nextSibling);
    });
    const up = () => {
      if (!src) return;
      if (moved) {
        store(KEY + '.x.swatch.' + box.id, [...box.children].map(keyOf).filter((k) => k !== null));
        const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };   // отпускание после перетаскивания не выбирает цвет
        window.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 50);
      }
      box.classList.remove('reorder'); src.classList.remove('sw-drag'); src = null;
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }
  sortable($('themes'));
  sortable($('pvs'));

  /* ---------- 3. удержание → «прожалось» → перетащить (14.11 его слова: «задержал, и оно бац и прожалось… Apple iOS эффект…
     инструменты подвинуть на место референса или субтитров… сейф-зону левее от таймера»). Вкладки и кнопки шапки. ---------- */
  const lcss = document.createElement('style');
  // 20.11 «на Маке это не работает»: Chromium в CEP на Mac при удержании начинает свой перенос текста или картинки и шлёт pointercancel,
  // поэтому кнопкам запрещено выделение и родной перенос (ниже ещё dragstart / selectstart в layoutSortable)
  lcss.textContent = `.lx-item, .lx-item > button, .lx-item > button * { -webkit-user-select: none; user-select: none; -webkit-user-drag: none; }
  .lx-press { transition: transform .45s ease-in; transform: scale(.96); }
  .lx-lift { transform: scale(1.04) !important; transition: transform .14s cubic-bezier(.2,1.6,.4,1); box-shadow: 0 8px 22px rgba(0,0,0,.45); z-index: 5; position: relative; }
  .lx-on > .lx-item:not(.lx-lift) { animation: lxJiggle .42s ease-in-out infinite alternate; }   /* 15.11 его слова: «слишком сильная анимация вигла… чуть поспокойнее» (было ±1,2° за 0,26 с) */
  @keyframes lxJiggle { from { transform: rotate(-.45deg); } to { transform: rotate(.45deg); } }
  .lx-bar { display: flex; align-items: center; gap: 6px; }
  .lx-bar .menu-item.back { flex: 1; }
  .lx-reset { flex: none; height: 24px; padding: 0 10px; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--muted); font: 600 11px var(--sans); }
  .lx-reset:hover { color: var(--text); border-color: var(--line-hover); }
  .lx-reset[data-sure="1"] { color: var(--bad, #ff7a8a); border-color: var(--bad, #ff7a8a); }`;
  document.head.appendChild(lcss);
  const itemKey = (el) => el.dataset.mode || el.id || ((el.querySelector('[id]') || {}).id) || null;
  function layoutSortable(box, name, isItem, vertical) {   // vertical: список сверху вниз (меню ≡)
    if (!box) return;
    const items = () => [...box.children].filter(isItem);
    const key = KEY + '.x.lay.' + name;
    for (const el of items()) el.classList.add('lx-item');
    const order = store(key);
    if (order) {                                  // свои места только у подвижных, неподвижные (логотип, меню) стоят где стояли
      const now = items(), marks = now.map((el) => { const m = document.createComment('lx'); box.insertBefore(m, el); return m; });
      const sorted = now.slice().sort((a, b) => { const i = order.indexOf(itemKey(a)), j = order.indexOf(itemKey(b)); return (i < 0 ? 1e3 : i) - (j < 0 ? 1e3 : j); });
      sorted.forEach((el, i) => box.insertBefore(el, marks[i]));
      marks.forEach((m) => m.remove());
    }
    let d = null, eat = false;
    // 24.11 отчёт Codex (Mac, 130%): CEP 12 отдаёт rect без zoom панели, а clientX/Y с ним; vk = точки окна на точку rect (старый Chromium: zoom, новый: 1)
    const vk = () => { const b = document.body, z = parseFloat(getComputedStyle(b).zoom) || 1, w = b.getBoundingClientRect().width; return b.offsetWidth && w ? z * b.offsetWidth / w : 1; };
    const vr = (x) => { const r = x.getBoundingClientRect(), k = vk(); return { left: r.left * k, right: r.right * k, top: r.top * k, bottom: r.bottom * k, width: r.width * k, height: r.height * k }; };
    const flip = (fn) => {
      const before = new Map(items().map((el) => [el, el.getBoundingClientRect()]));
      fn();
      for (const el of items()) {
        const a = before.get(el), b = el.getBoundingClientRect(), k = vk() / (parseFloat(getComputedStyle(document.body).zoom) || 1);
        if (a && el !== (d && d.el) && Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 0.5)
          el.animate([{ transform: `translate(${(a.left - b.left) * k}px,${(a.top - b.top) * k}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
      }
    };
    const hit = (x, e) => { const r = vr(x); return vertical ? (e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left - 8 && e.clientX <= r.right + 8) : (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8); };
    box.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      // 20.11 его слова: «зажмёшь… оно провалится… и его можно перетащить. Это неправильно. Перетащить можно только саму кнопочку».
      // Окна кнопок (.menu: проверка, цена, ускорение…) и поля внутри не тащатся и не «прожимаются» (прожатие окна со стеклом ещё и подвешивало панель)
      const pop = e.target.closest('.menu');   // своё окно у кнопки; меню ≡ само сортируется изнутри (box внутри #menu), его не трогаем
      if ((pop && !pop.contains(box)) || e.target.closest('.ccpick, input, textarea, select')) return;
      const el = items().find((x) => x.contains(e.target));
      if (!el) return;
      // 20.11 его снимок: окно кнопки открыто, зажал саму кнопку → кнопка с окном «проваливается», «выглядит дёшево». С открытым окном не прожимаем
      if (el.querySelector('.menu:not([hidden])')) return;
      d = { el, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
      el.classList.add('lx-press');
      d.timer = setTimeout(() => {
        if (!d) return;
        d.on = true;
        el.classList.remove('lx-press'); el.classList.add('lx-lift'); box.classList.add('lx-on');
        try { el.setPointerCapture(d.id); } catch (er) {}
      }, 500);
    });
    document.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) { clearTimeout(d.timer); d.el.classList.remove('lx-press'); d = null; } return; }
      const over = items().find((x) => x !== d.el && hit(x, e));
      if (!over) return;
      const r = vr(over), after = vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
      if ((after ? over.nextSibling : over) === d.el) return;
      flip(() => box.insertBefore(d.el, after ? over.nextSibling : over));
    });
    const up = () => {
      if (!d) return;
      clearTimeout(d.timer);
      d.el.classList.remove('lx-press', 'lx-lift'); box.classList.remove('lx-on');
      if (d.on) {
        store(key, items().map(itemKey));
        eat = true; setTimeout(() => { eat = false; }, 250);       // отпускание после перетаскивания не нажимает кнопку
      }
      d = null;
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    // Mac: родной перенос и выделение во время удержания обрывают наш перенос (pointercancel) → гасим их, пока кнопка зажата
    for (const t of ['dragstart', 'selectstart']) box.addEventListener(t, (e) => { if (d && !e.target.closest('input, textarea')) e.preventDefault(); });
    box.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  }
  layoutSortable(document.querySelector('header.top'), 'head',
    (el) => !el.classList.contains('brand') && !el.contains($('menuBtn')) && !el.hidden && !!itemKey(el));
  layoutSortable($('mode'), 'mode', (el) => el.tagName === 'BUTTON');
  layoutSortable($('refMode'), 'refmode', (el) => el.tagName === 'BUTTON');
  /* ---------- меню ≡ под себя (15.11 его слова: «в меню возможность переставлять кнопки вверх, вниз… скрыть ненужное… и вернуть всё, как было,
     чтобы человек настроил приложение под себя идеально»). Как в iOS: «Настроить меню» → у пунктов глаз «скрыть / показать», порядок тянется
     удержанием 0,5 с вверх или вниз, «Вернуть как было». Пункты добавляют и другие файлы (Язык, Анимация в подсказках), поэтому после загрузки ---------- */
  const menuSetup = () => {
    const mm = $('menuMain');
    if (!mm || mm.dataset.mx) return;
    mm.dataset.mx = '1';
    const isIt = (el) => el.tagName === 'BUTTON' && !!el.id && el.id !== 'menuEdit' && el.id !== 'menuReset';
    const orig = [...mm.children].filter(isIt).map((el) => el.id);
    const HK = KEY + '.x.menuHidden';
    const hidden = () => store(HK) || [];
    // 15.11 его слова: «нажимаешь Настроить меню… непонятные интервалы, нет понимания, что ты в настройках». Заголовок с подсказкой сверху,
    // ручка слева у пунктов, внизу две кнопки в ряд: «Вернуть как было» и белая «Готово»
    const nc = $('newChat'); if (nc && !nc.title && !nc.dataset.gtip) nc.title = 'Начать с чистого листа';
    const head = document.createElement('div'); head.className = 'mx-head';
    head.innerHTML = '<b>Настройка меню</b><small>Тяни за ручку, глаз скрывает</small>';
    mm.insertBefore(head, mm.firstChild);
    const foot = document.createElement('div'); foot.className = 'mx-foot';
    const edit = document.createElement('button'); edit.className = 'menu-item mx-edit'; edit.id = 'menuEdit'; edit.textContent = 'Настроить меню';
    const reset = document.createElement('button'); reset.className = 'mx-reset'; reset.id = 'menuReset'; reset.textContent = 'Сбросить'; reset.title = 'Вернуть порядок и показать все пункты';
    foot.appendChild(reset); foot.appendChild(edit); mm.appendChild(foot);
    const paint = () => {
      const h = hidden(), on = mm.classList.contains('mx-on');
      for (const el of [...mm.children].filter(isIt)) {
        el.classList.toggle('mx-hid', h.includes(el.id));
        if (!el.querySelector('.mx-grip')) { const g = document.createElement('span'); g.className = 'mx-grip'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i></i><i></i><i></i>'; el.insertBefore(g, el.firstChild); }
        let eye = el.querySelector('.mx-eye');
        if (!eye) { eye = document.createElement('span'); eye.className = 'mx-eye'; el.appendChild(eye); }
        eye.innerHTML = h.includes(el.id)
          ? '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 9s2.4-4.5 6.5-4.5S15.5 9 15.5 9 13.1 13.5 9 13.5 2.5 9 2.5 9z" opacity=".5"/><path d="M3.5 14.5 14.5 3.5"/></svg>'
          : '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 9s2.4-4.5 6.5-4.5S15.5 9 15.5 9 13.1 13.5 9 13.5 2.5 9 2.5 9z"/><circle cx="9" cy="9" r="2"/></svg>';
        eye.title = h.includes(el.id) ? 'Показать' : 'Скрыть';
      }
      edit.textContent = on ? 'Готово' : 'Настроить меню';
    };
    edit.addEventListener('click', (e) => { e.stopPropagation(); mm.classList.toggle('mx-on'); paint(); });
    reset.addEventListener('click', (e) => {
      e.stopPropagation();
      store(HK, []); try { localStorage.removeItem(KEY + '.x.lay.menu'); } catch (er) {}
      for (const id of orig) { const el = $(id); if (el) mm.insertBefore(el, foot); }
      paint();
    });
    // в режиме настройки пункт не срабатывает: щелчок по глазу прячет или показывает
    mm.addEventListener('click', (e) => {
      if (!mm.classList.contains('mx-on')) return;
      const it = e.target.closest('button'); if (!it || !isIt(it)) return;
      e.stopPropagation(); e.preventDefault();
      if (e.target.closest('.mx-eye')) { const h = hidden(), i = h.indexOf(it.id); if (i < 0) h.push(it.id); else h.splice(i, 1); store(HK, h); paint(); }
    }, true);
    layoutSortable(mm, 'menu', isIt, true);
    paint();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(menuSetup, 0)); else setTimeout(menuSetup, 0);
  const mcss = document.createElement('style');
  mcss.textContent = `#menuMain .mx-hid { display: none; }
  #menuMain.mx-on .mx-hid { display: flex; opacity: .4; }
  #menuMain .menu-item { position: relative; }
  #menuMain .mx-head { display: none; padding: 6px 8px 10px; }
  #menuMain.mx-on .mx-head { display: block; }
  #menuMain .mx-head b { display: block; font: 600 13px var(--sans); color: var(--text); }
  #menuMain .mx-head small { display: block; margin-top: 2px; font: 11px var(--sans); color: var(--muted); }
  #menuMain .mx-grip, #menuMain .mx-eye { display: none; }
  #menuMain.mx-on .menu-item:not(.mx-edit) { padding-left: 34px; cursor: grab; }
  #menuMain.mx-on .mx-grip { display: grid; gap: 3px; position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 12px; }
  #menuMain.mx-on .mx-grip i { display: block; height: 1.5px; border-radius: 1px; background: var(--muted); }
  #menuMain.mx-on .mx-eye { display: grid; place-items: center; position: absolute; right: 8px; top: 50%; width: 26px; height: 26px; margin-top: -13px; border-radius: 8px; color: var(--soft); cursor: pointer; }
  #menuMain.mx-on .mx-eye:hover { background: var(--tint); color: var(--text); }
  #menuMain.mx-on .mx-eye svg { width: 17px; height: 17px; }
  #menuMain.mx-on .menu-item .pr { visibility: hidden; }
  #menuMain .mx-foot { display: block; margin-top: 4px; }
  #menuMain .mx-foot .mx-reset { display: none; }
  #menuMain .mx-edit { width: 100%; display: flex; justify-content: center; text-align: center; color: var(--muted); }
  #menuMain .mx-edit:hover { color: var(--text); }
  #menuMain.mx-on .mx-foot { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding-top: 8px; border-top: 1px solid var(--line); }
  #menuMain.mx-on .mx-foot .mx-reset { display: block; height: 34px; padding: 0 6px; border-radius: 10px; border: 1px solid var(--line-strong); background: transparent; color: var(--soft); font: 600 11.5px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
  #menuMain.mx-on .mx-foot .mx-reset:hover { color: var(--text); border-color: var(--accent); }
  #menuMain.mx-on .mx-edit { display: flex; align-items: center; justify-content: center; text-align: center; height: 34px; padding: 0; border: 0; border-radius: 10px; background: rgba(255,255,255,.92) !important; color: #000; font: 600 12px var(--sans); white-space: nowrap; box-shadow: none; }
  #menuMain.mx-on .mx-edit:hover { background: #fff !important; color: #000; }`;
  document.head.appendChild(mcss);
   // 15.11 его слова: «кнопочкам только визуал и с анимацией возможность перетаскивать, у нас же всё можно перетаскивать»

  /* ---------- 4. «Сброс» к исходному виду и 3 профиля (его слова: «возврат к первоначальной доске… 3 профиля, разные вариации дизайна») ---------- */
  const LOOK = KEY === 'cc' ? 'cc.look' : 'chk.look';
  // 15.11 его слова: «единственное, что может вернуть панель в исходное, как при первом открытии, если человек сам сбросит настройки».
  // В вид входит всё, что он настраивает под себя: меню (порядок, скрытые), «Инструменты» (скрытые, порядок блоков и стопок), анимация в подсказках,
  // подбор масштаба под экран (после «Сброса» подберётся заново, как в первый раз) и снимок темы для мгновенной отрисовки
  const DESIGN = (k) => k === LOOK || k === LOOK + '.paint' || k.indexOf(KEY + '.x.swatch.') === 0 || k.indexOf(KEY + '.x.lay.') === 0 ||
    k === KEY + '.x.menuHidden' || k === KEY + '.x.screenManual' || k === KEY + '.x.zoomManual' ||
    (KEY === 'chk' && k === 'chk.stepOrder') || (KEY === 'cc' && /^cc\.x\.(order|favs|hidden|tlHidden|tlOrder|tlStack|tlNarrowOrder|keyPv)$/.test(k));

  /* ---------- 5. AE: убрать стиль субтитров крестиком (14.11 его слова: «удалить стиль, и он бы возвращался, если сбрасывать всё обратно»).
     Файл стиля не трогаем, плитка только прячется; «Сброс» в «Настройках стиля» возвращает все ---------- */
  if (KEY === 'cc' && $('psets') && typeof fillPresets === 'function') {
    const hcss = document.createElement('style');
    hcss.textContent = `.pset .lx-del { position: absolute; top: 4px; right: 30px; width: 22px; height: 22px; border-radius: 7px; display: grid; place-items: center;
      color: #fff; background: rgba(0,0,0,.28); opacity: 0; transition: opacity .15s, background .15s; z-index: 2; font-size: 13px; line-height: 1; }
    .pset:hover .lx-del { opacity: .7; }
    .pset .lx-del:hover { opacity: 1; background: rgba(170, 40, 50, .75); }`;
    document.head.appendChild(hcss);
    const hideTiles = () => {
      const hidden = store('cc.x.hidden') || [];
      for (const b of [...$('psets').children]) {
        const id = b.dataset.id;
        if (!id) continue;
        if (hidden.includes(id)) { b.remove(); continue; }
        if (b.querySelector('.lx-del')) continue;
        const x = document.createElement('span');
        x.className = 'lx-del'; x.textContent = '✕'; x.title = 'Убрать стиль';
        x.addEventListener('pointerdown', (e) => e.stopPropagation());   // не начинать перетаскивание плитки
        x.addEventListener('click', (e) => {
          e.stopPropagation();
          store('cc.x.hidden', (store('cc.x.hidden') || []).concat([id]));
          const wasOn = b.classList.contains('on');
          b.remove();
          if (wasOn) { const f = $('psets').querySelector('.pset[data-id]'); if (f) f.click(); }
          add('hint', 'Стиль убран · вернуть: Настройки стиля → Сброс');
        });
        b.appendChild(x);
      }
    };
    const baseFill = fillPresets;
    fillPresets = function () { baseFill(); hideTiles(); };   // eslint-disable-line no-global-assign
    hideTiles();
    if (!($('psets').querySelector('.pset.on'))) { const f = $('psets').querySelector('.pset[data-id]'); if (f) f.click(); }
  }
  const snap = () => { const o = {}; for (const k of Object.keys(localStorage)) if (DESIGN(k)) o[k] = localStorage.getItem(k); return o; };
  const wipe = () => { for (const k of Object.keys(localStorage)) if (DESIGN(k)) localStorage.removeItem(k); };
  const PROF = KEY + '.x.profile';
  let prof = store(PROF) || 1;
  const save = () => store(PROF + '.' + prof, snap());
  window.addEventListener('beforeunload', save);
  const leave = () => { window.removeEventListener('beforeunload', save); location.reload(); };
  // 15.11 аудит: перезагрузка убила бы работу Claude/Codex на середине (running из main.js)
  const busyNow = () => typeof running !== 'undefined' && !!running;
  const busySay = () => { if (typeof add === 'function') add('hint', 'Дождись конца работы или нажми стоп'); };

  const back = $('lookBack'), bar = document.createElement('div');
  bar.className = 'lx-bar';
  back.parentNode.insertBefore(bar, back);
  bar.appendChild(back);
  const reset = document.createElement('button');
  reset.className = 'lx-reset'; reset.textContent = 'Сброс'; reset.title = 'Вернуть исходный вид';
  bar.appendChild(reset);
  reset.addEventListener('click', () => {
    if (reset.dataset.sure !== '1') {            // второй щелчок подтверждает: случайно не сбросить
      reset.dataset.sure = '1'; reset.textContent = 'Точно?';
      setTimeout(() => { reset.dataset.sure = ''; reset.textContent = 'Сброс'; }, 2500);
      return;
    }
    if (busyNow()) { busySay(); return; }
    wipe(); store(PROF + '.' + prof, {}); leave();
  });
  const psec = document.createElement('div'), prow = document.createElement('div');
  psec.className = 'menu-sec'; psec.textContent = 'Профиль';
  prow.className = 'sizes'; prow.id = 'profiles';
  const firstSec = document.querySelector('#menuLook .menu-sec');
  firstSec.parentNode.insertBefore(psec, firstSec);
  psec.after(prow);
  for (const n of [1, 2, 3]) {
    const b = document.createElement('button');
    b.textContent = String(n); b.title = 'Свой вид ' + n;
    b.classList.toggle('on', n === prof);
    b.addEventListener('click', () => {
      if (n === prof) return;
      if (busyNow()) { busySay(); return; }
      save();
      const next = store(PROF + '.' + n);
      const from = next || store(PROF + '.' + prof) || {};   // пустой профиль начинается с текущего вида
      wipe();
      for (const [k, v] of Object.entries(from)) localStorage.setItem(k, v);
      store(PROF, n);
      leave();
    });
    prow.appendChild(b);
  }
  // 14.11 его слова: «когда меняешь профиль… меню сразу выключается. Нужно, чтобы оно оставалось». После перезагрузки открываем его снова
  const REOPEN = KEY + '.x.reopenLook';
  try {
    if (sessionStorage.getItem(REOPEN)) {
      sessionStorage.removeItem(REOPEN);
      setTimeout(() => { $('menuBtn').click(); $('openLook').click(); }, 60);
    }
  } catch (e) {}
  const leaveOpen = () => { if (busyNow()) return; try { sessionStorage.setItem(REOPEN, '1'); } catch (e) {} };
  for (const b of prow.children) b.addEventListener('click', leaveOpen, true);
  reset.addEventListener('click', () => { if (reset.dataset.sure === '1') leaveOpen(); }, true);

  /* ---------- 6. темы: убрать лишнюю крестиком и добавить свою (его слова: «убираем Полночь и вместо него добавляем свой цвет, как в подложке») ---------- */
  const HIDE = KEY + '.x.swatch.hide', CUST = KEY + '.x.swatch.custom';
  const scss = document.createElement('style');
  scss.textContent = `#themes .swatch { position: relative; }
  .swatches .sw-br { flex-basis: 100%; height: 0; grid-column: 1 / -1; }
  .swatches .swatch { position: relative; }
  .swatches .sw-add { overflow: hidden; }
  .swatches .sw-add input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; padding: 0; border: 0; }
  .swatches .sw-slot { background: rgba(255,255,255,.05) !important; opacity: .6; transition: opacity .15s; }
  .swatches .sw-slot::before { content: ''; position: absolute; inset: 4px; border-radius: 50%; border: 1px dashed var(--line-hover); pointer-events: none; }
  .swatches .sw-slot::after { content: ''; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(var(--muted), var(--muted)) center / 8px 1.5px no-repeat, linear-gradient(var(--muted), var(--muted)) center / 1.5px 8px no-repeat; }
  .swatches .sw-slot:hover { opacity: 1; }
  .swatches .sw-mine .sw-x { position: absolute; top: -5px; right: -5px; width: 15px; height: 15px; border-radius: 50%; display: none; place-items: center;
    background: rgb(var(--d-rgb)); color: var(--soft); font: 9px/1 sans-serif; box-shadow: 0 0 0 1px var(--line-hover); }
  .swatches .sw-mine:hover .sw-x { display: grid; }
  .swatches .sw-mine .sw-x:hover { color: #fff; background: #b33a45; }
  .lx-off { display: none !important; }
  #showRow { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; padding: 0 10px 8px; }   /* ровные карточки по 2 в ряд, подписи целиком (14.11) */
  #showRow button:last-child:nth-child(odd) { grid-column: span 2; }
  #showRow button { height: 28px; padding: 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--muted); font: 600 11px var(--sans); }
  #showRow button.on { color: var(--text); border-color: var(--line-hover); background: rgba(var(--g-rgb), .14); }`;
  document.head.appendChild(scss);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const hexRgb = (h) => [0, 2, 4].map((i) => parseInt(h.replace('#', '').substr(i, 2), 16));
  const palette = (hex) => {                       // своя тема по одному цвету: графит с оттенком этого цвета, как у «Стекла»
    const a = hexRgb(hex), j = (x) => x.join(', '), lum = 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    return { name: 'Свой цвет', kit: true, mid: true, a: j(a), g: j(mix(a, [0, 0, 0], 0.15)), l: j(mix(a, [255, 255, 255], 0.5)),
      c: j(mix([56, 60, 66], a, 0.14)), d: j(mix([40, 43, 48], a, 0.1)), f: j(mix([32, 35, 40], a, 0.08)),
      bg: 'rgb(' + j(mix([36, 39, 44], a, 0.08)) + ')', ink: lum > 150 ? '#18191b' : '#ffffff', text: '#f2f4f7', muted: '#a9b0b9', soft: '#d6dbe1' };
  };
  const pick = (id) => {
    if (typeof themeKey === 'function') { look[themeKey()] = id; applyLook(id, look.size); } else { look.theme = id; applyLook(); }
  };
  /* ---------- свой стиль из двух цветов (20.11 его слова: «может выкрутить полностью в чёрный, и тогда… практически не видно…
     меняешь два цвета: один акцентный, другой основной… чтобы мог максимально тонко настроить для себя»).
     Акцент: кнопки, выделение, «Cut» в логотипе. Фон: основа панели. Защита читаемости: акцент не ближе 3:1 к фону по контрасту
     (иначе панель сама осветляет или затемняет его и пишет об этом), текст и значки светлые или тёмные по фону, карточки и кромки из фона. ---------- */
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const contrast = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const toHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  const guardAccent = (A, B) => {   // → [акцент, поправлен ли]
    if (contrast(A, B) >= 3) return [A, false];
    const to = lum(B) < 0.4 ? [255, 255, 255] : [0, 0, 0];
    for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(A, to, t); if (contrast(c, B) >= 3) return [c, true]; }
    return [to, true];
  };
  const palette2 = (accHex, bgHex) => {
    const B = hexRgb(bgHex), [A, fixed] = guardAccent(hexRgb(accHex), B), j = (x) => x.join(', ');
    const dark = lum(B) < 0.4, W = [255, 255, 255], K = [0, 0, 0];
    return { name: 'Свой стиль', kit: true, mid: dark, light: !dark, fixed, acc: toHex(A),
      a: j(A), g: j(mix(A, K, 0.15)), l: j(mix(A, W, 0.5)),
      c: j(dark ? mix(B, W, 0.11) : mix(B, K, 0.06)), d: j(dark ? mix(B, W, 0.06) : mix(B, K, 0.03)), f: j(dark ? mix(B, K, 0.3) : mix(B, W, 0.5)),
      bg: 'rgb(' + j(B) + ')', ink: lum(A) > 0.4 ? '#141416' : '#ffffff',
      text: dark ? '#f2f4f7' : '#16171a', muted: dark ? '#a9aeb6' : '#5f636b', soft: dark ? '#d8dce2' : '#33363c' };
  };
  // id своей темы: own-<акцент>-<фон> (старые own-<цвет> из одного цвета тоже читаются: фон как раньше, графит с оттенком)
  const ownTheme = (id) => {
    const m = /^own-([0-9a-f]{6})(?:-([0-9a-f]{6}))?$/i.exec(id || '');
    if (!m) return null;
    return m[2] ? palette2('#' + m[1], '#' + m[2]) : palette('#' + m[1]);
  };
  const ownSplit = (x) => (typeof x === 'string' ? { a: x, b: toHex(mix([36, 39, 44], hexRgb(x), 0.08)) } : x);   // старый формат: один цвет
  const ownId = (o) => 'own-' + o.a.slice(1) + '-' + o.b.slice(1);
  const ecss = document.createElement('style');
  ecss.textContent = `#ownEd { flex-basis: 100%; grid-column: 1 / -1; margin: 6px 0 2px; padding: 10px; border-radius: 12px; border: 1px solid var(--line-hover); background: rgba(var(--d-rgb), .9); }
  #ownEd .oe-prev { border-radius: 10px; padding: 10px; display: grid; gap: 8px; border: 1px solid rgba(127,127,127,.25); }
  #ownEd .oe-top { display: flex; align-items: center; gap: 8px; font: 800 14px var(--sans); letter-spacing: -0.04em; }
  #ownEd .oe-chip { margin-left: auto; height: 22px; padding: 0 9px; border-radius: 7px; display: grid; place-items: center; font: 600 10.5px var(--sans); letter-spacing: 0; }
  #ownEd .oe-run { height: 26px; border-radius: 13px; display: grid; place-items: center; font: 700 11.5px var(--sans); }
  #ownEd .oe-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; font: 600 11.5px var(--sans); color: var(--text); cursor: pointer; }
  #ownEd .oe-row span { flex: 1; }
  #ownEd .oe-sw { position: relative; flex: none !important; width: 28px; height: 28px; border-radius: 50%; overflow: hidden; border: 1px solid var(--line-hover); }
  #ownEd .oe-sw input { position: absolute; inset: -4px; width: calc(100% + 8px); height: calc(100% + 8px); opacity: 0; cursor: pointer; padding: 0; border: 0; }
  #ownEd .oe-hex { font: 10.5px var(--mono); color: var(--muted); width: 58px; text-align: right; font-weight: 400; }
  #ownEd .oe-note { min-height: 14px; margin-top: 6px; font-size: 10.5px; color: var(--muted); }
  #ownEd .oe-btns { display: flex; gap: 6px; margin-top: 8px; }
  #ownEd .oe-btns button { flex: 1; height: 28px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--text); font: 600 11.5px var(--sans); }
  #ownEd .oe-btns .oe-ok { background: rgb(var(--a-rgb)); color: var(--accent-ink); border-color: transparent; }`;
  document.head.appendChild(ecss);
  // окно правки: живой образец, два цвета, «Отмена» возвращает прежнюю тему. done(o) — сохранить {a, b}
  function ownEditor(box, start, done) {
    const prev = $('ownEd'); if (prev) prev.remove();
    const was = typeof themeKey === 'function' ? look[themeKey()] : look.theme;
    const o = { a: start.a, b: start.b };
    const ed = document.createElement('div'); ed.id = 'ownEd';
    ed.innerHTML = `<div class="oe-prev"><div class="oe-top"><span>Clodex<b class="oe-acc">Cut</b></span><span class="oe-chip">Кнопка</span></div><div class="oe-run">▶ Запустить</div></div>
      <label class="oe-row"><span>Акцент</span><b class="oe-hex" data-k="a"></b><span class="oe-sw"><input type="color" data-k="a"></span></label>
      <label class="oe-row"><span>Фон</span><b class="oe-hex" data-k="b"></b><span class="oe-sw"><input type="color" data-k="b"></span></label>
      <div class="oe-note"></div><div class="oe-btns"><button class="oe-no">Отмена</button><button class="oe-ok">Готово</button></div>`;
    box.appendChild(ed);
    const paint = () => {
      const t = palette2(o.a, o.b);
      THEMES['own-live'] = t; pick('own-live');
      const pv = ed.querySelector('.oe-prev');
      pv.style.background = t.bg; pv.style.color = t.text;
      ed.querySelector('.oe-acc').style.color = t.acc;
      Object.assign(ed.querySelector('.oe-chip').style, { background: 'rgb(' + t.c + ')', color: t.text, border: '1px solid ' + t.acc });
      Object.assign(ed.querySelector('.oe-run').style, { background: t.acc, color: t.ink });
      for (const k of ['a', 'b']) {
        ed.querySelector('input[data-k=' + k + ']').value = o[k];
        ed.querySelector('.oe-hex[data-k=' + k + ']').textContent = o[k];
        ed.querySelector('input[data-k=' + k + ']').parentElement.style.background = k === 'a' ? t.acc : o.b;
      }
      ed.querySelector('.oe-note').textContent = t.fixed ? 'Акцент подправлен, чтобы его было видно на этом фоне' : '';
    };
    for (const inp of ed.querySelectorAll('input[type=color]')) {
      inp.addEventListener('pointerdown', (e) => e.stopPropagation());
      inp.addEventListener('input', () => { o[inp.dataset.k] = inp.value.toLowerCase(); paint(); });
      inp.addEventListener('change', () => { o[inp.dataset.k] = inp.value.toLowerCase(); paint(); });
    }
    ed.addEventListener('click', (e) => e.stopPropagation());
    ed.querySelector('.oe-no').addEventListener('click', () => { ed.remove(); pick(was || 'ios'); });
    ed.querySelector('.oe-ok').addEventListener('click', () => { ed.remove(); done({ a: o.a, b: o.b }); });
    paint();
  }
  /* свои цвета третьим рядом (14.11 его слова: «добавить свой стиль в 3 строке цветов и удалять он мог бы только их… и также с подложкой»).
     До 6 своих: на шестом «+» пропадает, удалил свой, «+» вернулся. Готовые удалить нельзя. */
  const OWN_MAX = 6;
  const ACTIVE = KEY + '.x.swatch.ownActive';
  const RAINBOW = 'conic-gradient(#e86a6a, #e8d36a, #6ae89a, #6aa8e8, #b06ae8, #e86a6a)';
  function ownRow(box, kind) {
    if (!box) return;
    const LIST = KEY + '.x.swatch.own.' + kind;
    const isTheme = kind === 'themes', F = kind === 'cbs' ? 'cb' : 'pv';   // 15.11: и у «Подложки карточек» два своих места
    const choose = (hex) => {
      if (isTheme) { const id = ownId(hex); THEMES[id] = ownTheme(id); store(ACTIVE, id); pick(id); }   // hex у темы: {a, b}
      else { look[F] = hex; applyLook(typeof themeKey === 'function' ? look[themeKey()] || look.theme : undefined, look.size); }
    };
    function render() {
      box.querySelectorAll('.sw-br, .sw-mine, .sw-add').forEach((x) => x.remove());
      // 14.11: два своих места и у цвета, и у подложки. 20.11 его слова: «дать человеку только один стиль, чтобы он смог сделать себе тот, который он хочет» → у цвета одно
      const max = 2;   // 20.11 потом: «всё-таки два стиля, чтобы человек мог своих сделать»
      const list = (store(LIST) || []).slice(0, max).map((x) => (isTheme ? ownSplit(x) : x));
      const br = document.createElement('i'); br.className = 'sw-br';
      // без принудительного переноса: свои цвета и «+» сразу за готовыми (14.11: «выбор цвета в подложке съехал вниз»)
      for (const hex of list) {
        const b = document.createElement('button');
        b.className = 'swatch sw-mine'; b.title = 'Свой цвет';
        if (isTheme) { b.dataset.theme = ownId(hex); THEMES[b.dataset.theme] = ownTheme(b.dataset.theme); } else b.dataset[F] = hex;
        b.style.background = isTheme ? `radial-gradient(circle, ${THEMES[b.dataset.theme].acc || hex.a} 0 42%, ${hex.b} 46%)` : hex;
        if (isTheme) b.title = 'Свой стиль: нажми ещё раз, чтобы поменять цвета';
        b.innerHTML = '<span class="sw-x" title="Убрать свой цвет">✕</span>';
        b.querySelector('.sw-x').addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => {
          if (e.target.closest('.sw-x')) {
            e.stopPropagation(); e.preventDefault();
            store(LIST, (store(LIST) || []).filter((x) => (isTheme ? ownId(ownSplit(x)) !== ownId(hex) : x !== hex)));
            if (isTheme && store(ACTIVE) === b.dataset.theme) { store(ACTIVE, null); pick('ios'); }
            if (!isTheme && look[F] === hex) { look[F] = ''; applyLook(typeof themeKey === 'function' ? look[themeKey()] || look.theme : undefined, look.size); }
            render(); return;
          }
          e.stopPropagation();
          // своя тема уже выбрана: повторное нажатие открывает её правку (оба цвета)
          if (isTheme && store(ACTIVE) === b.dataset.theme) return ownEditor(box, hex, (o) => {
            store(LIST, (store(LIST) || []).map(ownSplit).map((x) => (ownId(x) === ownId(hex) ? o : x))); render(); choose(o); });
          choose(hex);
        });
        box.appendChild(b);
      }
      for (let n = list.length; isTheme && n < max; n++) {   // «+» темы: окно с акцентом и фоном; 20.11 его снимок: пустых мест видно оба, а не одно
        const add = document.createElement('button');
        add.className = 'swatch sw-add sw-slot'; add.title = 'Свой стиль: акцент и фон';
        add.addEventListener('click', (e) => { e.stopPropagation(); ownEditor(box, { a: '#7aa7ff', b: '#16171a' }, (o) => { store(LIST, (store(LIST) || []).map(ownSplit).concat([o]).slice(0, max)); render(); choose(o); }); });
        box.appendChild(add);
      }
      for (let n = list.length; !isTheme && n < max; n++) {
        const add = document.createElement('button');
        add.className = 'swatch sw-add sw-slot'; add.title = 'Добавить свой цвет';
        // 14.11 его слова: «„Добавить“ не должно появляться… просто нажимаешь на цвет, выбираешь его, и он появляется»
        add.innerHTML = '<input type="color" value="#7aa7ff">';
        const inp = add.querySelector('input');
        inp.addEventListener('pointerdown', (e) => e.stopPropagation());
        inp.addEventListener('click', (e) => e.stopPropagation());
        // пока водишь по палитре, цвет виден сразу (14.11: «цвет не меняется в реальном времени»); в ряд записывается при закрытии палитры
        inp.addEventListener('input', () => {
          const hex = inp.value.toLowerCase();
          if (isTheme) { THEMES['own-live'] = palette(hex); pick('own-live'); }
          else { look[F] = hex; applyLook(typeof themeKey === 'function' ? look[themeKey()] || look.theme : undefined, look.size); }
        });
        inp.addEventListener('change', () => {
          const hex = inp.value.toLowerCase(), cur = store(LIST) || [];
          if (!cur.includes(hex)) store(LIST, cur.concat([hex]).slice(0, max));
          render(); choose(hex);
        });
        box.appendChild(add);
      }
      if (typeof applyLook === 'function') for (const x of box.querySelectorAll('.sw-mine')) x.classList.toggle('on', isTheme ? x.dataset.theme === store(ACTIVE) : x.dataset[F] === look[F]);
    }
    render();
    if (isTheme) box.addEventListener('click', (e) => {   // выбрал готовую тему: своя больше не активна
      const b = e.target.closest('.swatch');
      if (b && !b.classList.contains('sw-mine') && !b.classList.contains('sw-add')) store(ACTIVE, null);
    }, true);
    return render;
  }
  // прежний одиночный «свой цвет» переносим в ряд
  const old = store(CUST);
  if (old && old.hex) { const k = KEY + '.x.swatch.own.themes', l = store(k) || []; if (!l.includes(old.hex)) store(k, l.concat([old.hex])); if (old.on) store(ACTIVE, 'own-' + old.hex.slice(1)); }
  try { localStorage.removeItem(CUST); } catch (e) {}
  ownRow($('themes'), 'themes');
  if ($('pvs')) { const po = $('pvs').querySelector('.pv-own'); if (po) po.remove(); ownRow($('pvs'), 'pvs'); }
  if ($('cbs')) { const co = $('cbs').querySelector('.pv-own'); if (co) co.remove(); ownRow($('cbs'), 'cbs'); }
  const act = store(ACTIVE);
  if (act && ownTheme(act)) { THEMES[act] = ownTheme(act); pick(act); }
  // удалять готовые цвета нельзя (14.11 его слова: «предустановки трогать нельзя… хочет свой цвет, просто выбирает»); прежний список скрытых чистим
  try { localStorage.removeItem(HIDE); } catch (e) {}

  /* ---------- 7. «Показывать» (его слова: «чтобы он мог убрать референс… отключить таймер, сейф-зону, вотермарку… то, что ему не нужно») ---------- */
  const SHOW = KEY + '.x.lay.hide';
  const NAMES = { timer: 'Таймер', szBtn: 'Сейф-зона', wmBtn: 'Вотермарка', spBtn: 'Ускорить голос', syncBtn: 'Синхрон', voiceBtn: 'Голос', gfxBtn: 'Графика', priceBtn: 'Цена',
    checksBar: 'Проверки', subs: 'Субтитры', ref: 'Референс', tools: 'Инструменты' };
  const headItems = () => [...document.querySelectorAll('header.top > .lx-item')];
  const tabs = () => (KEY === 'cc' ? [...$('mode').children].filter((b) => b.dataset.mode) : []);
  const shown = [...tabs().map((b) => [b.dataset.mode, b]), ...headItems().map((el) => [itemKey(el), el])].filter(([k]) => NAMES[k]);
  function applyShow() {
    const hidden = store(SHOW) || [];
    for (const [k, el] of shown) el.classList.toggle('lx-off', hidden.includes(k));
    const on = tabs().find((b) => b.classList.contains('on'));
    if (on && on.classList.contains('lx-off')) {
      const f = tabs().find((b) => !b.classList.contains('lx-off'));
      // щелчок по вкладке закрывал меню (14.11 его слова: «что-то уберёшь, и закрывается настройка стиля»): меню открываем обратно
      const menuOpen = !$('menu').hidden && !$('menuLook').hidden;
      if (f) f.click();
      if (menuOpen) setTimeout(() => { if ($('menu').hidden) { $('menuBtn').click(); $('openLook').click(); } }, 0);
    }
  }
  if (shown.length) {
    const hsec = document.createElement('div'), hrow = document.createElement('div');
    hsec.className = 'menu-sec'; hsec.textContent = 'Показывать';
    hrow.id = 'showRow';
    const logoSec = [...document.querySelectorAll('#menuLook .menu-sec')].pop();
    logoSec.parentNode.insertBefore(hsec, logoSec); hsec.after(hrow);
    for (const [k] of shown) {
      const b = document.createElement('button');
      b.textContent = NAMES[k];
      const paint = () => b.classList.toggle('on', !(store(SHOW) || []).includes(k));
      b.addEventListener('click', () => {
        let h = store(SHOW) || [];
        h = h.includes(k) ? h.filter((x) => x !== k) : h.concat([k]);
        if (tabs().length && tabs().every((t) => h.includes(t.dataset.mode))) return;   // хотя бы одна вкладка остаётся
        store(SHOW, h); paint(); applyShow();
      });
      paint();
      hrow.appendChild(b);
    }
    applyShow();
  }
})();

/* ---------- 8. подсказки везде как в «Плавности ключей» (14.11 его слова: «подсказки классно сделаны в инструментах… сделать такие везде…
   и чтобы менялись в соответствии с темой»). Все title панели показываются своей подсказкой: цвета темы, плавно, через 0,75 с ---------- */
(function () {
  let tip = document.getElementById('ccTip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'ccTip'; tip.hidden = true; document.body.appendChild(tip); }
  const css = document.createElement('style');
  css.textContent = `#ccTip { position: fixed; z-index: 3000; pointer-events: none; padding: 5px 9px; border-radius: 7px; max-width: 240px;
    background: rgb(var(--d-rgb)); color: var(--soft); border: 1px solid var(--line); box-shadow: 0 8px 22px -10px rgba(0,0,0,.5);
    font: 500 11.5px/1.35 var(--sans, "Segoe UI", sans-serif); opacity: 0; transform: translateY(3px);
    transition: opacity .28s cubic-bezier(.33,0,.67,1), transform .28s cubic-bezier(.33,0,.67,1); }
  #ccTip[hidden] { display: none; }
  #ccTip.show { opacity: 1; transform: none; }`;
  document.head.appendChild(css);
  let timer = 0, cur = null;
  const hide = () => { clearTimeout(timer); cur = null; tip.classList.remove('show'); tip.hidden = true; };
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest && e.target.closest('[data-pane="tools"]')) return;     // у «Инструментов» свои подсказки (extras.js), тот же вид
    const t = e.target.closest && e.target.closest('[title], [data-gtip]');
    if (t === cur) return;
    hide();
    if (!t) return;
    if (t.hasAttribute('title')) { t.dataset.gtip = t.getAttribute('title'); t.removeAttribute('title'); }   // родная серая подсказка Windows больше не вылезает
    const text = t.dataset.gtip;
    if (!text) return;
    cur = t;
    timer = setTimeout(() => {
      if (cur !== t || !document.contains(t)) return;
      tip.textContent = text;
      tip.hidden = false;
      const z = parseFloat(document.body.style.zoom) || 1, r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      const top = r.top - h - 6 >= 4 ? r.top - h - 6 : r.bottom + 6;            // нет места сверху: снизу
      tip.style.left = Math.max(6, Math.min(innerWidth / z - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      tip.style.top = top + 'px';
      requestAnimationFrame(() => tip.classList.add('show'));
    }, t.closest('#menu') ? 500 : 750);   // 15.11: в меню ≡ подсказки быстрее (было 2 с, его слова «очень долго ждать»)
  });
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('mouseleave', hide);
  window.addEventListener('blur', hide);
})();

/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* ClodexCut для After Effects — добавки 14.11.2026 поверх main.js (грузится после него и пользуется его $, add, AE, look, THEMES):
 *   1) темы светлее «Стекло» и «Титан»; 2) цвет подложки плиток стилей; 3) любимые стили первыми и перестановка мышью;
 *   4) вкладка «Инструменты» (host/tools.jsx), работает без Claude.
 * Отдельным файлом, чтобы не править main.js: он почти копия Premiere-панели. Стили: css/extras.css. */
'use strict';
(function () {
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };

  /* ---------- 1. темы светлее (палитры GlassLoad «Стекло» и «Титан», фон поднят с почти чёрного до графита) ---------- */
  // темы «Стекло», «Титан» и остальные новые живут в THEMES main.js с 14.11 (там же класс mid)
  const baseLook = applyLook;
  applyLook = function () {                      // eslint-disable-line no-global-assign
    // старые подложки (до 14.11) ведут на ближайшие новые, чтобы выбор не слетел
    const OLD_PV = { '#414a58': '#44505f', '#2a3a55': '#3a4e64', '#2d4238': '#44524a', '#4b3a2c': '#554c41', '#45324f': '#4b4269', '#6a727d': '#44505f', '#5c3530': '#5c4441', '#3e3370': '#4b4269', '#1e4b70': '#3a4e64' };
    if (OLD_PV[look.pv]) look.pv = OLD_PV[look.pv];
    baseLook();
    document.documentElement.classList.toggle('pvc', !!look.pv);
    if (look.pv) document.documentElement.style.setProperty('--pv', look.pv); else document.documentElement.style.removeProperty('--pv');
    // 14.11 его слова: «тень не видно из-за тёмного фона… подложка стилей, он всё равно остаётся тёмным»: превью редактора берёт цвет подложки (--pvbg)
    if (look.pv) document.documentElement.style.setProperty('--pvbg', look.pv); else document.documentElement.style.removeProperty('--pvbg');
    const rgb = /^#?([0-9a-f]{6})$/i.test(look.pv || '') ? [0, 2, 4].map((i) => parseInt(look.pv.replace('#', '').substr(i, 2), 16)) : null;
    document.documentElement.classList.toggle('pvlight', !!rgb && (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) > 160);   // светлая подложка: текст в превью чёрный
    const known = !look.pv || !!document.querySelector('#pvs .swatch[data-pv="' + look.pv + '"]');
    for (const b of document.querySelectorAll('#pvs .swatch')) b.classList.toggle('on', b.dataset.pv === undefined ? !known : b.dataset.pv === (look.pv || ''));
  };
  if (!store('cc.x.mid')) { store('cc.x.mid', 1); look.theme = 'ios'; }   // 14.11 вечер: исходная тема фирменная ClodexCut   // один раз включаем новую тему: он просил светлее; вернуть можно кружком

  /* ---------- 2. подложка плиток стилей: цвет в «Настройки стиля» ---------- */
  // 14.11 его слова: «оставить цвета только те, которые соответствуют цвету… стекло → подложка стекло, роза → роза… чёрный и белый 100 %».
  // Подложка на каждую тему в том же порядке: оттенок карточек темы чуть светлее; белая к серебристой «After Effects», чёрная к «Как After Effects»
  const PV = [['#44505f', 'Стекло'], ['#624656', 'Роза'], ['#44524a', 'Лес'], ['#554c41', 'Янтарь'], ['#f2f2f2', 'Белая, к «After Effects», текст чёрный'], ['#5c4441', 'Закат'], ['#4b4269', 'Ирис'], ['#3a4e64', 'Лазурь'], ['#623c3e', 'Рубин'], ['', 'Чёрная, к «Как After Effects»']];
  const sec = document.createElement('div');
  sec.className = 'menu-sec';
  // 15.11 его «да, делай все пункты и кнопку в AE»: подложка = «Фон превью» для всех превью (плитки, редактор стиля, табло счётчика, ролики эффектов)
  sec.textContent = 'Фон превью';   // кнопка «В композицию» убрана 15.11: «мне не нравится, убери вообще»
  const pvs = document.createElement('div');
  pvs.className = 'swatches';
  pvs.id = 'pvs';
  for (const [hex, name] of PV) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.pv = hex;
    b.title = name;
    b.style.background = hex || '#000000';
    b.addEventListener('click', () => { look.pv = hex; applyLook(); });
    pvs.appendChild(b);
  }
  const own = document.createElement('label');
  own.className = 'swatch pv-own';
  own.title = 'Свой цвет';
  own.innerHTML = '<input type="color" value="#414a58">';
  own.querySelector('input').addEventListener('input', (e) => { look.pv = e.target.value; applyLook(); });
  pvs.appendChild(own);
  $('menuLook').insertBefore(pvs, $('sizes').previousElementSibling);

  /* ---------- «Подложка карточек» во «Инструментах» (15.11 его слова: «возможность изменить цвет подложек, на которых всё находится…
     прекомпозиции, плавность ключей, карточки»). Как в теме, темнее, светлее, пять тихих оттенков и свой цвет ---------- */
  // 15.11 его слова: «не умещается… вместо градиента добавить свои цвета»: 4 готовых + 2 своих места, один ряд как у остальных
  const CB = [['', 'Как в теме'], ['dark', 'Темнее'], ['light', 'Светлее'], ['#2b3038', 'Графит']];
  const cbCss = (v) => v === 'dark' ? 'rgba(0, 0, 0, .34)' : v === 'light' ? 'rgba(255, 255, 255, .085)'
    : /^#[0-9a-f]{6}$/i.test(v || '') ? 'rgba(' + [0, 2, 4].map((i) => parseInt(v.slice(1).substr(i, 2), 16)).join(', ') + ', .82)' : '';
  const cbApply = () => {
    const css = cbCss(look.cb);
    document.documentElement.classList.toggle('cbc', !!css);
    if (css) document.documentElement.style.setProperty('--cardbg', css); else document.documentElement.style.removeProperty('--cardbg');
    const known = !look.cb || CB.some(([v]) => v === look.cb);
    for (const b of document.querySelectorAll('#cbs .swatch')) if (b.dataset.cb !== undefined) b.classList.toggle('on', b.dataset.cb === (look.cb || ''));
  };
  const cbSec = document.createElement('div'); cbSec.className = 'menu-sec'; cbSec.textContent = 'Подложка карточек';
  const cbs = document.createElement('div'); cbs.className = 'swatches'; cbs.id = 'cbs';
  for (const [v, name] of CB) {
    const b = document.createElement('button'); b.className = 'swatch cb-sw'; b.dataset.cb = v; b.title = name;
    b.style.background = v === '' ? 'linear-gradient(135deg, rgba(var(--c-rgb), 1) 0 50%, rgba(var(--d-rgb), 1) 50%)' : v === 'dark' ? '#111113' : v === 'light' ? '#5a5a62' : v;
    b.addEventListener('click', () => { look.cb = v; if (!v) delete look.cb; applyLook(); });
    cbs.appendChild(b);
  }
  $('menuLook').insertBefore(cbs, $('sizes').previousElementSibling);
  $('menuLook').insertBefore(cbSec, cbs);
  const baseLook2 = applyLook;
  applyLook = function () { baseLook2(); cbApply(); };   // eslint-disable-line no-global-assign
  cbApply();
  $('menuLook').insertBefore(sec, pvs);

  /* ---------- 3. любимые стили и свой порядок ---------- */
  let favs = store('cc.x.favs') || [], order = store('cc.x.order') || [];
  const basePresets = AE.presets;
  AE.presets = function () {
    const all = basePresets.apply(AE, arguments), pos = (p) => { const i = order.indexOf(p.id); return i < 0 ? order.length + all.indexOf(p) : i; };
    return all.slice().sort((x, y) => (favs.includes(y.id) - favs.includes(x.id)) || (pos(x) - pos(y)));
  };
  const tiles = () => [...$('psets').children].filter((x) => x.dataset.id);
  function decorate() {
    for (const b of tiles()) {
      const f = document.createElement('span');
      f.className = 'fav' + (favs.includes(b.dataset.id) ? ' on' : '');
      f.textContent = '♥';
      f.title = 'Любимый: встанет первым';
      f.addEventListener('pointerdown', (e) => e.stopPropagation());
      f.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = b.dataset.id;
        favs = favs.includes(id) ? favs.filter((x) => x !== id) : favs.concat(id);
        store('cc.x.favs', favs);
        fillPresets();
      });
      b.appendChild(f);
      b.addEventListener('pointerdown', (e) => dragStart(e, b));
    }
  }
  // перестановка мышью: указателем, а не HTML5-drag (общий drop панели ждёт файлы и переключает на «Референс»).
  // 14.11 его слова: «убрать вторую строку… зажать и сделать свайп, и появляется дальше, что справа». Стили одной строкой:
  // быстрый свайп листает ряд вбок, удержание 0,5 с «прожимает» плитку и её можно переставить (как вкладки и кнопки, js/look-x.js).
  function dragStart(e, b) {
    if (e.button !== 0 || b.disabled) return;
    const box = $('psets'), x0 = e.clientX, y0 = e.clientY, s0 = box.scrollLeft;
    let mode = null;                                               // null → 'swipe' или 'move'
    b.classList.add('lx-press');
    const hold = setTimeout(() => { if (!mode) { mode = 'move'; b.classList.remove('lx-press'); b.classList.add('drag-src', 'lx-lift'); box.classList.add('reorder'); } }, 500);
    const move = (ev) => {
      if (!ev.buttons && ev.isTrusted) { up(); return; }            // кнопку отпустили за пределами панели
      if (!mode) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        mode = 'swipe'; clearTimeout(hold); b.classList.remove('lx-press'); box.classList.add('swiping');
      }
      if (mode === 'swipe') { box.scrollLeft = s0 - (ev.clientX - x0); return; }
      const r0 = box.getBoundingClientRect();                       // у края ряда при перестановке листаем сами
      if (ev.clientX > r0.right - 30) box.scrollLeft += 12; else if (ev.clientX < r0.left + 30) box.scrollLeft -= 12;
      const over = document.elementFromPoint(ev.clientX, ev.clientY), t = over && over.closest('.pset');
      if (!t || t === b || !t.dataset.id || t.parentNode !== box) return;
      const r = t.getBoundingClientRect();
      box.insertBefore(b, ev.clientX > r.left + r.width / 2 ? t.nextSibling : t);
    };
    const up = () => {
      clearTimeout(hold);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      b.classList.remove('lx-press', 'lx-lift', 'drag-src');
      box.classList.remove('reorder', 'swiping');
      if (!mode) return;
      b.addEventListener('click', (ev) => ev.stopImmediatePropagation(), { capture: true, once: true });   // отпускание после свайпа или сдвига стиль не выбирает
      if (mode === 'move') setTimeout(() => { const sl = box.scrollLeft; order = tiles().map((x) => x.dataset.id); store('cc.x.order', order); fillPresets(); box.scrollLeft = sl; }, 0);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }
  // колесо мыши тоже листает ряд стилей вбок.
  // 23.11 его слова (Mac): «надо вести пальцами вверх, и тогда лента едет вправо… вправо = вправо, влево = влево».
  // Тачпад (хоть раз прислал движение по X) листает только жестом вбок, вверх-вниз остаётся прокруткой панели; у мыши без X колесо как раньше листает вбок
  let padSeen = false;
  $('psets').addEventListener('wheel', (e) => {
    const box = $('psets');
    if (Math.abs(e.deltaX) > 0 && !e.shiftKey) padSeen = true;   // Shift+колесо мыши тоже даёт X, это не тачпад
    if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) { box.scrollLeft += e.deltaX; e.preventDefault(); return; }   // сами: на Mac иначе жест уходит в «назад»
    if (padSeen || e.shiftKey) return;
    box.scrollLeft += e.deltaY; e.preventDefault();
  }, { passive: false });
  const baseFill = fillPresets;
  fillPresets = function () { baseFill(); decorate(); };   // eslint-disable-line no-global-assign
  fillPresets();

  /* ---------- 4. вкладка «Инструменты» ---------- */
  const TOOLS_JSX = path.join(LINK_DIR, 'host', 'tools.jsx').replace(/\\/g, '/');
  let toolsMtime = 0;
  async function tool(fn, args) {
    await reloadHost();                                   // ccArgs, ccJ, ccComp живут в host.jsx
    let m = 0;
    try { m = fs.statSync(TOOLS_JSX).mtimeMs; } catch (e) {}
    const call = () => new Promise((resolve) => window.__adobe_cep__.evalScript('cct_' + fn + '(' +
      JSON.stringify(JSON.stringify(args || {})).replace(/[\u0080-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + ')', resolve));
    const load = () => new Promise((resolve) => window.__adobe_cep__.evalScript('$.evalFile(' + jsxPath(TOOLS_JSX) + ')', resolve));   // jsxPath из main.js: кириллица \u-кодами
    if (m !== toolsMtime) { await load(); toolsMtime = m; }
    let out = await call();
    if (out === 'EvalScript error.') { await load(); out = await call(); }
    if (out === 'EvalScript error.') throw new Error('Инструменты не загрузились в After Effects (host/tools.jsx)');
    const r = JSON.parse(out);
    if (r && r.error) throw new Error(String(r.error).replace(/\s*\(строка \d+\)$/, ''));   // номер строки скрипта ему не нужен
    return r;
  }
  window.ccTool = tool;                                 // вотермарка (js/more.js) тоже живёт в host/tools.jsx
  // 15.11 аудит: на вкладке «Инструменты» лента скрыта (css/extras.css), ошибки и заметки ещё и в строке статуса на 4 с; в ленту пишутся как раньше
  const baseAdd = add; let sayT = 0;
  add = function (cls, html) {                          // eslint-disable-line no-global-assign
    const el = baseAdd(cls, html);
    if (document.body.classList.contains('tools-open') && /(^|\s)(err|hint)(\s|$)/.test(cls)) {
      const text = el.textContent;
      setBusy(text); clearTimeout(sayT);
      sayT = setTimeout(() => { const b = $('busy').textContent; if (b === text || (window.I18N && b === I18N.tr(text))) setBusy(''); }, 4000);
    }
    return el;
  };
  // 23.11 его слова: «появляется снизу текст, и из-за этого инструменты немного съезжают». Строка под полем чата добавляла высоту, вкладка
  // пересчитывала масштаб. На «Инструментах» сообщение стоит внутри поля чата на месте подсказки (чат там пустой), высота панели не меняется
  const busyEl = $('busy'), busyRow = busyEl && busyEl.parentElement, field = document.querySelector('footer .field');
  const placeBusy = () => { if (!busyEl || !field) return; const t = document.body.classList.contains('tools-open'); const want = t ? field : busyRow; if (busyEl.parentElement !== want) want.insertBefore(busyEl, want.firstChild); };
  new MutationObserver(placeBusy).observe(document.body, { attributes: true, attributeFilter: ['class'] }); placeBusy();
  if (busyEl) new MutationObserver(() => field && field.classList.toggle('say', !!busyEl.textContent)).observe(busyEl, { childList: true, characterData: true, subtree: true });
  async function run(label, fn, args, say) {
    try {
      const r = await tool(fn, args);
      for (const n of r.notes || []) add('hint', esc(n));   // 15.11: об успехе в чат не пишем, только предупреждения и ошибки
    } catch (e) { add('msg err', esc(label + ': ' + e.message)); }
  }

  const tab = document.createElement('button');
  tab.dataset.mode = 'tools';
  tab.title = 'Быстрые инструменты, без Claude';
  tab.innerHTML = '<span>Инструменты</span>';
  tab.addEventListener('click', () => setMode('tools'));
  $('mode').appendChild(tab);

  // иконки 18×18 (свои, линией), подсказка всплывает при наведении (data-tip)
  const SV = (d) => `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    center: SV('<rect x="2.5" y="2.5" width="13" height="13" rx="2.5"/><path d="M9 5.8v6.4M5.8 9h6.4"/>'),
    cx: SV('<path d="M9 1.8v14.4" stroke-dasharray="1.6 1.9"/><rect x="4.5" y="5.5" width="9" height="7" rx="1.8"/>'),
    cy: SV('<path d="M1.8 9h14.4" stroke-dasharray="1.6 1.9"/><rect x="5.5" y="4.5" width="7" height="9" rx="1.8"/>'),
    unpre: SV('<rect x="2.5" y="5.5" width="10" height="10" rx="2"/><path d="M8 10l7-7M10.6 3H15v4.4"/>'),
    each: SV('<rect x="2.3" y="2.3" width="5.6" height="5.6" rx="1.4"/><rect x="10.1" y="2.3" width="5.6" height="5.6" rx="1.4"/><rect x="2.3" y="10.1" width="5.6" height="5.6" rx="1.4"/><rect x="10.1" y="10.1" width="5.6" height="5.6" rx="1.4"/>'),
    all: SV('<rect x="2.5" y="2.5" width="13" height="13" rx="2.5"/><path d="M6 6.5h6M6 9h6M6 11.5h6"/>'),
    apply: SV('<path d="M3.5 9.6l3.6 3.6 7.4-8"/>'),
    pick: SV('<path d="M12.2 2.6l3.2 3.2-1.9 1.9-3.2-3.2zM11 6.3l-6.4 6.4-.9 2.5 2.5-.9 6.4-6.4"/>'),
    linear: SV('<path d="M3 15L15 3"/><circle cx="3" cy="15" r="1.2"/><circle cx="15" cy="3" r="1.2"/>'),
    shake: SV('<path d="M1.8 9l2.4-4.2 2.9 8.4 2.9-8.4 2.9 8.4 2.4-4.2"/>'),
    unshake: SV('<path d="M1.8 9l2.4-4.2 2.9 8.4 2.9-8.4 2.9 8.4 2.4-4.2" opacity=".45"/><path d="M3 15L15 3"/>'),
  };
  const ib = (id, icon, tip, cls) => `<button class="ib${cls ? ' ' + cls : ''}" id="${id}" data-tip="${tip}">${IC[icon]}</button>`;

  const pane = document.createElement('div');
  pane.className = 'pane';
  pane.dataset.pane = 'tools';
  pane.hidden = true;
  pane.innerHTML = `<div class="tl">
    <section class="tl-card tl-ease"><h4>Плавность ключей</h4>
      <div class="ez">
        <svg class="ez-g" id="tGraph" viewBox="0 0 220 220"></svg>
        <div class="ez-side">
          <div class="ez-pre" id="tEase"></div>
          <div class="ib-row">${ib('tEaseGo', 'apply', 'Применить к выделенным ключам', 'pri')}${ib('tEasePick', 'pick', 'Взять кривую с ключей')}${ib('tLinear', 'linear', 'Линейно')}</div>
          <code class="ez-v" id="tEaseV"></code>
        </div>
      </div>
    </section>
    <section class="tl-card tl-pre"><h4>Прекомпозиции</h4>
      <div class="ib-row">${ib('tUn', 'unpre', 'Достать слои из прекомпа')}${ib('tPreEach', 'each', 'Каждый слой в свой прекомп')}${ib('tPreAll', 'all', 'Выделенные в один прекомп')}</div>
    </section>
    <section class="tl-card tl-shake"><h4>Шейк</h4>
      <div class="chips" id="tShakeP"></div>
      <div class="tl-sl"><span>Сила</span><input type="range" id="tAmp" min="10" max="300" value="100"><output id="tAmpV">100</output>
        <span>Скорость</span><input type="range" id="tFreq" min="50" max="200" value="100"><output id="tFreqV">100</output></div>
      <div class="ib-row">${ib('tShake', 'shake', 'Шейк в плейхед', 'pri')}${ib('tShakeOff', 'unshake', 'Убрать шейки')}
        <label class="tl-check" data-tip="Короткая вспышка в момент рывка"><input type="checkbox" id="tRot">вспышка</label></div>
    </section>
    <section class="tl-card tl-anch"><h4>Якорь и центр</h4>
      <div class="anch" id="tAnch"></div>
      <div class="ib-row">${ib('tCxy', 'center', 'В центр кадра')}${ib('tCx', 'cx', 'По центру по горизонтали')}${ib('tCy', 'cy', 'По центру по вертикали')}</div>
    </section>
  </div>`;
  document.querySelector('.actions').appendChild(pane);

  // всплывающая подсказка: быстрее и заметнее системной
  const tip = document.createElement('div');
  tip.id = 'ccTip';
  tip.hidden = true;
  document.body.appendChild(tip);
  let tipT = 0, tipCur = null;
  pane.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    // 17.11 его слова (заметили): «чуть-чуть двинешь мышкой, заново запустится предпоказ… нужно, чтобы в рамках области кнопки он
    // не обрывался и не начинался заново». Курсор переходил со значка на саму кнопку (это тоже mouseover), и подсказка собиралась заново
    if (t && t === tipCur) return;
    tipCur = t;
    clearTimeout(tipT);
    tip.classList.remove('show');
    if (!t) { tip.hidden = true; return; }
    tipT = setTimeout(() => {
      tip.textContent = t.dataset.tip;
      if (t.dataset.pv && window.ccPreviewHTML) tip.innerHTML = window.ccPreviewHTML(t.dataset.pv) + '<div class="tpv-t">' + t.dataset.tip + '</div>';   // превью в подсказке (tools2.js)
      tip.hidden = false;
      const z = parseFloat(document.body.style.zoom) || 1, r = t.getBoundingClientRect(), w = tip.offsetWidth;
      tip.style.left = Math.max(6, Math.min(innerWidth / z - w - 6, (r.left + r.width / 2) - w / 2)) + 'px';
      tip.style.top = Math.max(6, r.top - tip.offsetHeight - 6) + 'px';
      requestAnimationFrame(() => tip.classList.add('show'));
    }, t.dataset.pv ? 40 : 750);   // 14.11: подсказка только если задержался на кнопке; его слова «в 2 раза быстрее» (было 1,5 с). Превью шейка и кликов сразу: «должны загружаться практически сразу… наводишься, и сразу видно»
  });
  pane.addEventListener('mouseleave', () => { tipCur = null; clearTimeout(tipT); tip.classList.remove('show'); tip.hidden = true; });
  pane.addEventListener('click', () => { tipCur = null; clearTimeout(tipT); tip.classList.remove('show'); tip.hidden = true; });

  const ANCH = ['верх слева', 'верх', 'верх справа', 'слева', 'центр', 'справа', 'низ слева', 'низ', 'низ справа'];
  for (let i = 0; i < 9; i++) {
    const b = document.createElement('button');
    b.dataset.tip = 'Якорь: ' + ANCH[i];
    b.addEventListener('click', () => run('Якорь', 'anchor', { fx: (i % 3) / 2, fy: Math.floor(i / 3) / 2 }));
    $('tAnch').appendChild(b);
  }
  $('tCxy').addEventListener('click', () => run('В центр', 'center', { axis: 'xy' }));
  $('tCx').addEventListener('click', () => run('В центр', 'center', { axis: 'x' }));
  $('tCy').addEventListener('click', () => run('В центр', 'center', { axis: 'y' }));

  /* график плавности: кривая скорости как cubic-bezier, две ручки тянутся мышью (так в Flow и Reach Pro) */
  const G = { x0: 22, x1: 198, y0: 184, y1: 36 };   // 23.11: поле графика выше (было 52–168, полквадрата пустовало), ручки за рамкой видны (.ez-g overflow: visible)                     // 0 и 1 по значению; ручки ходят и за рамку (перелёт)
  const gx = (v) => G.x0 + v * (G.x1 - G.x0), gy = (v) => G.y0 - v * (G.y0 - G.y1);
  const vx = (px) => (px - G.x0) / (G.x1 - G.x0), vy = (py) => (G.y0 - py) / (G.y0 - G.y1);
  const r2 = (v) => Math.round(v * 100) / 100;
  let bez = store('cc.x.bez') || [0.33, 0, 0.67, 1];
  function drawGraph() {
    const [a, b, c, d] = bez;
    $('tGraph').innerHTML = `
      <rect class="ez-box" x="${G.x0}" y="${G.y1}" width="${G.x1 - G.x0}" height="${G.y0 - G.y1}" rx="6"/>
      <path class="ez-grid" d="M${gx(.25)} ${G.y1}V${G.y0}M${gx(.5)} ${G.y1}V${G.y0}M${gx(.75)} ${G.y1}V${G.y0}M${G.x0} ${gy(.5)}H${G.x1}"/>
      <path class="ez-arm" d="M${gx(0)} ${gy(0)}L${gx(a)} ${gy(b)}M${gx(1)} ${gy(1)}L${gx(c)} ${gy(d)}"/>
      <path class="ez-curve" d="M${gx(0)} ${gy(0)}C${gx(a)} ${gy(b)} ${gx(c)} ${gy(d)} ${gx(1)} ${gy(1)}"/>
      <circle class="ez-end" cx="${gx(0)}" cy="${gy(0)}" r="3.5"/><circle class="ez-end" cx="${gx(1)}" cy="${gy(1)}" r="3.5"/>
      <circle class="ez-h" data-h="0" cx="${gx(a)}" cy="${gy(b)}" r="8"/><circle class="ez-h" data-h="1" cx="${gx(c)}" cy="${gy(d)}" r="8"/>`;
    $('tEaseV').textContent = bez.map((v) => r2(v).toFixed(2)).join('  ');
    const now = JSON.stringify(bez.map(r2));
    for (const b of $('tEase').children) b.classList.remove('on');   // 15.11 его слова: «нажал один раз, а он продолжает подсвечиваться»: без постоянной подсветки, только вспышка при нажатии
  }
  $('tGraph').addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.ez-h');
    if (!h) return;
    e.preventDefault();
    const g = $('tGraph'), i = +h.dataset.h * 2;
    g.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const r = g.getBoundingClientRect(), k = 220 / r.width;
      bez[i] = r2(Math.max(0, Math.min(1, vx((ev.clientX - r.left) * k))));
      bez[i + 1] = r2(Math.max(-0.4, Math.min(1.4, vy((ev.clientY - r.top) * k))));
      drawGraph();
    };
    const up = () => {
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
      store('cc.x.bez', bez);
    };
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
  });
  const easeSay = (r) => 'пар ключей ' + r.done;
  // готовые кривые: значок рисует ту же кривую; щелчок ставит её на график, двойной сразу применяет.
  // 14.11 его слова: «дать возможность сделать собственную кривую… добавил её туда… зажать и переместить, какая нравится больше, выше, первее»
  const BASE = [['Easy Ease', [0.33, 0, 0.67, 1]], ['Мягко', [0.6, 0, 0.4, 1]], ['Очень мягко, как у Apple', [0.85, 0, 0.15, 1]],
    ['Плавная остановка', [0.16, 1, 0.3, 1]], ['Резкая остановка', [0.05, 0.7, 0.1, 1]], ['Разгон', [0.7, 0, 0.84, 0]],
    ['Разгон и мягкая остановка', [0.75, 0, 0.1, 1]], ['С перелётом', [0.34, 1.4, 0.64, 1]]];
  const keyBz = (bz) => JSON.stringify(bz.map(r2));
  function curves() {
    const own = (store('cc.x.curves') || []).map(([n, bz]) => [n, bz, true]);
    const all = BASE.map(([n, bz]) => [n, bz, false]).concat(own), order = store('cc.x.curveOrder') || [];
    return all.sort((x, y) => { const i = order.indexOf(keyBz(x[1])), j = order.indexOf(keyBz(y[1])); return (i < 0 ? 1e3 : i) - (j < 0 ? 1e3 : j); });
  }
  function renderCurves() {
    const box = $('tEase');
    box.innerHTML = '';
    for (const [name, bz, own] of curves()) {
      const b = document.createElement('button');
      b.className = 'ib ez-p' + (own ? ' own' : '');
      b.dataset.tip = name;
      b.dataset.bez = keyBz(bz);
      const pt = (v, y) => (3 + v * 12).toFixed(1) + ' ' + (14.5 - y * 11).toFixed(1);
      b.innerHTML = SV(`<path d="M${pt(0, 0)}C${pt(bz[0], bz[1])} ${pt(bz[2], bz[3])} ${pt(1, 1)}"/>`) + (own ? '<span class="ez-x" title="Убрать свою кривую">✕</span>' : '');
      b.addEventListener('click', (e) => {
        if (e.target.closest('.ez-x')) {
          e.stopPropagation();
          store('cc.x.curves', (store('cc.x.curves') || []).filter(([, z]) => keyBz(z) !== keyBz(bz)));
          renderCurves(); drawGraph(); return;
        }
        bez = bz.slice(); store('cc.x.bez', bez); drawGraph();
      });
      b.addEventListener('dblclick', () => run(name, 'ease', { bez }, easeSay));
      box.appendChild(b);
    }
    // своих кривых не больше 4 (третий ряд), полный ряд = «+» нет; удалил свою, «+» вернулся (14.11 его слова)
    if ((store('cc.x.curves') || []).length >= 4) return;
    const add = document.createElement('button');
    add.className = 'ib ez-add';
    add.dataset.tip = 'Сохранить кривую с графика';
    add.textContent = '+';
    add.addEventListener('click', () => {
      const mine = store('cc.x.curves') || [];
      if (BASE.concat(mine).some(([, z]) => keyBz(z) === keyBz(bez))) { add.classList.add('dup'); setTimeout(() => add.classList.remove('dup'), 600); return; }
      store('cc.x.curves', mine.concat([['Своя кривая ' + (mine.length + 1), bez.map(r2)]]));
      renderCurves(); drawGraph();
    });
    box.appendChild(add);
  }
  // удержание 0,5 с → кривая «прожимается» и едет за мышью (как вкладки и плитки)
  (function () {
    const box = $('tEase');
    let d = null, eat = false;
    box.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.ez-p');
      if (!el || e.button !== 0 || e.target.closest('.ez-x')) return;
      d = { el, x: e.clientX, y: e.clientY, on: false };
      el.classList.add('lx-press');
      d.t = setTimeout(() => { if (d) { d.on = true; el.classList.remove('lx-press'); el.classList.add('lx-lift'); box.classList.add('lx-on'); } }, 500);
    });
    document.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) { clearTimeout(d.t); d.el.classList.remove('lx-press'); d = null; } return; }
      const o = [...box.querySelectorAll('.ez-p')].find((x) => { const r = x.getBoundingClientRect(); return x !== d.el && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (!o) return;
      const r = o.getBoundingClientRect();
      box.insertBefore(d.el, e.clientX > r.left + r.width / 2 ? o.nextSibling : o);
    });
    const up = () => {
      if (!d) return;
      clearTimeout(d.t);
      d.el.classList.remove('lx-press', 'lx-lift'); box.classList.remove('lx-on');
      if (d.on) { store('cc.x.curveOrder', [...box.querySelectorAll('.ez-p')].map((x) => x.dataset.bez)); eat = true; setTimeout(() => { eat = false; }, 250); }
      d = null;
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    box.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  })();
  renderCurves();
  drawGraph();
  $('tEaseGo').addEventListener('click', () => run('Плавность', 'ease', { bez }, easeSay));
  $('tLinear').addEventListener('click', () => run('Линейно', 'ease', { linear: true }, easeSay));
  $('tEasePick').addEventListener('click', async () => {
    try {
      const r = await tool('ease_read');
      bez = r.bez.map(r2);
      store('cc.x.bez', bez);
      drawGraph();
    } catch (e) { add('msg err', esc('Кривая: ' + e.message)); }
  });

  $('tUn').addEventListener('click', () => run('Из прекомпа', 'unprecomp', {}, (r) => 'прекомпов ' + r.done + ', слоёв достал ' + r.layers));
  $('tPreEach').addEventListener('click', () => run('В прекомп', 'precomp', { each: true }, (r) => 'прекомпов ' + r.done));
  $('tPreAll').addEventListener('click', () => run('В прекомп', 'precomp', {}, () => 'готово'));

  const link = (id) => { const s = $(id), o = $(id + 'V'); const f = () => { o.textContent = s.value; }; s.addEventListener('input', f); f(); return f; };
  const showAmp = link('tAmp'), showFreq = link('tFreq');
  // 14.11 вечер его слова: «я имел в виду такой шейк» (JerryFlow → Shakes): рывок кадра корректирующим слоем в плейхеде, 10 видов (host/tools.jsx cct_shake2)
  let shakeKind = 'basic';
  try { shakeKind = localStorage.getItem('cc.x.shakeKind') || 'basic'; } catch (e) {}
  try { const v = JSON.parse(localStorage.getItem('cc.x.shakeSet') || 'null'); if (v) { $('tAmp').value = v[0]; $('tFreq').value = v[1]; $('tRot').checked = !!v[2]; showAmp(); showFreq(); } } catch (e) {}
  const saveSet = () => { try { localStorage.setItem('cc.x.shakeSet', JSON.stringify([+$('tAmp').value, +$('tFreq').value, $('tRot').checked])); } catch (e) {} };
  for (const id of ['tAmp', 'tFreq', 'tRot']) $(id).addEventListener('change', saveSet);
  const shake = () => run('Шейк', 'shake2', { kind: shakeKind, strength: +$('tAmp').value, speed: +$('tFreq').value, flash: $('tRot').checked }, (r) => r.done + ' в плейхеде');
  for (const [kind, name] of [['basic', 'Базовый'], ['quick', 'Быстрый'], ['wave', 'Волна'], ['wave2', 'Волна 2'], ['warp', 'Варп'], ['lens', 'Линза'], ['bin', 'Отскок'], ['bout', 'Отскок ↑'], ['sqy', 'Сжатие ↕'], ['sqx', 'Сжатие ↔']]) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = name;
    b.dataset.kind = kind;
    b.dataset.pv = 'sh-' + kind;
    b.dataset.tip = name + ': в плейхед';
    b.addEventListener('click', () => { shakeKind = kind; try { localStorage.setItem('cc.x.shakeKind', kind); } catch (e) {} $('tShake').dataset.tip = 'Ещё раз: ' + name; shake(); });   // без постоянной подсветки выбранного (15.11); какой повторится, видно в подсказке большой кнопки
    $('tShakeP').appendChild(b);
  }
  $('tShake').addEventListener('click', shake);
  window.ccShakeReset = () => { shakeKind = 'basic'; try { localStorage.removeItem('cc.x.shakeKind'); } catch (e) {} };   // ↺ в карточке (tools2.js)
  $('tShakeOff').addEventListener('click', () => run('Шейки убраны', 'shake2', { off: true }, (r) => 'слоёв ' + r.done));

  setMode(mode);        // вкладка создана после main.js: вернуть её, если она была открыта в прошлый раз
  applyLook();
})();
/* 15.11: короткая вспышка в момент нажатия у шейка и пресетов плавности вместо постоянной подсветки */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#tShakeP .chip, #tEase > button');
  if (!b) return;
  b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
  setTimeout(() => b.classList.remove('tap'), 450);
});

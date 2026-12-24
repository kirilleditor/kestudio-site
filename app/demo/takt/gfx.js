'use strict';
// Графика Takt (09.12 его «графика, анимации… в моём стиле… и что человек новое задаст»). Один код и для окна просмотра, и для сборки:
// шаблон строится один раз (mount), кадр = draw(t) по секундам от входа, только transform, opacity и blur (его правило: меняется одно,
// раскладка постоянная). Язык его графики блога (montazh-bloga/remotion/kit.jsx): тёмные скруглённые плитки #3b3b3f→#1c1c1f со светлой
// кромкой, белый и красный, вход «блюр → резко, 94 → 100 %» за 0,13–0,33 с, кривые разные (expo главному, soft подписям, back значкам).
// Размеры в долях кадра (cqh / cqw): окно просмотра и кадр сборки 1080×1920 / 1920×1080 дают одну картинку.
(() => {
  const bez = (x1, y1, x2, y2) => (x) => {   // cubic-bezier как в CSS: x → y
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x; for (let i = 0; i < 8; i++) { const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x, d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t; if (Math.abs(d) < 1e-6) break; t = Math.max(0, Math.min(1, t - cx / d)); }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
  const E = { expo: bez(0.16, 1, 0.3, 1), soft: bez(0.33, 1, 0.68, 1), inOut: bez(0.65, 0, 0.35, 1), back: (x) => { const c = 1.7; x = Math.max(0, Math.min(1, x)); return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; } };
  const ramp = (t, at, dur, e = E.expo) => e(Math.max(0, Math.min(1, (t - at) / dur)));
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 09.12 его «не зацикливайся на моём стиле… бьюти, бизнес»: наборы графики (вид в gfx.css .gs-*, движение здесь). «Блог» = его язык, один из
  // наборов. Вход по набору: блог «блюр → резко, 94 → 100 %», милый «выпрыгивает с отскоком», бизнес «въезжает сбоку», минимал «проявляется»
  const STYLES = { blog: 'Блог', cute: 'Милый', business: 'Бизнес', minimal: 'Минимал', paper: 'Бумага' };
  let GS = 'blog', TNOW = 0;
  // 09.12 «Бумага» (его лучший стиль из проб C0442, навык stili-grafiki/bumaga): лист шлёпается с поворотом и отдачей, потом чуть качается
  // (без стоп-кадра), красный маркер дорисовывает подчёркивание, обводку, галочки рукой (кривая разгон-мягкая остановка)
  const DRAW = bez(0.55, 0.05, 0.35, 1), SLAP = bez(0.2, 0.9, 0.3, 1.25);
  const enter = (el, p, dy = 1.2) => {
    if (GS === 'paper') { const r = +(el.dataset.r || -1.2), q = SLAP(Math.min(1, p)), sw = p >= 1 ? 0.35 * Math.sin(TNOW * 2.6 + r) : 0;
      el.style.opacity = Math.min(1, p * 3); el.style.filter = 'none';
      el.style.transform = `translateY(${(1 - q) * -2}cqh) rotate(${r - 5 * (1 - q) + sw}deg) scale(${1.06 - 0.06 * q})`; return; }
    const q = GS === 'cute' ? E.back(Math.min(1, p * 1.15)) : p;
    el.style.opacity = Math.min(1, p * (GS === 'minimal' ? 1 : 1.4));
    el.style.transform = GS === 'cute' ? `translateY(${(1 - p) * 2}cqh) scale(${0.7 + 0.3 * q}) rotate(${(1 - p) * -4}deg)`
      : GS === 'business' ? `translateX(${(1 - p) * -3}cqw)` : GS === 'minimal' ? `translateY(${(1 - p) * 0.8}cqh)` : `translateY(${(1 - p) * dy}cqh) scale(${0.94 + 0.06 * p})`;
    el.style.filter = GS === 'blog' && p < 1 ? `blur(${(1 - p) * 0.9}cqh)` : 'none';
  };
  const accent = (text, word) => { const w = String(word || '').toLowerCase().trim(); return esc(text).split(/(\s+)/).map((x) => (w && x.toLowerCase().replace(/[^\p{L}\p{N}%-]/gu, '') === w.replace(/[^\p{L}\p{N}%-]/gu, '') ? `<b class="ga">${x}</b>` : x)).join(''); };

  const T = {
    title: { name: 'Заголовок', fields: ['text', 'accent'], hint: 'главная мысль 2–4 словами, слово-акцент красным',
      mount: (x) => `<div class="gt gtitle">${accent(x.text || 'Главная мысль', x.accent)}</div>`,
      draw: (el, x, t) => enter(el.querySelector('.gtitle'), ramp(t, 0, 0.33)) },
    number: { name: 'Цифра', fields: ['value', 'label'], hint: 'число растёт от нуля, подпись под ним',
      mount: (x) => `<div class="gt gnum"><div class="gv"></div><div class="gl">${esc(x.label || '')}</div></div>`,
      draw: (el, x, t) => {
        const box = el.querySelector('.gnum'), v = String(x.value || '100'), m = v.match(/-?[\d\s.,]+/), n = m ? parseFloat(m[0].replace(/\s/g, '').replace(',', '.')) : NaN;
        enter(box, ramp(t, 0, 0.3));
        const k = ramp(t, 0.1, 0.9, E.expo), cur = Number.isFinite(n) ? (Number.isInteger(n) ? Math.round(n * k) : (n * k).toFixed(1).replace('.', ',')) : '';
        el.querySelector('.gv').textContent = m ? v.replace(m[0], String(cur).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) : v;   // разряды пробелами, ширина ячейки постоянная (tabular-nums)
        const l = el.querySelector('.gl'); l.style.opacity = ramp(t, 0.35, 0.3, E.soft); l.style.transform = `translateY(${(1 - ramp(t, 0.35, 0.3, E.soft)) * 0.6}cqh)`;
      } },
    list: { name: 'Список', fields: ['items'], hint: '2–4 коротких пункта появляются по одному с красной галочкой',
      mount: (x) => `<div class="gt glist">${(x.items && x.items.length ? x.items : ['Пункт']).slice(0, 4).map((q) => `<div class="gi"><i class="gc"><svg viewBox="0 0 100 100"><path d="M28 52l15 15 30-32"/></svg></i><span>${esc(q)}</span></div>`).join('')}</div>`,
      draw: (el, x, t) => {
        enter(el.querySelector('.glist'), ramp(t, 0, 0.3));
        [...el.querySelectorAll('.gi')].forEach((r, i) => { const at = 0.25 + i * 0.4, p = ramp(t, at, 0.3, E.soft), c = ramp(t, at + 0.08, 0.32, E.back);
          r.style.opacity = p; r.style.transform = `translateX(${(1 - p) * -1.2}cqw)`; const g = r.querySelector('.gc'); g.style.transform = `scale(${0.5 + 0.5 * c})`; g.style.opacity = Math.min(1, c * 2); });
      } },
    compare: { name: 'Было / стало', fields: ['left', 'right'], hint: 'слева как было (тускло), справа как стало (красная кромка)',
      mount: (x) => `<div class="gcmp"><div class="gt gl0"><small>Было</small>${esc(x.left || 'Было')}</div><svg class="gar" viewBox="0 0 100 100"><path d="M20 50h58M58 30l20 20-20 20"/></svg><div class="gt gr0"><small>Стало</small>${esc(x.right || 'Стало')}</div></div>`,
      draw: (el, x, t) => { enter(el.querySelector('.gl0'), ramp(t, 0, 0.3)); const a = el.querySelector('.gar'), pa = ramp(t, 0.35, 0.3, E.inOut); a.style.opacity = pa; a.style.transform = `translateX(${(pa - 1) * 1.5}cqw)`; enter(el.querySelector('.gr0'), ramp(t, 0.55, 0.33)); } },
    badge: { name: 'Плашка', fields: ['text'], hint: 'короткая подпись: имя, тема, совет',
      mount: (x) => `<div class="gbad"><i></i>${esc(x.text || 'Совет')}</div>`,
      draw: (el, x, t) => { const b = el.querySelector('.gbad'), p = ramp(t, 0, 0.35); b.style.opacity = Math.min(1, p * 1.5); b.style.transform = `translateX(${(1 - p) * -3}cqw)`; b.style.filter = p < 1 ? `blur(${(1 - p) * 0.6}cqh)` : 'none'; } },
  };
  // уход: последние 0,2 с всё вместе гаснет и чуть уменьшается (сборка кончается ровно на конце вставки)
  function draw(root, x, t, dur) {
    GS = root.dataset.gs || 'blog'; TNOW = t; const tp = T[x.t] || T.title; fitW(root); gOrigin(root); tp.draw(root, x, t);
    if (GS === 'paper') {   // маркер: каждая линия .pm дорисовывается к своему времени; галочки списка тоже маркером
      root.querySelectorAll('.pm').forEach((s) => { fitPm(s); const k = ramp(t, +s.dataset.at, +s.dataset.d, DRAW); s.querySelectorAll('path').forEach((q) => { q.style.strokeDashoffset = 1 - k; }); });
      root.querySelectorAll('.gc').forEach((g) => { g.style.opacity = 1; g.style.transform = 'none'; });
    }
    const out = dur ? Math.max(0, Math.min(1, (dur - t) / 0.2)) : 1, w = root.firstElementChild;
    if (w) { w.style.opacity = out; w.style.transform = `scale(${0.97 + 0.03 * out})`; }
  }
  function mount(root, x, fmt, gs) {
    const tp = T[x.t] || T.title; root.dataset.gs = STYLES[gs] ? gs : 'blog';
    root.innerHTML = `<div class="gw gs-${root.dataset.gs} ${fmt === '16:9' ? 'g169' : 'g916'} gk-${x.t in T ? x.t : 'title'}" style="translate:${(+x.gx || 0) * 100}% ${(+x.gy || 0) * 100}%;scale:${+x.gs > 0 ? +x.gs : 1}">${tp.mount(x)}</div>`;
    if (root.dataset.gs === 'paper') paperize(root.firstElementChild, x);
  }
  // бумага: скотч на листе, маркерные линии по шаблону (время входа и длина рукой), галочки списка = маркер в квадрате
  const pm = (d, at, dur, box, w = 1) => `<svg class="pm" data-at="${at}" data-d="${dur}" viewBox="0 0 100 100" preserveAspectRatio="none" style="${box};--w:${w}"><path pathLength="1" d="${d}"/></svg>`;
  // линия задана в долях 0–100 блока; без растяжения (preserveAspectRatio none ломал толщину и длину штриха) пересчитываем её
  // в пиксели блока один раз, когда блок уже разложен (шрифты загружены)
  // 11.12 плашка 9:16 уже (66 % кадра, по центру): длинное слово («ГОРИЗОНТАЛЬНЫЕ») не вылезает, а мельчит шрифт плашки ровно до её ширины
  // 11.12 масштаб графики (x.gs) от её собственной середины, а не от середины кадра: точка = середина частей по раскладке (без анимации)
  function gOrigin(root) { const w = root.firstElementChild; if (!w || !w.style.scale || w.style.scale === '1') return; const k = [...w.children].filter((c) => c.offsetWidth);
    if (!k.length) return; const L = Math.min(...k.map((c) => c.offsetLeft)), R = Math.max(...k.map((c) => c.offsetLeft + c.offsetWidth)), T = Math.min(...k.map((c) => c.offsetTop)), B = Math.max(...k.map((c) => c.offsetTop + c.offsetHeight));
    w.style.transformOrigin = `${(L + R) / 2}px ${(T + B) / 2}px`; }
  function fitW(root) { root.querySelectorAll('.gw > *').forEach((c) => { for (let i = 0; i < 3 && c.clientWidth && c.scrollWidth > c.clientWidth + 1; i++) {
    const u = c.style.getPropertyValue('--u') || getComputedStyle(c.parentNode).getPropertyValue('--u').trim() || '1cqh'; c.style.setProperty('--u', `calc(${u} * ${(c.clientWidth / c.scrollWidth * 0.97).toFixed(3)})`); } }); }
  function fitPm(s) { if (s.dataset.ok) return; const w = s.clientWidth, h = s.clientHeight; if (!w || !h) return;
    s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.removeAttribute('preserveAspectRatio');
    s.querySelectorAll('path').forEach((q) => { let i = 0; q.setAttribute('d', q.getAttribute('d').replace(/-?\d*\.?\d+/g, (n) => ((i++ % 2 ? h : w) * +n / 100).toFixed(1))); });
    s.dataset.ok = 1; }
  const RING = 'M50 4C84 4 98 28 96 52C93 82 64 98 38 95C12 92 2 70 5 44C8 20 28 5 58 8', LINE = 'M2 58C28 40 70 72 98 46';
  function paperize(w, x) {
    const tape = '<i class="ptape"></i>', add = (el, h) => el && el.insertAdjacentHTML('beforeend', h);
    w.querySelectorAll('.gt').forEach((el, i) => { el.dataset.r = [-1.2, 1, -0.8][i % 3]; });
    if (x.t === 'title') { const g = w.querySelector('.gtitle'); add(g, tape + pm(LINE, 0.42, 0.3, 'left:8%;width:84%;bottom:-0.6cqh;height:1.6cqh', 1.2)); }
    if (x.t === 'number') { const g = w.querySelector('.gnum'); add(g, tape + pm(RING, 0.95, 0.36, 'left:4%;width:92%;top:2%;height:70%')); }
    if (x.t === 'list') { const g = w.querySelector('.glist'); add(g, tape);
      w.querySelectorAll('.gi').forEach((r, i) => { const s = r.querySelector('.gc svg'); if (s) s.outerHTML = pm('M14 52L40 78L92 14', 0.38 + i * 0.4, 0.22, 'left:-10%;top:-10%;width:120%;height:120%', 1.4); }); }
    if (x.t === 'compare') { const a = w.querySelector('.gl0'), b = w.querySelector('.gr0'), ar = w.querySelector('.gar');
      add(a, pm('M4 62L96 40', 0.42, 0.2, 'left:4%;width:92%;top:34%;height:40%', 1.4)); add(b, tape + pm(RING, 0.95, 0.34, 'left:-6%;width:112%;top:-14%;height:128%'));
      if (ar) ar.insertAdjacentHTML('afterend', pm('M6 50C30 44 60 56 84 50M66 30L88 50L66 70', 0.6, 0.3, 'position:relative;width:calc(4 * var(--u));height:calc(4 * var(--u))', 1.2)); }
    if (x.t === 'badge') { const g = w.querySelector('.gbad'); add(g, pm(RING, 0.45, 0.32, 'left:-4%;width:34%;top:-20%;height:140%')); }
  }
  window.GFX = { T, mount, draw, STYLES, list: Object.entries(T).map(([id, v]) => ({ id, name: v.name, fields: v.fields, hint: v.hint })) };
})();

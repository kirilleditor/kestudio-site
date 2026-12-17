'use strict';
/* «Знакомство» в подробностях продукта (17.11). Его слова: «кнопку „Сначала“ нужно заменить на автоматический показ, знакомство с
   приложением… показывало автоматически, за что отвечают все основные инструменты и что можно сделать… здесь такая карточка (снимок:
   рамка слева от значка и линия к нему)… профессиональный, красивый, плавный, чтобы не бесил».
   Вторая оценка того же дня: «странно появляется… выглядит грязно… зачем „слои, готово, клик“… тексту тесно… зона, которую она не
   подсвечивает, должна быть затемнена… сцена поменялась, а карточка только доходит до неё: чтобы всё было плавно, равномерно».
   Поэтому: без схемы-цепочки, просторная карточка; всё, кроме инструмента, приглушено; на переходе карточка гаснет, сцена меняется
   под ней, затем окно подсветки и карточка приходят на новое место одновременно (одна длительность, одна кривая).
   Шаг: { t: заголовок, s: одна-две строки, at(ctx) → элемент или [элементы] (нет at: вступление по центру), prep(ctx) до шага,
   play(ctx, el) → функция остановки (живое действие: шкала сама ходит, в чат печатается «привет»), side: ['left'] где ставить карточку,
   light: лёгкое затемнение (18.11: шаг про цвета панели), ms: длительность шага; s может быть функцией (ctx) → текст,
   tap(ctx) → кнопка, которую шаг нажимает курсором (вкладка, режим), или null, если уже нажата }.
   Вызывает live.js. Проверка: test/tour-gate.js (каждый шаг находит цель, карточка в окне и не на цели, показ доходит до конца). */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STEP_MS = 5600, OUT_MS = 200, GAP = 28, M = 14, PAD = 6;
  const wait = (t) => new Promise((r) => setTimeout(r, t));
  let run = null;

  // прямоугольник цели в координатах окна KE Studio; цель внутри рамки показа пересчитывается из масштаба рамки и масштаба самой панели
  function rectOf(ctx, el) {
    if (Array.isArray(el)) {   // цель из нескольких кнопок рядом: общая рамка
      const rs = el.map((x) => rectOf(ctx, x)).filter(Boolean); if (!rs.length) return null;
      const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)), R = Math.max(...rs.map((r) => r.right)), B = Math.max(...rs.map((r) => r.bottom));
      return new DOMRect(l, t, R - l, B - t);
    }
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
    if (el.ownerDocument === document) return r;
    const fr = ctx.frame, fb = fr.getBoundingClientRect(), k = fb.width / (fr.offsetWidth || 1), d = el.ownerDocument;
    let z = 1;   // CSS zoom панели (Мельче / Крупнее, маленький экран): в одних версиях Chromium прямоугольник уже с ним, в других нет
    const zz = parseFloat(d.body && d.body.style.zoom) || 1;
    if (zz !== 1) { const hit = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(hit && (el === hit || el.contains(hit)))) z = zz; }
    return new DOMRect(fb.left + r.left * z * k, fb.top + r.top * z * k, r.width * z * k, r.height * z * k);
  }
  async function find(ctx, step) {
    for (let i = 0; i < 60; i++) {   // до 3 с: вкладка могла ещё не открыться
      if (!run || run.ctx !== ctx) return null;
      let el = null; try { el = step.at(ctx); } catch (e) {}
      let r = rectOf(ctx, el);
      if (r) {   // новая вкладка ещё раскладывается (блоки «Инструментов» тянутся кадр-два): ждём, пока инструмент встанет на место
        for (let k = 0; k < 12; k++) {
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const r2 = rectOf(ctx, el); if (!r2) break;
          const same = Math.abs(r2.left - r.left) < 1 && Math.abs(r2.top - r.top) < 1 && Math.abs(r2.width - r.width) < 1 && Math.abs(r2.height - r.height) < 1;
          r = r2; if (same) break;
        }
        return { el, r };
      }
      await wait(50);
    }
    return null;
  }

  // куда поставить карточку: сбоку от цели (сначала слева, как на его рисунке), иначе под или над ней; на цель не наезжает
  function place(T, A, cw, ch, pref, only) {
    const cy = Math.min(Math.max(T.top + T.height / 2 - ch / 2, A.top + M), A.bottom - M - ch);
    const cx = Math.min(Math.max(T.left + T.width / 2 - cw / 2, A.left + M), A.right - M - cw);
    const opt = {
      left: { x: T.left - PAD - GAP - cw, y: cy, ok: T.left - PAD - GAP - cw >= A.left + M },
      right: { x: T.right + PAD + GAP, y: cy, ok: T.right + PAD + GAP + cw <= A.right - M },
      bottom: { x: cx, y: T.bottom + PAD + GAP, ok: T.bottom + PAD + GAP + ch <= A.bottom - M },
      top: { x: cx, y: T.top - PAD - GAP - ch, ok: T.top - PAD - GAP - ch >= A.top + M },
    };
    for (const s of only ? pref : (pref || []).concat(['left', 'right', 'bottom', 'top'])) if (opt[s] && opt[s].ok) return Object.assign({ side: s }, opt[s]);
    return null;
  }
  // окно подсветки: вырез в затемнении вокруг инструмента; без цели схлопнут в центр (затемнено всё, карточка посередине)
  function hole(A, T) {
    // 23.11 его слова (меню «Настройки стиля»): «линия выделения слева… забирает область, которую не должна забирать». Поле 6 px вокруг
    // выпадающего меню показывало панель под ним (слева текст, справа пустой край): у таких шагов pad 0, рамка по краю меню
    const D = run.dim.getBoundingClientRect(), h = run.hole.style, step = run.steps[run.i], P = step && step.pad != null ? step.pad : PAD;
    if (T) Object.assign(h, { left: (T.left - P - D.left) + 'px', top: (T.top - P - D.top) + 'px', width: (T.width + P * 2) + 'px', height: (T.height + P * 2) + 'px' });
    else Object.assign(h, { left: (A.width / 2) + 'px', top: (A.height / 2) + 'px', width: '0px', height: '0px' });
    run.root.classList.toggle('mid', !T);
  }
  const rkey = (r) => (r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : '');
  function layout(ctx, T) {
    run.key = rkey(T);
    const L = run.root.getBoundingClientRect(), A = ctx.area(), card = run.card, step = run.steps[run.i];
    Object.assign(run.dim.style, { left: (A.left - L.left) + 'px', top: (A.top - L.top) + 'px', width: A.width + 'px', height: A.height + 'px' });
    let p = null;
    run.root.classList.toggle('ref-dock', !!step.dock);
    run.root.classList.toggle('ref-compact', !!step.dock && (A.height < 515 || A.width < 435));
    run.root.classList.toggle('grid-dock', step.dock === 'grid');
    // At minimum window size the caption beneath the preview has more room than the panel itself.
    const caption = ctx.guided && (A.width < 360 || step.dock === 'caption') ? ctx.box.querySelector('.cap').getBoundingClientRect() : null;
    run.root.classList.toggle('caption-dock', !!caption);
    if (caption) {
      const width = Math.min(480, caption.width);
      card.style.width = width + 'px';
      p = { x: caption.left + (caption.width - width) / 2,
        y: caption.bottom - card.offsetHeight, side: 'mid' };
    } else if (step.dock) {
      const width = Math.min(460, A.width - 16);
      card.style.width = width + 'px';
      const y = step.dock === 'grid' && T ? Math.max(A.top + 2, T.top - PAD - 7 - card.offsetHeight) : A.bottom - card.offsetHeight - (A.width < 300 ? 2 : 8);
      p = { x: A.left + (A.width - width) / 2, y, side: 'mid' };
    } else if (ctx.slot) {
      // 18.11 его слова (эффекты): «карточка с текстом прямо на самом эффекте… не видно, что там происходит». У эффектов своё место
      // для карточки: колонка справа от кадра (кадр на время знакомства уменьшается, live.js fit). Линия к цели, если она рядом по прямой
      const S = ctx.slot(); card.style.width = Math.round(Math.max(200, Math.min(292, S.width))) + 'px';
      const ch0 = card.offsetHeight, y = Math.min(Math.max(S.top + (S.height - ch0) / 2, A.top + M), A.bottom - M - ch0);
      p = { x: S.left, y, side: 'mid' };
      if (T && T.right + PAD <= S.left && T.bottom > y && T.top < y + ch0) p.side = 'right';
      else if (T && T.top - PAD >= y + ch0 && T.right > S.left && T.left < S.left + card.offsetWidth) p.side = 'top';
    } else if (T) {
      // сначала сторона из шага (у «Референса» слева, как на его рисунке) на любой ширине карточки, потом любая сторона
      const W = [292, 248, 216], tryAt = (sides) => { for (const w of W) { card.style.width = w + 'px'; const q = place(T, A, w, card.offsetHeight, sides, true); if (q) return q; } return null; };
      p = (step.side && tryAt(step.side)) || tryAt(['left', 'right', 'bottom', 'top']);
      if (!p) {   // места мало: самая широкая (и потому низкая) карточка вплотную под или над инструментом; не влезла — в ту половину окна, где цели нет
        card.style.width = W[0] + 'px';
        const cw = card.offsetWidth, ch = card.offsetHeight, x = Math.min(Math.max(T.left + T.width / 2 - cw / 2, A.left + M), A.right - M - cw), G = PAD + 10;
        const up = T.top + T.height / 2 > A.top + A.height / 2;
        p = T.bottom + G + ch <= A.bottom - M ? { side: 'bottom', x, y: T.bottom + G } : T.top - G - ch >= A.top + M ? { side: 'top', x, y: T.top - G - ch }
          : { side: up ? 'top' : 'bottom', x, y: up ? A.top + M : A.bottom - M - ch };
      }
    } else { card.style.width = '320px'; p = { side: 'mid', x: A.left + (A.width - card.offsetWidth) / 2, y: A.top + (A.height - card.offsetHeight) / 2 }; }
    const cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.left = Math.round(p.x - L.left) + 'px'; card.style.top = Math.round(p.y - L.top) + 'px';
    hole(A, T);
    // линия от края карточки к окну подсветки, ровно по горизонтали или вертикали, как на его рисунке
    if (T && p.side !== 'mid') {
      let a, b;
      if (p.side === 'left' || p.side === 'right') {
        const y = Math.min(Math.max(T.top + T.height / 2, p.y + 18), p.y + ch - 18);
        a = { x: p.side === 'left' ? p.x + cw : p.x, y }; b = { x: p.side === 'left' ? T.left - PAD : T.right + PAD, y: Math.min(Math.max(y, T.top), T.bottom) };
      } else {
        const x = Math.min(Math.max(T.left + T.width / 2, p.x + 18), p.x + cw - 18);
        a = { x, y: p.side === 'top' ? p.y + ch : p.y }; b = { x: Math.min(Math.max(x, T.left), T.right), y: p.side === 'top' ? T.top - PAD : T.bottom + PAD };
      }
      const dx = b.x - a.x, dy = b.y - a.y;
      Object.assign(run.line.style, { display: '', left: (a.x - L.left) + 'px', top: (a.y - L.top) + 'px', width: Math.hypot(dx, dy) + 'px', transform: `rotate(${Math.atan2(dy, dx)}rad)` });
    } else run.line.style.display = 'none';
    run.last = { card: new DOMRect(p.x, p.y, cw, ch), target: T || null, area: caption ? ctx.box.getBoundingClientRect() : A };
  }

  // 19.11 его слова: «когда переходим в новый раздел… это никак не показывается… показать какой-то курсор, который как бы нажимает,
  // с субтитров на референс, плавненько так переходит, и тогда мы уже видим, что мы переключились». Курсор едет к кнопке следующего
  // шага ещё в конце текущего (pre), на переходе только нажимает: движение видно, а паузы между шагами нет (правило 18.11)
  function curAt(x, y, ms) {
    const c = run.cur, L = run.root.getBoundingClientRect();
    if (!c.classList.contains('on')) { c.style.transition = 'none'; c.style.transform = `translate(${x - L.left + 46}px, ${y - L.top + 34}px)`; void c.offsetWidth; c.classList.add('on'); }
    c.style.transition = `transform ${ms}ms ${run.ctx.calm ? 'cubic-bezier(.45,.05,.55,.95)' : 'cubic-bezier(.4,0,.2,1)'}`;   // calm: ровный разгон и торможение, без броска в середине пути
    c.style.transform = `translate(${x - L.left}px, ${y - L.top}px)`;
    run.curXY = [x, y]; clearTimeout(run.curOff);
  }
  const calmMs = (dist, lo, hi) => Math.round(Math.min(hi, Math.max(lo, dist * 1.6)));
  const distTo = (el) => { const r = rectOf(run.ctx, el), p = run.cur.getBoundingClientRect(); return r ? Math.hypot(p.left - (r.left + r.width * .5), p.top - (r.top + r.height * .55)) : 0; };
  const tapEl = (step) => { try { return step && step.tap ? step.tap(run.ctx) : null; } catch (e) { return null; } };
  const cursorPaths = {
    arrow: 'M5 3.5v15.2l4.1-3.9 2.7 6.1 2.6-1.1-2.7-6h5.8z',
    // 09.12 выделение текста в знакомстве Dictator: курсор-палочка, точка прицела наверху, как у стрелки
    text: 'M5.6 3.5h4.6v1.7H8.8v13.6h1.4v1.7H5.6v-1.7H7V5.2H5.6z',
    grip: 'M6.7 11V8.6a1.5 1.5 0 0 1 3 0v1.1-3a1.5 1.5 0 1 1 3 0v2.8-2.2a1.45 1.45 0 0 1 2.9 0v2.6-1.4a1.45 1.45 0 0 1 2.9 0v4.8c0 3.4-1.5 6.3-5 6.3h-2.4c-2 0-3.3-1.3-4.5-2.9l-2.8-3.9a1.6 1.6 0 0 1 2.3-2.1z'
  };
  function pose(shape) {
    if (run.cur.dataset.pose === shape) return;
    run.cur.dataset.pose = shape;
    run.cur.querySelector('path').setAttribute('d', cursorPaths[shape]);
  }
  function curTo(el, ms, fx = .5, fy = .55) {
    const r = rectOf(run.ctx, el);
    if (!r) return false;
    run.anchor = { el, fx, fy };
    curAt(r.left + r.width * fx, r.top + r.height * fy, ms);
    return true;
  }
  function releaseCursor() {
    if (run.ctx.guided) return;
    const session = run;
    clearTimeout(run.curOff);
    run.curOff = setTimeout(() => {
      if (run === session) { run.cur.classList.remove('on'); run.curXY = null; }
    }, 900);
  }
  // seq: шаг, ради которого нажимаем. Esc, «Стоп», «Назад» или клик человека в панели за время подъезда и нажатия: ничего не нажимаем
  async function curTap(el, seq, dissolve, holdPosition) {
    const me = run, live = () => run === me && run.seq === seq, r = rectOf(run.ctx, el); if (!r) { el.click(); return; }
    pose('arrow');
    const x = r.left + r.width * .5, y = r.top + r.height * .55, pointer = run.cur.getBoundingClientRect(), dist = Math.hypot(pointer.left - x, pointer.top - y), far = dist > 3;
    // 24.11 замер: путь к вкладке после «Референса» всегда 420 мс, и пауза перед «Рутиной» росла до 970 мс. Близко = быстрее, не больше 420
    // 06.12 его слова (KE Script): «курсор… рывками». calm: время пути по расстоянию (до 0,9 с), а не не больше 0,42 с на любой путь
    if (far) { const ms = run.ctx.calm ? calmMs(dist, 300, 900) : Math.round(Math.min(420, Math.max(240, dist * .8))); curTo(el, ms); await wait(ms + 10); }
    if (!live()) return;
    run.cur.classList.add('press'); await wait(120);
    if (!live()) { if (run === me) run.cur.classList.remove('press'); return; }
    const change = () => {
      if (!live()) return;
      if (holdPosition) run.anchor = null;
      el.click();
      finishTabChange(me);
    };
    const doc = el.ownerDocument;
    if (dissolve && doc.startViewTransition && !doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await doc.startViewTransition(change).updateCallbackDone;
    } else change();
    await wait(90);
    if (!live()) return;
    run.cur.classList.remove('press');
    releaseCursor();
  }
  function fill(step) {
    const L = window.KE_I18N ? window.KE_I18N.tr : (x) => x;   // перевод здесь, а не наблюдателем: карточку ставят по её размеру сразу после этого
    run.body.innerHTML = `<b>${esc(L(step.t))}</b><p>${esc(L(typeof step.s === 'function' ? step.s(run.ctx) : step.s))}</p>`;   // s(ctx): текст из самой панели (имя секвенции)
    run.dots.innerHTML = run.steps.map((_, i) => `<i class="${i === run.i ? 'on' : ''}"></i>`).join('');
    run.prev.disabled = run.i === 0;
    run.next.title = run.i === run.steps.length - 1 ? 'Закончить' : 'Дальше';
  }
  function arm(ms) { clearTimeout(run.t); clearTimeout(run.pre); run.t0 = Date.now(); run.left = ms; run.t = setTimeout(() => go(run.i + 1), ms);
    const i = run.i, approach = run.ctx.calm ? 1100 : run.steps[i].mediaHold ? 780 : 600;
    // calm: выезжаем за 1,1 с до перехода и едем столько, сколько нужно на этот путь (близко = 0,6 с, через всё окно = 1,1 с)
    run.pre = setTimeout(() => { if (run && run.i === i) { const next = run.steps[i + 1], el = tapEl(next); if (el) { pose('arrow'); curTo(el, run.ctx.calm ? calmMs(distTo(el), 600, approach) : approach); } } }, Math.max(0, ms - approach - 40)); }

  function finishTabChange(r) {
    if (r.leaveAfterTap) { const leave = r.leaveAfterTap; r.leaveAfterTap = null; leave(); }
  }

  async function go(i) {
    if (!run) return;
    run.sweep?.cancel();
    clearTimeout(run.t); clearTimeout(run.pre); finishTabChange(run);
    const previous = run.steps[run.i], incoming = run.steps[i];
    if (tapEl(incoming) && (incoming.directTab || (previous?.mediaHold && run.ctx.refDemo?.stage.classList.contains('show-result')))) {
      const cleanup = run.stopPlay || run.undo;
      cleanup?.pause?.();
      run.leaveAfterTap = cleanup; run.stopPlay = null; run.undo = null;
    }
    if (run.stopPlay) { try { run.stopPlay(); } catch (e) {} run.stopPlay = null; }
    undoStep(run);   // уходим с шага (дальше, назад): он возвращает то, что открыл в prep (меню, тему)
    if (i >= run.steps.length) return stop(true);
    if (i < 0) i = 0;
    const session = run, ctx = run.ctx, step = run.steps[i], me = ++run.seq, first = run.i < 0;
    const current = () => run === session && session.seq === me;
    run.i = i;
    run.el = null;
    pose('arrow');
    run.cur.classList.remove('press');
    if (step.clearPanel) run.root.classList.add('clear-panel');
    run.waitingForMedia = !!step.mediaHold && !window.KE_TOUR_FAST;
    // 1) карточка и линия гаснут; 2) под ними меняется сцена (вкладка); 3) окно подсветки и карточка приходят вместе.
    // 18.11 его слова: «бывает задержка перед тем, как показать новый раздел… не плавно». Сцена меняется уже пока карточка гаснет
    // (prep вместе с затуханием, а не после), и карточка приходит, как только инструмент встал на место
    const g0 = performance.now();
    if (!first) run.root.classList.remove('show');
    run.undo = step.undo ? () => step.undo(ctx) : null;
    // смена сцены с середины затухания: старая карточка уже наполовину прозрачна (правило 17.11 «сцена меняется под ней»)
    await Promise.all([first ? null : wait(OUT_MS), (async () => {
      if (!first) await wait(OUT_MS / 2);
      if (!current()) return;
      step.beforeTab?.(ctx);
      const el = tapEl(step);
      if (el) await curTap(el, me, !step.directTab && (step.mediaHold || previous?.mediaHold));
      if (!current()) return;
      finishTabChange(session);
      try { if (step.prep) await step.prep(ctx, current); } catch (e) {}
    })()]);
    if (!current()) return;
    const hit = step.at ? await find(ctx, step) : { el: null, r: null };
    if (!current()) return;
    if (!hit) { run.missing.push(step.t); return go(i + 1); }   // цели нет (панель поменялась): шаг пропускаем, ворота это ловят
    run.el = hit.el; run.fromAt = true;
    fill(step);
    run.root.classList.toggle('light', !!step.light);          // шаг про цвет панели: затемнение лёгкое, цвет видно
    // 06.12 его слова (KE Script, рамка вокруг всего окна): «выделять само окно как будто бессмысленно… оно и так в окне находится».
    // plain: шаг идёт по всему окну продукта, выделять нечего: ни рамки, ни затемнения, только курсор и подпись
    run.root.classList.toggle('plain', !!step.plain);
    // holeIn (09.12, Dictator после сцены-письма, его слова «фон уже поменялся, а выделение осталось прошлое»): рамка не едет со старого места, а проявляется на новом
    if (first || step.sweep || step.holeIn) run.root.classList.add('still');               // первый шаг: окно подсветки сразу на месте, без проезда из угла
    run.hole.getAnimations().forEach((a) => { if (!(a instanceof CSSTransition)) a.cancel(); });   // гашение рамки с прошлого шага (live.js dTrLeave) не должно пережить переход; плавный ход рамки не трогаем
    layout(ctx, hit.r); run.calm = performance.now() + 800;
    if (step.holeIn && !window.KE_TOUR_FAST) run.hole.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    run.root.classList.toggle('clear-panel', !!step.clearPanel);
    if (step.sweep && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      run.sweep = run.hole.animate([{width: '2px'}, {width: run.hole.style.width}],
        {duration: 760, easing: 'cubic-bezier(.32,.72,.16,1)'});
    }
    if (ctx.guided && hit.el && !step.mediaHold && step.autoAim !== false) {
      pose('arrow');
      curTo(Array.isArray(hit.el) ? hit.el.find(el => rectOf(ctx, el)) : hit.el, 450);
    }
    void run.root.offsetWidth; run.root.classList.remove('still');
    run.root.classList.add('on', 'show');
    const presented = () => {
      if (!current() || !run.waitingForMedia) return;
      run.waitingForMedia = false; run.left = step.mediaHold;
      if (!run.hover) arm(run.left);
    };
    run.left = window.KE_TOUR_FAST ? 900 : step.ms || STEP_MS;
    if (step.play) { try { run.stopPlay = step.play(ctx, hit.el, presented) || null; } catch (e) { presented(); } }
    run.shown.push({ t: step.t, card: run.last.card, target: run.last.target, area: run.last.area, gap: Math.round(performance.now() - g0) });   // gap: от «дальше» до новой карточки
    if (!run.hover && !run.waitingForMedia) arm(window.KE_TOUR_FAST ? 900 : step.ms || STEP_MS);
  }

  function undoStep(r) { if (r.undo) { const u = r.undo; r.undo = null; try { u(); } catch (e) {} } }
  // byUser: человек сам нажал в панели, он её и ведёт: ничего не откатываем (меню, тема, режим остаются, как он видит)
  function stop(finished, byUser) {
    if (!run) return;
    const r = run; run = null; finishTabChange(r);
    clearTimeout(r.t); clearTimeout(r.pre); clearTimeout(r.curOff); if (r.stopPlay) { try { r.stopPlay(byUser); } catch (e) {} }
    if (!byUser) undoStep(r);
    r.root.classList.remove('guided', 'on', 'show'); setTimeout(() => r.root.remove(), 450);
    for (const off of r.offs) off();
    window.KE_TOUR.lastRun = { finished: !!finished, missing: r.missing, shown: r.shown, at: r.i };   // at: на каком шаге остановились (продолжение, live.js resume)
    if (r.ctx.onStop) r.ctx.onStop(!!finished, !!byUser);
  }

  // anim: цель выросла на глазах (после свайпа открылся список): окно подсветки и карточка переезжают одной кривой, как переход шагов
  function refit(anim) {
    if (!run || run.i < 0) return;
    // 23.11 (KE Snitch: «область съезжает»): панель перерисовала цель шага (список после поиска), ищем её заново по at шага
    const gone = (x) => (Array.isArray(x) ? x.some((e) => !e || !e.isConnected) : !(x && x.isConnected));
    if (run.el && run.fromAt && gone(run.el)) { try { const n = run.steps[run.i].at(run.ctx); if (n) run.el = n; } catch (e) {} }
    const r = run.el ? rectOf(run.ctx, run.el) : null; if (run.el && !r) return;
    if (run.ctx.guided && run.anchor && run.curXY && !run.ctx.calm) {   // calm: курсор стоит, где нажал, и не прыгает за уехавшей кнопкой
      const { el, fx, fy } = run.anchor, box = rectOf(run.ctx, el);
      if (box && Math.hypot(box.left + box.width * fx - run.curXY[0], box.top + box.height * fy - run.curXY[1]) > 1) curTo(el, 0, fx, fy);
    }
    if (anim) { const me = run; run.root.classList.add('moving'); layout(run.ctx, r); setTimeout(() => me.root.classList.remove('moving'), 560); return; }   // линия гаснет на переезд
    run.root.classList.add('still'); layout(run.ctx, r); void run.root.offsetWidth; run.root.classList.remove('still');
  }

  async function start(ctx) {
    stop();
    const root = document.createElement('div'); root.className = 'kt' + (ctx.nodim ? ' nodim' : '');   // nodim: эффекты, кадр должно быть видно
    root.innerHTML = '<div class="kt-dim"><div class="kt-hole"></div></div><div class="kt-line"></div>'
      + '<div class="kt-card" role="dialog" aria-live="polite"><div class="kt-body"></div><div class="kt-foot"><span class="kt-dots"></span>'
      + '<span class="kt-nav"><button class="kt-prev" title="Назад" aria-label="Назад"><svg viewBox="0 0 12 12"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg></button>'
      + '<button class="kt-next" title="Дальше" aria-label="Дальше"><svg viewBox="0 0 12 12"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button></span></div></div>'
      + '<div class="kt-cur" data-pose="arrow" aria-hidden="true"><i></i><svg viewBox="0 0 24 24"><path d="' + cursorPaths.arrow + '"/></svg></div>';
    ctx.box.appendChild(root);
    const q = (c) => root.querySelector(c);
    run = { ctx, steps: ctx.steps, i: -1, seq: 0, root, dim: q('.kt-dim'), hole: q('.kt-hole'), line: q('.kt-line'), card: q('.kt-card'), body: q('.kt-body'), dots: q('.kt-dots'),
      prev: q('.kt-prev'), next: q('.kt-next'), cur: q('.kt-cur'), curXY: null, missing: [], shown: [], offs: [], hover: false };
    const me = run;
    // 24.11 его слова: «иногда не успевает вот эти линии, выделения, за тем, что происходит на экране… рвано выглядеть». Цель шага
    // меняет размер на глазах (раскрылся список, редактор, меню): окно подсветки и карточка идут за ней каждый кадр, а не догоняют потом.
    // Пока окно само переезжает (новый шаг, refit(true)), не вмешиваемся
    const follow = () => {
      if (run !== me) return;
      if (run.el && !run.waitingForMedia && performance.now() > (run.calm || 0) && !run.root.classList.contains('moving')) {
        const r = rectOf(run.ctx, run.el); if (r && rkey(r) !== run.key) refit();
      }
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    if (ctx.guided) {
      root.classList.add('guided');
      // calm: курсор появляется уже внутри окна продукта, у первой цели, а не едет от кнопки «Знакомство» через рамку
      if (!ctx.calm) curTo(ctx.box.querySelector('[data-live=tour]'), 0);
    }
    run.prev.addEventListener('click', () => go(run.i - 1));
    run.next.addEventListener('click', () => go(run.i + 1));
    // навёл на карточку: шаг стоит, пока читаешь; убрал: досчитывает оставшееся
    run.card.addEventListener('mouseenter', () => { if (!run) return; run.hover = true; clearTimeout(run.t); clearTimeout(run.pre); if (run.waitingForMedia) return; if (!ctx.guided) { run.cur.classList.remove('on', 'press'); run.curXY = null; } run.left = Math.max(1200, run.left - (Date.now() - run.t0)); });
    run.card.addEventListener('mouseleave', () => { if (!run) return; run.hover = false; if (!run.waitingForMedia) arm(run.left); });
    const key = (e) => { if (e.key === 'Escape' && run) { e.stopImmediatePropagation(); stop(); } else if (run && e.key === 'ArrowRight') go(run.i + 1); else if (run && e.key === 'ArrowLeft') go(run.i - 1); };
    addEventListener('keydown', key, true); run.offs.push(() => removeEventListener('keydown', key, true));
    if (ctx.reset) { await ctx.reset(); if (run !== me) return; }
    if (ctx.guided) me.offs.push(window.KE_REFERENCE_TOUR.bindCursor(ctx, root, me.cur));
    // нажал в самой панели: человек пробует сам, показ уступает
    const d = (ctx.frame && ctx.frame.contentDocument) || ctx.own;   // own: у эффектов ручки под кадром — потянул сам, показ уступает
    if (d) { const own = (e) => { if (e.isTrusted && run === me) stop(false, true); }; d.addEventListener('pointerdown', own, true); run.offs.push(() => { try { d.removeEventListener('pointerdown', own, true); } catch (e) {} }); }
    go(Math.max(0, Math.min(ctx.startAt || 0, ctx.steps.length - 1)));   // startAt: продолжить с шага, на котором человек остановился
  }

  window.KE_TOUR = { start, stop: () => stop(), on: () => !!run, refit, lastRun: null, wait,
    // для проверок (test/tour-drift.js): где сейчас цель и точка курсора по расчёту, чтобы сравнить с тем, что нарисовано
    probe: () => { if (!run || run.i < 0) return null; const t = run.el ? rectOf(run.ctx, run.el) : null, a = run.anchor && rectOf(run.ctx, run.anchor.el);
      return { i: run.i, target: t && [t.left, t.top, t.width, t.height], aim: a && [a.left + a.width * run.anchor.fx, a.top + a.height * run.anchor.fy] }; },
    focus: el => { if (run) { run.el = el; run.fromAt = false; refit(true); } },
    // 23.11 его слова: «в знакомстве для Premiere Pro слишком долго всё происходит». ms шага = потолок; живое действие доиграло:
    // остаётся короткий хвост, чтобы разглядеть итог, а не досиживать потолок. Ставит только живой шаг (play проверяет active)
    settle: (tail = 1000) => { if (!run || run.waitingForMedia || window.KE_TOUR_FAST) return;
      if (run.hover) { run.left = Math.min(run.left, Math.max(1200, tail)); return; }   // читает карточку: после ухода мыши хвост, а не остаток потолка
      if (run.left - (Date.now() - run.t0) > tail) arm(tail); },
    tap: async (el, { holdPosition = false } = {}) => {
      if (!run || !rectOf(run.ctx, el)) return false;
      const session = run, seq = run.seq;
      await curTap(el, seq, false, holdPosition);
      return run === session && run.seq === seq;
    },
    guide: (el, fx, fy, ms, shape) => { if (run) { pose(shape); run.cur.classList.remove('press'); curTo(el, ms, fx, fy); } },
    // курсор для живых действий шага (свайп «Все открытые»): точка в кнопке (доли ширины и высоты), ms, нажат ли
    point: (el, fx, fy, ms, down) => { if (!run) return; pose(down ? 'grip' : 'arrow'); curTo(el, ms || 0, fx, fy); run.cur.classList.toggle('press', !!down); if (!down) releaseCursor(); },
    // печатает текст в поле по буквам
    // на остановке в поле возвращается то, что человек успел написать сам (18.11, proverka: раньше стиралось)
    type: (el, text, done, speed = 90, delay = 550) => { let i = 0, alive = true; const was = el.value; const tick = () => { if (!alive) return; el.value = text.slice(0, ++i); el.dispatchEvent(new Event('input', { bubbles: true })); if (i < text.length) setTimeout(tick, speed); else if (done) done(); };
      setTimeout(tick, delay); return () => { alive = false; el.value = was; el.dispatchEvent(new Event('input', { bubbles: true })); }; },
  };
})();

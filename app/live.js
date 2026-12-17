'use strict';
/* Живые предпоказы в подробностях продукта (17.11). Его слова: «чтобы человек мог попробовать и посмотреть… нажать на меню и посмотреть
   настройки стилей… менять язык… полностью готовый предпоказ, он бы мог всё абсолютно нажать… запрос бы не пошёл», «для всех плагинов
   чтобы были предпоказы», «слишком сильное затемнение… убрать». Здесь два вида показа, оба без затемнений и наездов:
   — панели ClodexCut: настоящая панель в рамке (ui/demo/<id>/index.html кладёт build.js, заглушка demo-shim.js вместо Adobe и Node:
     всё нажимается, запросы никуда не уходят);
   — эффекты KE: кадр на canvas и ручки с именами как в After Effects (fxdemo.js).
   Окно подробностей и карточки ведёт details.js; он зовёт window.KE_LIVE. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const EN = !!(window.KE_I18N && window.KE_I18N.lang === 'en');   // 19.11: панели в показе на языке KE Studio (у них свой i18n.js)
  // размер, под который свёрстана панель: рамка масштабируется целиком, как окно панели в программе
  const PANELS = {
    pr: { src: 'demo/pr/index.html', w: 1063, h: 734, title: 'Нейропомощник для монтажа', hint: 'Это настоящая панель: нажимай что угодно. Задачи в показе никуда не уходят' },
    ae: { src: 'demo/claudecut.ae/index.html', w: 1160, h: 830, title: 'Инструменты и графика с нейросетью', hint: 'Это настоящая панель: вкладки, меню и настройки работают. Задачи в показе никуда не уходят' },
    // 17.11 его слова: «в Glassload осталась старая… недоработанная версия»: теперь живое окно Glassload (заглушка движка ui/demo-gl.js)
    glassload: { src: 'demo/glassload/ui/index.html', w: 1000, h: 740, ready: '#url', title: 'Качает почти всё по ссылке', hint: 'Это настоящее окно Glassload: вставь ссылку и нажми «Найти файлы». В показе ничего не скачивается' },
    // 20.11 KE Snitch: настоящее окно (apps/KE-Snitch-win/ui), вместо брандмауэра и FreeSnitch заглушка demo-api.js: запреты никуда не пишутся
    snitch: { src: 'demo/snitch/index.html?lang=' + (EN ? 'en' : 'ru'), w: 860, h: 700, ready: '.it', title: 'Запрет сети для любой программы', hint: 'Это настоящее окно KE Snitch: ищи, переключай, меняй вид. В показе запреты никуда не записываются' },
    // 03.12 Dictator: настоящее окно (интерфейс apps/Dictator), вместо движка Tauri заглушка demo-dictator.js: микрофон не слушает, ничего не пишет
    // 03.12 KE Script: настоящее окно (apps/KE-Script/ui), вместо Electron заглушка demo-script.js с примером урока: нейросеть не зовётся, диск не трогается
    script: { src: 'demo/script/index.html?lang=' + (EN ? 'en' : 'ru'), w: 960, h: 740, ready: '#idea', title: 'Студия сценариев', hint: 'Это настоящее окно KE Script: наговори идею и смотри, как пишется сценарий. В показе нейросеть не зовётся' },
    dictator: { src: 'demo/dictator/index.html?lang=' + (EN ? 'en' : 'ru'), w: 960, h: 740, ready: '.ke-nav', title: 'Диктовка в любое окно', hint: 'Это настоящее окно Dictator: листай, переключай, меняй вид. В показе микрофон не слушается' },
    // 08.12 Blip (чужая программа, ставится с её сайта): копия окна ui/blip по снимкам Windows-версии из Microsoft Store, подписи как в Blip.
    // Не «настоящее окно»: так и сказано в подсказке. В показе ничего не отправляется (сеть в странице закрыта)
    // 08.12 Takt (его «можешь делать знакомства для такта»): настоящее окно apps/Takt/ui, заглушка demo-takt.js, пример — его блог C0442.
    // Окно Takt только русское (английского у Takt пока нет): подсказка и карточки знакомства переводятся, само окно нет
    takt: { src: 'demo/takt/index.html', w: 1180, h: 760, ready: '#openv', title: 'Монтаж для чайников', hint: 'Это настоящее окно Takt: создай проект, добавь видео и попроси смонтировать. В показе нейросеть не зовётся, звука нет' },
    blip: { src: 'blip/index.html', w: 920, h: 580, ready: '.bl-row', title: 'Кидает файлы между твоими устройствами', hint: 'Это копия окна Blip: нажимай устройства. В показе ничего не отправляется' },
  };
  // «Знакомство» (tour.js): что умеют главные инструменты. Коротко, человеческим языком, без схем-цепочек (его слова: «зачем слои, готово, клик»)
  const T = () => window.KE_TOUR, $d = (ctx, sel) => ctx.frame.contentDocument.querySelector(sel);
  const tab = (sel) => async (ctx) => { const b = $d(ctx, sel); if (b && !b.classList.contains('on')) { b.click(); await T().wait(80); } };   // 18.11: короткое ожидание, остальное ждёт find, пока вкладка не встанет
  // Each item is resolved after the previous click, since the panel rebuilds some lists.
  // tail: после последнего действия шаг стоит столько, чтобы разглядеть итог (T().settle), а не весь потолок ms
  function demonstrate(actions, pause = 800, tail = 1200) {
    let active = true;
    (async () => {
      for (const action of actions) {
        await T().wait(pause);
        if (!active) return;
        const el = await action();
        if (el && el.nodeType && !await T().tap(el)) return;
      }
      if (active) T().settle(tail);
    })();
    return () => { active = false; };
  }

  function subtitleEditor(c, grid) {
    const editor = $d(c, '#styleEd'), wasOpen = !editor.hidden;
    const scroller = grid.closest('.actions'), originalScroll = scroller.scrollTop;
    const doc = grid.ownerDocument, upper = $d(c, '#seUpper');
    const glow = $d(c, '#seGlow');
    const gears = [...grid.querySelectorAll('.pset[data-id] .gear')];
    const name = $d(c, '#seName').textContent;
    const sameStyle = wasOpen && gears.find(g => name.endsWith(' · ' + g.parentElement.querySelector('b').textContent));
    const gear = (wasOpen && editor.classList.contains('is-new') && grid.querySelector('.pset.add')) || sameStyle || gears.find(g => {
      const r = g.getBoundingClientRect(), bounds = grid.getBoundingClientRect();
      return r.left >= bounds.left && r.right <= bounds.right && r.top >= bounds.top && r.bottom <= bounds.bottom;
    });
    if (!gear) return;
    let active = true, requested = false, originalUpper, framed = false;
    const originalRanges = new Map();
    async function dragRange(id, low, high, duration = 850) {
      const input = $d(c, id), from = input.valueAsNumber;
      const to = from === high || (input !== glow && from > (low + high) / 2) ? low : high;
      const min = +input.min, max = +input.max, step = +input.step;
      if (!originalRanges.has(input)) originalRanges.set(input, input.value);
      const point = (value, ms, shape) => {
        // The native thumb travels between centers inset by half its diameter.
        const inset = Math.min(.5, 7.5 / input.offsetWidth);
        const x = inset + (1 - 2 * inset) * (value - min) / (max - min);
        T().guide(input, x, .5, ms, shape);
      };
      point(from, 380, 'arrow');
      await T().wait(400);
      if (!active) return;
      point(from, 0, 'grip');
      await T().wait(140);
      if (!active) return;
      const start = performance.now();
      await new Promise(done => {
        function move(now) {
          if (!active) return done();
          const t = Math.min(1, (now - start) / duration);
          const value = from + (to - from) * t * t * (3 - 2 * t);
          const previous = input.value;
          input.valueAsNumber = min + Math.round((value - min) / step) * step;
          point(value, 0, 'grip');
          if (previous !== input.value) input.dispatchEvent(new Event('input', { bubbles: true }));
          if (t < 1) requestAnimationFrame(move);
          else done();
        }
        requestAnimationFrame(move);
      });
      if (!active) return;
      point(to, 0, 'arrow');
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await T().wait(320);
    }
    // Fold an existing preview without discarding any unsaved edits.
    if (wasOpen) { editor.hidden = true; doc.body.classList.remove('ed-open'); }
    scroller.scrollTop = 0;
    const frame = () => {
      doc.body.classList.add('ed-open');
      scroller.scrollTop = 0;
      T().focus([grid, $d(c, '#runSubs')]);
      framed = true;
    };
    const resize = new ResizeObserver(() => { if (active && framed && !editor.hidden && Date.now() > unfolding) T().refit(true); });   // пока кнопка едет вниз, её место ещё не итоговое
    resize.observe(scroller);
    resize.observe(editor);
    // 24.11 его слова: «нажатие как будто не ощущается, и раскрытие тоже выглядит не очень естественно». Шестерёнка продавливается,
    // карточка стиля отзывается, редактор раскрывается сверху вниз (только в знакомстве, сама панель открывает как раньше)
    // Кнопка «Сделать субтитры» и строка «Текст» уезжают вниз вместе с раскрытием, а не прыгают за кадр (FLIP: место до и после)
    const EASE = 'cubic-bezier(.4,0,.2,1)', runBtn = $d(c, '#runSubs'), movers = [runBtn, grid.parentElement.querySelector('.opts')].filter(Boolean);
    let tops = null, unfolding = 0;
    const opening = e => {
      requested = true;
      tops = movers.map(m => m.getBoundingClientRect().top);
      gear.animate([{ transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,255,255,.55)' }, { transform: 'scale(.7)', boxShadow: '0 0 0 2px rgba(255,255,255,.55)', offset: .3 },
        { transform: 'scale(1)', boxShadow: '0 0 0 12px rgba(255,255,255,0)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      gear.closest('.pset').animate([{ transform: 'scale(1)' }, { transform: 'scale(.965)', offset: .3 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (wasOpen) { e.stopImmediatePropagation(); editor.hidden = false; }
    };
    const close = () => {
      $d(c, '#seClose').click();
      doc.body.classList.remove('ed-open');
    };
    const opened = new MutationObserver(() => {
      if (editor.hidden) return;
      opened.disconnect();
      if (active) {
        frame();
        editor.animate([{ opacity: 0, transform: 'translateY(-8px)', clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, offset: .45 }, { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }], { duration: 560, easing: EASE });
        unfolding = Date.now() + 600;
        if (tops) movers.forEach((m, k) => { const dy = tops[k] - m.getBoundingClientRect().top;
          if (Math.abs(dy) > 2) m.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 560, easing: EASE }); });
      }
      else if (!wasOpen) { close(); scroller.scrollTop = originalScroll; }
    });
    opened.observe(editor, { attributes: true, attributeFilter: ['hidden'] });
    gear.addEventListener('click', opening, { capture: true, once: true });
    gear.classList.add('tour-gear');
    (async () => {
      await T().wait(450);
      if (!active || !await T().tap(gear)) return;
      await W8(() => !active || !editor.hidden);
      if (!active || editor.hidden) return;
      originalUpper = upper.checked;
      await T().wait(650);
      if (!active) return;
      editor.classList.add('tour-static-preview');
      if (!await T().tap(upper)) return;
      for (const range of [['#seSize', 48, 82], ['#seTrack', -20, 65], ['#seY', .42, .70]]) {
        if (!active) return;
        await dragRange(...range);
      }
      if (!active) return;
      if (glow.valueAsNumber > 0) await dragRange('#seGlow', 0, glow.valueAsNumber, 480);
      if (active) await dragRange('#seGlow', 0, 60, 1100);
      if (active) T().settle(1100);
    })();
    const cleanup = byUser => {
      active = false;
      editor.classList.remove('tour-static-preview');
      resize.disconnect();
      gear.classList.remove('tour-gear');
      gear.removeEventListener('click', opening, true);
      if (!requested || !editor.hidden || byUser || wasOpen) opened.disconnect();
      if (wasOpen && editor.hidden) { editor.hidden = false; doc.body.classList.add('ed-open'); }
      if (byUser) return;
      if (!wasOpen && !editor.hidden) close();
      else if (wasOpen) {
        for (const [input, value] of originalRanges) {
          input.value = value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (originalUpper !== undefined && upper.checked !== originalUpper) upper.click();
      }
      scroller.scrollTop = originalScroll;
    };
    cleanup.pause = () => { active = false; };
    return cleanup;
  }

  function previewTools(c) {
    const pane = $d(c, '[data-pane=tools]');
    const keys = $d(c, '#tKWide');
    const counter = $d(c, '#tCnt');
    let active = true;
    const hover = () => keys.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    const leave = () => pane.dispatchEvent(new MouseEvent('mouseleave'));
    (async () => {
      await T().wait(350);
      if (!active) return;
      T().guide(keys, .5, .55, 500, 'arrow');
      await T().wait(520);
      if (!active) return;
      hover();
      await T().wait(1800);
      if (!active) return;
      leave();
      if (await T().tap(counter) && active) T().settle(1500);   // счётчик докручивается
    })();
    return () => { active = false; leave(); };
  }

  function customizeTools(c, grid) {
    const doc = grid.ownerDocument, storage = doc.defaultView.localStorage;
    const edit = $d(c, '#tlEdit'), wasEditing = edit.classList.contains('on');
    // 23.11 его слова: «плитки не остаются в том же положении, а возвращаются к исходному виду. Надо оставить их так, как мы их изменили».
    // Вид человека запоминаем один раз за знакомство (шаг можно пройти снова «Назад») и возвращаем только после показа (afterTour)
    const saved = c.tlSaved || (c.tlSaved = ['cc.x.tlHidden', 'cc.x.tlOrder', 'cc.x.tlStack'].map(key => [key, storage.getItem(key)]));
    let active = true, held = null, raf = 0, endTravel;
    function pointer(type, el, x, y) {
      el.dispatchEvent(new doc.defaultView.PointerEvent(type, {
        bubbles: true, button: 0, buttons: type === 'pointerup' ? 0 : 1,
        pointerId: 2, pointerType: 'mouse', clientX: x, clientY: y
      }));
    }
    const pause = async ms => { await T().wait(ms); return active; };
    const tap = async el => active && el && await T().tap(el, { holdPosition: el === edit }) && active;
    const aim = (x, y, duration, pose) => {
      const root = doc.documentElement, r = root.getBoundingClientRect();
      T().guide(root, (x-r.left)/r.width, (y-r.top)/r.height, duration, pose);
    };
    async function drag() {
      const cards = [...grid.querySelectorAll('.tl-row > section.tl-card:not(.tl-hid)')];
      const from = cards[0], to = cards[1];
      if (!from || !to) return;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const x0 = a.left + a.width * .5, y0 = a.top + 20;
      const x1 = b.left + b.width * .48, y1 = b.top + 24;
      aim(x0, y0, 520, 'arrow');
      if (!await pause(540)) return;
      held = from;
      pointer('pointerdown', held, x0, y0);
      aim(x0, y0, 0, 'grip');
      if (!await pause(450)) return;
      await new Promise(done => {
        endTravel = done;
        const started = performance.now();
        const move = now => {
          const t = Math.min(1, (now-started)/1250), u = t*t*(3-2*t);
          const x = x0+(x1-x0)*u, y = y0+(y1-y0)*u-7*Math.sin(Math.PI*u);
          aim(x,y,0,'grip');
          pointer('pointermove', doc, x, y);
          if (t < 1) raf = requestAnimationFrame(move);
          else done();
        };
        raf = requestAnimationFrame(move);
      });
      if (!active) return;
      pointer('pointerup', held, x1, y1);
      held = null;
      aim(x1,y1,0,'arrow');
    }
    (async () => {
      if (!wasEditing && !await tap(edit)) return;
      if (!await pause(600)) return;
      // 24.11 его слова: «чтобы в знакомстве отключался не один инструмент, а сразу два, чтобы было заметней»: «Счётчик» и «Баунс»
      // (вся правая колонка уходит, остальные карточки встают шире)
      const eye = grid.querySelector('section.tl-count:not(.tl-hid) .tl-eye') ||
        grid.querySelector('section.tl-card:not(.tl-hid) .tl-eye');
      if (!await tap(eye) || !await pause(450)) return;
      const eye2 = grid.querySelector('section.tl-bounce:not(.tl-hid) .tl-eye');
      if (eye2 && (!await tap(eye2) || !await pause(650))) return;
      if (!eye2 && !await pause(200)) return;
      if (!await tap(edit)) return;
      T().refit(true);
      if (!await pause(1100) || !await tap(edit) || !await pause(500)) return;
      await drag();
      if (!active || !await pause(650) || !await tap(edit)) return;
      T().refit(true);
      T().settle(1100);
    })();
    const restore = () => {
      for (const [key, value] of saved) {
        if (value === null) storage.removeItem(key); else storage.setItem(key, value);
      }
      edit.click(); // The panel rebuilds its real grid from these preferences.
      if (edit.classList.contains('on') !== wasEditing) edit.click();
    };
    return byUser => {
      active = false;
      cancelAnimationFrame(raf);
      endTravel?.();
      if (held) pointer('pointercancel', held, 0, 0);
      if (byUser) return;
      // уход на следующий шаг: плитки как переставили; прервали посреди настройки: только выйти из режима правки
      if (edit.classList.contains('on') && !wasEditing) edit.click();
      if (!c.tlRestore) { c.tlRestore = restore; c.afterTour.push(restore); }
    };
  }

  // 23.11 его слова (Premiere): «вместо того чтобы за 1 секунду несколько раз менять маленькую область на другую маленькую область, проще
  // выделить область всю вместе… курсор заходит под карточку… подсказки не читаются, т.к. не в поле зрения… что-то быстро, что-то медленно».
  // Поэтому шаг = одна область, курсор делает в ней всё по очереди с ровными паузами (около 0,6 с), карточка сразу под областью
  // (в пустом поле чата, а не внизу под панелью), окно подсветки за шаг не прыгает (растёт один раз, если открылся список)
  function premiereSequences(c) {
    let active = true, sw = null;
    const ok = () => active;
    (async () => {
      await T().wait(1000);   // подпись открытой секвенции под переключателем
      if (!active) return;
      if (!isPick(c)) {
        if (!modeR(c).classList.contains('on') && !await T().tap(modeR(c))) return;
        await T().wait(800);
        if (!active) return;
        T().point(modeR(c), .8, .5, 380, false);
        await T().wait(420);
        if (!active) return;
        sw = swipe(c, -1, 750, true, ok); await sw.done; sw = null;
      }
      await W8(() => !active || $d(c, '#pickWrap').style.height === 'auto');
      if (!active) return;
      $d(c, '#pickNone').click();
      T().refit(true);
      await T().wait(650);
      // список перестраивается после каждого щелчка: строку ищем заново по id
      for (const id of [...c.frame.contentDocument.querySelectorAll('#pickRows .pick-row[data-id]')].slice(0, 2).map(r => r.dataset.id)) {
        if (!active || !await T().tap($d(c, `#pickRows .pick-row[data-id="${id}"]`))) return;
        await T().wait(400);
      }
      if (active) T().settle(1300);
    })();
    return () => { active = false; sw?.end(); };
  }

  // 23.11 его слова: «сделать перетаскивание в знакомстве не только для After Effects, а ещё и в Premiere Pro». Курсор зажимает плитку
  // на 2 с (она проседает, как под пальцем: step-order.js), поднимает и переносит; порядок человека возвращается после показа (afterTour)
  function premiereReorder(c) {
    const doc = c.frame.contentDocument, win = doc.defaultView, wrap = $d(c, '#steps');
    const ids = () => [...wrap.querySelectorAll('.step')].map(el => el.dataset.step);
    if (!c.stepOrder0) { c.stepOrder0 = { order: ids(), saved: win.localStorage.getItem('chk.stepOrder') };
      c.afterTour.push(() => { const o = c.stepOrder0; for (const id of o.order) { const el = wrap.querySelector(`.step[data-step="${id}"]`); if (el) wrap.appendChild(el); }
        if (o.saved === null) win.localStorage.removeItem('chk.stepOrder'); else win.localStorage.setItem('chk.stepOrder', o.saved); }); }
    let active = true, raf = 0, held = null;
    const ev = (type, el, x, y) => el.dispatchEvent(new win.PointerEvent(type, { bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 2, pointerType: 'mouse', clientX: x, clientY: y }));
    const aim = (x, y, ms, pose) => { const r = doc.documentElement.getBoundingClientRect(); T().guide(doc.documentElement, (x - r.left) / r.width, (y - r.top) / r.height, ms, pose); };
    (async () => {
      const tiles = [...wrap.querySelectorAll('.step')].filter(el => !el.hidden);
      const from = tiles[1], to = tiles[3];
      if (!from || !to) return;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width * .75;
      await T().wait(500); if (!active) return;
      aim(x0, y0, 480, 'arrow'); await T().wait(520); if (!active) return;
      held = from; ev('pointerdown', from, x0, y0); aim(x0, y0, 0, 'grip');
      await T().wait(2150); if (!active) return;   // удержание 2 с: так же просит панель
      await new Promise(done => { const t0 = performance.now();
        const step = now => { if (!active) return done(); const t = Math.min(1, (now - t0) / 950), u = t * t * (3 - 2 * t), x = x0 + (x1 - x0) * u;
          aim(x, y0, 0, 'grip'); ev('pointermove', from, x, y0); if (t < 1) raf = requestAnimationFrame(step); else done(); };
        raf = requestAnimationFrame(step); });
      if (!active) return;
      await T().wait(200); ev('pointerup', doc, x1, y0); held = null; aim(x1, y0, 0, 'arrow');
      if (active) T().settle(1300);
    })();
    return () => { active = false; cancelAnimationFrame(raf); if (held) { ev('pointercancel', doc, 0, 0); held = null; } };   // не Escape: его панель передаёт в KE Studio и знакомство бы закрылось
  }

  // шаги, подсказка шага, стиль субтитров и «Запустить» в одной области (полоса над шагами входит в неё: там выходит подсказка)
  function premiereSteps(c) {
    const doc = c.frame.contentDocument, storage = doc.defaultView.localStorage;
    const zoom = $d(c, '#steps [data-step=zooms]'), pauses = $d(c, '#steps [data-step=pauses]');
    const initial = pauses.classList.contains('on'), saved = storage.getItem('chk.steps');
    const field = $d(c, '#style'), original = field.value, savedStyle = storage.getItem('chk.style');
    // в показе нет библиотеки стилей Premiere: два примера только на время шага. Список не раскрываем: родной список выглядел старым меню
    const samples = field.options.length > 1 ? [] : ['KE Studio 1', 'KE Studio 2'].map(name => {
      const option = doc.createElement('option'); option.textContent = name; option.value = name + '.prtextstyle'; field.add(option); return option;
    });
    const target = [...field.options].find(option => option.value && option.value !== original);
    // 24.11 его слова: «у кнопки „Запустить“ чтобы отклик какой-то был»: кнопка продавливается и отпускается, потом светится, как в работе
    const run = $d(c, '#run'), preview = e => { e.stopImmediatePropagation();
      run.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.96)', filter: 'brightness(.82)', offset: .28 }, { transform: 'scale(1.012)', filter: 'brightness(1.12)', offset: .62 }, { transform: 'scale(1)', filter: 'brightness(1)' }],
        { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      setTimeout(() => { if (active) run.classList.add('running'); }, 260); };
    let active = true;
    const hideTip = () => doc.dispatchEvent(new MouseEvent('mouseleave'));
    (async () => {
      await T().wait(500);
      if (!active) return;
      T().guide(zoom, .5, .55, 480, 'arrow');
      await T().wait(500);
      if (!active) return;
      zoom.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      await T().wait(1900);   // подсказка выходит через 0,75 с и читается
      if (!active) return;
      hideTip();
      if (!await T().tap(pauses) || !active) return;
      await T().wait(700);
      if (!active || !target || !await T().tap(field, { holdPosition: true }) || !active) return;
      field.value = target.value;
      field.dispatchEvent(new Event('change', { bubbles: true }));
      await T().wait(800);
      if (!active) return;
      // «Запустить» в той же области: щелчок показа отмечаем, монтаж не начинаем
      run.addEventListener('click', preview, { capture: true, once: true });
      if (await T().tap(run) && active) T().settle(1500);
    })();
    return byUser => {
      active = false;
      hideTip();
      run.removeEventListener('click', preview, true); run.classList.remove('running');
      if (byUser) return;
      if (pauses.classList.contains('on') !== initial) pauses.click();
      if (saved === null) storage.removeItem('chk.steps'); else storage.setItem('chk.steps', saved);
      field.value = original;
      samples.forEach(option => option.remove());
      if (savedStyle === null) storage.removeItem('chk.style'); else storage.setItem('chk.style', savedStyle);
    };
  }

  // меню проверки уже открыто нажатием на переходе (tap шага), окно подсветки сразу на кнопке и меню; потом один переезд на результат
  function premiereCheck(c) {
    const button = $d(c, '[data-check=pick]'), menu = $d(c, '#checkMenu'), doc = button.ownerDocument;
    const log = $d(c, '#log'), previousScroll = log.scrollTop;
    let active = true, previousItems;
    const tap = async element => active && element && await T().tap(element, { holdPosition: true }) && active;
    const getResult = () => [...log.children].find(item => !previousItems.has(item) && item.matches('.checks'));
    (async () => {
      await W8(() => !active || !menu.hidden);
      if (!active || menu.hidden) return;
      await T().wait(900);
      const target = menu.querySelector('.menu-item');
      if (!active || !target) return;
      doc.defaultView.KE_PR_TOUR_CHECK = true;
      previousItems = new Set(log.children);
      if (!await tap(target)) return;
      await W8(() => !active || !!getResult());
      if (!active) return;
      const result = getResult();
      if (!result) return;
      T().focus(result);
      await T().wait(1300);
      if (await tap(result.querySelector('.check-done'))) T().settle(1200);
    })();
    return byUser => {
      active = false;
      delete doc.defaultView.KE_PR_TOUR_CHECK;
      if (!menu.hidden && !byUser) button.click();
      if (!byUser) {
        if (previousItems) for (const item of [...log.children]) if (!previousItems.has(item)) item.remove();
        log.scrollTop = previousScroll;
      }
    };
  }
  const chat = (who, say) => ({ at: (c) => $d(c, '#input'), t: 'Чат с нейросетью', s: 'Скажи голосом или напиши, что сделать или поправить: она сделает прямо в ' + who, play: (c, el) => {
    let cancel = null, active = true;
    T().tap(el).then(clicked => { if (clicked && active) cancel = T().type(el, EN ? say[1] : say[0], () => { if (active) T().settle(1100); }, 55, 250); });
    return () => { active = false; cancel?.(); };
  } });
  // tap: кнопка, которую курсор показа нажимает на переходе к шагу (tour.js curTap, 19.11); уже нажата или не видна: без курсора
  const offTab = (el) => (el && !el.classList.contains('on') ? el : null);
  const W8 = async (ok, ms = 2000) => { for (let t = 0; t < ms && !ok(); t += 50) await T().wait(50); };
  // 18.11 его слова: «не показана возможность кастомизации… стили, там, в красный, в розовый». Меню → «Настройки стиля»: цвета сменяются
  // сами; затемнение на этом шаге лёгкое (light), чтобы цвет панели было видно. undo (уход с шага, Esc, «Стоп», конец): тема и меню как
  // были, даже если остановили ещё в prep. Нажал в панели сам: ничего не возвращаем (tour.js stop byUser), человек пробует цвета
  // 24.11 его слова: «показать, как можно свой стиль выбрать… фишка персонализации… цвет, отличающийся от наших, яркий, но дорого
  // выглядящий». «+» в цветах → окно своего стиля: акцент плавно перетекает в изумруд, фон в глубокий зелёно-чёрный. Ничего не
  // сохраняется: окно закрывает undo шага («Отмена» панели возвращает прежнюю тему). Палитру Windows не открываем: курсор держит
  // кружок, цвет меняет показ
  const OWN = { a: '#22c493', b: '#0e1714' };
  const hexMix = (x, y, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(x.substr(i, 2), 16) + (parseInt(y.substr(i, 2), 16) - parseInt(x.substr(i, 2), 16)) * t).toString(16).padStart(2, '0')).join('');
  const ownStyle = (c) => async () => {
    const add = $d(c, '#themes .sw-add');
    if (!add || !await T().tap(add)) return null;
    await W8(() => $d(c, '#ownEd'), 1500);
    const ed = $d(c, '#ownEd'); if (!ed) return null;
    ed.scrollIntoView({ block: 'nearest' });
    T().refit(true);
    await T().wait(700);
    for (const k of ['a', 'b']) {
      const inp = ed.querySelector(`input[data-k=${k}]`); if (!inp || !inp.isConnected) return null;
      const from = inp.value, to = OWN[k], dot = inp.parentElement;
      T().point(dot, .5, .55, 420, false); await T().wait(460);
      T().point(dot, .5, .55, 0, true);
      const t0 = performance.now(), dur = k === 'a' ? 1200 : 800;
      await new Promise(done => { const f = (now) => { if (!inp.isConnected || !T().on()) return done(); const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        inp.value = hexMix(from, to, e); inp.dispatchEvent(new Event('input', { bubbles: true })); if (t < 1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
      if (!T().on()) { ownClose(c); return null; }   // 24.11 proverka: показ остановили кликом в панели, undo не зовётся: свой стиль не оставляем
      T().point(dot, .5, .55, 0, false);
      await T().wait(350);
    }
    return null;
  };
  const ownClose = (c) => { const no = $d(c, '#ownEd .oe-no'); if (no) no.click(); };
  const menu = { at: (c) => $d(c, '#menuBtn'), t: 'Под себя', s: 'Язык, размер, мозг Claude или Codex. Лишнее убрать, порядок поменять' };
  const look = { light: true, pad: 0, autoAim: false, ms: 14000, tap: (c) => ($d(c, '#menu').hidden ? $d(c, '#menuBtn') : null), t: 'Свой цвет панели', s: 'Роза, Рубин, Лазурь и ещё семь цветов или свой. Тут же масштаб и профили',
    prep: (c) => { c.theme0 = $d(c, '#themes .swatch.on')?.dataset.theme; c.backdrop0 = $d(c, '#cbs .swatch.on'); },
    undo: (c) => { ownClose(c); if (c.backdrop0?.isConnected && !c.backdrop0.classList.contains('on')) c.backdrop0.click();
      const b = c.theme0 && $d(c, `#themes .swatch[data-theme="${c.theme0}"]`); if (b && !b.classList.contains('on')) b.click();
      if (!$d(c, '#menu').hidden) $d(c, '#menuBtn').click(); },
    at: (c) => $d(c, '#menu'),
    play: (c) => { const sw = (id) => $d(c, `#themes .swatch[data-theme="${id}"]`);
      return demonstrate([() => $d(c, '#menuLook').hidden ? $d(c, '#openLook') : null,
        ...($d(c, '#cbs') ? ['roza', 'rubin', 'lazur'] : ['roza', 'rubin', 'lazur', 'les', 'amber', 'iris']).map(id => () => {
          T().refit(true);
          return sw(id);
        }),
        ...['dark', 'light'].map(value => () => {
          const choice = $d(c, '#cbs [data-cb="' + value + '"]');
          if (choice) choice.scrollIntoView({ block: 'nearest' });
          return choice;
        }), ownStyle(c)], 410, 1800); } };
  // 18.11 его слова: «не объяснил, что значит этот ролик и все открытые… можно выбрать секвенции, если ты свайпнешь все открытые влево».
  // Свайп как пальцем: pointerdown → ход по кривой → pointerup и щелчок (панель после свайпа его проглатывает, как у живой мыши)
  // show: курсор показа ведёт свайп (19.11, «курсор, который как бы нажимает»), на быстрых переходах между шагами без курсора
  const swipe = (c, dir, dur, show, current = () => true) => {
    const b = $d(c, '#modeR'), w = c.frame.contentWindow, r = b.getBoundingClientRect(), y = r.top + r.height / 2;
    const x0 = r.left + r.width * (dir < 0 ? 0.8 : 0.2), dist = r.width * 0.62 * dir; let x = x0, live = true, done;
    const cur = (down) => { if (show && current()) T().point(b, (x - r.left) / r.width, .5, 0, down); };
    const ev = (type) => { b.dispatchEvent(new w.PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse' })); cur(type !== 'pointerup'); };
    const end = () => { if (!live) return; live = false; ev('pointerup'); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); done(); };
    const p = new Promise((ok) => { done = ok; });
    ev('pointerdown'); const t0 = performance.now();
    const tick = (now) => { if (!live) return; if (!current()) { end(); return; } const f = Math.min(1, (now - t0) / dur), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      x = x0 + dist * e; ev('pointermove'); if (f < 1) requestAnimationFrame(tick); else end(); };
    requestAnimationFrame(tick);
    return { end, done: p };
  };
  // шаги ставят нужный вид из любого прежнего (есть «Назад» и стрелки)
  const isPick = (c) => $d(c, '#layPick').style.opacity === '1', modeR = (c) => $d(c, '#modeR');
  const pill = (c) => $d(c, '#target');
  const picked = (c) => { try { return JSON.parse(c.frame.contentWindow.localStorage.getItem('chk.picked') || '[]'); } catch (e) { return []; } };
  // строка под переключателем сначала пишет «Мост запущен · ожидает обращения», настоящее «проект · секвенция» приходит через миг
  const seqName = (c) => { const t = pill(c).textContent.trim(); return / · /.test(t) && !/Мост|ожида|Подключ|Premiere|Открой|Bridge|waiting|Connecting|Open /.test(t) ? t : ''; };   // и английский вид панели
  PANELS.pr.tour = [
    { tap: (c) => (isPick(c) ? null : offTab($d(c, '#mode [data-mode=one]'))), prep: async (c) => { if (!isPick(c)) $d(c, '#mode [data-mode=one]').click(); await W8(() => isPick(c) || seqName(c), 4000); },
      at: (c) => [$d(c, '#mode'), $d(c, '#pickWrap'), pill(c).closest('.pill')], side: ['bottom'], autoAim: false, ms: 9500, play: premiereSequences,
      t: 'Какие ролики монтировать', s: 'Этот ролик, все открытые или потяни влево и отметь нужные' },
    { at: (c) => $d(c, '#steps'), side: ['bottom'], autoAim: false, ms: 7500, play: premiereReorder,
      t: 'Свой порядок', s: 'Зажми плитку на 2 секунды и перетащи: шаги встанут в твоём порядке' },
    { at: (c) => [pill(c).closest('.pill'), $d(c, '#steps'), $d(c, '#steps + .opts'), $d(c, '#run')], side: ['bottom'], autoAim: false, ms: 10500, play: premiereSteps,
      t: 'Черновой монтаж в одну кнопку', s: 'Отметь шаги и стиль субтитров, нажми «Запустить»: панель смонтирует сама' },
    { tap: (c) => ($d(c, '#checkMenu').hidden ? $d(c, '[data-check=pick]') : null),
      // меню открывается сразу на «Ролик»: без переключения вида меню не меняет высоту под окном подсветки
      beforeTab: (c) => { const s = c.frame.contentWindow.localStorage; c.kind0 = s.getItem('chk.checkKind'); s.setItem('chk.checkKind', 'video'); },
      undo: (c) => { const s = c.frame.contentWindow.localStorage; if (c.kind0 == null) s.removeItem('chk.checkKind'); else s.setItem('chk.checkKind', c.kind0); },
      at: (c) => ($d(c, '#checkMenu').hidden ? null : [$d(c, '[data-check=pick]'), $d(c, '#checkMenu')]), side: ['bottom', 'left'], autoAim: false, ms: 9000, play: premiereCheck,
      t: 'Проверка перед сдачей', s: 'Ролик или субтитры: панель найдёт ошибки, а ты отметишь исправленные' },
    chat('Premiere', ['Привет! Наведи порядок в моём проекте.', 'Hi! Organize my project, please.']),
    { ...look, ms: 14500, t: 'Под себя', s: 'Готовый цвет или свой из двух цветов, масштаб, свои папки и мозг Claude или Codex',
      play: (c) => { const sw = (id) => $d(c, `#themes .swatch[data-theme="${id}"]`);
        // главное меню (Мои папки, Мозг) видно секунду, потом «Настройки стиля» и цвета
        return demonstrate([() => null, () => ($d(c, '#menuLook').hidden ? $d(c, '#openLook') : null),
          ...['roza', 'rubin', 'lazur'].map(id => () => { T().refit(true); return sw(id); }), ownStyle(c)], 650, 1800); } },
  ];
  // после знакомства (конец, Esc, «Стоп», закрытие продукта) панель как до него: галочки, свайп, режим. Нажал в панели сам: не трогаем
  PANELS.pr.snap = (c) => { const pick = isPick(c), all = modeR(c).classList.contains('on'), ids = picked(c);
    return async () => { const now = new Set(picked(c));
      for (const id of new Set([...now, ...ids])) if (now.has(id) !== ids.includes(id)) { const r = $d(c, `#pickRows .pick-row[data-id="${id}"]`); if (r) r.click(); }
      if (isPick(c) !== pick) { await swipe(c, pick ? -1 : 1, 160).done; await T().wait(420); }
      if (all) { if (!modeR(c).classList.contains('on')) modeR(c).click(); } else $d(c, '#mode [data-mode=one]').click(); }; };
  const tabSnap = (sel) => (c) => { const on = $d(c, sel + '.on'); return () => { if (on && on.isConnected && !on.classList.contains('on')) on.click(); }; };
  PANELS.ae.tour = [
    { tap: (c) => offTab($d(c, '#mode [data-mode=subs]')), prep: tab('#mode [data-mode=subs]'), at: (c) => $d(c, '#psets'), play: subtitleEditor, dock: 'caption', autoAim: false, ms: 14600, t: 'Субтитры', s: 'Меняй размер, расстояние между буквами, высоту и свечение субтитров. Смотри результат в превью.' },
    { tap: (c) => offTab($d(c, '#mode [data-mode=ref]')), beforeTab: (c) => window.KE_REFERENCE_TOUR.startStill(c),
      prep: (c) => window.KE_REFERENCE_TOUR.prepare(c, EN),
      at: (c) => $d(c, '.ref-tour-stage'), play: (c, el, presented) => window.KE_REFERENCE_TOUR.play(c, presented),
      undo: (c) => window.KE_REFERENCE_TOUR.clear(c), dock: true, clearPanel: true, mediaHold: 1000, directTab: true,
      t: 'Референс', s: 'Перетащи кадр в панель. Посмотри, как его графика оживает в After Effects.' },
    { tap: (c) => offTab($d(c, '#mode [data-mode=tools]')), prep: tab('#mode [data-mode=tools]'), at: (c) => $d(c, '[data-pane=tools] .tl3'), dock: 'grid', sweep: true, autoAim: false, play: previewTools, ms: 6750, t: 'Рутина в один клик', s: 'Наведи на инструмент, чтобы увидеть, что он делает. Кликни по числу, чтобы проиграть счётчик.' },
    { at: (c) => $d(c, '[data-pane=tools] .tl3'), prep: tab('#mode [data-mode=tools]'), dock: 'grid', light: true,
      t: 'Настроить инструменты', s: 'Скрой лишнее глазком. Зажми карточку и перетащи на новое место.',
      autoAim: false, ms: 15200, play: customizeTools },
    // 23.11 его слова: «а здесь можно написать „Собери мне анимацию“» (24.11: комментарий стоял посреди строки и прятал шаги «Меню» и «Свой цвет»)
    chat('After Effects', ['Привет! Собери мне анимацию.', 'Hi! Build me an animation, please.']), { ...menu, ms: 2600 }, { ...look, s: 'Выбери цвет панели и подложку карточек. Или собери свой стиль из двух цветов.' },
  ];
  PANELS.ae.snap = tabSnap('#mode [data-mode]');
  // 23.11 его слова: «в KE Snitch и Glassload по-прежнему старый принцип показа… часто показывается область якобы с кнопкой, но кнопки
  // там нет (любая программа или выбрать .exe). Бывает, область просто съезжает». Теперь как в панелях: курсор, одна область на шаг,
  // действие делом (печатает, нажимает), шаг кончается коротким хвостом после действия (settle), окно «Вид» закрывается до следующего шага
  const typeThen = (c, sel, text, speed, after) => {
    let active = true, cancel = null;
    (async () => {
      await T().wait(300);
      const field = $d(c, sel);
      if (!active || !await T().tap(field) || !active) return;
      await new Promise(done => { cancel = T().type(field, text, done, speed, 120); });
      if (active) await after(() => active);
    })();
    return () => { active = false; cancel?.(); };
  };
  PANELS.glassload.tour = [
    { at: (c) => [$d(c, '.inputbox'), $d(c, '.folderrow')], side: ['bottom'], autoAim: false, ms: 10500,
      t: 'Вставь ссылку', s: 'YouTube, Instagram, облака и сайты. Выбери видео или звук и нажми «Найти файлы»',
      play: (c) => { const mode0 = $d(c, '.mode.on')?.dataset.mode || 'video';
        return typeThen(c, '#url', 'https://youtu.be/kirilleditor', 40, async (ok) => {
          await T().wait(500);
          for (const m of ['audio', mode0 === 'audio' ? 'video' : mode0]) { if (!ok() || !await T().tap($d(c, `.mode[data-mode="${m}"]`))) return; await T().wait(450); }   // 24.11: «В рефы» людям спрятана, показ на ней стоял до конца шага
          if (!ok() || !await T().tap($d(c, '#add')) || !ok()) return;
          // 24.11 его слова: «стоит сделать предпоказ чуть поподробнее»: нашлись файлы, подсветка раскрывается на их список
          await W8(() => !ok() || !$d(c, '#selbar').hidden, 2500);
          if (!ok()) return;
          T().focus([$d(c, '.tabsrow'), $d(c, '#selbar'), $d(c, '#files')].filter(Boolean));
          T().settle(2600);
        }); } },
    { at: (c) => [$d(c, '.tabsrow'), $d(c, '#listwrap')], dock: 'caption', autoAim: false, ms: 9000,
      t: 'Скачай и забери', s: 'Качает в несколько потоков, даже огромные папки. Готовое ждёт во вкладке «Готово»',
      play: (c) => demonstrate([() => { const g = $d(c, '#global'); return g && !/Пауза|Pause/.test(g.textContent) ? g : null; }, () => null, () => $d(c, '.tab[data-tab="2"]')], 900, 1600) },
  ];
  // показ нажимал «Найти файлы»: после него строки показа, поле ссылки и вкладка как до него
  PANELS.glassload.snap = (c) => { const back = tabSnap('.tab')(c);
    return () => { back(); try { c.frame.contentWindow.KE_DEMO_RESET(); } catch (e) {} const u = $d(c, '#url'); if (u) { u.value = ''; u.dispatchEvent(new Event('input', { bubbles: true })); } }; };
  // KE Snitch (20.11): найти и запретить, вкладка запретов, вид, свой файл. После показа всё как было (KE_DEMO_RESET в demo-api.js, тема в undo)
  PANELS.snitch.tour = [
    // первая строка списка перерисовывается при поиске: tour.js refit находит её заново (at), окно подсветки не съезжает
    { at: (c) => [$d(c, '.find'), $d(c, '#list .it')], side: ['bottom'], autoAim: false, ms: 8000,
      t: 'Найди и запрети', s: 'Найди программу и включи переключатель: она больше не выходит в интернет',
      play: (c) => typeThen(c, '#q', 'Premiere', 80, async (ok) => {
        await T().wait(600);
        const row = $d(c, '#list .it'), box = row && row.querySelector('input');
        if (!ok() || !row || (box && box.checked) || !await T().tap(row.querySelector('.tg i') || row.querySelector('.tg'))) return;   // 24.11 его слова: «курсор нажимает не на переключатель, а на слово „Блокировать“»
        if (ok()) T().settle(1500);
      }) },
    { tap: (c) => offTab($d(c, '[data-f="on"]')), at: (c) => [$d(c, '#tabs'), $d(c, '#list .it')], side: ['bottom'], ms: 4500,
      t: 'Все запреты на виду', s: 'Вкладка «С запретом»: только то, что ты закрыл' },
    { tap: (c) => ($d(c, '#look').hidden ? $d(c, '#wLook') : null),
      prep: (c) => { const L = c.frame.contentWindow.KE_LOOK; c.sn0 = [L.theme(), L.icon()]; },
      undo: (c) => { const L = c.frame.contentWindow.KE_LOOK; if (c.sn0) { L.set('theme', c.sn0[0]); L.set('icon', c.sn0[1]); } const p = $d(c, '#look'); if (p) p.hidden = true; },
      at: (c) => ($d(c, '#look').hidden ? null : $d(c, '#look')), pad: 0, autoAim: false, ms: 8000, t: 'В твоём стиле', s: 'Пять тем и пять значков, как в KE Studio',
      play: (c) => { const L = c.frame.contentWindow.KE_LOOK, th = L.TH.filter((t) => t !== L.theme()).slice(0, 2), ic = L.IC.find((t) => t !== L.icon());
        return demonstrate([...th.map((t) => () => $d(c, `[data-look="theme:${t}"]`)), () => $d(c, `[data-look="icon:${ic}"]`)], 650, 1300); } },
    { at: (c) => $d(c, '#pick'), side: ['bottom', 'left'], ms: 4000, t: 'Любая программа', s: 'Нет в списке: выбери её файл сам' },
  ];
  PANELS.snitch.snap = (c) => () => { try { c.frame.contentWindow.KE_DEMO_RESET(); } catch (e) {} };
  // KE Script (06.12): живой путь на сегодняшнем окне: проекты и «Готовые сценарии»/«Мой стиль» уже в меню →
  // наговорить идею (YouTube) → Gemini пишет сценарий → листаем сценарий → «Только речь» → кружок «Попросить» («Было → Стало» → «Беру») →
  // «Что нужно от тебя» → «Мой стиль» (карта обучения и «Основа») → «Готовые сценарии» (обложки и таблица).
  // Диктовку, проекты, стиль и ответы делает заглушка demo-script.js, KE_DEMO_RESET возвращает исходный экран
  const sDoc = (c) => c.frame.contentDocument;
  const sWin = (c) => c.frame.contentWindow;
  const sSeg = (id) => (c) => { const b = $d(c, id); return b && b.getAttribute('aria-pressed') !== 'true' ? b : null; };
  const sEnsureScript = async (c, current) => {
    try { sWin(c).KE_DEMO_FINISH_AI && sWin(c).KE_DEMO_FINISH_AI(); } catch (e) {}
    if ($d(c, '#c0')) return;
    try { sWin(c).KE_DEMO_ENSURE_SCRIPT && sWin(c).KE_DEMO_ENSURE_SCRIPT(); } catch (e) {}
    if ($d(c, '[data-go="step:script"]')) {
      $d(c, '[data-go="step:script"]').click();
      await W8(() => !current() || !!$d(c, '#c0'), 2000);
      if ($d(c, '#c0')) return;
    }
    const nav = $d(c, '#nav');
    if (nav) {
      let btn = nav.querySelector('[data-open="demo-new"]');
      if (!btn) { btn = sDoc(c).createElement('button'); btn.dataset.open = 'demo-new'; btn.hidden = true; nav.appendChild(btn); }
      btn.click();
      await W8(() => !current() || !!$d(c, '#c0'), 2500);
    }
  };
  const sResetAsk = (c) => {
    try {
      const d = sDoc(c), w = sWin(c);
      const x = d.querySelector('.ask-x'); if (x) x.click();
      const inp = d.querySelector('#ask-in'); if (inp) { inp.value = ''; inp.blur(); }
      const dock = d.querySelector('.ask-dock'); if (dock) dock.classList.remove('open');
      w.localStorage.removeItem('ks-ask-used');
    } catch (e) {}
  };
  // 06.12 «Знакомство» с KE Script переделано целиком (его слова: «помечается одна область, хотя рабочая гораздо больше, и курсор
  // за неё заходит при этом рывками… оказываешься снизу всего этого текста, происходит рывок вверх, когда карточка уже готова, и опять
  // идёт вниз… нужно переделать знакомство полностью»). Правила нового показа, их держат ворота test/tour-trace.js:
  // 1) сцена = всё окно KE Script на каждом шаге (sStage): курсор не может выйти за неё, ничего не скачет за растущим текстом.
  //    Само окно при этом не обводится и не затемняется (plain: его слова «выделять само окно бессмысленно»);
  // 2) курсор calm (tour.js): время пути по расстоянию, после нажатия стоит на месте (holdPosition), не прыгает за уехавшей кнопкой;
  // 3) прокрутка только плавная и только вниз: сценарий появляется сверху (заглушка пишет один экран, demo-script.js LIVE_WORDS),
  //    «Только речь» и «Что нужно от тебя» там же сверху (их кнопки в шапке сценария), потом один проезд по главам до конца,
  //    «Попросить» уже внизу, дальше только меню слева («Мой стиль», «Готовые сценарии»). Назад вверх показ не ездит.
  const sStage = (c) => c.frame;
  const sTap = (el) => T().tap(el, { holdPosition: true });
  const sEase = (f) => (f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);
  // плавный проезд #main до to за dur мс; у #main scroll-behavior: smooth, он гасит покадровый сдвиг, на время проезда выключаем
  const sGlide = (c, to, dur, alive) => new Promise((ok) => {
    const m = sDoc(c).querySelector('#main'); if (!m) return ok();
    const from = m.scrollTop, end = Math.max(0, Math.min(to, m.scrollHeight - m.clientHeight));
    if (Math.abs(end - from) < 2) return ok();
    m.style.scrollBehavior = 'auto';
    const t0 = performance.now(), tick = (now) => {
      if (!alive()) { m.style.scrollBehavior = ''; return ok(); }
      const f = Math.min(1, (now - t0) / dur); m.scrollTop = from + (end - from) * sEase(f);
      if (f < 1) requestAnimationFrame(tick); else { m.style.scrollBehavior = ''; ok(); }
    };
    requestAnimationFrame(tick);
  });
  const sBottom = (c) => { const m = sDoc(c).querySelector('#main'); return m ? m.scrollHeight - m.clientHeight : 0; };
  const sAllMode = (c) => { const a = $d(c, '#m-all'); if (a && a.getAttribute('aria-pressed') !== 'true') a.click(); };
  const scriptDictate = (c) => { let active = true;
    (async () => {
      const d = sDoc(c), idea = sWin(c).KE_DEMO_IDEA || '';
      await T().wait(350);
      if (!active) return;
      const f0 = d.querySelector('#idea');   // черновик прошлого показа (ks-draft) не должен встать перед диктовкой
      if (f0 && f0.value) { f0.value = ''; f0.dispatchEvent(new Event('input', { bubbles: true })); }
      const fmt = d.querySelector('.cbar [data-chip]');   // в тексте чипа и его меню есть «YouTube»: выбран ли он, видно по .on
      if (fmt && !d.querySelector('.cbar [data-fmt="yt"].on')) {
        if (!active || !await sTap(fmt)) return; await T().wait(300);
        if (!active || !await sTap(d.querySelector('.cbar [data-fmt="yt"]'))) return; await T().wait(350); }
      if (!active || !await sTap(d.querySelector('#mic'))) return;
      await W8(() => !active || (d.querySelector('#idea') || {}).value === idea, 9000);
      await T().wait(400);
      if (!active || !await sTap(d.querySelector('#mic'))) return;
      await W8(() => !active || !d.querySelector('#mic.rec'), 2500);
      if (active) T().settle(1300);
    })();
    return () => { active = false; }; };
  // нейросеть пишет: один экран текста сверху, без прокрутки, потом на том же месте встают главы
  const scriptWrite = (c) => { let active = true, raf = 0;
    const m = () => sDoc(c).querySelector('#main');
    const pin = () => { const x = m(); if (x && x.scrollTop) { x.style.scrollBehavior = 'auto'; x.scrollTop = 0; } if (active && !$d(c, '#c0')) raf = requestAnimationFrame(pin); else if (x) x.style.scrollBehavior = ''; };
    raf = requestAnimationFrame(pin);
    (async () => { await W8(() => !active || !!$d(c, '#c0'), 12000); if (active) T().settle(1700); })();
    return () => { active = false; cancelAnimationFrame(raf); const x = m(); if (x) x.style.scrollBehavior = ''; }; };
  // «Только речь»: пометки ушли, посмотрели, и тот же курсор возвращает «Всё» (дальше сценарий нужен целиком)
  const scriptSpeech = (c) => { let active = true;
    (async () => {
      await T().wait(2300);
      const a = sSeg('#m-all')(c);
      if (a && (!active || !await sTap(a))) return;
      if (active) T().settle(900);
    })();
    return () => { active = false; }; };
  // главы на месте: один плавный проезд сверху до концовки, обратно не едем (внизу следующий шаг, «Попросить»)
  const scriptScroll = (c) => { let active = true;
    (async () => {
      await T().wait(900);   // сначала шапка: название, кто пишет, для кого и что унесёт
      if (!active) return;
      await sGlide(c, sBottom(c), 5200, () => active);
      if (active) T().settle(900);
    })();
    return () => { active = false; }; };
  // «Попросить»: уже внизу сценария → кружок → подсказка «Концовку жёстче» → карточка «Было → Стало» → «Беру»
  const scriptAsk = (c) => { let active = true;
    (async () => {
      const d = sDoc(c);
      await sGlide(c, sBottom(c), 600, () => active);   // пришли «Назад» или «Дальше» не снизу: доезжаем плавно
      await T().wait(450);
      const bar = d.querySelector('.ask-bar');
      if (!active || !bar || !await sTap(bar)) return;
      await T().wait(700);
      if (!active) return;
      const sugs = [...d.querySelectorAll('.ask-sug button')];
      const sug = sugs[1] || sugs[0];
      if (!sug || !await sTap(sug)) return;
      await W8(() => !active || !!d.querySelector('[data-ask-yes="1"]'), 4000);
      if (!active) return;
      await T().wait(1100);
      const yes = d.querySelector('[data-ask-yes="1"]');
      if (!active || !yes || !await sTap(yes)) return;
      if (active) T().settle(1500);
    })();
    return () => { active = false; }; };
  // «Мой стиль»: карта обучения («?») и переключаемые правила «Основы»
  const scriptStyle = (c) => { let active = true;
    (async () => {
      await W8(() => !active || !!$d(c, '.st-map'), 2000);
      if (!active) return;
      await T().wait(750);
      const q = $d(c, '[data-map-q]');
      if (q && (!active || !await sTap(q))) return;
      await T().wait(1400);
      if (!active) return;
      const baseBtn = $d(c, '[data-st-tab="base"]');
      if (baseBtn && (!active || !await sTap(baseBtn))) return;
      await W8(() => !active || !!$d(c, '[data-base][data-on="0"]'), 1500);
      await T().wait(850);
      const offBtn = $d(c, '[data-base][data-on="0"]');
      if (offBtn && active) await sTap(offBtn);
      if (active) T().settle(1300);
    })();
    return () => { active = false; }; };
  // «Готовые сценарии» (06.12, его выбор «Шторка»): список с кружками статуса, щелчок по сценарию открывает справа текст, разбор и «Скопировать»
  const scriptReady = (c) => { let active = true;
    (async () => {
      await W8(() => !active || !!$d(c, '.rdy2 [data-rsel]'), 2000);
      if (!active) return;
      await T().wait(1200);
      const row = $d(c, '.rdy2 [data-rsel]');
      if (row && (!active || !await sTap(row))) return;
      await W8(() => !active || !!$d(c, '.rpane'), 1500);
      await T().wait(1600);
      if (active) T().settle(1100);
    })();
    return () => { active = false; }; };
  // «Персонализация» (07.12, его слова: «чтобы можно было настроить внешний вид в настройках… сразу можно было посмотреть»): вкладка
  // в «Настройках», выбор вида «Готовых» и превью рядом меняется сразу
  const scriptLook = (c) => { let active = true;
    (async () => {
      await W8(() => !active || !!$d(c, '[data-set-tab="look"]'), 2000);
      const tb = $d(c, '[data-set-tab="look"]');
      if (tb && tb.getAttribute('aria-pressed') !== 'true' && (!active || !await sTap(tb))) return;
      await W8(() => !active || !!$d(c, '.pz-p [data-rsel], .pz-p .rl'), 2000);
      await T().wait(1300);
      const bd = $d(c, '[data-rlook="board"]');
      if (bd && (!active || !await sTap(bd))) return;
      await T().wait(1700);
      const ls = $d(c, '[data-rlook="steps"]');
      if (ls && active) await sTap(ls);
      if (active) T().settle(1100);
    })();
    return () => { active = false; }; };
  const sStep = (o) => Object.assign({ at: sStage, pad: 0, plain: true, dock: 'caption', autoAim: false }, o);
  PANELS.script.calm = true;
  // 06.12 его слова: «нажимаешь в процессе знакомства куда-то, и потом заново нажимаешь знакомство, то оно просто встаёт, и ничего не
  // делается… чтобы человек остановился на каком-то моменте и мог с этого момента продолжить». Причина: после его щелчка в окне показ
  // уступал и оставлял окно как есть (открытый проект, идущее «письмо»), а новый показ начинал первый шаг, не вернув экран «Новая идея»:
  // микрофона на экране нет, шаг стоит. Теперь: fresh = вернуть окно к началу перед шагами 1–2; resume = кнопка становится «Продолжить»
  // и показ идёт с шага, на котором остановились (щелчок в окне, «Стоп», Esc); дошёл до конца или открыл продукт заново: снова с начала
  PANELS.script.resume = true;
  PANELS.script.fresh = async (c) => { try { PANELS.script.snap(c)(); } catch (e) {} await W8(() => { const f = $d(c, '#idea'); return !!f && !f.value; }, 2500); await T().wait(150); };
  PANELS.script.tour = [
    sStep({ ms: 13500, play: scriptDictate,
      t: 'Наговори идею', s: 'Выбери YouTube, нажми «Нажми и говори» и расскажи своими словами' }),
    sStep({ tap: (c) => { const f = $d(c, '#idea'); if (!f) return null;   // «дальше» раньше конца диктовки: идея встаёт сразу, путь не рвётся
        if (!f.value) { f.value = sWin(c).KE_DEMO_IDEA || ''; f.dispatchEvent(new Event('input', { bubbles: true })); }
        return $d(c, '#start'); }, ms: 13000, play: scriptWrite,
      t: 'Нейросеть пишет сценарий', s: 'По твоей идее и твоим правилам. Работает с Gemini, Claude или Codex' }),
    sStep({ tap: (c) => ($d(c, '#m-speech') ? sSeg('#m-speech')(c) : $d(c, '[data-go="step:script"]')),
      prep: async (c, current) => { await sEnsureScript(c, current); const s = $d(c, '#m-speech'); if (s && s.getAttribute('aria-pressed') !== 'true') s.click(); await sGlide(c, 0, 500, current); },
      ms: 6000, play: scriptSpeech, t: 'Только речь', s: 'Пометки ушли: остался текст, который говоришь в кадр' }),
    sStep({ tap: (c) => { const b = $d(c, '[data-go="step:shoot"]'); return b && b.getAttribute('aria-current') !== 'true' ? b : null; },
      prep: async (c, current) => { await sEnsureScript(c, current); const b = $d(c, '[data-go="step:shoot"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); },
      ms: 4800, t: 'Что нужно от тебя', s: 'Твои примеры и что проверить перед съёмкой' }),
    sStep({ tap: (c) => { const b = $d(c, '[data-go="step:script"]'); return b && b.getAttribute('aria-current') !== 'true' && b.getAttribute('aria-pressed') !== 'true' ? b : sSeg('#m-all')(c); },
      prep: async (c, current) => { await sEnsureScript(c, current); const b = $d(c, '[data-go="step:script"]'); if (!$d(c, '#m-all') && b) { b.click(); await W8(() => !current() || !!$d(c, '#m-all'), 1500); } sAllMode(c); await sGlide(c, 0, 500, current); },
      ms: 9000, play: scriptScroll, t: 'Сценарий по главам', s: 'Главы с таймингом, что на экране и где вставки' }),
    sStep({ prep: async (c, current) => { await sEnsureScript(c, current); const b = $d(c, '[data-go="step:script"]'); if (!$d(c, '#m-all') && b) { b.click(); await W8(() => !current() || !!$d(c, '#m-all'), 1500); } sAllMode(c); sResetAsk(c); },
      undo: sResetAsk, ms: 12500, play: scriptAsk,
      t: 'Попроси правку', s: 'Кружок внизу есть на любом экране: нейросеть покажет «Было → Стало»' }),
    sStep({ tap: (c) => { const b = $d(c, '[data-go="taste"]'); return b && b.getAttribute('aria-current') !== 'true' ? b : null; },
      undo: (c) => { try { const w = sWin(c); w.localStorage.removeItem('ks-map-open'); w.localStorage.setItem('ks-st-tab', '"taste"'); } catch (e) {} },
      ms: 9500, play: scriptStyle, t: 'Мой стиль', s: 'Оценки, голос, факты о тебе и правила «Основы», которые можно выключить' }),
    sStep({ tap: (c) => { const b = $d(c, '[data-go="ready"]'); return b && b.getAttribute('aria-current') !== 'true' ? b : null; },
      undo: (c) => { try { const w = sWin(c); w.localStorage.removeItem('ks-rdy-look'); w.localStorage.removeItem('ks-rdy-tab'); } catch (e) {} },
      ms: 7500, play: scriptReady, t: 'Сценарии', s: 'Статус кружком. Щёлкни сценарий: справа откроется его текст' }),
    sStep({ tap: (c) => { const b = $d(c, '[data-go="settings"]'); return b && b.getAttribute('aria-current') !== 'true' ? b : null; },
      undo: (c) => { try { const w = sWin(c); w.localStorage.removeItem('ks-set-tab'); w.localStorage.removeItem('ks-rdy-look'); w.localStorage.removeItem('ks-rdy-dense'); } catch (e) {} },
      ms: 8500, play: scriptLook, t: 'Персонализация', s: 'Тема и вид «Сценариев»: превью рядом меняется сразу' }),
  ];
  PANELS.script.snap = (c) => () => { try { const d = sDoc(c), w = sWin(c), a = d.querySelector('#m-all'); if (a && a.getAttribute('aria-pressed') !== 'true') a.click();
    if (d.querySelector('#mic.rec')) d.querySelector('#mic').classList.remove('rec');
    sResetAsk(c);
    w.KE_DEMO_RESET();
    for (const k of ['ks-draft', 'ks-fmt', 'ks-act', 'ks-ask-used', 'ks-st-tab', 'ks-st-type', 'ks-rdy-tab', 'ks-rdy-look', 'ks-map-open']) w.localStorage.removeItem(k);
    const n = d.querySelector('.new'); if (n) n.click();
    setTimeout(() => { const f = d.querySelector('#idea'); if (f) { f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); } }, 60); } catch (e) {} };
  // Dictator (04.12, его слова: «то же самое сделать для диктатора… небольшой предпоказ», как у KE Script и AE). Первый шаг = сцена
  // поверх окна Dictator: заметка с курсором, зажата клавиша, внизу плашка записи как у настоящего Dictator (точка, волна, слова идут),
  // отпустил: «Распознаю…» и текст встаёт в заметку. Сцена рисуется в окне показа на его же цветах темы (--color-*), undo её убирает.
  // Дальше коротко: языки, вид со значком, история, свой словарь. Вкладки окна = .ke-nav (0 Общие, 1 История, 3 Ещё)
  const dNav = (c, i) => c.frame.contentDocument.querySelectorAll('.ke-nav')[i];
  const dGo = (i) => (c) => { const n = dNav(c, i); return n && !n.classList.contains('on') ? n : null; };
  const dCard = (c, re) => [...c.frame.contentDocument.querySelectorAll('.ke-card')].find((n) => re.test(((n.parentElement.querySelector('h2,h3') || {}).textContent) || ''));
  const dRow = (c, re) => { const l = [...c.frame.contentDocument.querySelectorAll('.ke-card .divide-y > *')].find((r) => re.test(r.textContent)); return l || null; };
  // 04.12 его слова: «где-то не видно». Карточки «Вид» и «Словарь» ниже края окна: перед шагом прокрутить их в середину
  const dShow = (find) => (c) => { const e = find(c); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); };
  const dTop = (c) => { try { c.frame.contentDocument.querySelectorAll('main, [class*=overflow-y-auto]').forEach((n) => { n.scrollTop = 0; }); } catch (e) {} };
  const dw = (ms) => T().wait(window.KE_TOUR_FAST ? 0 : ms);
  const D_SAY = EN ? 'Hi! I made the edits and swapped the music track in the second part. The vertical will be ready by morning.'
    : 'Привет! Правки внёс, трек музыки во второй части заменил. Вертикаль будет готова к утру.';
  const D_CSS = `.kd-stage{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;font-family:Manrope,"Segoe UI",sans-serif;
    --kd-rec:#e3383d;background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--color-text) 7%,var(--color-background)) 0%,var(--color-background) 70%);color:var(--color-text);animation:kd-in .35s ease}
  @keyframes kd-in{from{opacity:0}}
  /* 07.12 его слова: «переход к самому интерфейсу диктатора какой-то резкий». Сцена растворяется, окно Dictator проявляется под ней */
  .kd-stage.out{opacity:0;pointer-events:none;transition:opacity .7s cubic-bezier(.4,0,.2,1)}
  .kd-stage.out .kd-desk{transform:scale(.96);filter:blur(6px);transition:transform .7s cubic-bezier(.4,0,.2,1),filter .7s ease}
  .kd-desk{display:flex;flex-direction:column;align-items:center;gap:20px;padding:18px;zoom:1.45}
  .kd-win{width:500px;border-radius:16px;overflow:hidden;border:1px solid var(--color-line);
    background:linear-gradient(180deg,color-mix(in srgb,var(--color-text) 5%,var(--color-background)) 0%,var(--color-background) 46px);
    box-shadow:0 1px 0 color-mix(in srgb,var(--color-text) 6%,transparent) inset,0 24px 60px -28px rgba(0,0,0,.55)}
  .kd-bar{display:grid;grid-template-columns:60px 1fr 60px;align-items:center;height:40px;padding:0 14px;font-size:12px;color:var(--color-ink-2)}
  .kd-bar .dots{display:flex;gap:6px}.kd-bar .dots i{width:10px;height:10px;border-radius:50%;background:color-mix(in srgb,var(--color-text) 14%,transparent)}
  .kd-bar b{justify-self:center;font-weight:600;color:var(--color-text)}
  .kd-body{padding:6px 22px 20px;font-size:14px;line-height:1.6}
  .kd-to{display:flex;align-items:center;gap:8px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid var(--color-line);font-size:12px;color:var(--color-ink-2)}
  .kd-to span{padding:3px 10px;border-radius:99px;background:color-mix(in srgb,var(--color-text) 8%,transparent);color:var(--color-text);font-weight:600}
  .kd-p{min-height:68px}
  .kd-new i{font-style:normal;display:none}.kd-new i.on{display:inline;animation:kd-word .3s ease}
  @keyframes kd-word{from{opacity:0;filter:blur(3px)}}
  .kd-caret{display:inline-block;width:2px;height:1.15em;margin-left:1px;vertical-align:-3px;border-radius:1px;background:var(--color-text);animation:kd-blink 1s steps(1) infinite}
  @keyframes kd-blink{50%{opacity:0}}
  .kd-kb{display:flex;flex-direction:column;align-items:center;gap:10px}
  .kd-keys{display:flex;gap:6px;padding:8px;border-radius:14px;background:color-mix(in srgb,var(--color-text) 5%,transparent);border:1px solid var(--color-line)}
  .kd-key{height:38px;min-width:46px;padding:0 12px;display:grid;place-items:center;border-radius:9px;font-size:12px;font-weight:600;
    color:color-mix(in srgb,var(--color-text) 38%,transparent);background:var(--color-background);border:1px solid var(--color-line);box-shadow:0 2px 0 var(--color-line)}
  .kd-key.sp{min-width:170px}
  .kd-key.go{position:relative;color:var(--color-text);border-color:color-mix(in srgb,var(--color-text) 30%,transparent);
    transition:transform .14s cubic-bezier(.3,.7,.4,1),box-shadow .2s ease,background-color .2s ease,border-color .2s ease,color .2s ease}
  .kd-kb.down .kd-key.go{transform:translateY(2px);color:#fff;background:var(--kd-rec);border-color:var(--kd-rec);
    box-shadow:0 0 0 4px color-mix(in srgb,var(--kd-rec) 22%,transparent),0 0 26px color-mix(in srgb,var(--kd-rec) 55%,transparent);animation:kd-glow 1.4s ease-in-out .2s infinite}
  @keyframes kd-glow{50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--kd-rec) 12%,transparent),0 0 34px color-mix(in srgb,var(--kd-rec) 40%,transparent)}}
  .kd-say{font-size:12px;color:var(--color-ink-2);height:16px;display:flex;align-items:center;gap:6px}
  .kd-say i{width:6px;height:6px;border-radius:50%;background:var(--kd-rec);display:none}.kd-kb.down .kd-say i{display:block}
  /* 07.12 копия настоящей компактной плашки Dictator (apps/Dictator/src/overlay/RecordingOverlay.css): точка | волна | крестик */
  .kd-pill{width:172px;border-radius:24px;background:color-mix(in srgb,var(--color-background) 98%,transparent);border:1px solid var(--color-line);
    overflow:hidden;opacity:0;transform:scale(.92);transform-origin:bottom center;transition:opacity .2s ease-out,transform .46s cubic-bezier(.22,1,.36,1),width .46s cubic-bezier(.22,1,.36,1),border-radius .46s cubic-bezier(.22,1,.36,1)}
  .kd-pill.on{opacity:1;transform:none}
  .kd-row{height:40px;padding:0 10px;display:grid;grid-template-columns:minmax(22px,1fr) auto minmax(22px,1fr);align-items:center}
  .kd-l{display:flex;align-items:center;padding-left:5px}
  .kd-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--color-text);animation:kd-pulse 1.9s infinite}
  @keyframes kd-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--color-text) 20%,transparent)}70%{box-shadow:0 0 0 7px transparent}}
  .kd-wave{display:flex;align-items:center;gap:3px;height:18px;padding-right:8px}
  .kd-wave i{width:4px;min-height:3px;height:3px;border-radius:2px;background:var(--color-text);transition:height 80ms linear}
  .kd-x{justify-self:end;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:var(--color-ink-2);background:color-mix(in srgb,var(--color-text) 8%,transparent)}
  .kd-x svg{width:9px;height:9px;display:block}
  /* 09.12 перевод: на плашке EN, как в настоящей (.sen в RecordingOverlay.css, плашка шире на 30); правый Alt жмётся, текст выделен, потом английский */
  .kd-pill{width:202px}
  .kd-r{justify-self:end;display:flex;align-items:center;gap:6px}
  .kd-en{height:22px;min-width:28px;padding:0 6px;border-radius:11px;display:grid;place-items:center;font-size:10.5px;font-weight:600;letter-spacing:.04em;
    color:var(--color-ink-2);background:color-mix(in srgb,var(--color-text) 8%,transparent)}
  .kd-key.alt{position:relative;transition:transform .14s cubic-bezier(.3,.7,.4,1),background-color .2s ease,border-color .2s ease,color .2s ease}
  .kd-kb.tr .kd-key.alt{transform:translateY(2px);color:#fff;background:var(--kd-rec);border-color:var(--kd-rec);
    box-shadow:0 0 0 4px color-mix(in srgb,var(--kd-rec) 22%,transparent),0 0 26px color-mix(in srgb,var(--kd-rec) 55%,transparent)}
  .kd-new.still i.on{animation:none}
  .kd-new i{transition:background-color .09s ease-out,opacity .32s ease,filter .32s ease}
  .kd-new i.s{background:color-mix(in srgb,#3b82f6 38%,transparent)}
  .kd-new.sel+.kd-caret{visibility:hidden}
  .kd-new.gone i{opacity:0;filter:blur(4px)}
`;
  const D_SAY_IDLE = EN ? 'Hold right Ctrl' : 'Зажми правый Ctrl', D_SAY_REC = EN ? 'Speak, I am listening' : 'Говори, слушаю';
  function dStage(c) {
    const d = c.frame.contentDocument; dStageOff(c);
    const st = d.createElement('style'); st.className = 'kd-css'; st.textContent = D_CSS; d.head.append(st);
    const s = d.createElement('div'); s.className = 'kd-stage';
    s.innerHTML = `<div class="kd-desk"><div class="kd-win"><div class="kd-bar"><span class="dots"><i></i><i></i><i></i></span><b>${EN ? 'New message' : 'Новое письмо'}</b><span></span></div>
      <div class="kd-body"><div class="kd-to">${EN ? 'From' : 'От'} <span>Kirilleditor</span></div>
      <div class="kd-p"><span class="kd-new"></span><span class="kd-caret"></span></div></div></div>
      <div class="kd-kb"><div class="kd-keys"><span class="kd-key">Alt</span><span class="kd-key sp"></span><span class="kd-key alt">Alt</span><span class="kd-key go">Ctrl</span></div>
      <div class="kd-say"><i></i><span>${D_SAY_IDLE}</span></div></div>
      <div class="kd-pill"><div class="kd-row"><span class="kd-l"><span class="kd-dot"></span></span>
      <span class="kd-wave">${'<i></i>'.repeat(9)}</span>
      <span class="kd-r"><span class="kd-en">EN</span><span class="kd-x"><svg viewBox="0 0 16 16"><path d="M4 4 L12 12 M12 4 L4 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span></span></div></div></div>`;
    d.body.append(s);
  }
  function dStageOff(c) { try { c.frame.contentDocument.querySelectorAll('.kd-stage, .kd-css').forEach((n) => n.remove()); } catch (e) {} }
  // уход с шага: сцена растворяется 0,7 с, потом убирается (если за это время шаг открыли снова, dStage уже убрал её сам)
  let dFadeT = 0;
  function dStageFade(c) { try { const ns = [...c.frame.contentDocument.querySelectorAll('.kd-stage, .kd-css')], s = ns.find((n) => n.classList.contains('kd-stage'));
    if (!s || window.KE_TOUR_FAST) return dStageOff(c); s.classList.add('out'); clearTimeout(dFadeT); dFadeT = setTimeout(() => ns.forEach((n) => n.remove()), 750); } catch (e) {} }
  // шаг перевода идёт в том же письме: сцена, начавшая растворяться, возвращается, а не пересоздаётся (иначе рывок)
  let dSoonT = 0;
  const dStageFadeSoon = (c) => { clearTimeout(dSoonT); dSoonT = setTimeout(() => dStageFade(c), window.KE_TOUR_FAST ? 0 : 450); };
  function dStageKeep(c) { clearTimeout(dSoonT); const s = $d(c, '.kd-stage'); if (!s) return dStage(c); clearTimeout(dFadeT); s.classList.remove('out'); }
  // 09.12 его слова: «эта фишка… которой нет у многих… в знакомстве на этом нужно сделать акцент». Как в жизни (actions.rs TranslateAction):
  // письмо по-русски уже написано, правый Alt, последняя диктовка выделяется, через миг на её месте английский
  const D_SRC = EN ? '¡Hola! Hice los cambios y cambié la música en la segunda parte. El vertical estará listo por la mañana.'
    : 'Привет! Правки внёс, трек музыки во второй части заменил. Вертикаль будет готова к утру.';
  const D_EN = 'Hi! I made the edits and swapped the music track in the second part. The vertical will be ready by morning.';
  const dWords = (t) => t.split(' ').map((w) => '<i class="on">' + w + ' </i>').join('');
  function dTrPrep(c) {
    dStageKeep(c);
    const q = (s) => $d(c, '.kd-stage ' + s), put = q('.kd-new');
    if (!put) return;
    put.classList.remove('sel', 'gone'); put.classList.add('still');
    if (put.textContent.trim() !== D_SRC) put.innerHTML = dWords(D_SRC);   // после диктовки письмо уже это: не трогаем (иначе слова мигают заново)
    q('.kd-kb').classList.remove('down', 'tr'); q('.kd-pill').classList.remove('on'); q('.kd-say span').textContent = EN ? 'Select the text' : 'Выдели текст';
  }
  // 09.12 его слова: «анимации сделать, выделение, что ты выделяешь как бы текст, и потом нажимаешь Alt… а то сейчас какой-то рывок».
  // Курсор-палочка протягивает выделение по словам (строка за строкой), едет к правому Alt, жмёт; русский растворяется, английский встаёт по словам
  // уход со сцены перевода: рамка гаснет вместе с письмом (его слова «задний фон уже поменялся, а выделение осталось прошлое»)
  const dTrLeave = (c) => { const h = c.box && c.box.querySelector('.kt-hole'); if (h && !window.KE_TOUR_FAST) h.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); dStageFade(c); };
  const translatePlay = (c) => { let active = true;
    (async () => {
      const q = (s) => $d(c, '.kd-stage ' + s); if (!q('.kd-key.alt')) return;
      const kb = q('.kd-kb'), say = q('.kd-say span'), put = q('.kd-new'), ws = [...put.children];
      await dw(700); if (!active) return;
      T().guide(ws[0], 0, 0.1, 500, 'text'); await dw(560); if (!active) return;
      put.classList.add('sel');
      // 09.12 его слова: «как у Apple… выделил, бац-бац, и потом Alt»: протяжка за ~0,4 с, подсветка набегает за курсором
      const lines = []; ws.forEach((w, i) => { if (!i || w.offsetTop > ws[i - 1].offsetTop + 4) lines.push([]); lines[lines.length - 1].push(w); });
      const per = 380 / ws.length;
      for (const line of lines) {
        T().guide(line[line.length - 1], 1, 0.1, per * line.length, 'text');
        for (const w of line) { if (!active) return; w.classList.add('s'); await dw(per); }
      }
      await dw(350); if (!active) return;
      say.textContent = EN ? 'Press right Alt' : 'Нажми правый Alt';
      T().guide(q('.kd-key.alt'), 0.5, 0.65, 550, 'arrow'); await dw(620); if (!active) return;
      kb.classList.add('tr'); await dw(380); kb.classList.remove('tr');
      say.textContent = EN ? 'Translating' : 'Перевожу';
      await dw(900); if (!active) return;
      put.classList.add('gone'); await dw(340); if (!active) return;
      put.classList.remove('sel', 'gone', 'still'); put.innerHTML = D_EN.split(' ').map((w) => '<i>' + w + ' </i>').join('');
      for (const w of [...put.children]) { if (!active) return; w.classList.add('on'); await dw(55); }
      say.textContent = EN ? 'Already in English' : 'Уже по-английски';
      if (active) T().settle(2000);
    })();
    return () => { active = false; }; };
  // 07.12 его слова: «одновременно с голосом появлялись бы слова, то есть в реальном времени». Держит Ctrl: внизу плашка с волной,
  // слова встают в письмо в такт волне (на точке и запятой волна стихает), отпустил: плашка уходит, текст уже на месте
  const dictatePlay = (c) => { let active = true, tick = 0;
    (async () => {
      const q = (s) => $d(c, '.kd-stage ' + s); if (!q('.kd-pill')) return;
      const kb = q('.kd-kb'), say = q('.kd-say span'), pill = q('.kd-pill'), bars = [...pill.querySelectorAll('.kd-wave i')], put = q('.kd-new');
      await dw(600); if (!active) return;
      T().guide(q('.kd-key.go'), 0.5, 0.65, 450); await dw(550); if (!active) return;
      kb.classList.add('down'); say.textContent = D_SAY_REC; pill.classList.add('on');
      const words = D_SAY.split(' ');
      put.innerHTML = words.map((w) => '<i>' + w + ' </i>').join('');
      let lvl = 0, quiet = true;   // волна как от голоса: громкость прыгает по слогам, в паузах стихает
      tick = setInterval(() => { lvl = quiet ? lvl * 0.45 : 0.35 + Math.random() * 0.65;
        bars.forEach((b, i) => { const v = lvl * (1 - Math.abs(i - 4) / 6) * (0.6 + Math.random() * 0.4); b.style.height = Math.max(3, Math.min(18, 3 + Math.pow(v, 0.7) * 15)) + 'px'; }); }, 90);
      await dw(450); if (!active) return;
      for (const w of [...put.children]) { if (!active) return;
        quiet = false; await dw(110 + Math.random() * 60); if (!active) return;   // сначала звук, слово встаёт чуть позже, как у распознавания
        w.classList.add('on'); await dw(90 + Math.random() * 50);
        if (/[,.!?]\s*$/.test(w.textContent)) { quiet = true; await dw(320); } }
      quiet = true; await dw(500); if (!active) return;
      kb.classList.remove('down'); say.textContent = EN ? 'Let go' : 'Отпустил'; clearInterval(tick); pill.classList.remove('on');
      await dw(900); if (!active) return;
      say.textContent = D_SAY_IDLE;
      if (active) T().settle(1600);
    })();
    return () => { active = false; clearInterval(tick); }; };
  PANELS.dictator.tour = [
    { prep: dStage, undo: dStageFadeSoon, at: (c) => $d(c, '.kd-desk'), dock: 'caption', autoAim: false, ms: 16000, play: dictatePlay,
      t: 'Держи правый Ctrl и говори', s: 'Говоришь, и слова сразу встают туда, где курсор. В любой программе' },
    { prep: dTrPrep, undo: dTrLeave, at: (c) => $d(c, '.kd-desk'), dock: 'caption', autoAim: false, ms: 13000, play: translatePlay,
      t: 'Выдели текст и нажми правый Alt', s: 'Он станет грамотным английским. Без выделения переведётся последняя диктовка, а EN на плашке сразу пишет по-английски' },
    // письмо растворяется целиком, и только потом рамка едет к «Языкам» (07.12: вместе давало рывок)
    { tap: dGo(0), prep: async (c) => { dShow((c) => dCard(c, /Язык|Language/i))(c);
if ($d(c, '.kd-stage.out')) await dw(500); }, holeIn: true, at: (c) => dCard(c, /Язык|Language/i), side: ['bottom'], ms: 4000,
      t: 'Твои языки', s: 'Отметь, на каких говоришь' },
    { tap: dGo(0), prep: dShow((c) => dCard(c, /^(Вид|Look)/i)), at: (c) => dCard(c, /^(Вид|Look)/i), side: ['top', 'bottom'], autoAim: false, ms: 7000,
      undo: (c) => { const d = c.frame.contentDocument, b = d.querySelector('.ke-look:not(.ke-icon)'), i = d.querySelector('.ke-icon'); if (b && !b.classList.contains('on')) b.click(); if (i && !i.classList.contains('on')) i.click(); },
      t: 'В твоём стиле', s: 'Тема окна и цвет значка, как в KE Studio',
      play: (c) => demonstrate([() => c.frame.contentDocument.querySelectorAll('.ke-look:not(.ke-icon)')[1], () => c.frame.contentDocument.querySelectorAll('.ke-icon')[2]], 700, 1400) },
    { tap: dGo(1), at: (c) => { const d = c.frame.contentDocument, e = [...d.querySelectorAll('p, div')].find((x) => x.children.length === 0 && /Правки внёс|I made the edits/.test(x.textContent)); return e && (e.closest('.rounded-xl, .ke-card') || e.parentElement.parentElement); },
      side: ['bottom'], ms: 4500, t: 'Всё надиктованное под рукой', s: 'Письмо уже здесь: скопируй или переслушай' },
    { tap: dGo(3), prep: dShow((c) => dRow(c, /^(Словарь|Custom Words|Dictionary)/)), at: (c) => dRow(c, /^(Словарь|Custom Words|Dictionary)/), side: ['bottom', 'top'], ms: 4500,
      t: 'Свои слова', s: 'Названия и имена пишутся правильно' },
  ];
  PANELS.dictator.snap = (c) => () => { dStageOff(c); dTop(c); try { const d = c.frame.contentDocument, b = d.querySelector('.ke-look:not(.ke-icon)'), i = d.querySelector('.ke-icon'); if (b && !b.classList.contains('on')) b.click(); if (i && !i.classList.contains('on')) i.click(); const n = d.querySelectorAll('.ke-nav')[0]; if (n) n.click(); } catch (e) {} };
  // 08.12 Blip: его слова «сделать знакомство для Blip, как по нашему примеру». По правилам 07.12: файл едет курсором и падает на телефон,
  // проценты и скорость растут вживую; окно Blip ведёт себя само (ui/blip/blip.js, KE_BLIP), снимок после показа возвращает первый вид
  const bW = (c) => c.frame.contentWindow.KE_BLIP, B_FILE = 'Reels_final.mp4', B_SIZE = 2.4e9;   // за показ полоска доходит примерно до 80 %: видно, что идёт
  const bDrag = (c) => { let active = true, raf = 0;
    (async () => {
      const B = bW(c), d = c.frame.contentDocument, pane = d.querySelector('.bl-pane'), ring = d.querySelector('.bl-ring');
      if (!B || !ring) return;
      const g = B.ghost(B_FILE), pr = pane.getBoundingClientRect(), rr = ring.getBoundingClientRect();
      const x0 = pr.left + 90, y0 = pr.bottom - 140, x1 = rr.left + rr.width / 2, y1 = rr.top + rr.height / 2;
      const put = (x, y) => { g.style.left = (x - 46) + 'px'; g.style.top = (y - 36) + 'px'; };
      put(x0, y0); g.classList.add('on'); await dw(450); if (!active) return;
      T().guide(g, 0.5, 0.4, 900); await dw(1000); if (!active) return;   // курсор из списка к файлу ровно, без рывка (tour-trace)
      const t0 = performance.now(), dur = window.KE_TOUR_FAST ? 1 : 1400;
      await new Promise((res) => { const step = (now) => { if (!active) return res();
        const t = Math.min(1, (now - t0) / dur), u = t * t * (3 - 2 * t);
        put(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 28 * Math.sin(Math.PI * u)); T().point(g, 0.5, 0.4, 0, true); pane.classList.toggle('over', u > 0.5);
        if (t < 1) raf = requestAnimationFrame(step); else res(); }; raf = requestAnimationFrame(step); });
      if (!active) return;
      T().point(g, 0.5, 0.4, 0, false); g.remove(); B.send(B_FILE, B_SIZE);
      T().settle(2600);
    })();
    return () => { active = false; cancelAnimationFrame(raf); try { const d = c.frame.contentDocument, g = d.querySelector('.bl-ghost'), p = d.querySelector('.bl-pane'); if (g) g.remove(); if (p) p.classList.remove('over'); } catch (e) {} }; };
  PANELS.blip.tour = [
    { prep: (c) => { try { bW(c).reset(); } catch (e) {} }, at: (c) => $d(c, '.bl-list'), side: ['right'], ms: 5500,
      t: 'Все твои устройства', s: 'Поставь Blip на телефон и компьютер под одним входом: они сами появятся здесь' },
    // окно Blip узкое для карточки сбоку: карточка в строке подписи под окном (как у Dictator), файл виден весь путь
    // вернулись стрелкой с отправки: снова айфон и круг «Drop files to send», иначе тянуть некуда
    { prep: (c) => { if (!$d(c, '.bl-ring')) bW(c).select('iphone'); }, at: (c) => $d(c, '.bl-pane'), dock: 'caption', autoAim: false, ms: 9000, play: bDrag,
      t: 'Перетащи файл на телефон', s: 'Видео уходит как есть: без сжатия и любого размера' },
    // шаг открыли стрелкой раньше, чем файл упал: отправка начинается сразу, цель есть всегда
    { prep: (c) => { if (!$d(c, '.bl-prog')) bW(c).send(B_FILE, B_SIZE); }, at: (c) => $d(c, '.bl-prog'), side: ['top'], ms: 6500,
      t: 'Видно, сколько осталось', s: 'Проценты и скорость сразу. Оборвалась связь: Blip докачает сам' },
    { at: (c) => $d(c, '.bl-row[data-id="iphone"]'), side: ['right', 'bottom'], ms: 5000,
      t: 'С телефона так же', s: 'Открой Blip на айфоне, нажми на компьютер и выбери видео' },
  ];
  PANELS.blip.snap = (c) => () => { try { bW(c).reset(); } catch (e) {} };
  // 08.12 Takt: коротко, по его словам «вкратце». Сцена = всё окно Takt (как KE Script, правило 06.12), курсор спокойный, жмёт настоящие кнопки.
  // Путь как у человека: новый проект → видео в проект → «Смонтируй» в чате → магия на таймлайне (волна, слова, паузы уходят) → правка словами.
  // Звук в показе выключен (заглушка глушит всё, что играет). Экспорт не жмём: только показываем кнопку
  const kDoc = (c) => c.frame.contentDocument, kWin = (c) => c.frame.contentWindow, kTap = (el) => T().tap(el, { holdPosition: true });
  const kStep = (o) => Object.assign({ at: (c) => c.frame, pad: 0, plain: true, dock: 'caption', autoAim: false }, o);
  // окно Takt держит свои функции внутри блока: показ жмёт настоящие кнопки (домик, «Играть», «Отправить»), снаружи есть только window.Studio
  const kHome = async (c) => { const w = kWin(c), d = kDoc(c); try { w.KE_DEMO_RESET(); } catch (e) {} const ns = d.getElementById('nsheet'); if (ns) ns.hidden = true;
    if (!d.getElementById('s-home').hidden) return; await kW8(() => !d.body.classList.contains('working'), 1500); const h = d.getElementById('homeb'); if (h) h.click(); await kW8(() => !d.getElementById('s-home').hidden, 1500); };
  const kBlank = async (c, current) => {   // шаг открыли стрелкой: пустой проект уже должен быть
    const d = kDoc(c); if (d.body.classList.contains('blank') || d.body.classList.contains('studio')) return;
    await kHome(c); d.getElementById('openv').click(); await kW8(() => !current() || !d.getElementById('nsheet').hidden, 1500); d.getElementById('ns-go').click();
    await kW8(() => !current() || d.body.classList.contains('blank'), 2500);
  };
  const kWithVideo = async (c, current) => { await kBlank(c, current); const w = kWin(c); if (!w.KE_TAKT.videoIn()) await w.Studio.importFiles(await w.api.pickMedia()); };
  // ожидание по настоящим часам: монтаж в окне Takt идёт ~8 с и в быстром прогоне ворот (KE_TOUR_FAST сжимает T().wait и W8)
  const kW8 = async (ok, ms) => { const end = Date.now() + ms; while (Date.now() < end && !ok()) await new Promise((r) => setTimeout(r, 100)); };
  const kDone = (c) => { const b = kDoc(c).body.classList; return b.contains('studio') && !b.contains('blank') && !b.contains('working'); };   // P в окне Takt не виден снаружи (let)
  const kMade = async (c, current) => {   // ролик уже смонтирован (шаги 4–6, открыли стрелкой)
    const d = kDoc(c); if (kDone(c)) return;
    if (!d.body.classList.contains('working')) { await kWithVideo(c, current); const ch = d.querySelector('#chips button'); if (ch) ch.click(); }   // монтаж уже идёт: только ждём
    await kW8(() => !current() || kDone(c), 20000);
  };
  const kNew = (c) => { let active = true;
    (async () => { const d = kDoc(c);
      await T().wait(700); const go = d.getElementById('openv'); if (!active || !go || !await kTap(go)) return;
      await W8(() => !active || !d.getElementById('nsheet').hidden, 1500); await T().wait(1300);
      const fm = d.querySelector('#fmt0 [data-fmt="9:16"]'); if (active && fm && !fm.classList.contains('on') && fm.getAttribute('aria-pressed') !== 'true') { if (!await kTap(fm)) return; await T().wait(500); }
      const ok = d.getElementById('ns-go'); if (!active || !ok || !await kTap(ok)) return;
      if (active) T().settle(1200);
    })();
    return () => { active = false; }; };
  const kAdd = (c) => { let active = true;
    (async () => { const d = kDoc(c); await T().wait(600);
      const f = d.getElementById('addf'); if (!active || !f || !await kTap(f)) return;
      if (active) T().settle(1500);
    })();
    return () => { active = false; }; };
  const kMake = (c) => { let active = true;
    (async () => { const d = kDoc(c); await T().wait(800);
      if (!d.body.classList.contains('working')) { const ch = d.querySelector('#chips button'); if (!active || !ch || !await kTap(ch)) return; }
      await kW8(() => !active || kDone(c), 16000);
      if (active) T().settle(1800);
    })();
    return () => { active = false; }; };
  const kPlay = (c) => { let active = true;
    const sv = () => kDoc(c).getElementById('sv'), btn = () => kDoc(c).getElementById('b-play');
    (async () => { await T().wait(500); if (active && sv() && sv().paused && btn()) btn().click(); })();
    return () => { active = false; if (sv() && !sv().paused && btn()) btn().click(); }; };
  const kAsk = (c) => { let active = true;
    (async () => { const d = kDoc(c), t = d.getElementById('askt'), want = 'Пусть слово загорается, когда я его говорю';
      await T().wait(600); if (!active || !t || !await kTap(t)) return;
      for (let i = 1; i <= want.length && active; i++) { t.value = want.slice(0, i); t.dispatchEvent(new Event('input', { bubbles: true })); await T().wait(38); }
      await T().wait(500); const b = d.getElementById('askb'); if (!active || !b || !await kTap(b)) return;
      await W8(() => !active || !d.querySelector('#chat .wait'), 5000);
      if (active) T().settle(1500);
    })();
    return () => { active = false; }; };
  PANELS.takt.calm = true;
  PANELS.takt.resume = true;
  PANELS.takt.fresh = async (c) => { await kHome(c); await W8(() => !!$d(c, '#openv') && !kDoc(c).getElementById('s-home').hidden, 2500); await T().wait(150); };
  PANELS.takt.tour = [
    kStep({ prep: async (c) => { if (kDoc(c).getElementById('s-home').hidden) await kHome(c); }, ms: 6500, play: kNew,
      t: 'Новый проект', s: 'Название и формат: вертикальный 9:16 или горизонтальный 16:9' }),
    kStep({ prep: kBlank, ms: 4800, play: kAdd,
      t: 'Добавь видео', s: 'Ролик, где говоришь в камеру. Можно просто перетащить в окно' }),
    // быстрый прогон ворот: монтаж стартует сразу (шаг идёт 0,9 с, а свои анимации Takt ~1 с), в обычном темпе чип жмёт курсор
    kStep({ prep: async (c, current) => { await kWithVideo(c, current); if (window.KE_TOUR_FAST) { const ch = kDoc(c).querySelector('#chips button'); if (ch) ch.click(); } }, ms: 15000, play: kMake,
      t: 'Нейросеть монтирует', s: 'Слушает речь, выбирает лучшие дубли, убирает паузы, ставит субтитры и музыку. Прямо на таймлайне' }),
    kStep({ prep: kMade, ms: 6500, play: kPlay,
      t: 'Таймлайн как в Premiere', s: 'Текст, видео, голос и музыка. Режь, двигай, правь субтитры' }),
    kStep({ prep: kMade, ms: 9500, play: kAsk,
      t: 'Попроси правку словами', s: 'Субтитры, планы, музыка, графика. Отменить одной кнопкой' }),
    kStep({ prep: kMade, at: (c) => $d(c, '#export'), plain: false, pad: 6, dock: undefined, side: ['bottom', 'left'], ms: 5000,
      t: 'Сохрани ролик', s: 'Takt соберёт MP4 с субтитрами, графикой и музыкой' }),
  ];
  PANELS.takt.snap = (c) => () => { kHome(c); };   // после показа (конец, Esc, «Стоп») окно Takt снова на предокне, как до показа
  // 08.12 его слова: «людям пока не выкладываем, оно очень сырое и мне вообще не нравится… потом будем его дорабатывать».
  // Показ выключен: карточка Takt без превью и «Знакомства». Включить = true, когда он одобрит переделанный показ
  const TAKT_TOUR = false;
  if (!TAKT_TOUR) delete PANELS.takt;
  // эффекты: кадр, ручки (шкала сама плавно ходит), сравнение с оригиналом
  // 19.11 его слова: «показать ещё больше значений, а то ты крутишь только одно, amount… Tint я не понимаю, что означает… Exposure тоже
  // показать, на что он влияет… KE Shadow больше ползунков, больше вариаций». Шаг на каждую ручку: своя строка подсвечена, ручка сама
  // ходит по своему диапазону (FXDEMO params: say = что делает, sweep = где разница видна лучше всего), потом «до и после»
  const sweep = (q) => (c, el) => {
    const inp = el.querySelector('input'), v0 = +inp.value, [a, b] = q.sweep || [+inp.min, +inp.max], t0 = performance.now(); let raf = 0;
    const set = (v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
    const ease = (f) => (f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);
    const tick = (now) => { const t = now - t0;
      set(t < 450 ? v0 + (a - v0) * ease(t / 450) : a + (b - a) * (1 - Math.cos(((t - 450) / 4400) * Math.PI * 2)) / 2);   // к началу, туда и обратно
      raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); set(v0); }; };
  const fxTour = (id, d) => [
    { t: d.title, s: 'Ставится из KE Studio одной кнопкой' },
    ...d.params.map((q) => ({ at: (c) => c.box.querySelector(`[data-k="${q.k}"]`).closest('.fx-p'), t: q.name, s: q.say || 'Тяни и смотри на кадр', play: sweep(q) })),
    { at: (c) => c.box.querySelector('.fx-on'), t: 'До и после', s: 'Выключи эффект и сравни с исходником', play: (c, el) => {
      const inp = el.querySelector('input'); let n = 0; const iv = setInterval(() => { inp.checked = n++ % 2 === 1; inp.dispatchEvent(new Event('input', { bubbles: true })); }, 1100);
      return () => { clearInterval(iv); inp.checked = true; inp.dispatchEvent(new Event('input', { bubbles: true })); }; } },
  ];
  let box = null, cur = null, raf = 0;
  const X = '<button class="x" title="Закрыть" aria-label="Закрыть подробности"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3 3 9"/></svg></button>';
  const head = (h, extra) => `<header><div class="who">${h}</div><div class="tools">${extra || ''}${X}</div></header>`;
  const cap = (b, s) => `<div class="cap"><b>${esc(b)}</b><span>${esc(s)}</span></div>`;

  // ---------- панели ----------
  // 18.11 его слова: «когда ты нажимаешь „Знакомство“, там происходит микро такой рывок, затемнение панели… должно быть сразу всё видно
  // красиво». Рывок давала перезагрузка панели перед показом (рамка гасла в черноту и проявлялась). Теперь панель приходит к виду первого
  // открытия при каждом открытии продукта (рамка в этот миг ещё прозрачна), а «Знакомство» начинается сразу, без перезагрузки.
  // Хранилище file:// общее с KE Studio: стираем ключи панели, кроме закрытого приветствия
  const clean = (id) => {
    if (id === 'script') {
      try { for (const k of ['ks-draft', 'ks-ask-used', 'ks-side-off', 'ks-st-tab', 'ks-st-type', 'ks-rdy-tab', 'ks-rdy-look', 'ks-map-open', 'ks-fmt', 'ks-act']) localStorage.removeItem(k); } catch (e) {}
      return;
    }
    const re = id === 'ae' ? /^cc\./ : id === 'pr' ? /^chk\./ : null; if (!re) return;
    try { for (const k of Object.keys(localStorage)) if ((re.test(k) && !/\.x\.welcome$/.test(k)) || k === 'clodex.lang') localStorage.removeItem(k);
      if (EN) localStorage.setItem('clodex.lang', 'en'); } catch (e) {} };   // язык панели в показе = язык KE Studio (русский у панели по умолчанию)
  // 08.12 его скрин «Новая идеяГотовые сценарии2Мой стильНеда»: имя под рамкой брал textContent целого блока (меню, список),
  // слова слипались и резались на 40 буквах. Имя берём только у одиночной кнопки: слова через пробел, целиком, иначе подписи хватает
  function capName(t) {
    if (!t || t.querySelector('button, a, input, select, textarea, [role=button], [title], [data-tip], [aria-label]')) return '';
    const w = t.ownerDocument.createTreeWalker(t, NodeFilter.SHOW_TEXT), parts = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.nodeValue.trim(); if (s && !n.parentElement.closest('style, script, title, [hidden]')) parts.push(s); }
    const s = parts.join(' ').replace(/\s+/g, ' ');
    return s.length > 40 ? '' : s;
  }
  window.KE_CAP_NAME = capName;   // test/cap-skleyka.js проверяет этим же кодом
  // подпись под рамкой и Esc
  function wire(fr, d) {
    fr.addEventListener('load', () => {
      let doc; try { doc = fr.contentDocument; } catch (e) { return; }
      if (!doc) return;
      if (d === PANELS.ae) window.KE_REFERENCE_TOUR.load(doc);
      if (d !== PANELS.ae) {   // у AE своё правило в reference-tour/panel.css
        const css = doc.createElement('style');
        css.textContent = 'html.kt-driving, html.kt-driving * { cursor: none !important; }';
        doc.head.append(css);
      }
      // 17.11 его слова: «меняешь профиль стиля… какой-то обрыв, рваность». Профиль в панели применяется перезагрузкой страницы:
      // рамка гаснет перед ней и проявляется, когда новый вид уже отрисован
      fr.style.opacity = 1;
      try { fr.contentWindow.addEventListener('pagehide', () => { fr.style.transition = 'none'; fr.style.opacity = 0; requestAnimationFrame(() => { fr.style.transition = ''; }); }); } catch (e) {}
      doc.addEventListener('mouseover', (e) => {
        if (!e.isTrusted) return;   // 23.11: наведение из «Знакомства» (Инструменты) оставляло подпись «Раздвинуть…» до конца показа
        const t = e.target.closest && e.target.closest('[title], [data-tip], [aria-label]'); const c = box && box.querySelector('.cap'); if (!c) return;
        const text = t && (t.getAttribute('data-tip') || t.getAttribute('title') || t.getAttribute('aria-label'));
        const name = capName(t);
        c.innerHTML = text ? `<b>${esc(name && name.length > 1 && name !== text ? name : text)}</b><span>${esc(name && name.length > 1 && name !== text ? text : d.hint)}</span>` : `<b>${esc(d.title)}</b><span>${esc(d.hint)}</span>`;
      });
      doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !doc.querySelector('.open, [open]')) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    });
  }
  // 05.12 его слова: «в KE Studio сразу можно было посмотреть этот ролик… и на бесплатной версии»: у KE Script кнопка «Видеоурок»,
  // ролик (ui/video/ke-script-ru|en.mp4, из Remotion KeScript3) открывается поверх окна, Pro не нужен; закрыть: ×, клик мимо, Esc
  const VIDEO = { script: { title: 'Видеоурок: как пользоваться KE Script, 3,5 минуты' } };
  const vidBtn = (id) => VIDEO[id] ? `<button class="tour" data-live="video" title="${esc(VIDEO[id].title)}"><svg viewBox="0 0 12 12"><path class="p" d="M3.5 2.2v7.6l6-3.8z"/></svg><span>Видеоурок</span></button>` : '';
  function openVideo(id) {
    const v = VIDEO[id]; if (!v || document.getElementById('vlesson')) return;
    if (T() && T().on()) T().stop();
    const o = document.createElement('div'); o.id = 'vlesson'; o.className = 'vl';
    // 07.12: ролик не в программе, а в облаке (engine.js lesson): первый раз качается с процентами, дальше открывается сразу.
    // Сайт без window.api берёт файл прямо из облака
    const API = window.api && window.api.lesson, CLOUD_V = 'https://github.com/kirilleditor/ke-studio/releases/download/cloud/lesson-ke-script-' + (EN ? 'en' : 'ru') + '.mp4';
    o.innerHTML = `<div class="vl-box"><video controls playsinline></video><div class="vl-load"><b>Загружаю урок</b><span class="vl-pc">0%</span></div><button class="vl-x" aria-label="Закрыть" title="Закрыть (Esc)">×</button></div>`;
    const close = () => { const vd = o.querySelector('video'); try { vd.pause(); vd.removeAttribute('src'); vd.load(); } catch (e) {} o.remove(); window.removeEventListener('keydown', esc1, true); };
    const esc1 = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };   // Esc закрывает ролик, а не подробности под ним
    o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('.vl-x')) close(); });
    window.addEventListener('keydown', esc1, true);
    if (window.KE_I18N && window.KE_I18N.dom) window.KE_I18N.dom(o);
    o.querySelector('video').volume = 0.07;   // 07.12 его слова: «громкость по дефолту сделать 5-10 процентов» (06.12 было 20%, 05.12 50%)
    document.body.appendChild(o);
    const vd = o.querySelector('video'), ld = o.querySelector('.vl-load'), pc = o.querySelector('.vl-pc');
    const play = (url) => { if (!o.isConnected) return; ld.hidden = true; vd.src = url; vd.play().catch(() => {}); };
    if (!API) { play(CLOUD_V); return; }
    if (!lessonProg) { lessonProg = true; window.api.onProgress((p) => { const e = document.querySelector('#vlesson .vl-pc'); if (e && p && p.id === 'lesson-' + vidOpen && p.total) e.textContent = Math.round(100 * p.done / p.total) + '%'; }); }
    vidOpen = id;
    window.api.lesson(id, EN ? 'en' : 'ru').then((r) => {
      // ответ отдаём окну урока, открытому сейчас (его могли закрыть и открыть снова, пока шла загрузка)
      const cur = document.getElementById('vlesson'); if (!cur || vidOpen !== id) return;
      if (r && r.ok) { const v2 = cur.querySelector('video'); cur.querySelector('.vl-load').hidden = true; v2.src = r.url; v2.play().catch(() => {}); }
      else {   // понятная ошибка (ui/oshibki.js)
        const w = (r && r.why) || 'Урок не загрузился: проверь интернет и открой ещё раз';
        cur.querySelector('.vl-load b').textContent = window.KE_ERR ? window.KE_ERR.human(w, EN ? 'en' : 'ru').text : w; cur.querySelector('.vl-pc').textContent = '';
      }
    });
  }
  let lessonProg = false, vidOpen = '';
  function openPanel(id, headHtml) {
    const d = PANELS[id];
    box.innerHTML = head(headHtml, vidBtn(id) + '<button class="tour" data-live="tour" title="Короткий показ: за что отвечают главные инструменты"><svg viewBox="0 0 12 12"><path class="p" d="M3.5 2.2v7.6l6-3.8z"/><path class="s" d="M3 3h6v6H3z"/></svg><span>Знакомство</span></button>')
      + `<div class="stage live"><div class="win"><div class="frame" style="width:${d.w}px;height:${d.h}px"><iframe src="${d.src}" title="${esc(d.title)}" tabindex="0"></iframe></div></div></div>` + cap(d.title, d.hint);
    clean(id);
    wire(box.querySelector('iframe'), d);
    if (window.KE_I18N && window.KE_I18N.dom) window.KE_I18N.dom(box);   // английский: подпись переведена до расчёта размера рамки
    fit();
  }

  // ---------- эффекты ----------
  function openFx(id, headHtml) {
    const d = window.FXDEMO[id], p = { on: true };
    for (const q of d.params) p[q.k] = q.val;
    box.innerHTML = head(headHtml, '<button class="tour" data-live="tour" title="Короткий показ: за что отвечают главные инструменты"><svg viewBox="0 0 12 12"><path class="p" d="M3.5 2.2v7.6l6-3.8z"/><path class="s" d="M3 3h6v6H3z"/></svg><span>Знакомство</span></button>')
      + `<div class="stage fx"><canvas width="1280" height="720"></canvas></div>
      <div class="fx-ctl"><label class="fx-on"><input type="checkbox" checked><i></i><span>Эффект</span></label>`
      + d.params.map((q) => `<label class="fx-p"><span>${esc(q.name)}</span><input type="range" data-k="${q.k}" min="${q.min}" max="${q.max}" step="${q.step}" value="${q.val}"><b></b></label>`).join('') + '</div>'
      + cap(d.title, d.hint + '. Это показ принципа: в After Effects считает сам эффект');
    const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    const val = (q, v) => (q.step < 1 ? (+v).toFixed(2).replace('.', EN ? '.' : ',') : Math.round(v)) + (q.unit || '');
    const draw = () => { raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, 1280, 720); d.draw(ctx, 1280, 720, p); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const sync = () => { for (const q of d.params) { const inp = box.querySelector(`[data-k="${q.k}"]`); inp.value = p[q.k]; inp.nextElementSibling.textContent = val(q, p[q.k]); inp.style.setProperty('--f', ((p[q.k] - q.min) / (q.max - q.min) * 100) + '%'); } box.querySelector('.fx-on input').checked = p.on; box.querySelector('.fx-ctl').classList.toggle('off', !p.on); };
    box.querySelector('.fx-ctl').addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) p[k] = +e.target.value; else p.on = e.target.checked; sync(); ask(); });
    box.__reset = () => { p.on = true; for (const q of d.params) p[q.k] = q.val; sync(); ask(); };
    box.__save = () => { const o = Object.assign({}, p); return () => { Object.assign(p, o); sync(); ask(); }; };   // свои ручки человека после знакомства
    sync();
    if (window.KE_I18N && window.KE_I18N.dom) window.KE_I18N.dom(box);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { if (cur === id) draw(); });
    draw(); fit();
  }

  function fit() {
    if (!box || !cur) return; const st = box.querySelector('.stage'); if (!st) return;
    const d = PANELS[cur];
    // 17.11 его слова: «либо сверху интервал, а справа его нет, либо наоборот… надо, чтобы всегда сохранялся небольшой интервал между
    // границами, чтобы оно немножечко парило». Рамка вписывается в поле за вычетом PAD с каждой стороны
    const PAD = 16, W = Math.max(40, st.clientWidth - PAD * 2), H = Math.max(40, st.clientHeight - PAD * 2);
    // 17.11 его слова (правки.docx): «сверху большой интервал, а слева нет. Должно быть и там, и там одинаковый интервал». Тёмное окно
    // показа обнимает рамку: его размер = панель в масштабе + PAD с каждой стороны, поэтому поле одинаковое при любом размере KE Studio
    if (d) {
      const fr = st.querySelector('.frame'), w = st.querySelector('.win'), k = Math.min(W / d.w, H / d.h);
      w.style.width = Math.round(d.w * k + PAD * 2) + 'px'; w.style.height = Math.round(d.h * k + PAD * 2) + 'px';
      fr.style.transform = `translate(-50%, -50%) scale(${k})`; if (T()) T().refit(); return;
    }
    const cv = st.querySelector('canvas'); if (!cv) return;
    // 18.11: на время знакомства кадр эффекта уменьшается и уходит влево, справа колонка под карточку (box.__slot), кадр не закрыт
    const R = box.classList.contains('touring') ? Math.min(300, Math.max(240, Math.round(st.clientWidth * 0.36))) : 0, G = R ? 20 : 0;   // не уже карточки (200) + поле
    const k = Math.min((st.clientWidth - R) / 1280, st.clientHeight / 720), cw = Math.floor(1280 * k), ch = Math.floor(720 * k);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.style.marginRight = R + 'px';
    const sr = st.getBoundingClientRect(), x0 = sr.left + (st.clientWidth - cw - R) / 2;
    box.__slot = new DOMRect(x0 + cw + G, sr.top + (st.clientHeight - ch) / 2, R - G, ch);
    if (T()) T().refit();
  }

  // перед знакомством: панель загружена, её приветствие закрыто. Панель НЕ перезагружаем (18.11: перезагрузка давала черноту, подмена
  // свежей рамкой поверх старой давала двойную картинку); к виду до показа её возвращает snap после знакомства
  async function resetPanel(id) {
    const fr = box.querySelector('iframe'), d = PANELS[id], doc = () => fr.contentDocument;
    for (let i = 0; i < 80 && !(doc() && doc().querySelector(d.ready || '#input')); i++) await T().wait(50);
    // приветствие панели (новый человек, первый раз): закрыть кнопкой самой панели
    const wl = () => doc() && doc().getElementById('wlGo');
    // 29.11 аудит Codex А-U1: приветствие панель открывает своим таймером через 600 мс после загрузки. «Знакомство» нажали раньше =
    // приветствия ещё нет, тур шёл, а потом оно вставало поверх. Не закрыто раньше = дождаться его (до 1,5 с) и закрыть
    let seen = false; try { seen = !!fr.contentWindow.localStorage.getItem(id === 'ae' ? 'cc.x.welcome' : 'chk.x.welcome'); } catch (e) {}
    for (let i = 0; !seen && i < 30 && !(wl() && wl().offsetParent); i++) await T().wait(50);
    if (wl() && wl().offsetParent) { wl().click(); for (let i = 0; i < 30 && wl() && wl().offsetParent; i++) await T().wait(50); }
  }
  function startTour() {
    if (!box || !cur || !T()) return; const id = cur, btn = box.querySelector('[data-live="tour"]');
    const panel = !!PANELS[id], steps = panel ? PANELS[id].tour : fxTour(id, window.FXDEMO[id]), head = box.querySelector('header');
    const P = panel ? PANELS[id] : null, startAt = P && P.resume && P.resumeAt > 0 && P.resumeAt < steps.length ? P.resumeAt : 0;
    btn.classList.add('on'); btn.querySelector('span').textContent = 'Стоп';
    // эффект: кадр отходит влево, карточке своё место справа; переход ширины кадра только на вход и выход знакомства (glide), не при смене размера окна
    const glide = () => { box.classList.add('glide'); clearTimeout(box.__glide); box.__glide = setTimeout(() => box.classList.remove('glide'), 600); };
    if (!panel) { glide(); box.classList.add('touring'); fit(); }
    if (id === 'ae') { document.body.classList.add('ae-tour'); fit(); }
    const ctx = { box, steps, startAt, afterTour: [], calm: !!(panel && PANELS[id].calm), guided: panel, frame: panel ? box.querySelector('iframe') : null, nodim: !panel, slot: panel ? null : () => box.__slot,
      area: () => { if (panel) return box.querySelector('.win').getBoundingClientRect(); const b = box.getBoundingClientRect(), h = head.getBoundingClientRect(); return new DOMRect(b.left, h.bottom, b.width, b.bottom - h.bottom); },
      own: panel ? null : box.querySelector('.fx-ctl'),
      reset: panel ? async () => { await resetPanel(id); if (P.fresh && startAt < 2) { try { await P.fresh(ctx); } catch (e) {} } try { ctx.back = PANELS[id].snap && PANELS[id].snap(ctx); } catch (e) {} } : async () => { ctx.back = box.__save && box.__save(); if (box.__reset) box.__reset(); },
      // byUser: человек нажал в панели сам и ведёт её дальше, вид не возвращаем
      onStop: (finished, byUser) => { if (id === 'ae') { window.KE_REFERENCE_TOUR.clear(ctx, byUser); document.body.classList.remove('ae-tour'); fit(); }
        if (!byUser) for (const f of ctx.afterTour) { try { f(); } catch (e) {} }   // то, что шаги оставили до конца показа (плитки AE)
        if (!byUser && ctx.back) { try { Promise.resolve(ctx.back()).catch(() => {}); } catch (e) {} }   // продукт закрыли: рамки уже нет, тихо
        if (!panel && box.classList.contains('touring')) { glide(); box.classList.remove('touring'); fit(); }
        if (P && P.resume) { const at = (T().lastRun || {}).at; P.resumeAt = !finished && at > 0 ? at : 0; }
        if (btn.isConnected) { btn.classList.remove('on'); btn.querySelector('span').textContent = P && P.resumeAt > 0 ? 'Продолжить' : 'Знакомство'; } } };
    T().start(ctx);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('#info [data-live="video"]') && cur) openVideo(cur); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#info [data-live="tour"]'); if (!b || !box || !cur) return;
    if (T().on()) T().stop(); else startTour();
  });

  window.KE_LIVE = {
    has: (id) => !!(PANELS[id] || (window.FXDEMO && window.FXDEMO[id])),
    open(id, b, headHtml) { if (T() && T().on()) T().stop(); box = b; cur = id; if (PANELS[id]) PANELS[id].resumeAt = 0; if (PANELS[id]) openPanel(id, headHtml); else openFx(id, headHtml); },
    close() { if (T() && T().on()) T().stop(); if (raf) cancelAnimationFrame(raf); raf = 0; cur = null; if (box) box.__reset = null; },
    fit,
  };
})();

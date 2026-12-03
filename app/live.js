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
    script: { src: 'demo/script/index.html?lang=' + (EN ? 'en' : 'ru'), w: 960, h: 740, ready: '#idea', title: 'Студия сценариев', hint: 'Это настоящее окно KE Script: открой урок, переключи «Только речь». В показе нейросеть не пишет' },
    dictator: { src: 'demo/dictator/index.html?lang=' + (EN ? 'en' : 'ru'), w: 960, h: 740, ready: '.ke-nav', title: 'Диктовка в любое окно', hint: 'Это настоящее окно Dictator: листай, переключай, меняй вид. В показе микрофон не слушается' },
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
  // KE Script (03.12): идея, сценарий по главам, «Только речь», «Что нужно от тебя». Урок = первая строка списка (.it), режим = #m-all / #m-speech
  const sIt = (i) => (c) => { const b = c.frame.contentDocument.querySelectorAll('.it')[i]; return b && !b.classList.contains('on') ? b : null; };
  const sSeg = (id) => (c) => { const b = $d(c, id); return b && b.getAttribute('aria-pressed') !== 'true' ? b : null; };
  PANELS.script.tour = [
    { at: (c) => $d(c, '.composer'), side: ['bottom'], autoAim: false, ms: 8000, t: 'Расскажи идею', s: 'Наговори или напиши даже сырую мысль: нейросеть соберёт сценарий',
      play: (c) => typeThen(c, '#idea', EN ? 'A video about dictation for editors' : 'Ролик про диктовку для монтажёров', 45, async (ok) => { if (ok()) T().settle(1400); }) },
    { tap: sIt(0), at: (c) => $d(c, '#c0'), side: ['bottom'], ms: 5500, t: 'Сценарий по главам', s: 'Таймкоды, экран и вставки видны сразу' },
    { tap: sSeg('#m-speech'), at: (c) => $d(c, '.seg'), side: ['bottom'], ms: 5000, t: 'Только речь', s: 'Оставь лишь то, что говоришь в кадр' },
    { tap: sIt(1), at: (c) => c.frame.contentDocument.querySelectorAll('.it')[1], side: ['right'], ms: 5000, t: 'Что нужно от тебя', s: 'Все места, где нужен твой пример или проверка' },
  ];
  PANELS.script.snap = (c) => () => { try { const d = c.frame.contentDocument, a = d.querySelector('#m-all'); if (a && a.getAttribute('aria-pressed') !== 'true') a.click(); const n = d.querySelector('.new'); if (n) n.click(); const f = d.querySelector('#idea'); if (f) { f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); } } catch (e) {} };
  // Dictator (03.12): клавиша, языки, вид, история, свой словарь. Вкладки окна = .ke-nav (0 Общие, 1 История, 3 Ещё), разделы = .ke-card под заголовком
  const dNav = (c, i) => c.frame.contentDocument.querySelectorAll('.ke-nav')[i];
  const dGo = (i) => (c) => { const n = dNav(c, i); return n && !n.classList.contains('on') ? n : null; };
  const dCard = (c, re) => [...c.frame.contentDocument.querySelectorAll('.ke-card')].find((n) => re.test(((n.parentElement.querySelector('h2,h3') || {}).textContent) || ''));
  const dRow = (c, re) => { const l = [...c.frame.contentDocument.querySelectorAll('.ke-card .divide-y > *')].find((r) => re.test(r.textContent)); return l || null; };
  PANELS.dictator.tour = [
    { tap: dGo(0), at: (c) => dRow(c, /^(Запись|Record|Transcribe)/), side: ['bottom'], ms: 6500,
      t: 'Держи клавишу и говори', s: 'Отпустил: текст сам встаёт туда, где курсор. В любой программе' },
    { tap: dGo(0), at: (c) => dCard(c, /Язык|Language/i), side: ['bottom'], ms: 4500,
      t: 'Твои языки', s: 'Отметь языки, на которых говоришь' },
    { tap: dGo(0), at: (c) => dCard(c, /^(Вид|Look)/i), side: ['top'], autoAim: false, ms: 7000,
      undo: (c) => { const b = c.frame.contentDocument.querySelector('.ke-look'); if (b && !b.classList.contains('on')) b.click(); },
      t: 'В твоём стиле', s: 'Пять тем, как в KE Studio',
      play: (c) => demonstrate([1, 2].map((i) => () => c.frame.contentDocument.querySelectorAll('.ke-look')[i]), 700, 1400) },
    { tap: dGo(1), at: (c) => { const d = c.frame.contentDocument, e = [...d.querySelectorAll('p, div')].find((x) => x.children.length === 0 && /клавишу, говоришь|Hold the key/.test(x.textContent)); return e && (e.closest('.rounded-xl, .ke-card') || e.parentElement.parentElement); },
      side: ['bottom'], ms: 5500, t: 'Всё надиктованное под рукой', s: 'Скопируй, переслушай, отметь звёздочкой' },
    { tap: dGo(3), at: (c) => dRow(c, /^(Словарь|Custom Words|Dictionary)/), side: ['bottom'], ms: 6000,
      t: 'Свои слова', s: 'KE Studio, Premiere Pro, Remotion и твои названия пишутся правильно' },
  ];
  PANELS.dictator.snap = (c) => () => { try { const d = c.frame.contentDocument, b = d.querySelector('.ke-look'); if (b && !b.classList.contains('on')) b.click(); const n = d.querySelectorAll('.ke-nav')[0]; if (n) n.click(); } catch (e) {} };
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
  const clean = (id) => { const re = id === 'ae' ? /^cc\./ : id === 'pr' ? /^chk\./ : null; if (!re) return;
    try { for (const k of Object.keys(localStorage)) if ((re.test(k) && !/\.x\.welcome$/.test(k)) || k === 'clodex.lang') localStorage.removeItem(k);
      if (EN) localStorage.setItem('clodex.lang', 'en'); } catch (e) {} };   // язык панели в показе = язык KE Studio (русский у панели по умолчанию)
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
        const name = t && (t.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        c.innerHTML = text ? `<b>${esc(name && name.length > 1 && name !== text ? name : text)}</b><span>${esc(name && name.length > 1 && name !== text ? text : d.hint)}</span>` : `<b>${esc(d.title)}</b><span>${esc(d.hint)}</span>`;
      });
      doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !doc.querySelector('.open, [open]')) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    });
  }
  function openPanel(id, headHtml) {
    const d = PANELS[id];
    box.innerHTML = head(headHtml, '<button class="tour" data-live="tour" title="Короткий показ: за что отвечают главные инструменты"><svg viewBox="0 0 12 12"><path class="p" d="M3.5 2.2v7.6l6-3.8z"/><path class="s" d="M3 3h6v6H3z"/></svg><span>Знакомство</span></button>')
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
    btn.classList.add('on'); btn.querySelector('span').textContent = 'Стоп';
    // эффект: кадр отходит влево, карточке своё место справа; переход ширины кадра только на вход и выход знакомства (glide), не при смене размера окна
    const glide = () => { box.classList.add('glide'); clearTimeout(box.__glide); box.__glide = setTimeout(() => box.classList.remove('glide'), 600); };
    if (!panel) { glide(); box.classList.add('touring'); fit(); }
    if (id === 'ae') { document.body.classList.add('ae-tour'); fit(); }
    const ctx = { box, steps, afterTour: [], guided: panel, frame: panel ? box.querySelector('iframe') : null, nodim: !panel, slot: panel ? null : () => box.__slot,
      area: () => { if (panel) return box.querySelector('.win').getBoundingClientRect(); const b = box.getBoundingClientRect(), h = head.getBoundingClientRect(); return new DOMRect(b.left, h.bottom, b.width, b.bottom - h.bottom); },
      own: panel ? null : box.querySelector('.fx-ctl'),
      reset: panel ? async () => { await resetPanel(id); try { ctx.back = PANELS[id].snap && PANELS[id].snap(ctx); } catch (e) {} } : async () => { ctx.back = box.__save && box.__save(); if (box.__reset) box.__reset(); },
      // byUser: человек нажал в панели сам и ведёт её дальше, вид не возвращаем
      onStop: (finished, byUser) => { if (id === 'ae') { window.KE_REFERENCE_TOUR.clear(ctx, byUser); document.body.classList.remove('ae-tour'); fit(); }
        if (!byUser) for (const f of ctx.afterTour) { try { f(); } catch (e) {} }   // то, что шаги оставили до конца показа (плитки AE)
        if (!byUser && ctx.back) { try { Promise.resolve(ctx.back()).catch(() => {}); } catch (e) {} }   // продукт закрыли: рамки уже нет, тихо
        if (!panel && box.classList.contains('touring')) { glide(); box.classList.remove('touring'); fit(); }
        if (btn.isConnected) { btn.classList.remove('on'); btn.querySelector('span').textContent = 'Знакомство'; } } };
    T().start(ctx);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#info [data-live="tour"]'); if (!b || !box || !cur) return;
    if (T().on()) T().stop(); else startTour();
  });

  window.KE_LIVE = {
    has: (id) => !!(PANELS[id] || (window.FXDEMO && window.FXDEMO[id])),
    open(id, b, headHtml) { if (T() && T().on()) T().stop(); box = b; cur = id; if (PANELS[id]) openPanel(id, headHtml); else openFx(id, headHtml); },
    close() { if (T() && T().on()) T().stop(); if (raf) cancelAnimationFrame(raf); raf = 0; cur = null; if (box) box.__reset = null; },
    fit,
  };
})();

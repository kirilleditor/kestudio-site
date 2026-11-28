'use strict';
// Only the KE Studio preview loads this module. The frame is a local asset;
// the composition is a short render, so a tour never submits a generation job.
window.KE_REFERENCE_TOUR = (() => {
  const asset = name => new URL('reference-tour/' + name, document.baseURI).href;

  // rendered px per layout px of an element (CSS zoom of the panel body), 1 when unzoomed
  const unzoom = el => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1) || 1;

  function load(doc) {
    if (doc.querySelector('link[data-reference-tour]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = asset('panel.css');
    link.dataset.referenceTour = '';
    doc.head.append(link);
  }

  // A parked OS pointer yields to the guided gesture. Moving the real mouse gives it back immediately.
  function bindCursor(ctx, root, cursor) {
    const docs = [document, ctx.frame.contentDocument];
    ctx.refCursor = cursor;
    let idle = 0;
    const sync = () => {
      const guided = cursor.classList.contains('on') && !root.classList.contains('user-pointing');
      for (const doc of docs) doc.documentElement.classList.toggle('kt-driving', guided);
    };
    const move = event => {
      if (!event.isTrusted || (!event.movementX && !event.movementY)) return;
      root.classList.add('user-pointing');
      sync();
      clearTimeout(idle);
      idle = setTimeout(() => { root.classList.remove('user-pointing'); sync(); }, 1200);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(cursor, { attributes: true, attributeFilter: ['class'] });
    for (const doc of docs) doc.addEventListener('pointermove', move, true);
    return () => {
      delete ctx.refCursor;
      observer.disconnect();
      clearTimeout(idle);
      for (const doc of docs) { doc.removeEventListener('pointermove', move, true); doc.documentElement.classList.remove('kt-driving'); }
    };
  }

  function startStill(ctx) {
    const doc = ctx.frame.contentDocument, storage = doc.defaultView.localStorage;
    const previous = doc.querySelector('#refMode .on'), saved = storage.getItem('cc.x.refMode');
    ctx.restoreRefMode = () => {
      if (!previous.classList.contains('on')) previous.click();
      if (saved === null) storage.removeItem('cc.x.refMode');
      else storage.setItem('cc.x.refMode', saved);
    };
    doc.getElementById('refModeStill').click();
  }

  function clear(ctx) {
    ctx.restoreRefMode?.();
    delete ctx.restoreRefMode;
    const demo = ctx.refDemo;
    if (!demo) return;
    delete ctx.refDemo;
    demo.timers.forEach(clearTimeout);
    cancelAnimationFrame(demo.dragFrame);
    ctx.refCursor?.classList.remove('press');
    demo.observer.disconnect();
    demo.offResize();
    demo.video.pause();
    demo.message?.remove();
    demo.stage.remove();
    demo.drop.classList.remove('drag');
    demo.doc.documentElement.classList.remove('ref-tour-active', 'ref-tour-working', 'ref-tour-showing');
    demo.doc.querySelectorAll('.ref-tour-pressed').forEach(button => button.classList.remove('ref-tour-pressed'));
    if (demo.thumb && demo.thumb.isConnected) demo.thumb.querySelector('button').click();
    else demo.drop.classList.toggle('empty', demo.wasEmpty);
  }

  function prepare(ctx, en) {
    const doc = ctx.frame.contentDocument;
    const tab = doc.querySelector('#mode [data-mode=ref]');
    if (!tab.classList.contains('on')) tab.click();
    const drop = doc.getElementById('drop');
    const wasEmpty = drop.classList.contains('empty');
    drop.classList.add('empty');
    doc.documentElement.classList.add('ref-tour-active');
    const stage = doc.createElement('div');
    stage.className = 'ref-tour-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.style.width = '100px';   // a measurable size for unzoom() before the first place()
    // 23.11 его слова: «как показывается… не притягивает, не наглядно». Три вида результата (выбор правкой строки ниже):
    // a = два окна рядом (как было), b = композиция крупно в 9:16, референс карточкой со стрелкой, c = превращение на месте.
    // 23.11 он выбрал C («давай вариант C, ставь его по умолчанию»); a и b остаются в panel.css на случай возврата
    stage.dataset.look = 'c';
    stage.innerHTML = '<div class="ref-tour-file"><div class="ref-tour-print"><img alt=""></div></div>'
      + '<div class="ref-tour-result"><div class="ref-tour-source"><div class="ref-tour-bar"><b></b></div><div class="ref-tour-view"><img alt=""><i class="ref-tour-scan"></i></div></div>'
      + '<div class="ref-tour-arrow"><svg viewBox="0 0 44 12"><path d="M1 6h40M36 1.5 41 6l-5 4.5"/></svg></div>'
      + '<div class="ref-tour-comp"><div class="ref-tour-bar"><span class="ref-tour-ae">Ae</span><b></b><time>00:00</time><span class="ref-tour-ready"></span></div>'
      + '<div class="ref-tour-view"><video muted playsinline preload="auto"></video></div></div></div>';
    doc.body.append(stage);
    const poster = asset('roadmap-reference.jpg'), video = stage.querySelector('video');
    stage.querySelectorAll('img').forEach(img => { img.src = poster; });
    stage.querySelector('.ref-tour-source b').textContent = en ? 'Reference' : 'Референс';
    stage.querySelector('.ref-tour-comp b').textContent = en ? 'Composition · Editor Roadmap' : 'Композиция · Editor Roadmap';
    stage.querySelector('.ref-tour-ready').textContent = en ? 'Ready' : 'Готово';
    stage.querySelector('.ref-tour-source').dataset.busy = en ? 'Reading the frame…' : 'Разбираю кадр…';
    video.poster = asset('roadmap-result.webp');
    video.muted = true;
    video.src = asset('roadmap.webm');
    const reduced = ctx.frame.contentWindow.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Start on the first legible title and card, with the chart still in motion.
    if (!reduced) video.addEventListener('loadedmetadata', () => { video.currentTime = .4; }, { once: true });
    const time = stage.querySelector('time');
    video.addEventListener('timeupdate', () => {
      const frame = Math.min(113, Math.floor(video.currentTime * 25));
      time.textContent = '0:' + String(Math.floor(frame / 25)).padStart(2,'0') + ':' + String(frame % 25).padStart(2,'0');
    });
    // Match the drop zone and button even if adding a thumbnail changes the panel layout.
    // 23.11: the stage lives in the panel body, which has CSS zoom («Мельче», small window). Rect pixels are already zoomed,
    // stage styles get zoomed again: divide by the stage's own rendered/layout ratio (his screenshot: narrow, shifted result)
    // useCard: карточка этого шага уже стоит (результат показывается); до того на месте карточки прошлого шага, её не брать
    const place = (useCard = stage.classList.contains('show-result')) => {
      const k = unzoom(stage), box = drop.getBoundingClientRect();
      const height = doc.documentElement.clientHeight;
      // низ результата: над карточкой знакомства (она в KE Studio, переводим в точки панели), пока её нет: 68 % высоты, как было
      // (карточку ставят по этой цели, tour-gate ловит наезд); дорастает до карточки в showResult, пока результат ещё не виден
      const card = useCard && ctx.box.querySelector('.kt.ref-dock .kt-card'), fr = ctx.frame.getBoundingClientRect(), fk = fr.height / (ctx.frame.offsetHeight || 1);
      const cardTop = card && card.offsetHeight ? (card.parentElement.getBoundingClientRect().top + parseFloat(card.style.top || 0) - fr.top) / fk : height * .68;
      const bottom = Math.max(box.bottom + 160, Math.min(height - 12, cardTop - 14));
      Object.assign(stage.style, { top: box.top / k + 'px', left: box.left / k + 'px', width: box.width / k + 'px',
        height: (bottom - box.top) / k + 'px' });
      stage.style.setProperty('--tray-height', drop.offsetHeight + 'px');
      stage.querySelectorAll('.ref-tour-view').forEach((view, i) => {
        const aspect = i ? 1080/1920 : 426/745;
        view.style.setProperty('--focus-scale', Math.min(2.18, Math.max(1, view.clientWidth / (view.clientHeight * aspect))));
      });
    };
    place();
    // 23.11 его слова: «если в момент знакомства что-то сделать с окном… выделения и курсор поплывут». Сцена результата растёт
    // сама (place(true), меньшее окно): за ней тоже следим, окно подсветки переезжает вместе с ней
    const observer = new ResizeObserver(() => {
      place();
      if (ctx.refDemo) window.KE_TOUR.refit(true);
    });
    observer.observe(drop.parentElement);
    observer.observe(stage);
    const onResize = () => requestAnimationFrame(() => { if (ctx.refDemo) place(); });
    addEventListener('resize', onResize);
    ctx.refDemo = { doc, stage, drop, wasEmpty, video, observer, timers: [], poster, en,
      reduced, place, offResize: () => removeEventListener('resize', onResize) };
  }

  function play(ctx, presented) {
    const d = ctx.refDemo;
    const { doc, stage, drop, video, reduced } = d;
    const file = stage.querySelector('.ref-tour-file');
    const print = file.querySelector('.ref-tour-print');
    const tile = drop.querySelector('.dz-tile'), mode = doc.getElementById('refModeAnim'), run = doc.getElementById('runRef');
    const targetY = () => {
      const box = drop.getBoundingClientRect(), icon = tile.getBoundingClientRect();
      return (icon.top + icon.height / 2 - box.top) / box.height;
    };
    const pickupX = .88, pickupY = .55;
    const at = (ms, fn) => d.timers.push(setTimeout(() => { if (ctx.refDemo === d) fn(); }, ms));
    const guide = (el, x, y, duration, pose) => window.KE_TOUR.guide(el, x, y, reduced ? 0 : duration, pose);

    // Position the sheet and the single parent cursor from the same grip point.
    // The rotation is around that point, so the file cannot slide out from under the hand.
    function position(x, y, angle, scale = 1) {
      const box = drop.getBoundingClientRect(), frame = stage.getBoundingClientRect(), k = unzoom(stage);
      const left = (box.left - frame.left + box.width * x) / k, top = (box.top - frame.top + box.height * y) / k;
      file.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) rotate(' + angle + 'deg) scale(' + scale + ') translate(-50%,-45%)';
    }
    function attach() {
      const filePath = decodeURIComponent(new URL(d.poster).pathname).replace(/^\/(?=[A-Za-z]:\/)/, '');
      const thumbs = doc.getElementById('thumbs'), index = thumbs.children.length;
      if (Array.from(thumbs.querySelectorAll('img')).some(img => img.src === d.poster)) return;
      ctx.frame.contentWindow.addRef(filePath);
      d.thumb = thumbs.children[index];
      // Keep the drop target in place through the landing. The real thumbnail is already attached.
      drop.classList.add('empty');
    }
    function showResult() {
      d.place(true);   // карточка знакомства уже стоит: результат до неё
      stage.dataset.phase = 'ready';
      doc.documentElement.classList.remove('ref-tour-working');
      doc.documentElement.classList.add('ref-tour-showing');
      stage.classList.add('show-result');
      // 23.11: стрелка не висит посреди результата на месте спрятанной кнопки: уходит к «Готово» над композицией
      if (stage.dataset.look === 'a') guide(stage.querySelector('.ref-tour-ready'),.5,.6,620,'arrow');
      else guide(stage.querySelector('.ref-tour-comp .ref-tour-view'),1.12,.86,620,'arrow');   // b, c: сбоку от ролика, не на нём и не на таймкоде
      let ready = false;
      const finished = () => {
        if (ready || ctx.refDemo !== d) return;
        ready = true;
        stage.dataset.phase = 'hold';
        presented();
      };
      const still = () => {
        if (ctx.refDemo !== d || ready) return;
        video.pause();
        video.removeAttribute('src');
        video.load();
        finished();
      };
      if (reduced) { still(); return; }
      video.addEventListener('ended', finished, { once: true });
      video.addEventListener('error', still, { once: true });
      // 24.11 его слова: «слишком долгий показ… таймер 4 секунды… в 2 раза уменьшить». Анимация в ролике кончается к ~0,6 с, дальше колышется
      // линия: стоп на 2,4 с (было до конца 4,6), вход 0,8 с (было 1,55), пауза после mediaHold в live.js 1000 (было 1700). Скорость та же
      const END = 2.4;
      const cut = () => { if (video.currentTime >= END && !video.paused) { video.pause(); video.removeEventListener('timeupdate', cut); finished(); } };
      video.addEventListener('timeupdate', cut);
      at(800, () => {
        stage.dataset.phase = 'result';
        video.play().catch(still);
      });
      at(12000, () => { if (!ready && !doc.hidden) still(); });
    }
    function pointAndClick(button, travel, action) {
      guide(button,.5,.52,travel,'arrow');
      at((reduced ? 0 : travel) + 200, () => {
        button.classList.add('ref-tour-pressed');
        ctx.refCursor.classList.add('press');
        at(150, () => {
          action();
          button.classList.remove('ref-tour-pressed');
          ctx.refCursor.classList.remove('press');
        });
      });
    }
    function repeat() {
      // The guided preview acknowledges the real button click locally.
      const accept = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        stage.dataset.phase = 'loading';
        doc.documentElement.classList.add('ref-tour-working');
        d.message = doc.defaultView.add('msg ai ref-tour-message', d.en ? 'On it' : 'Взял в работу');
        if (stage.dataset.look === 'c') {   // превращение: кадр уже на сцене, по нему идёт скан, пока «работает»
          d.place(true);
          doc.documentElement.classList.add('ref-tour-showing');
          stage.classList.add('show-result');
          at(250, () => guide(stage.querySelector('.ref-tour-source .ref-tour-view'), 1.18, .82, 520, 'arrow'));
        }
        at(1900, showResult);
      };
      run.addEventListener('click', accept, { capture: true, once: true });
      run.click();
      run.removeEventListener('click', accept, true);
    }
    function land() {
      stage.dataset.phase = 'release';
      guide(drop,.50,targetY(),0,'arrow');
      drop.classList.remove('drag');
      stage.classList.add('absorbed');
      if (!reduced) {
        print.animate([
          {transform:'scale(1)',opacity:1,filter:'blur(0)'},
          {transform:'scale(.57)',opacity:.9,filter:'blur(1px)',offset:.42},
          {transform:'scale(.08)',opacity:0,filter:'blur(6px)'}
        ],{duration:560,easing:'cubic-bezier(.4,0,.18,1)'});
        const bounce = [{scale:'1'},{scale:'.94',offset:.32},{scale:'1.016',offset:.67},{scale:'1'}];
        tile.animate(bounce,{delay:130,duration:540,easing:'ease-in-out'});
        drop.querySelector('.dz-tray')?.animate([{scale:'1'},{scale:'.988',offset:.4},{scale:'1'}],{delay:140,duration:490,easing:'ease-in-out'});
      }
      at(410, attach);
      at(500, () => pointAndClick(mode,560,() => {
        stage.dataset.phase = 'animation';
        const oldTop = run.getBoundingClientRect().top;
        mode.click();
        if (!reduced) {
          const shift = oldTop - run.getBoundingClientRect().top;
          run.parentElement.animate([{transform:'translateY(' + shift + 'px)'},{transform:'none'}], {duration:300,easing:'ease-out'});
          doc.getElementById('refAnim').animate([{opacity:0},{opacity:1}], {duration:280});
        }
        at(400, () => pointAndClick(run,500,repeat));
      }));
    }
    function carry() {
      stage.dataset.phase = 'carry';
      // 23.11 его слова: «чутка бы ускорил переброску референса»: перенос 2,06 → 1,45 с, захват и посадка короче
      const start = performance.now(), duration = reduced ? 0 : 1450;
      const move = now => {
        if (ctx.refDemo !== d) return;
        const t = duration ? Math.min(1,(now-start)/duration) : 1;
        const u = t*t*t*(10+t*(-15+6*t));
        const x = pickupX + (.5 - pickupX)*u, y = pickupY + (targetY() - pickupY)*u - .14*Math.sin(Math.PI*u);
        const sway = reduced ? 0 : 4*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);
        if (y <= 1 && !drop.classList.contains('drag')) drop.classList.add('drag');
        position(x,y,sway,1 - .10*u*u);
        guide(drop,x,y,0,'grip');
        if (t < 1) d.dragFrame = requestAnimationFrame(move);
        else land();
      };
      d.dragFrame = requestAnimationFrame(move);
    }
    // Let the viewer see the file at its pickup point before the cursor grips it.
    stage.dataset.phase = 'pickup';
    position(pickupX,pickupY,0);
    stage.classList.add('has-file');
    if (!reduced) print.animate([{opacity:0}, {opacity:1}], {duration:240, easing:'ease-out'});
    guide(drop,pickupX,pickupY,400,'arrow');
    at(reduced ? 120 : 420, () => {
      stage.dataset.phase = 'grip';
      guide(drop,pickupX,pickupY,0,'grip');
      at(reduced ? 400 : 200, carry);
    });
    return () => clear(ctx);
  }
  return { load, startStill, prepare, play, clear, bindCursor };
})();

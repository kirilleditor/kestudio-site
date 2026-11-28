/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Редактор стиля субтитров (14.11.2026, его просьба: «шестерёнка справа сверху, малозаметная, при наведении заметнее;
 * поменять шрифт, цвет, эффекты, и титры не испортятся»). Шестерёнка на плитке → правка копии стиля с живым кадром из AE →
 * «Сохранить» (свой стиль) или «Сохранить как мой» (новая плитка) и «К поставленным» (перестроить стиль субтитров,
 * которые уже стоят в композиции, текст и тайминг не трогаются: host cc_restyle). Работает поверх main.js (AE, host, presetId…). */
(() => {
  // шрифты: показываем только те, что есть в After Effects (проверка cc_fonts при открытии)
  const FONTS = [
    ['TacticSansExd-Lgt', 'Tactic Sans Extended Light'], ['TacticSansExd-Reg', 'Tactic Sans Extended'],
    ['TacticSansExd-Bld', 'Tactic Sans Extended Bold'], ['TacticSansExd-Ult', 'Tactic Sans Extended Ultra'],
    ['GolosText-Medium', 'Golos Text Medium'], ['GolosText-Bold', 'Golos Text Bold'], ['GolosText-Black', 'Golos Text Black'],
    ['Inter-Medium', 'Inter Medium'], ['Inter-SemiBold', 'Inter SemiBold'], ['Inter-Bold', 'Inter Bold'],
    ['Manrope-Semibold', 'Manrope SemiBold'], ['Manrope-Bold', 'Manrope Bold'], ['Onest-SemiBold', 'Onest SemiBold'],
    ['Onest-Bold', 'Onest Bold'], ['Gilroy-Bold', 'Gilroy Bold'], ['Gilroy-Black', 'Gilroy Black'],
    ['Montserrat-Bold', 'Montserrat Bold'], ['Montserrat-ExtraBold', 'Montserrat ExtraBold'], ['Unbounded-Bold', 'Unbounded Bold'],
    ['Benzin-Bold', 'Benzin Bold'], ['SFProDisplay-Semibold', 'SF Pro Display Semibold'],
  ];
  const INTROS = [['blur', 'Из блюра'], ['rise', 'Снизу из-под края'], ['zoom', 'Из масштаба'], ['drop', 'Сверху'], ['slide', 'Сдвиг снизу'],
    ['pop', 'Пружинка'], ['fade', 'Плавно'], ['none', 'Сразу']];
  const WORDS = [['none', 'Фраза целиком'], ['glow', 'Сказанное загорается'], ['blurword', 'По слову из блюра'], ['reveal', 'Слова выпрыгивают'],
    ['highlight', 'Слово цветом'], ['karaoke', 'Караоке'], ['type', 'Печать']];
  const $ = (id) => document.getElementById(id);
  let draft = null, baseId = null, have = null, timer = 0, seq = 0;

  const css = document.createElement('style');
  css.textContent = `
  .pset { position: relative; }
  .pset .gear { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border-radius: 7px; display: flex;
    align-items: center; justify-content: center; color: #fff; background: rgba(0,0,0,.28); opacity: .28; transition: opacity .15s, background .15s; z-index: 2; }
  .pset:hover .gear { opacity: .7; }
  .pset .gear:hover { opacity: 1; background: rgba(0,0,0,.55); }
  .pset .gear svg { width: 13px; height: 13px; }
  #styleEd { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--field); }
  #styleEd[hidden] { display: none; }
  #styleEd .se-top { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12.5px; }
  #styleEd .se-top span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #styleEd .se-x { width: 24px; height: 24px; padding: 0; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--muted); display: grid; place-items: center; }
  #styleEd .se-x:hover { color: var(--text); border-color: var(--line-hover); }
  /* 14.11 его слова: «превью плохого качества, окно слишком большое, много пустого места… грязно, непонятно куда смотреть».
     Превью теперь живое (HTML, чёткий текст, сразу), полосой не выше 190 px, рядом мини-кадр 9:16: где субтитры по высоте. */
  /* 15.11 Mac, его слова: «текст съехал куда-то»: при stretch высота полосы бралась от мини-кадра, мини-кадр от полосы, и они
     раздували друг друга (полоса узкая, кадр огромный). Полоса держит свою пропорцию, мини-кадр подстраивается под неё (layout()) */
  #styleEd .se-view { display: flex; gap: 8px; align-items: flex-start; justify-content: center; }
  #styleEd .se-pv { position: relative; flex: 1 1 auto; max-width: 480px; aspect-ratio: 1080 / 400; border-radius: 9px; overflow: hidden;
    background: var(--pvbg, #111 url(assets/preview-bg-minimal.jpg) center / cover); }
  #styleEd .se-stage { position: absolute; left: 0; top: 0; width: 1080px; height: 400px; transform-origin: 0 0; }
  #styleEd .se-cap { position: absolute; left: 540px; top: 200px; white-space: nowrap; text-align: center; will-change: transform, filter, opacity; }
  #styleEd .se-cap .ln { display: block; }
  #styleEd .se-cap .w { display: inline-block; }
  #styleEd .se-pv img, #styleEd .se-pv video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0; transition: opacity .15s; }
  #styleEd .se-pv.ae img { opacity: 1; }
  #styleEd .se-pv.ae.play video { opacity: 1; }
  #styleEd .se-pv.wait img { opacity: .55; }
  #styleEd .se-pv .se-st { position: absolute; left: 8px; bottom: 6px; font: 10.5px var(--mono); color: rgba(255,255,255,.7); }
  #styleEd .se-phone { position: relative; flex: none; aspect-ratio: 9 / 16; border-radius: 7px; overflow: hidden; border: 1px solid var(--line);
    background: var(--pvbg, #111 url(assets/preview-bg-minimal.jpg) center / cover); }
  #styleEd .se-phone .se-mini { position: absolute; left: 50%; white-space: nowrap; text-align: center; transform-origin: 50% 50%; pointer-events: none; }
  #styleEd .se-phone .se-ph-l { position: absolute; left: 0; right: 0; top: 5px; text-align: center; font: 9px var(--mono); color: rgba(255,255,255,.45); pointer-events: none; }
  :root.pvlight #styleEd .se-phone .se-ph-l { color: rgba(0,0,0,.45); }
  #styleEd .se-phone i { display: none !important; position: absolute; left: 14%; right: 14%; height: 7%; border-radius: 2px; background: rgba(255,255,255,.85); transform: translateY(-50%); }
  /* 14.11 его слова: «не понимаю, что она делает… чтобы всё было понятно и простенько». Строка «Живое превью · Проверить в AE» убрана */
  #styleEd .se-pvbar { display: none !important; }
  #styleEd .se-pvbar-old { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--muted); }
  #styleEd .se-pvbar .se-note { flex: 1; }
  #styleEd .se-pvbar button { height: 24px; padding: 0 10px; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--soft); font: 600 11px var(--sans); }
  #styleEd .se-pvbar button:hover:not(:disabled) { border-color: var(--line-hover); color: var(--text); }
  #styleEd .se-pvbar button.on { border-color: var(--accent); color: var(--accent); }
  #styleEd .se-sec { grid-column: 1 / -1; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--line); font: 600 10px var(--mono);
    letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  #styleEd .se-sec:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
  #styleEd [data-hide] { display: none !important; }
  #styleEd .se-key { display: inline-flex; align-items: center; gap: 8px; margin-left: 8px; }
  #styleEd .se-key.off { opacity: .35; pointer-events: none; }
  #styleEd .se-row small { color: var(--muted); }
  #styleEd .se-phone { cursor: ns-resize; touch-action: none; }
  #styleEd .se-pv:not(.ae) { cursor: pointer; }
  #styleEd .se-replay { position: absolute; top: 8px; right: 8px; z-index: 2; width: 24px; height: 24px; padding: 0; border-radius: 7px; display: grid; place-items: center;
    border: 1px solid rgba(255,255,255,.14); background: rgba(0,0,0,.18); color: #fff; opacity: .28; transition: opacity .15s; }
  #styleEd .se-pv:hover .se-replay { opacity: .6; }
  #styleEd .se-replay:hover { opacity: 1 !important; }
  #styleEd .se-replay.on { opacity: .75; color: var(--accent); border-color: rgba(var(--g-rgb), .5); }
  :root.pvlight #styleEd .se-replay { color: #000; border-color: rgba(0,0,0,.18); background: rgba(255,255,255,.4); }
  #styleEd .se-phone.se-drag, #styleEd .se-pv.se-drag { outline: 1px solid var(--accent); outline-offset: -1px; }
  #styleEd .se-row output { white-space: nowrap; min-width: 44px; }
  #styleEd .se-row > select { flex: 1 1 auto; min-width: 0; }
  #styleEd .se-fav { flex: none; width: 26px; height: 26px; padding: 0; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--muted); font-size: 13px; line-height: 1; }
  #styleEd .se-fav:hover { color: var(--text); border-color: var(--line-hover); }
  #styleEd .se-fav.on { color: #ff7d95; border-color: rgba(255,125,149,.45); }
  #styleEd .se-take { height: 24px; padding: 0 10px; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--soft); font: 600 11px var(--sans); }
  #styleEd .se-take:hover { color: var(--text); border-color: var(--line-hover); }
  #styleEd.is-new .se-top span { color: var(--accent); }
  #styleEd #seL2Font { flex: 1 1 auto; min-width: 0; } #styleEd #seL2Size { flex: 0 0 30%; } #styleEd #seL2Color { flex: none; }
  /* широкая панель: превью и кнопки слева, настройки справа, ползунки не тянутся на всю ширину */
  #styleEd .se-l, #styleEd .se-r { display: contents; }
  #styleEd .se-view { order: 1; } #styleEd .se-pvbar { order: 2; } #gText { order: 3; } #gAnim { order: 4; } #gFx { order: 5; } #gPlace { order: 6; } #styleEd .se-btns { order: 7; }
  #styleEd .se-group { display: grid; grid-template-columns: 92px 1fr; gap: 6px 8px; align-items: center; font-size: 12px; }
  #styleEd .se-group + .se-group { margin-top: 8px; }
  #styleEd .se-group .se-sec { margin-top: 0; padding-top: 0; border-top: 0; }
  #styleEd .se-group + .se-group > .se-sec { padding-top: 8px; border-top: 1px solid var(--line); }
  #styleEd .se-group label { color: var(--muted); }
  /* широкая панель: слева превью, кнопки, «Эффекты» и «Место» (раньше под кнопками было пусто), справа «Текст» и «Анимация» */
  @media (min-width: 760px) {
    #styleEd .se-group + .se-group > .se-sec { padding-top: 0; border-top: 0; }
    #styleEd .se-group { padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; margin: 0 !important; align-self: stretch; }
  }
  @media (min-width: 760px) {
    #styleEd { display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 440px); gap: 10px 16px; align-items: start;
      grid-template-areas: "top top" "l r"; }
    #styleEd .se-l, #styleEd .se-r { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
    #styleEd .se-l { grid-area: l; } #styleEd .se-r { grid-area: r; }
    #styleEd[hidden] { display: none; }
    #styleEd .se-top { grid-area: top; } #styleEd .se-view { grid-area: view; } #styleEd .se-pvbar { grid-area: bar; }

  }
  #styleEd .se-grid label { color: var(--muted); }
  #styleEd select, #styleEd input[type=text] { min-width: 0; height: 26px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--line);
    background: rgb(var(--f-rgb)); color: var(--text); font: 12px var(--sans); }
  #styleEd input[type=range] { width: 100%; accent-color: var(--accent); }
  #styleEd .se-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
  #styleEd .se-row output { font: 11px var(--mono); color: var(--soft); min-width: 34px; text-align: right; }
  #styleEd input[type=color] { width: 30px; height: 24px; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: none; }
  #styleEd .se-btns { display: flex; gap: 6px; flex-wrap: wrap; }
  #styleEd .se-btns button { flex: 1; height: 28px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--text); font: 600 12px var(--sans); white-space: nowrap; }
  #styleEd .se-btns button.pri { background: var(--accent); color: var(--accent-ink); border-color: transparent; }
  #styleEd .se-btns button:hover:not(:disabled) { border-color: var(--line-hover); }
  #styleEd .se-btns button:disabled { opacity: .4; cursor: default; }
  .pset.play .pv img { opacity: 0; }      /* при наведении видно только видео (подложка плиток смешивает слои) */`;
  document.head.appendChild(css);

  const ed = document.createElement('div');
  ed.id = 'styleEd';
  ed.hidden = true;
  ed.innerHTML = `
    <div class="se-top"><span id="seName"></span><button class="se-take" id="seTake" title="Шрифт, размер и цвет с выделенного текстового слоя">Со слоя</button><button class="se-x" id="seReset" title="Сбросить настройки"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8a4.5 4.5 0 1 0 1.3-3.2"/><path d="M3.5 2.8v2.6h2.6"/></svg></button><button class="se-x" id="seClose" title="Закрыть">✕</button></div>
    <div class="se-view">
      <div class="se-pv" id="sePv" title="Щёлкни: проиграть ещё раз"><div class="se-stage" id="seStage"></div><button class="se-replay" id="seReplay"></button><img id="seImg" alt=""><video id="seVid" muted loop playsinline></video><span class="se-st" id="seSt"></span></div>
      <div class="se-phone" id="sePhone" title="Так субтитры стоят в кадре, тяни вверх-вниз"><i id="seBar"></i><span class="se-ph-l">в кадре</span></div>
    </div>
    <div class="se-pvbar"><span class="se-note" id="seNote">Живое превью, без рендера</span><button id="seAE" title="Настоящий кадр After Effects, 10–20 с">Проверить в AE</button></div>
    <div class="se-grid">
     <div class="se-group" id="gText">
      <div class="se-sec">Текст</div>
      <label>Шрифт</label><select id="seFont"></select>
      <label>Размер</label><div class="se-row"><input type="range" id="seSize" min="36" max="130" step="1"><output id="seSizeV"></output></div>
      <label>Буквы</label><div class="se-row"><input type="range" id="seTrack" min="-60" max="120" step="5" title="Расстояние между буквами"><output id="seTrackV"></output></div>
      <label data-for="seLead">Интервал</label><div class="se-row" data-for="seLead"><input type="range" id="seLead" min="85" max="140" step="1" title="Расстояние между строками"><output id="seLeadV"></output></div>
      <label data-for="seL2">2-я строка</label><div class="se-row" data-for="seL2"><select id="seL2Font" title="Шрифт второй строки"></select><input type="color" id="seL2Color" title="Цвет второй строки"><input type="range" id="seL2Size" min="45" max="160" step="1" title="Размер второй строки, % от первой"><output id="seL2SizeV"></output></div>
      <label>Заглавные</label><div class="se-row"><input type="checkbox" id="seUpper"></div>
      <label>Цвет</label><div class="se-row"><input type="color" id="seFill" title="Цвет текста"><small>текст</small><span class="se-key" id="seKeyBox"><input type="color" id="seAccent" title="Цвет ключевых слов"><small>ключевые</small></span></div>
     </div>
     <div class="se-group" id="gAnim">
      <div class="se-sec">Анимация</div>
      <label>Появление</label><div class="se-row"><select id="seIntro"></select><button class="se-fav" id="seIntroFav">♡</button></div>
      <label data-for="seDur">Скорость</label><div class="se-row" data-for="seDur"><input type="range" id="seDur" min="0.12" max="0.5" step="0.02"><output id="seDurV"></output></div>
      <label>Слова</label><div class="se-row"><select id="seWord"></select><button class="se-fav" id="seWordFav">♡</button></div>
      <label data-for="seDim">Несказанные</label><div class="se-row" data-for="seDim"><input type="range" id="seDim" min="10" max="80" step="5"><output id="seDimV"></output></div>
     </div>
     <div class="se-group" id="gFx">
      <div class="se-sec">Эффекты</div>
      <label>Тень</label><div class="se-row"><input type="range" id="seShadow" min="0" max="80" step="5"><output id="seShadowV"></output></div>
      <label>Свечение</label><div class="se-row"><input type="range" id="seGlow" min="0" max="60" step="5"><output id="seGlowV"></output></div>
     </div>
     <div class="se-group" id="gPlace">
      <div class="se-sec">Место</div>
      <label>Высота</label><div class="se-row"><input type="range" id="seY" min="0.2" max="0.88" step="0.01"><output id="seYV"></output></div>
      <label data-for="seLines">Строк</label><select id="seLines" data-for="seLines"><option value="1">1</option><option value="2">2</option></select>
      <label>Слов</label><div class="se-row"><input type="range" id="seWords" min="1" max="10" step="1"><output id="seWordsV"></output></div>
     </div>
    </div>
    <div class="se-btns">
      <button id="seSave" class="pri" title="Сохранить этот стиль">Сохранить</button>
      <button id="seSaveNew" title="Новая плитка с этими настройками">Как новый</button>
      <button id="seApply" title="Показать этот стиль в композиции">Проверить на таймлайне</button>
    </div>`;
  $('psets').after(ed);
  // две колонки без пустот: слева превью, кнопки, «Эффекты», «Место»; справа «Текст», «Анимация». На узкой панели колонки растворяются (display: contents) и порядок задаёт order
  {
    const L = document.createElement('div'), R = document.createElement('div');
    L.className = 'se-l'; R.className = 'se-r';
    ed.appendChild(L); ed.appendChild(R);
    for (const x of [ed.querySelector('.se-view'), ed.querySelector('.se-pvbar'), ed.querySelector('.se-btns'), $('gFx'), $('gPlace')]) L.appendChild(x);
    for (const x of [$('gText'), $('gAnim')]) R.appendChild(x);
    ed.querySelector('.se-grid').remove();
  }

  // своя анимация (pop, karaoke…) не теряется: в списке появляется как «как в стиле»
  const favA = () => { try { return JSON.parse(localStorage.getItem('cc.x.favAnim') || '{}'); } catch (e) { return {}; } };
  const favOrder = (sel, list) => {
    const f = favA()[sel.id] || [];
    return list.filter(([v]) => f.includes(v)).map(([v, n]) => [v, '★ ' + n]).concat(list.filter(([v]) => !f.includes(v)));
  };
  const keep = (sel, list, v) => { list = favOrder(sel, list); opts(sel, list.some(([x]) => x === v) ? list : list.concat([[v, 'как в стиле']])); sel.value = v; paintFav(sel); };
  function paintFav(sel) {
    const b = document.getElementById(sel.id + 'Fav');
    if (!b) return;
    const on = (favA()[sel.id] || []).includes(sel.value);
    b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; b.title = on ? 'Убрать из любимых' : 'В любимые';
  }
  const opts = (sel, list) => { sel.innerHTML = list.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join(''); };
  opts($('seIntro'), INTROS);
  opts($('seWord'), WORDS);

  // пока открыт редактор, пустая лента чата не занимает места (14.11: «очень много пространства занимает»)
  function edOpen() {                         // скрываем чат, только когда редактор действительно на экране (не на другой вкладке)
    setTimeout(() => document.body.classList.toggle('ed-open', !ed.hidden && ed.offsetParent !== null), 0);
  }
  $('mode').addEventListener('click', edOpen);
  $('psets').addEventListener('click', (e) => {
    const b = e.target.closest('.pset');
    if (ed.hidden || !b || !b.dataset.id || e.target.closest('.gear, .fav, .lx-del') || b.dataset.id === baseId) return;
    setTimeout(() => open(b.dataset.id), 0);
  });
  // плитки перерисовывает fillPresets: после неё добавляем шестерёнки
  const GEAR = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/></svg>';
  function addGears() {
    for (const b of $('psets').children) {
      if (!b.dataset.id || b.querySelector('.gear')) continue;
      const g = document.createElement('span');
      g.className = 'gear';
      g.title = 'Настроить стиль';
      g.innerHTML = GEAR;
          g.addEventListener('pointerdown', (e) => e.stopPropagation());   // не начинать перетаскивание плитки
      g.addEventListener('click', (e) => { e.stopPropagation(); open(b.dataset.id); });
      b.appendChild(g);
    }
  }
  // превью новой плитки: ждём, пока AE освободится от живого кадра (иначе makeThumbs выходит сразу)
  window.queueThumbs = async () => { while (thumbsBusy || running) await new Promise((r) => setTimeout(r, 500)); makeThumbs(); };
  const origFill = window.fillPresets;
  /* «Новый стиль» вместо «Мой стиль» (14.11 его слова: «мой стиль переработать… по-другому назвать… краткую и очень понятную инструкцию,
     как добавить новый стиль: я создал субтитры, красиво, и чтобы в будущем повторялись так же») */
  const guide = document.createElement('div');
  guide.id = 'newGuide'; guide.hidden = true;
  guide.innerHTML = `<div class="ng-top"><b>Новый стиль</b><button class="se-x" id="ngClose" title="Закрыть">✕</button></div>
    <div class="ng-way"><span class="ng-n">1</span><div><b>Из готового</b><br>Нажми ⚙ на похожем стиле, поменяй шрифт, цвет, анимацию и нажми «Как новый».</div></div>
    <div class="ng-way"><span class="ng-n">2</span><div><b>Со своего текста</b><br>Сделал красивый текст в After Effects руками? Выдели этот текстовый слой в композиции и нажми кнопку. Шрифт, размер и цвет станут новым стилем, анимация от выбранного стиля «<span id="ngBase"></span>».
      <button id="ngTake" class="ng-btn">Взять с выделенного слоя</button></div></div>
    <div class="ng-foot">Новый стиль появится плиткой со звёздочкой и будет выбран. Лишний убирается ✕ на плитке.</div>`;
  $('psets').after(guide);
  const gcss = document.createElement('style');
  gcss.textContent = `#newGuide { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--field); font-size: 12px; color: var(--soft); }
  #newGuide[hidden] { display: none; }
  #newGuide .ng-top { display: flex; align-items: center; justify-content: space-between; color: var(--text); font-size: 12.5px; }
  #newGuide .ng-way { display: flex; gap: 10px; line-height: 1.45; }
  #newGuide .ng-way b { color: var(--text); }
  #newGuide .ng-n { flex: none; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: rgba(var(--g-rgb), .2); color: var(--accent); font: 700 11px var(--sans); }
  #newGuide .ng-btn { margin-top: 8px; height: 28px; padding: 0 12px; border-radius: 8px; border: 0; background: var(--accent); color: var(--accent-ink); font: 700 12px var(--sans); }
  #newGuide .ng-foot { font-size: 11px; color: var(--muted); }
  #newGuide .se-x { width: 24px; height: 24px; padding: 0; border-radius: 7px; border: 1px solid var(--line); background: transparent; color: var(--muted); }
  .pset.add .pv { display: grid; place-items: center; font: 300 26px/1 var(--sans); color: var(--accent); }`;
  document.head.appendChild(gcss);
  function newTile() {
    const m = $('psets').querySelector('.pset.add');
    if (!m || m.dataset.ng) return;
    const n = m.cloneNode(false);                // без старого обработчика «сразу взять со слоя»
    n.dataset.ng = '1';
    n.title = 'Как сделать свой стиль';
    n.innerHTML = '<span class="pv">+</span><b>Новый стиль</b>';
    n.title = 'Собрать свой стиль';
    n.addEventListener('click', () => openNew());
    m.replaceWith(n);
  }
  window.fillPresets = function () { origFill(); addGears(); newTile(); if (window.ccTileStill) window.ccTileStill(); };
  addGears();
  newTile();

  async function fontsInAE() {
    if (have) return have;
    try {                                        // cc_fonts отдаёт до 60 имён на запрос: спрашиваем по семействам
      have = new Set();
      for (const q of new Set(FONTS.map(([ps]) => ps.split('-')[0]))) for (const f of (await host('fonts', { q })).fonts || []) have.add(f);
    } catch (e) { have = null; }
    return have;
  }

  let isNew = false;
  const GLOW_PER_PERCENT = .6 / 25;
  function glowPercent(glow) {
    if (!glow) return 0;
    const slider = $('seGlow'), step = +slider.step;
    const percent = Math.round((glow.intensity || .35) / GLOW_PER_PERCENT / step) * step;
    return Math.max(step, Math.min(+slider.max, percent));
  }
  // 14.11 его слова: «когда нажимаешь новый стиль, первая строка «новый», вторая «стиль»… ощущение, что создаёшь новый, а не редактируешь готовый».
  // Чистая основа: белый Tactic Bold заглавными, вход из блюра, без градиента, свечения и второй строки
  const NEUTRAL = { font: 'TacticSansExd-Bld', size: 72, leading: 79, tracking: 0, upper: true, fill: '#ffffff', key: '#ffffff', accent: '#ffd25e',
    gradient: null, glow: null, line2: null, keyFont: null, intro: 'blur', introDur: 0.28, introBlur: 12, introScale: 96, introRise: 8, word: 'none',
    soft: { opacity: 45, distance: 3, blur: 14 }, lines: 2, lineChars: 18, maxWords: 2, maxChars: 36, boxW: 0.8, boxH: 0.16, y: 0.65 };
  async function open(id, asNew) {
    const p = asNew ? Object.assign({}, AE.preset(id), NEUTRAL) : AE.preset(id);
    baseId = id;
    isNew = !!asNew;
    ed.classList.toggle('is-new', isNew);
    draft = Object.assign({}, p);
    $('seName').textContent = 'Стиль · ' + (p.name || p.id);
    const fs0 = await fontsInAE();
    const list = FONTS.filter(([ps]) => !fs0 || !fs0.size || fs0.has(ps));
    if (!list.some(([ps]) => ps === p.font)) list.unshift([p.font, p.font]);
    opts($('seFont'), list);
    $('seFont').value = p.font;
    $('seSize').value = p.size || 64;
    $('seTrack').value = p.tracking || 0;
    $('seLead').value = p.leading ? Math.round(p.leading / (p.size || 64) * 100) : 120;   // 120 % = как AE сам ставит
    $('seUpper').checked = !!p.upper;
    opts($('seL2Font'), [['', 'как первая']].concat(list));
    $('seL2Font').value = p.line2 && p.line2.font ? p.line2.font : '';
    $('seL2Size').value = p.line2 && p.line2.scale ? Math.round(p.line2.scale * 100) : 100;
    fillWas = null;
    $('seL2Color').value = p.line2 && p.line2.color ? p.line2.color : (p.gradient ? p.gradient[0] : p.fill || '#ffffff');
    $('seFill').value = p.gradient ? p.gradient[0] : p.fill || '#ffffff';
    $('seAccent').value = p.key || p.accent || '#ffffff';
    $('seGlow').value = glowPercent(p.glow);
    $('seDim').value = p.dim === undefined ? 40 : p.dim;
    $('seShadow').value = p.soft ? p.soft.opacity || 45 : 0;
    keep($('seIntro'), INTROS, p.intro || 'none');
    $('seDur').value = p.introDur || 0.3;
    keep($('seWord'), WORDS, p.word || 'none');
    $('seY').value = p.y || 0.65;
    $('seLines').value = String(p.lines || 1);
    $('seWords').value = Math.min(10, p.maxWords || 6);
    $('seSave').disabled = !p.mine && !isNew;    // готовые стили не перезаписываем: правка = «Как новый»
    $('seSave').textContent = isNew ? 'Создать стиль' : 'Сохранить';
    $('seSaveNew').hidden = isNew;
    if (isNew) $('seName').textContent = 'Новый стиль';
    $('seSave').title = p.mine ? 'Сохранить этот стиль' : 'Готовый стиль не меняется: сохрани как новый';
    showVals();
    ed.hidden = false;
    window.ccHold = true;
    edOpen();                        // плитки (makeThumbs) ждут, пока редактор открыт
    ed.scrollIntoView({ block: 'nearest' });
    onEdit();
  }

  function read() {
    const d = Object.assign({}, draft);
    d.font = $('seFont').value;
    d.size = +$('seSize').value;
    d.upper = $('seUpper').checked;
    // 14.11 его слова: «интервал у текста тоже можно было настроить… у тебя большеват». Буквы = tracking AE, строки = leading в % от размера
    d.tracking = +$('seTrack').value;
    const lead = +$('seLead').value;
    d.leading = lead === 120 ? undefined : Math.round(d.size * lead / 100);
    d.fill = $('seFill').value;
    // 14.11 его слова: «поставил цвет красный… не всё красное, а часть… и на таймлайне цвета нет». Градиент Ramp в AE перекрывает все цвета:
    // свой цвет текста = градиент из него (сверху светлее, снизу темнее); свой цвет ключевых или второй строки = градиент снимается
    const lc = (x) => String(x || '').toLowerCase();
    const l2col = lc($('seL2Color').value) !== lc(d.fill) ? $('seL2Color').value : undefined;
    if (draft.gradient) {
      const keyChanged = lc($('seAccent').value) !== lc(draft.key || draft.accent || '#ffffff');
      if (keyChanged || l2col) d.gradient = null;
      else if (lc(d.fill) !== lc(draft.gradient[0])) d.gradient = [d.fill, shade(d.fill, 0.22)];
    }
    // 2-я строка своим шрифтом и размером (14.11: «монтаж больше, а за пять меньше и light»)
    const l2f = $('seL2Font').value, l2s = +$('seL2Size').value / 100;
    d.line2 = l2f || l2s !== 1 || l2col ? { font: l2f || undefined, scale: l2s, color: l2col } : null;   // вторая строка и меньше, и больше первой, свой цвет (14.11)
    d.key = $('seAccent').value;                 // цвет ключевых слов (у «Акцент цветом» и слова сейчас тоже)
    if (draft.accent === draft.key) d.accent = d.key;
    // пара «тонкий + жирный»: другое семейство шрифта рвёт пару, жирное ключевое тогда убираем
    if (draft.keyFont && d.font.split('-')[0] !== draft.keyFont.split('-')[0]) d.keyFont = null;
    const gl = +$('seGlow').value;
    d.glow = gl === glowPercent(draft.glow) ? draft.glow : gl ? Object.assign(
      { threshold: 60, radius: 26 }, draft.glow, { intensity: gl * GLOW_PER_PERCENT }
    ) : null;
    d.dim = +$('seDim').value;
    const sh = +$('seShadow').value;
    d.soft = sh ? Object.assign({ distance: 3, blur: 14 }, draft.soft, { opacity: sh }) : null;   // обводку и жёсткую тень своего стиля не трогаем
    d.intro = $('seIntro').value;
    d.introDur = +$('seDur').value;
    if (d.intro === 'blur' && !d.introBlur) { d.introBlur = 14; d.introScale = 96; }
    d.word = $('seWord').value;
    if (d.word === 'highlight') d.accent = d.key;   // «Слово цветом»: сказанное слово цветом ключевых
    d.y = +$('seY').value;
    // 14.11 проверка настроек: «Размер» упирался в рамку boxW/boxH (ccFit ужимал обратно) и на многих стилях ничего не менял. Рамка растёт с размером.
    const b0 = AE.preset(baseId), r0 = d.size / (b0.size || 64);
    d.boxW = Math.min(0.86,   // не шире сейф-зоны Reels (поля по 7 %)
      Math.round((b0.boxW || 0.56) * r0 * 1000) / 1000);
    d.boxH = Math.min(0.3, Math.round((b0.boxH || 0.11) * r0 * 1000) / 1000);
    d.lines = d.intro === 'rise' ? 1 : +$('seLines').value;
    d.maxWords = +$('seWords').value;
    if (d.lines === 2 && !d.lineChars) d.lineChars = 20;
    if (d.lines === 2 && d.lineChars && (d.maxChars || 0) < d.lineChars * 2) d.maxChars = d.lineChars * 2;
    if (d.lines === 1) d.maxChars = Math.min(d.maxChars || 21, 21);     // одна строка вертикали: до 21 знака
    return d;
  }
  function showVals() {
    $('seSizeV').textContent = $('seSize').value;
    $('seL2SizeV').textContent = $('seL2Size').value + '%';
    $('seTrackV').textContent = $('seTrack').value;
    $('seLeadV').textContent = $('seLead').value + '%';
    $('seShadowV').textContent = +$('seShadow').value ? $('seShadow').value + '%' : 'нет';
    $('seDurV').textContent = (+$('seDur').value).toFixed(2) + ' с';
    $('seYV').textContent = Math.round($('seY').value * 100) + '%';
    $('seWordsV').textContent = 'до ' + $('seWords').value;
    $('seGlowV').textContent = +$('seGlow').value ? $('seGlow').value + '%' : 'нет';
    $('seDimV').textContent = $('seDim').value + '%';
  }

  /* ---------- живое превью (14.11, его просьба: «каждое изменение рендерится, долго… чтобы изменения видны сразу без рендера»).
     Та же анимация, что ставит host.jsx cc_captions (вход, слова, ключевые, тень, свечение, рамка ccFit), только в HTML: сразу и чётко.
     Свечение и тень AE в CSS не 1:1, поэтому рядом кнопка «Кадр из AE»: точный кадр тем же рендером, что у плиток. ---------- */
  const fontCss = document.createElement('style');
  document.head.appendChild(fontCss);
  const faced = new Set();
  const fam = (ps) => {
    const full = (FONTS.find(([x]) => x === ps) || [ps, ps])[1];
    if (!faced.has(ps)) { faced.add(ps); fontCss.textContent += `@font-face{font-family:"cc-${ps}";src:local("${ps}"),local("${full}")}`; }
    return `"cc-${ps}", "${full}", sans-serif`;
  };
  const shade = (hex, t) => '#' + hex.replace('#', '').match(/../g).map((h) => Math.round(parseInt(h, 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
  const eo = (x) => { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  let live = null, raf = 0;
  // 14.11 его слова: «сохранил как новый пресет, появляется без отображения». Кадр AE для плитки рисуется только после закрытия
  // редактора (минуты), поэтому плитка без кадра сразу получает тот же HTML-кадр в покое; кадр AE потом его заменит (showThumb).
  function tileStill(b, p) {
    const pv = b.querySelector('.pv');
    if (!pv || pv.querySelector('img') || !pv.offsetWidth) return;
    const stage = document.createElement('div');
    stage.className = 'se-stage';
    stage.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:420px;transform-origin:0 0;pointer-events:none;' +
      'transform:scale(' + (pv.offsetWidth / 1080) * 1.18 + ') translate(' + (-1080 * 0.18 / 2 / 1.18) + 'px,' + (-420 * 0.18 / 2 / 1.18) + 'px)';
    const c = capBuild(p);
    c.el.style.cssText += ';position:absolute;left:540px;top:210px;white-space:nowrap;text-align:center';
    stage.appendChild(c.el);
    pv.innerHTML = '';
    pv.appendChild(stage);
    const fit = () => {
      const k = Math.min(1, 1080 * (p.boxW || 0.56) / c.el.offsetWidth, 1920 * (p.boxH || 0.11) / c.el.offsetHeight);
      c.el.style.transform = `translate(-50%, -50%) scale(${k})`;
      c.el.style.filter = c.sh;
    };
    fit();
    document.fonts.load(c.el.style.font).then(fit).catch(() => {});
  }
  window.ccTileStill = () => {
    for (const b of $('psets').children) if (b.dataset.id && !b.querySelector('.pv img')) try { tileStill(b, AE.preset(b.dataset.id)); } catch (e) {}
  };
  setTimeout(window.ccTileStill, 0);
  function liveBuild() {
    const p = read(), stage = $('seStage'), c = capBuild(p), el = c.el, words = c.words, lines = c.lines;
    stage.innerHTML = '';
    stage.appendChild(el);
    afterBuild(p, el, words, lines, c.sh);
  }
  function capBuild(p) {
    // новый стиль: слов в превью столько, сколько на ползунке «Слов» (14.11 его вопрос: «если он захочет много слов… как это реализовать?»)
    const ws = (isNew ? 'Новый стиль для твоих субтитров без лишних слов'.split(' ').slice(0, Math.max(1, p.maxWords || 2)) : SAMPLE).map((w, i) => ({ n: i + 1, w, s: i * 0.28, e: i * 0.28 + 0.25 }));
    const cap = AE.group(ws, p, { keys: [3] })[0];
    if (isNew && (p.maxWords || 2) === 2 && (p.lines || 1) > 1 && p.intro !== 'rise') cap.lines = ['Новый', 'стиль'];   // две строки, чтобы сразу было видно обе
    const el = document.createElement('div');
    el.className = 'se-cap';
    el.style.font = `${p.size || 80}px/${p.leading ? p.leading / (p.size || 80) : 1.2} ${fam(p.font || 'Montserrat-Black')}`;
    el.style.letterSpacing = ((p.tracking || 0) / 1000) + 'em';
    el.style.color = p.fill || '#ffffff';
    if (p.gradient) {                          // градиент перекрывает цвет слов, как Gradient Ramp в AE
      el.style.backgroundImage = `linear-gradient(${p.gradient[0]}, ${p.gradient[1]})`;
      el.style.webkitBackgroundClip = 'text';
      el.style.color = 'transparent';
    }
    const words = [], lines = [];
    let wi = 0;
    for (const line of cap.lines || [cap.text]) {
      const ln = document.createElement('span');
      ln.className = 'ln';
      line.split(' ').forEach((tok, j) => {
        if (j) ln.appendChild(document.createTextNode(' '));
        const w = cap.words[wi] || { t: 0 }, sp = document.createElement('span');
        sp.className = 'w';
        sp.textContent = p.upper ? tok.toUpperCase() : tok;
        if (w.key && !p.gradient && String(p.key || p.accent || '#ffe14d').toLowerCase() !== String(p.fill || '#ffffff').toLowerCase()) sp.style.color = p.key || p.accent || '#ffe14d';
        if (w.key && p.keyFont) sp.style.fontFamily = fam(p.keyFont);
        words.push({ el: sp, t: w.t || 0, i: wi++ });
        ln.appendChild(sp);
      });
      if (lines.length === 1 && p.line2) {          // вторая строка: свой размер и шрифт, как в AE (characterRange)
        if (p.line2.scale) ln.style.fontSize = (p.line2.scale * 100) + '%';
        if (p.line2.font) ln.style.fontFamily = fam(p.line2.font);
        if (p.line2.color && !p.gradient) ln.style.color = p.line2.color;
      }
      lines.push(ln);
      el.appendChild(ln);
    }
    if (p.intro === 'rise') el.style.clipPath = `inset(${-Math.round((p.size || 80) * 0.25)}px)`;
    const sh = [];
    if (p.glow) {
      const radius = (p.glow.radius || 30) * .5;
      const intensity = p.glow.intensity || .35;
      // CSS alpha caps at 1, so a second pass supplies the extra glow.
      const halo = alpha => `drop-shadow(0 0 ${radius}px rgba(255,255,255,${Math.min(1, alpha)}))`;
      sh.push(halo(intensity));
      if (intensity > 1) sh.push(halo(intensity - 1));
    }
    if (p.soft) sh.push(`drop-shadow(0 ${p.soft.distance === undefined ? 3 : p.soft.distance}px ${(p.soft.blur || 14) * 0.6}px rgba(0,0,0,${(p.soft.opacity || 45) / 100}))`);
    return { el, words, lines, sh: sh.join(' ') };
  }
  function afterBuild(p, el, words, lines, shStr) {
    const k = Math.min(1, 1080 * (p.boxW || 0.56) / el.offsetWidth, 1920 * (p.boxH || 0.11) / el.offsetHeight);
    // анимацию сначала, только если правка её меняет (проверка 14.11: на каждом движении «Размера» был виден первый кадр входа)
    const anim = JSON.stringify([p.intro, p.introDur, p.word, p.maxWords, p.lines, p.upper, p.font]);
    live = { p, el, words, lines, k, sh: shStr, T: Math.max(...words.map((w) => w.t)) + 1.6, anim,
      t0: live && live.anim === anim ? live.t0 : performance.now(),
      w: el.offsetWidth * k, h: el.offsetHeight * k };
    window.ccLive = live;                      // для проверки снаружи (claudecut-test)
    // шрифт грузится лениво: пока его нет, ширина меряется по запасному, рамка (ccFit) выходит неверной. Перемеряем после загрузки.
    const fonts = [el.style.font].concat(p.keyFont ? [`${p.size || 80}px ${fam(p.keyFont)}`] : [], p.line2 && p.line2.font ? [`${p.size || 80}px ${fam(p.line2.font)}`] : []);
    Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => []))).then(() => {
      if (!live || live.el !== el) return;
      live.k = Math.min(1, 1080 * (p.boxW || 0.56) / el.offsetWidth, 1920 * (p.boxH || 0.11) / el.offsetHeight);
      live.w = el.offsetWidth * live.k; live.h = el.offsetHeight * live.k;
      layout();
    });
    layout();
    paintFrame(performance.now());
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function layout() {
    // 15.11 Mac: размеры без масштаба панели (offsetWidth). Через getBoundingClientRect / zoom при масштабе ≠ 100 % текст
    // в полосе вылезал за край, а мини-кадр был выше полосы
    const pv = $('sePv'), r = { width: pv.offsetWidth, height: pv.offsetHeight }, z = 1;
    if (!r.width) return;
    $('seStage').style.transform = `scale(${r.width / z / 1080})`;
    $('sePhone').style.height = (r.height / z) + 'px';
    $('sePhone').style.width = (r.height / z * 9 / 16) + 'px';
    if (live) {
      const ph = $('sePhone'), pw = r.height / z * 9 / 16;
      ph.querySelectorAll('.se-mini').forEach((x) => x.remove());
      const mini = live.el.cloneNode(true);       // снимок субтитра в покое, уменьшенный до ширины мини-кадра
      mini.className = 'se-cap se-mini';
      mini.style.opacity = 1;
      mini.style.filter = (document.documentElement.classList.contains('pvlight') ? 'invert(1) hue-rotate(180deg) ' : '') + live.sh;   // на белой подложке текст чёрный
      mini.style.top = (live.p.y || 0.65) * 100 + '%';
      mini.style.transform = `translate(-50%, -50%) scale(${pw / 1080 * live.k})`;
      for (const w of mini.querySelectorAll('.w, .ln')) { w.style.opacity = ''; w.style.filter = ''; w.style.transform = ''; w.style.scale = ''; }
      ph.appendChild(mini);
      const bar = $('seBar');
      bar.style.top = (live.p.y || 0.65) * 100 + '%';
      bar.style.height = Math.max(3, live.h / 1920 * 100) + '%';
      bar.style.left = bar.style.right = Math.max(4, (1 - live.w / 1080) * 50) + '%';
    }
  }
  if (window.ResizeObserver) new ResizeObserver(() => { if (!ed.hidden) layout(); }).observe($('sePv'));
  // 14.11 его просьба: «перетаскивание субтитров по превью». Тянешь текст на превью или полоску в мини-кадре вверх-вниз: меняется «Высота»
  function dragY(el, toY) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || $('sePv').classList.contains('ae')) return;
      e.preventDefault();
      const y0 = +$('seY').value, start = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (er) {}   // мышь может уйти с превью, ведём дальше
      el.classList.add('se-drag');
      const mv = (ev) => {
        const s = $('seY'), v = Math.min(+s.max, Math.max(+s.min, toY(ev, y0, start)));
        if (Math.abs(v - +s.value) < 0.005) return;
        s.value = v.toFixed(2); s.dispatchEvent(new Event('input'));
      };
      const end = () => { el.classList.remove('se-drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    });
  }
  // мини-кадр 9:16: куда ткнул, туда и встали субтитры
  dragY($('sePhone'), (ev) => { const r = $('sePhone').getBoundingClientRect(); return (ev.clientY - r.top) / r.height; });
  // полоса превью: сдвиг мыши в долях высоты кадра (полоса = 400 из 1920 точек)
  // 14.11 его слова: «положение субтитров менялось только… когда нажимаешь на карточку в кадре». Большое превью высоту не двигает,
  // щелчок по нему и малозаметная кнопка проигрывают анимацию заново
  let autoplay = false;
  try { autoplay = localStorage.getItem('cc.x.autoplay') === '1'; } catch (e) {}
  const kick = () => { if (!raf && live && !ed.hidden) raf = requestAnimationFrame(frame); };
  const replay = () => { if (live) { live.t0 = performance.now(); kick(); } };
  const LOOP = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5a5 5 0 0 1 8.6-3.4L13 5.5"/><path d="M13 2.5v3h-3"/><path d="M13 8.5a5 5 0 0 1-8.6 3.4L3 10.5"/><path d="M3 13.5v-3h3"/></svg>';
  const PAUSE = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><rect x="4" y="3.5" width="2.8" height="9" rx=".7"/><rect x="9.2" y="3.5" width="2.8" height="9" rx=".7"/></svg>';
  function paintAuto() {
    const b = $('seReplay');
    b.innerHTML = autoplay ? PAUSE : LOOP;
    b.classList.toggle('on', autoplay);
    b.title = autoplay ? 'Остановить повтор' : 'Повторять по кругу';
  }
  paintAuto();
  $('sePv').addEventListener('click', (e) => { if (!$('sePv').classList.contains('ae')) replay(); });
  $('seReplay').addEventListener('click', (e) => {
    e.stopPropagation();
    autoplay = !autoplay;
    try { localStorage.setItem('cc.x.autoplay', autoplay ? '1' : '0'); } catch (er) {}
    paintAuto();
    if (autoplay) replay();
  });
  function frame(now) {
    raf = 0;
    if (!live || ed.hidden) return;
    if (!paintFrame(now)) raf = requestAnimationFrame(frame);
  }
  function paintFrame(now) {
    // 14.11 его слова: «изначально автопроигрывание выключено… проигрывалось один раз и останавливалось». Без автоповтора держим последний кадр
    const el = Math.max(0, (now - live.t0) / 1000);
    const done = ed.classList.contains('tour-static-preview') || (!autoplay && el >= live.T - 0.05);
    const p = live.p, t = done ? live.T - 0.05 : el % live.T, D0 = t + 1 / 30, ID = p.introDur || 0.3, e = eo(D0 / ID);
    let op = 1, blur = 0, sc = 100, dy = 0;
    if (p.intro === 'blur') {
      const S0 = p.introScale || 96;
      op = 0.4 + 0.6 * eo(D0 / (ID * 0.7)); blur = (p.introBlur || 14) * (1 - e); sc = S0 + (100 - S0) * e; dy = (p.introRise || 0) * (1 - e);
    } else if (p.intro === 'fade') op = 0.4 + 0.6 * e;
    else if (p.intro === 'zoom') { const Z = p.zoomFrom || 72; op = 0.4 + 0.6 * eo(D0 / (ID * 0.7)); sc = Z + (100 - Z) * e; }
    else if (p.intro === 'drop') { op = 0.4 + 0.6 * eo(D0 / (ID * 0.7)); dy = -(p.introRise || 36) * (1 - e); }
    else if (p.intro === 'slide') { const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; dy = 40 * (1 - sm(t / 0.2)); op = Math.min(1, t / 0.14); }
    else if (p.intro === 'pop') { const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; sc = t < 0.07 ? 72 + 36 * t / 0.07 : 108 - 8 * sm((t - 0.07) / 0.1); }
    live.el.style.opacity = op;
    live.el.style.transform = `translate(-50%, -50%) translateY(${dy}px) scale(${live.k * sc / 100})`;
    live.el.style.filter = (blur > 0.05 ? `blur(${blur * 0.5}px) ` : '') + live.sh;
    if (p.intro === 'rise') live.lines.forEach((ln, i) => { ln.style.transform = `translateY(${(p.size || 80) * 1.3 * (1 - eo((D0 + 0.03 - i * 0.06) / ID))}px)`; });
    for (const w of live.words) {
      let o = 1, b = 0, y = 0, d = t - w.t;
      if (p.word === 'glow' || p.word === 'karaoke') {
        if (w.i === 0) d = Math.max(d, 0.12);
        o = 1 - (1 - (p.dim === undefined ? 40 : p.dim) / 100) * (1 - eo(d / 0.12));
      } else if (p.word === 'reveal' || p.word === 'highlight' || p.word === 'type') {
        let n = -1; for (const x of live.words) if (t >= x.t) n = x.i;
        const f = n < 0 ? 0 : Math.min(1, (t - live.words[n].t) / 0.09);
        if (p.word === 'reveal') { const sel = w.i > n ? 1 : w.i === n ? 1 - f : 0; o = 1 - sel; y = 28 * sel; w.el.style.scale = String(1 - 0.2 * sel); }
        else if (p.word === 'type') { const all = live.words.reduce((a, x) => a + x.el.textContent.length, 0), dur = Math.min(0.6, live.T * 0.7);
          let before = 0; for (const x of live.words) { if (x === w) break; before += x.el.textContent.length; } o = (t / dur) * all >= before + 0.5 ? 1 : 0; }
        else { const now = w.i === n; w.el.style.color = now ? (p.accent || p.key || '#ffe14d') : ''; w.el.style.scale = now ? String((p.wordScale || 112) / 100) : '1'; }
      } else if (p.word === 'blurword') {
        if (w.i === 0) d = Math.max(d, D0 - 0.05);
        const sel = 1 - eo((d + 0.05) / (p.wordDur || 0.22));
        o = 1 - sel; b = (p.wordBlur || 10) * sel; y = (p.wordRise === undefined ? 14 : p.wordRise) * sel;
      }
      w.el.style.opacity = o;
      w.el.style.filter = b > 0.05 ? `blur(${b * 0.5}px)` : '';
      w.el.style.transform = y ? `translateY(${y}px)` : '';
    }
    return done;
  }
  // что не действует в этом режиме, прячем (14.11 проверка: «Несказанные» работают только у «Сказанное загорается»,
  // «Скорость» не нужна без появления, «Строк» у «Снизу из-под края» всегда 1, цвет ключевых перекрывает градиент)
  function sync() {
    const hide = (id, h) => { for (const x of ed.querySelectorAll(`[data-for="${id}"]`)) x.toggleAttribute('data-hide', h); };
    hide('seDur', $('seIntro').value === 'none');
    hide('seDim', !['glow', 'karaoke'].includes($('seWord').value));
    hide('seLines', $('seIntro').value === 'rise');
    hide('seLead', $('seIntro').value === 'rise' || $('seLines').value === '1');
    hide('seL2', $('seIntro').value === 'rise' || $('seLines').value === '1');
    $('seKeyBox').classList.remove('off');
  }
  function onEdit() {
    seq++;                                     // кадр из AE по старым настройкам больше не нужен
    $('sePv').classList.remove('ae', 'play', 'wait');
    $('seAE').classList.remove('on');
    $('seSt').textContent = '';
    $('seNote').textContent = 'Живое превью, без рендера';
    sync();
    liveBuild();
  }
  $('seAE').addEventListener('click', () => {
    if ($('seAE').classList.contains('on')) { onEdit(); return; }   // второй щелчок: назад к живому
    $('seNote').textContent = 'Точный кадр из After Effects';
    renderStill();
  });
  if (document.fonts) document.fonts.ready.then(() => { if (!ed.hidden) liveBuild(); });

  // 14.11 его правка: «не видно, как будет выглядеть шрифт… чтобы было видно, как будет появляться субтитр».
  // Причина первого: превью ждало, пока панель перерисует видео всех плиток (минуты). Теперь плитки ждут редактор (window.ccHold в main.js).
  // Сначала кадр после входа (секунда-две), следом в том же рендере кадры анимации → видео по кругу с паузой в конце.
  async function renderStill() {
    const my = ++seq;
    while (window.ccThumbNow || running) { await new Promise((r) => setTimeout(r, 300)); if (my !== seq) return; }
    const p = read();
    $('sePv').classList.add('wait', 'ae');
    $('seAE').classList.add('on');
    $('seSt').textContent = 'рендер в After Effects…';
    const tmp = os.tmpdir(), stamp = Date.now();
    for (const f of fs.readdirSync(tmp)) if (/^clodexcut-ae-style-\d+/.test(f)) try { fs.rmSync(path.join(tmp, f), { recursive: true, force: true }); } catch (e) {}
    const out = path.join(tmp, 'clodexcut-ae-style-' + stamp + '.png'), raw = out + '.raw.png', clip = out.replace(/\.png$/, '.mp4');
    const dir = path.join(tmp, 'clodexcut-ae-style-' + stamp + '-f');
    fs.mkdirSync(dir, { recursive: true });
    const long = p.word === 'blurword' || p.word === 'glow';            // слова идут по фразе до ~2 с, вход блоком за ~0,5 с
    const step = long ? 1 / 12 : 1 / 20, N = long ? 24 : 20;   // AE пишет ~2 кадра в секунду: так анимация готова за 10–12 с
    const y = Math.round((p.y || 0.65) * 1920), crop = `crop=1080:420:0:${Math.max(0, Math.min(1500, y - 210))},scale=432:-2`;
    const ff = (args) => new Promise((resolve, reject) => PLAT.ffExecFile('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { windowsHide: true }, (e) => (e ? reject(e) : resolve())));
    window.ccEdNow = true;
    try {
      const ws = SAMPLE.map((w, i) => ({ n: i + 1, w, s: i * 0.28, e: i * 0.28 + 0.25 }));
      const cap = Object.assign(AE.group(ws, p, { keys: [3] })[0], { end: 2 });
      const time = p.word === 'blurword' ? 1.4 : p.word === 'glow' ? 0.62 : 0.6;
      try {
        await host('preview', { preset: p, captions: [cap], time, file: raw, frames: N, step, dir: dir.split(path.sep).join('/'),
          bg: path.join(EXT_DIR, 'assets', 'preview-bg-minimal.jpg') });
        await waitFile(raw, 150);
        if (my === seq) {                                               // кадр сразу, не дожидаясь анимации
          await ff(['-i', raw, '-vf', crop, '-y', out]);
          $('seImg').src = require('url').pathToFileURL(out).href;
          $('sePv').classList.remove('play');
          $('sePv').classList.remove('wait');
          $('seSt').textContent = 'так будет в AE · анимация…';
        }
        await waitFile(path.join(dir, 'f' + (N - 1) + '.png'), 600);   // AE пишет кадры по очереди; комп убираем только после последнего
      } finally { await host('preview_done').catch(() => {}); window.ccEdNow = false; }
      if (my !== seq) return;
      await ff(['-framerate', String(Math.round(1 / step)), '-i', path.join(dir, 'f%02d.png'), '-vf', crop + ',tpad=stop_mode=clone:stop_duration=0.9,format=yuv420p',
        '-r', '30', '-c:v', 'libx264', '-crf', '20', '-movflags', '+faststart', '-y', clip]);
      if (my !== seq) return;
      const v = $('seVid');
      v.src = require('url').pathToFileURL(clip).href;
      v.oncanplay = () => { if (my === seq) { $('sePv').classList.add('play'); $('seSt').textContent = 'так будет в AE'; v.play().catch(() => {}); } };
    } catch (e) { if (my === seq) { add('msg err', esc('Превью стиля: ' + e.message)); $('seSt').textContent = ''; } }
    finally {
      window.ccEdNow = false;
      try { fs.unlinkSync(raw); } catch (e) {}
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
      if (my === seq) $('sePv').classList.remove('wait');
    }
  }

  for (const id of ['seFont', 'seSize', 'seTrack', 'seLead', 'seL2Font', 'seL2Size', 'seL2Color', 'seUpper', 'seFill', 'seAccent', 'seShadow', 'seIntro', 'seDur', 'seWord', 'seY', 'seLines', 'seWords', 'seGlow', 'seDim']) {
    $(id).addEventListener('input', () => { showVals(); onEdit(); });
    $(id).addEventListener('change', () => { showVals(); onEdit(); });
  }
  // цвет второй строки идёт за цветом текста, пока его не поменяли отдельно (иначе «всё красное» давало белую вторую строку)
  let fillWas = null;
  $('seFill').addEventListener('focus', () => { fillWas = $('seFill').value; });
  $('seFill').addEventListener('input', () => {
    const prev = fillWas || (draft && (draft.gradient ? draft.gradient[0] : draft.fill)) || '#ffffff';
    if ($('seL2Color').value.toLowerCase() === prev.toLowerCase()) $('seL2Color').value = $('seFill').value;
    fillWas = $('seFill').value;
  }, true);
  for (const [id, list] of [['seIntro', INTROS], ['seWord', WORDS]]) {
    $(id + 'Fav').addEventListener('click', () => {
      const f = favA(), v = $(id).value, cur = f[id] || [];
      f[id] = cur.includes(v) ? cur.filter((x) => x !== v) : cur.concat([v]);
      try { localStorage.setItem('cc.x.favAnim', JSON.stringify(f)); } catch (e) {}
      keep($(id), list, v);
    });
    $(id).addEventListener('change', () => paintFav($(id)));
  }
  $('seClose').addEventListener('click', () => { ed.hidden = true; edOpen(); seq++; window.ccHold = false; $('seVid').pause(); });

  // в файл кладём только отличия от исходного стиля (base), остальное он унаследует
  function diff(p) {
    const base = AE.preset(draft.mine && draft.base ? draft.base : baseId), out = {};
    for (const k of Object.keys(p)) {
      if (['id', 'name', 'tip', 'mine', 'base'].includes(k)) continue;
      if (JSON.stringify(p[k]) !== JSON.stringify(base[k])) out[k] = p[k] === undefined ? null : p[k];
    }
    return out;
  }
  function save(asNew) {
    const p = read(), src = AE.preset(baseId);
    if (!asNew && !src.mine) return;   // 15.11: setRunning(null) включает «Сохранить» и у готового стиля, он затирался
    const base = src.mine && src.base ? src.base : baseId;
    const name = asNew ? (isNew ? 'Мой стиль' : 'Мой · ' + (src.name || src.id).replace(/^Мой · /, '')) : src.name;
    let nid = asNew ? name : baseId;
    for (let k = 2; asNew && AE.presets().some((x) => x.id === nid); k++) nid = name + ' ' + k;
    const id = AE.savePreset(Object.assign({ id: nid, name: asNew ? nid : name, tip: 'Свой стиль',
      base, mine: true }, diff(p)));
    presetId = id;
    try { localStorage.setItem('cc.preset', id); } catch (e) {}
    fillPresets();
    queueThumbs();
    open(id);
    add('msg ai done', esc((asNew ? 'Новый стиль «' : 'Сохранил «') + name + '»'));
  }
  $('seSave').addEventListener('click', () => save(isNew));
  // «+ Новый стиль»: тот же редактор, основа = выбранный стиль; собираешь как нравится и «Создать стиль» (14.11)
  window.openNew = () => open(presetId || (AE.presets()[0] || {}).id, true);
  var openNew = window.openNew;
  // «Со слоя»: шрифт, размер, цвет, трекинг с выделенного текстового слоя в композиции (сделал красивый текст сам, взял за основу)
  $('seTake').addEventListener('click', async () => {
    try {
      const st = await host('style_from_selected');
      if (st.font) {
        if (![...$('seFont').options].some((o) => o.value === st.font)) $('seFont').insertAdjacentHTML('afterbegin', `<option value="${st.font}">${esc(st.font)}</option>`);
        $('seFont').value = st.font;
      }
      if (st.size) $('seSize').value = Math.round(st.size);
      if (st.fill) $('seFill').value = st.fill;
      if (st.tracking !== undefined) $('seTrack').value = Math.round(st.tracking / 5) * 5;
      showVals(); onEdit();
      add('hint', esc('Взял со слоя: ' + (st.font || '') + ' ' + Math.round(st.size || 0)));
    } catch (e) { add('msg err', esc('Выдели текстовый слой в композиции: ' + e.message)); }
  });
  $('seReset').addEventListener('click', () => open(baseId, isNew));
  $('seSaveNew').addEventListener('click', () => save(true));
  // «Проверить на таймлайне» (14.11 его слова: «чтобы они вставлялись на секвенцию и видно, как это будет выглядеть уже в самом окне»).
  // Есть субтитры ClodexCut в композиции: перестраиваем их в этот стиль (текст и время те же). Нет: ставим пробный субтитр
  // на 2,5 с от плейхеда и встаём на него, чтобы он был виден в окне композиции. Ctrl+Z в AE убирает.
  $('seApply').addEventListener('click', async () => {
    if (running) return;
    $('seApply').disabled = true;
    try {
      const r = await AE.restyle(host, null, read());
      add('msg ai done', esc(`Стиль у субтитров в «${r.comp}» (${r.made}), текст и время те же`));
    } catch (e) {
      if (!/нет субтитров/i.test(e.message)) { add('msg err', esc(e.message)); $('seApply').disabled = false; return; }
      try {
        const a = await host('active', {});
        if (!a.comp) throw new Error('Открой композицию');
        const p = read(), ws = SAMPLE.map((w, i) => ({ n: i + 1, w, s: i * 0.28, e: i * 0.28 + 0.25 }));
        const start = Math.max(0, Math.min(a.time || 0, (a.duration || 3) - 2.5));
        const cap = Object.assign(AE.group(ws, p, { keys: [3] })[0], { start, end: Math.min(a.duration || start + 2.5, start + 2.5) });
        await host('captions', { comp: a.id, preset: p, captions: [cap], replace: false });
        await new Promise((res) => window.__adobe_cep__.evalScript('app.project.itemByID(' + Number(a.id) + ').time=' + (start + 1.2).toFixed(3), res));
        add('msg ai done', esc(`Пробный субтитр в «${a.comp}» с ${start.toFixed(1)} с. Убрать: Ctrl+Z в After Effects`));
      } catch (e2) { add('msg err', esc(e2.message)); }
    }
    $('seApply').disabled = false;
  });
})();

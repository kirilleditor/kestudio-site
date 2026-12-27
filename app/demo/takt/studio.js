'use strict';
// весь редактор в своём блоке: имена не пересекаются с экраном прохода (index.html), наружу только window.Studio
{
// Редактор «Takt» (08.12): то, что смонтировала нейросеть, человек правит сам, как в CapCut и Premiere.
// Проект P: pieces [{a, b, z}] куски исходника по порядку (a, b секунды исходника, z крупность 1 / 1.3), subs [{s, e, t, acc}]
// по времени ролика, music {file, name, on, vol}, style (id из styles.js). Время дорожек = время готового ролика.
// Главная дорожка магнитная (как в CapCut): кусок короче или длиннее = всё после него сдвигается, субтитры вместе с ним.

// ---------- разметка ----------
const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${d}</svg>`;
const I = {
  undo: SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), redo: SVG('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  cut: SVG('<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 17M8 15.5L20 7"/>'),
  del: SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), text: SVG('<path d="M5 6h14M12 6v13M9 19h6"/>'),
  plus: SVG('<path d="M12 5v14M5 12h14"/>'), file: SVG('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>'), folder: SVG('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>'), minus: SVG('<path d="M5 12h14"/>'), fit: SVG('<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>'),
  vid: SVG('<rect x="3" y="5" width="13" height="14" rx="3"/><path d="M16 10l5-3v10l-5-3"/>'), mus: SVG('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  ai: SVG('<path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>'),
  sty: SVG('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'), edit: SVG('<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="17" cy="6" r="2"/><circle cx="14" cy="18" r="2"/>'),
  plan: SVG('<rect x="3" y="5" width="18" height="14" rx="3"/><rect x="8" y="9" width="8" height="6" rx="1.5"/>'), send: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  exp: SVG('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'), stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>',
  chev: SVG('<path d="M7 10l5 5 5-5"/>'), mic: SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'), check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  arrow: SVG('<path d="M6 3l12 9-5.5 1.2L16 20l-2.6 1.1-3.4-6.7L6 18z"/>'), blade: SVG('<path d="M4 20L20 4M14 4h6v6"/><path d="M4 14l6 6"/>'),
  magnet: SVG('<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z"/><path d="M6 8h4M14 8h4"/>'),
  eye: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  eyeOff: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 4l16 16"/>'),
  lock: SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
};
document.querySelector('.bar .brand').insertAdjacentHTML('beforeend', '<span class="pname" id="pname"></span>');
// фильтр хромакея для окна просмотра: альфа = 1 − 8 × (G − (R + B) / 2), зелёный чуть приглушён (меньше ореола); сборка ключует key.py навыка
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="takt-key" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0.15 0.7 0.15 0 0  0 0 1 0 0  4 -8 4 0 1"/></filter></svg>');
document.querySelector('.bar .win').insertAdjacentHTML('beforebegin', `<button class="export" id="export">${I.exp}Экспорт</button>`);
// Предокно (09.12 его «должно открываться предокно, где ты создаёшь проект, как в премьере или как в CapCut… и только потом окно такта»):
// крупно «Создать новый проект» (окно «Новый проект»: название, где лежит, формат; видео потом в самом проекте), ниже проекты карточками
document.getElementById('s-done').insertAdjacentHTML('beforebegin', `
<section class="home" id="s-home" hidden>
  <div class="hnew" id="hnew"><div class="hn-in">
    <button class="hn-go" id="openv"><i>${SVG('<path d="M12 5v14M5 12h14"/>')}</i><span><b>Создать новый проект</b><small>Название, папка и формат. Видео добавишь уже в проекте: перетащишь в окно или на таймлайн</small></span></button></div></div>
  <div class="hlist"><div class="hhd"><h2>Проекты</h2><button class="link" id="hopen">Открыть проект из папки…</button></div><div class="blist hgrid" id="hgrid"></div></div>
</section>
<section class="st" id="s-studio" hidden>
  <div class="up">
    <aside class="bin" id="bin"></aside>
    <div class="stage"><div class="intro" id="intro" hidden>
      <div class="addv" id="addv" hidden><h2>Как собрать ролик</h2>
        <ol class="hw"><li id="hw1"><b>Материалы в «Проект»</b><span id="hw1s">Видео, где говоришь в камеру, музыка, картинки</span></li>
          <li><b>Опиши ролик в чате</b><span>Настроение, музыка. Можно голосом</span></li>
          <li><b>Смотри, как он собирается</b><span>Прямо на таймлайне</span></li></ol>
        <div class="two"><button class="pick" id="addf">${I.file}Файлы</button><button class="ghost" id="addd">${I.folder}Папка</button></div></div>
      <div class="prog" id="prog" hidden><h2 id="pg-t">Начинаю</h2><div class="track"><i id="pg-f"></i></div><p id="pg-s"></p><b class="pgtm" id="pg-tm" hidden></b><button class="link" id="pg-x">Отменить</button></div></div><div class="screen" id="screen"><div class="kbg" id="kbg"></div><video muted id="sv" playsinline></video><video id="sv2" playsinline muted style="opacity:0"></video><div class="flv" id="flv"></div><div class="trv" id="trv"></div><div class="lays" id="lays"><div class="insv" id="insv"></div><div class="insv gfxv" id="gfxv"></div></div><div class="cap" id="cap"></div><svg class="safe" id="safe" hidden></svg><button class="sbtn" id="b-safe2" title="Показать интерфейс Instagram (9:16) или YouTube (16:9) поверх кадра: важное держи внутри пунктира" aria-pressed="false">${SVG('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 7h10v6h-2v4H7z" stroke-dasharray="2.2 1.8"/>')}Сейф-зона</button><div class="big"><svg viewBox="0 0 24 24">${I.play}</svg></div></div></div>
    <aside class="side">
      <div class="seg tabs" id="tabs"><button data-tab="chat">${I.ai}Нейросеть</button><button data-tab="style">${I.sty}Стиль</button><button data-tab="prop">${I.edit}Свойства</button><button data-tab="proj" class="tproj">${I.vid}Проект</button></div>
      <div class="pane" id="p-chat"><div class="chat" id="chat"></div><div class="chips" id="chips"></div><div class="refbar" id="refbar" hidden></div>
        <form class="ask" id="askf"><button type="button" class="ask-br" id="askbr" aria-haspopup="menu" title="Кто отвечает в чате. Нажми, чтобы выбрать"><span id="asklg" class="asklg"></span>${I.chev}</button>
          <textarea id="askt" rows="1" placeholder="Попроси правку"></textarea><button type="button" class="ask-mic" id="askclip" title="Референс: видео или картинка, что нравится. Можно перетащить в чат, вставить скриншот (Ctrl+V) или ссылку">${SVG('<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7l-7.8 7.8a1.7 1.7 0 0 1-2.4-2.4l7.1-7.1"/>')}</button><button type="button" class="ask-mic" id="askmic" title="Наговорить просьбу голосом (Dictator)">${I.mic}</button><button class="ask-go" id="askb" aria-label="Отправить">${I.send}</button><div class="bmenu" id="bmenu" role="menu" hidden></div></form></div>
      <div class="pane" id="p-style" hidden><h2>Стиль субтитров</h2><p class="m">Меняется во всём ролике сразу</p><div class="styles" id="styles"></div>
        <h2>Стиль графики</h2><p class="m">Для новой графики. Та, что уже стоит, не изменится</p><div class="styles gstyles" id="gstyles"></div></div>
      <div class="pane" id="p-prop" hidden></div>
      <div class="pane" id="p-proj" hidden></div>
    </aside>
  </div>
  <div class="grip" id="grip" title="Потяни вверх, чтобы таймлайн стал больше. Двойной щелчок: на максимум"><i></i></div>
  <div class="tools">
    <div class="g"><div class="seg toolsel" id="toolsel"><button data-tool="sel" title="Выбор (V), как в Premiere. Ещё A, как в CapCut">${I.arrow}Выбор<kbd>V</kbd></button><button data-tool="cut" title="Лезвие (C), как в Premiere: щелчок по клипу режет в этом месте, Shift+щелчок режет все дорожки. Ещё B, как в CapCut">${I.blade}Лезвие<kbd>C</kbd></button></div>
      <span class="sep"></span><button class="t i" id="b-undo" title="Отменить: Ctrl+Z">${I.undo}</button><button class="t i" id="b-redo" title="Вернуть: Ctrl+Shift+Z">${I.redo}</button>
      <span class="sep"></span><button class="t" id="b-split" title="Разрезать на плейхеде: S, Ctrl+K или Ctrl+B">${I.cut}Разрезать</button><button class="t" id="b-del" title="Удалить выбранное: Delete">${I.del}Удалить</button><button class="t" id="b-text" title="Свой текст поверх ролика (на дорожке «Вставки»): T. Субтитры делаются сами, строка «Субтитры» сверху">${I.text}Текст</button><button class="t" id="b-gfx" title="Графика на плейхеде: G">${I.ai}Графика</button></div>
    <div class="g c"><button class="play" id="b-play" aria-label="Играть" title="Играть и стоп: пробел"><svg viewBox="0 0 24 24" id="b-play-i">${I.play}</svg></button><span class="time" id="time"></span></div>
    <div class="g"><button class="t i" id="b-snap" title="Прилипание к плейхеду и склейкам: N" aria-pressed="true">${I.magnet}</button><button class="t i" id="b-link" title="Связь видео и звука. Включена: щелчок выделяет и картинку, и звук куска. Выключена: только то, по чему щёлкнул (так же Alt+щелчок)" aria-pressed="false">${SVG('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')}</button><span class="sep"></span>
      <button class="t i" id="b-zout" title="Отдалить: −">${I.minus}</button><input type="range" class="zr" id="zr" min="0" max="1000" value="0" title="Масштаб таймлайна (Ctrl + колесо)"><button class="t i" id="b-zin" title="Приблизить: =">${I.plus}</button>
      <button class="t" id="b-fit" title="Весь ролик: \">${I.fit}Весь</button><span class="sep"></span><button class="t i" id="b-safe" title="Сейф-зона: ролик с интерфейсом Instagram (9:16) или YouTube (16:9). Важное держи внутри пунктира" aria-pressed="false">${SVG('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 7h10v6h-2v4H7z" stroke-dasharray="2.2 1.8"/>')}</button><span class="sep"></span><button class="t i" id="b-keys" title="Горячие клавиши: ?">?</button></div>
  </div>
  <div class="tlz"><div class="tlhint" id="tlhint">${SVG('<rect x="3" y="5" width="13" height="14" rx="3"/><path d="M16 10l5-3v10l-5-3"/>')}Перетащи видео на таймлайн</div>
    <div class="labs" id="labs"><div class="vgrip" id="vgrip" title="Потяни влево или вправо: шапка дорожек уже или шире. Двойной щелчок: как было"></div><div class="tc" id="tc">00:00:00</div>
      <div class="hd cc" data-tr="sub"><button class="nm" title="Субтитры: выделить все"><i>CC</i><span class="tn">Субтитры</span></button><span class="tb"><button data-act="hide" title="Скрыть дорожку">${I.eye}</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>
      <div class="hd v" data-tr="ins"><button class="nm" title="Выделить всю дорожку"><i>V2</i><span class="tn">Вставки</span></button><span class="tb"><button data-act="hide" title="Скрыть дорожку">${I.eye}</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>
      <div class="hd v" data-tr="vid"><button class="nm" title="Выделить всю дорожку"><i>V1</i><span class="tn">Видео</span></button><span class="tb"><button data-act="hide" title="Скрыть дорожку">${I.eye}</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>
      <div class="hd-sep"></div>
      <div class="hd a" data-tr="aud"><button class="nm" title="Выделить всю дорожку"><i>A1</i><span class="tn">Голос</span></button><span class="tb"><button data-act="mute" class="tx" title="Выключить звук дорожки">M</button><button data-act="solo" class="tx" title="Соло: слышно только эту дорожку">S</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>
      <div class="hd a" data-tr="mus"><button class="nm" title="Выделить всю дорожку"><i>A2</i><span class="tn">Музыка</span></button><span class="tb"><button data-act="mute" class="tx" title="Выключить звук дорожки">M</button><button data-act="solo" class="tx" title="Соло: слышно только эту дорожку">S</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>
      <div class="hd a" data-tr="sfx"><span class="nm" title="Звуки графики, вспышек и наездов: щёлкни здесь, выделятся все звуки дорожки; звук тяни вверх-вниз на A4, A5…"><i>A3</i><span class="tn">Звуки</span></span><span class="tb"><button data-act="mute" class="tx" title="Выключить звук дорожки">M</button><button data-act="solo" class="tx" title="Соло: слышно только эту дорожку">S</button></span></div></div>
    <div class="tlw" id="tlw"><div class="tline" id="tline"><div class="ruler" id="ruler"></div>
      <div class="tk t-sub" id="t-sub" data-tr="sub"></div><div class="tk t-ins" id="t-ins" data-tr="ins" data-vl="2"></div><div class="tk t-vid" id="t-vid" data-tr="vid"></div><div class="tk-sep"></div><div class="tk t-aud" id="t-aud" data-tr="aud"></div><div class="tk t-mus" id="t-mus" data-tr="mus"></div><div class="tk t-sfx" id="t-sfx" data-tr="sfx" data-lane="3"></div>
      <div class="ph" id="ph"></div><div class="band" id="band" hidden></div><div class="cutl" id="cutl" hidden></div></div></div>
  </div>
  <div class="keys" id="keys" hidden></div>
</section>`);

// ---------- состояние ----------
let assembleNext = false, asmT = 0, P = null, sel = null, st = 0, pps = 0, fitMode = true, hist = [], fut = [], tab = 'chat', exporting = false, aiBusy = false;
// Просмотр как в монтажке: два плеера по очереди. Пока играет один (sv), второй (sb) уже стоит на начале следующего куска,
// на склейке они меняются местами без перемотки (08.12 его «на стыке бац и останавливается»: перемотка до 1 с на каждом резе).
let sv = $('sv'), sb = $('sv2'), pre = -1;
const mus = new Audio(), MIN = 0.2, FR = 1 / 25;
// кадр куска: крупность z и сдвиг x, y в долях кадра (09.12 его «самому приблизить или поменять позицию»), как Motion в Premiere; сборка делает то же
const zoomOf = (v, z, p) => { v.style.transformOrigin = `${(P.fx ?? 0.5) * 100}% ${P.eye * 100}%`; v.style.transform = `translate(${((p && p.x) || 0) * 100}%, ${((p && p.y) || 0) * 100}%) scale(${P.fmt === '16:9' ? 1 + (z - 1) * 0.5 : z})`; };   // 16:9: крупный 1,15, как сборка (kadr_wide.WIDE)
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STY = () => window.STYLES.find((s) => s.id === P.style) || window.STYLES[0];
const total = () => P.pieces.reduce((s, p) => s + p.b - p.a, 0);
const starts = () => { let t = 0; return P.pieces.map((p) => { const s = t; t += p.b - p.a; return s; }); };
// Плейхед на стыке = первый кадр следующего куска, как в Premiere. Раньше погрешность сумм (5,44 против 5,4400001) отдавала прошлый
// кусок и кадр ровно на его конце, то есть первый ВЫРЕЗАННЫЙ кадр паузы (08.12, его «постоянная ошибка на стыке»).
const fq = (t) => Math.round(t / FR) * FR;
function at(t) {
  const S0 = starts(); let i = S0.findIndex((s, k) => t >= s - 1e-4 && t < s + P.pieces[k].b - P.pieces[k].a - 1e-4); if (i < 0) i = P.pieces.length - 1;
  const p = P.pieces[i]; return { i, src: Math.min(p.b - FR / 2, Math.max(p.a, p.a + (t - S0[i]))), s0: S0[i] };
}
// 09.12 наезд или отъезд внутри плана (z -> z1) и белая вспышка на начале куска (fl), как в сборке (kadr_takt: та же кривая, вспышка 0,4 с)
const moves = (p) => p.z1 != null && Math.abs(p.z1 - p.z) > 1e-3;
const zNow = (p, u) => moves(p) ? p.z + (p.z1 - p.z) * (1 - Math.pow(1 - Math.min(1, Math.max(0, u / Math.max(FR, p.b - p.a - FR))), 3)) : p.z;   // u = секунд от начала куска
const zs = (z) => String(+z.toFixed(2)).replace('.', ',');
// 09.12 переходы на начале куска (p.tr): затемнение (0,15 с в чёрное до реза и 0,15 с из чёрного), рывок (0,25 с: с +12 % и размытия к своему кадру).
// Вспышка остаётся p.fl. Те же числа в сборке (kadr_takt BLACK_D, ZOOM_D, ZOOM_K, ZOOM_BLUR)
const TRS = [['cut', 'Рез'], ['flash', 'Вспышка'], ['black', 'Затемнение'], ['zoom', 'Рывок']];
const trOf = (p) => (p.fl ? 'flash' : p.tr || 'cut');
function setTr(p, k) { delete p.fl; delete p.tr; if (k === 'flash') p.fl = true; else if (k === 'black' || k === 'zoom') p.tr = k; }
function trNow(t) {   // -> {bk: сколько чёрного, zk: прибавка крупности, blur: размытие в долях ширины кадра}
  const S0 = starts(), e = (u) => 1 - Math.pow(1 - u, 3); let bk = 0, zk = 0, bl = 0;
  P.pieces.forEach((p, i) => { if (!i || !p.tr) return; const c = S0[i];
    if (p.tr === 'black') { if (t >= c - 0.15 && t < c) bk = Math.max(bk, Math.min(1, (t - (c - 0.15)) / 0.15 + 0.04 / 0.15)); else if (t >= c && t < c + 0.15) bk = Math.max(bk, 1 - (t - c) / 0.15); }
    else if (p.tr === 'zoom' && t >= c && t < c + 0.25) { const u = e((t - c) / 0.25); zk = 0.12 * (1 - u); bl = 6 * (1 - u); } });
  return { bk, zk, bl }; }
// 09.12 ускорение всего ролика (его «бери ускорение голоса»): как в Телеграме, голос тот же, просто быстрее. Таймлайн остаётся в обычных
// секундах (резы, тексты, графика на своих словах), окно играет быстрее (playbackRate, высота голоса та же), сборка ускоряет в конце (mix_takt)
const spd = () => Math.max(1, Math.min(1.5, +(P && P.speed) || 1));
// речь по времени ролика (слова на кусках): музыка «чуть громче в паузах», если попросили (music.lift), в окне так же, как в сборке (mix_takt +4 дБ)
let spKey = '', spL = [], musF = 1, musT = 0;
function speechTL() { const k = P.pieces.map((p) => p.a + ':' + p.b).join(); if (k === spKey) return spL; spKey = k; const S0 = starts(); spL = [];
  P.pieces.forEach((p, i) => (P.words || []).forEach((w) => { const m = (w.s + w.e) / 2; if (m >= p.a && m < p.b) spL.push([S0[i] + Math.max(p.a, w.s) - p.a, S0[i] + Math.min(p.b, w.e) - p.a]); }));
  return spL; }
function inPause(t) { const L = speechTL(); let a = 0; for (const [s0, s1] of L) { if (t < s0) return s0 - a >= 0.6 && t >= a; a = Math.max(a, s1); } return total() - a >= 0.6 && t >= a; }
function musLift() { if (!P || !P.music || !P.music.lift || mus.paused) { musF = 1; return; } const now = performance.now(), dt = Math.min(0.1, (now - (musT || now)) / 1000); musT = now;
  const want = inPause(st) ? Math.pow(10, 4 / 20) : 1; musF += (want - musF) * Math.min(1, dt / 0.25); mus.volume = Math.min(1, musVol() * musF); }
// 09.12 его «взял лезвие обрезать… не даёт», «в рилсах это критично»: клип музыки на A2 = одна область трека. start = секунда трека в точке pos
// (место на таймлайне, время проекта), end = конец на таймлайне (null = до конца ролика), cuts = резы лезвием внутри клипа,
// set = выставлено руками или нейронкой (только тогда экспорт берёт эти числа, иначе сборка сама срезает тихий заход, как было)
const musDur = () => (musWave && musWave.v.length < 600 * musWave.rate ? musWave.v.length / musWave.rate : 1e9);   // волна читается до 600 с: длиннее = «не знаем»
function musSpan() { const m = P.music, a = m.pos || 0; return [a, Math.max(a, Math.min(m.end ?? total(), total(), a + Math.max(0, musDur() - (m.start || 0)) * spd()))]; }
function musFrom(t) { const m = P.music; m.start = Math.max(0, +t); m.set = true; m.cuts = []; mus.pause(); musSync(); draw(); prop(); }   // трек с секунды t там же, где клип стоит
function musBounds() { const [a, b] = musSpan(); return [a, ...[...new Set(P.music.cuts || [])].filter((c) => c > a + FR / 2 && c < b - FR / 2).sort((x, y) => x - y), b]; }   // края кусков клипа
function musTT(t) { if (!P || !P.music) return null; const [a, b] = musSpan(); return t >= a - 1e-6 && t < b ? (P.music.start || 0) + (t - a) / spd() : null; }   // секунда трека или null вне клипа
function musSync() { if (!P || !P.music) return; const tt = musTT(st);   // играет только внутри клипа: до начала и после конца тишина
  if (sv.paused || !outs().music || tt == null) { if (!mus.paused) mus.pause(); return; }
  if (mus.paused) { mus.currentTime = tt; mus.volume = musVol(); mus.play().catch(() => {}); } }
// активная фаза трека по волне A2 (main.js 'wave', 20 точек в секунду): первые 2 с, где медиана пиков ≥ 0,6 громкой части (80-й перцентиль), начало = первый
// громкий пик там. На его Close Eyes 21,75 с (слух: удар на 0:21,7). Старт ровно с удара, без плавного появления (его правило 23.12: в рилсах звук начинается сразу)
function musActive(W = musWave) {
  if (!W || !W.v || W.v.length < 3 * W.rate) return null;
  const V = W.v, R = W.rate, med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1] || 0; }, m = [];
  for (let i = 0; i + 2 * R <= V.length; i += Math.round(R / 4)) m.push([i, med(V.slice(i, i + 2 * R))]);
  if (!m.length) return null; const L = m.map((x) => x[1]).sort((x, y) => x - y)[Math.floor(m.length * 0.8)], thr = 0.6 * L; if (!(L > 0.02)) return null;
  const k = m.find((x) => x[1] >= thr); if (!k) return null;
  let i = k[0]; while (i < V.length && !(V[i] >= thr && med(V.slice(i, i + R / 2)) >= thr)) i++;
  return Math.round(Math.max(0, (i < V.length ? i : k[0]) / R) * 100) / 100;
}
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + s.toFixed(1).padStart(4, '0').replace('.', ','); };
const tcode = (t) => { const f = Math.round(t / FR), p2 = (n) => String(n).padStart(2, '0'); return `${p2(Math.floor(f / 1500))}:${p2(Math.floor(f / 25) % 60)}:${p2(f % 25)}`; };   // мм:сс:кадры, как таймкод Premiere
const snapshot = () => JSON.stringify({ pieces: P.pieces, subs: P.subs, music: P.music, style: P.style, inserts: P.inserts || [], sounds: P.sounds || [], key: P.key || null, cc: P.cc || null, voice: P.voice || null, gstyle: P.gstyle || null, speed: P.speed || 1 });
function restore(j) { const o = JSON.parse(j); Object.assign(P, o); if (!o.voice) P.voice = null; insKey = ''; gfxKey = ''; keyUI(); extSync(); voiceSrc(); vgain(); clearSel(); seek(Math.min(st, total() - 0.05)); draw(); prop(); styles(); }
function push() { hist.push(snapshot()); if (hist.length > 200) hist.shift(); fut = []; tools(); autosave(); }
let saveT = 0;   // автосохранение: правка = через секунду в project.json (push зовётся перед каждой правкой, правка успевает лечь)
let saveBad = false;   // 22.12 аудит: автосохранение молчало об ошибке, и выход из проекта терял правки
const saveNow = async () => { clearTimeout(saveT); if (!P || !P.work) return true;
  const w = P.work, ok = await window.api.save({ work: P.work, pieces: P.pieces, subs: P.subs, music: P.music, style: P.style, outs: outs(), inserts: P.inserts || [], sounds: P.sounds || [], nosrc: !!P.nosrc, key: P.key || null, cc: P.cc || null, voice: P.voice || null, gstyle: P.gstyle || null, look: P.look || null, speed: P.speed || 1 }).catch(() => false);   // 21.12 аудит: стиль графики проекта сохраняется
  if (!P || P.work !== w) return ok;
  if (!ok) { if (!saveBad) { const t = 'Правки пока не сохранились: файл проекта занят или на диске нет места. Не закрывай Takt, пробую снова сам'; say('ai', t); toast(t); } clearTimeout(saveT); saveT = setTimeout(() => { if (P && P.work === w) saveNow(); }, 5000); }
  else if (saveBad) { say('ai', 'Всё в порядке: правки записаны'); toast('Правки записаны'); }
  saveBad = !ok; return ok; };
const saveLeave = async () => !(P && hist.length) || await saveNow() || confirm('Последние правки не записались: файл проекта занят или на диске нет места.\n\nВыйти из проекта без них?');   // перед уходом из проекта
function autosave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 1000); }
function undo() { if (!hist.length) return; fut.push(snapshot()); restore(hist.pop()); tools(); autosave(); toast('Отменено'); }
function redo() { if (!fut.length) return; hist.push(snapshot()); restore(fut.pop()); tools(); autosave(); }
let toastT = 0;
function toast(t) { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { el.style.opacity = 0; }, Math.max(1400, String(t).length * 60)); }   // длинное успеть прочитать

// Магнитная дорожка: на времени ролика at вставили (delta > 0) или вырезали (delta < 0) кусок. Субтитры за ним едут, внутри вырезанного уходят.
function ripple(at, delta) {
  if (Math.abs(delta) < 1e-6) return;
  if (P.inserts) {   // вставки едут с роликом, как субтитры; внутри вырезанного уходят
    const a = at, b = at - delta, sh = (t) => (delta > 0 ? (t >= at - 1e-6 ? t + delta : t) : t <= a ? t : t >= b ? t + delta : a);
    P.inserts = P.inserts.filter((x) => delta > 0 || !(x.s >= a - 1e-6 && x.e <= b + 1e-6)).map((x) => ({ ...x, s: sh(x.s), e: sh(x.e) })).filter((x) => x.e - x.s >= 0.3);
  }
  if (delta > 0) { P.subs.forEach((x) => { if (x.s >= at - 1e-6) { x.s += delta; x.e += delta; } else if (x.e > at) x.e += delta; }); return; }
  const a = at, b = at - delta;
  P.subs = P.subs.filter((x) => !(x.s >= a - 1e-6 && x.e <= b + 1e-6)).map((x) => {
    const sh = (t) => (t <= a ? t : t >= b ? t + delta : a);
    return { ...x, s: sh(x.s), e: sh(x.e) };
  }).filter((x) => x.e - x.s >= MIN - 1e-6);
}

// ---------- таймлайн ----------
// Как в Premiere и CapCut (разбор: «Premiere и CapCut, что берём 08.12.md»): инструменты «Выбор» и «Лезвие», выделение рамкой и многих,
// кнопки дорожек (глаз, звук, соло, замок), прилипание, масштаб с ползунком. Плейхед двигается только линейкой, как в Premiere.
let tool = 'sel', snapOn = localStorage.getItem('takt-snap') !== '0', selS = [];   /* 21.12: прилипание переживает перезапуск */
const TR = () => { P.tracks = P.tracks || {}; ['sub', 'ins', 'vid', 'aud', 'mus', 'sfx'].forEach((k) => { P.tracks[k] = P.tracks[k] || {}; }); return P.tracks; };
const keyOf = (k) => (k === 'snd' ? 'sfx' : k === 'sub' || k === 'mus' || k === 'ins' ? k : 'vid');   // 'snd' = свободный звук P.sounds[i] (12.12)
const locked = (k, i) => !!((k === 'ins' && i != null && P.inserts && P.inserts[i] ? TR()[vKey(insTr(P.inserts[i]))] : TR()[keyOf(k)]) || {}).lock;   // у V3, V4… свой замок
const isSel = (k, i) => selS.some((x) => x.k === k && x.i === i);
function setSel(list) { selS = list.filter((x) => !locked(x.k, x.i)); sel = selS.length ? selS[selS.length - 1] : null; }
// 09.12 его «выделяю клип, а выделяется и звук; хочу только видео или только звук, чтобы всем сразу громкость или масштаб»:
// selPart = какая часть кусков выделена ('v' картинка, 'a' звук, null вместе). Связь видео и звука выключается кнопкой (как Linked Selection в Premiere) или Alt+щелчок
let selPart = null, linkOn = (() => { try { return localStorage.getItem('takt-link') === '1'; } catch (_) { return false; } })();   // 11.12 его слова: при первом запуске выключена, дальше как он оставил
function clearSel() { selPart = null; sfxSel.clear(); setSel([]); }
// 09.12 его «выделить звуки и перенести вниз или вверх… голос всегда выше музыки, музыка всегда выше звуков»: звук живёт на дорожке A3, A4, A5… (o.sfx.tr, нет = A3),
// выше A3 не поднимается. sfxSel = выделенные звуки ('g' + номер графики в P.inserts или 'c' + номер куска), отдельно от selS
let sfxSel = new Set(), ghostMax = 3;
const sfxTr = (o) => Math.max(3, (o && o.sfx && o.sfx.tr) | 0), lk = (L) => (L > 3 ? 'a' + L : 'sfx');
// 12.12 его «SFX разделять, чтобы любой звук можно было убрать»: свободные звуки P.sounds = [{ t, sfx }] (t = время удара), сами по себе на A3+, ключ 'f' + номер
const sfxOwner = (key) => (key[0] === 'g' ? (P.inserts || [])[+key.slice(1)] : key[0] === 'f' ? (P.sounds || [])[+key.slice(1)] : P.pieces[+key.slice(1)]);
const sfxMax = () => (P ? sfxItems().reduce((m, [o]) => (o.sfx && o.sfx.file ? Math.max(m, sfxTr(o)) : m), 3) : 3);
// 09.12 его «да, вставки V3+»: вставка и графика лежат на V2, V3, V4… (x.tr, нет = V2), верхняя дорожка поверх нижней, как в Premiere; ниже V2 не опускается (V1 = сам ролик)
const insTr = (q) => Math.max(2, (q && q.tr) | 0), vKey = (L) => (L > 2 ? 'v' + L : 'ins');
const vMax = () => (P ? (P.inserts || []).reduce((m, q) => Math.max(m, insTr(q)), 2) : 2);
let vBuilt = 2;
// что слышно и видно с учётом M, S и глаза: одно правило для просмотра и экспорта
function outs() {
  const t = TR(), lanes = Array.from({ length: sfxMax() - 2 }, (_, j) => 3 + j), solo = t.aud.solo || t.mus.solo || lanes.some((L) => (t[lk(L)] || {}).solo);
  return { text: !t.sub.hide, ins: !t.ins.hide, video: !t.vid.hide, voice: !t.aud.mute && (!solo || !!t.aud.solo), music: !!(P.music && P.music.on) && !t.mus.mute && (!solo || !!t.mus.solo),
    sfx_off: lanes.filter((L) => { const r = t[lk(L)] || {}; return !!r.mute || (solo && !r.solo); }),
    ins_off: Array.from({ length: vMax() - 1 }, (_, j) => 2 + j).filter((L) => !!(t[vKey(L)] || {}).hide) };   // скрытые дорожки вставок (глаз V2, V3…)   // дорожки звуков, которых не слышно (montazh.py их не кладёт)
}
function applyOuts() {
  const o = outs(); sv.muted = !o.voice; sb.muted = true; mus.muted = !o.music;
  musSync();
  $('screen').classList.toggle('novid', !o.video); $('cap').style.visibility = o.text ? '' : 'hidden';
  document.querySelectorAll('#labs .hd').forEach((h) => { const r = TR()[h.dataset.tr]; if (!r) return;   // A3 «Звуки» без своих замков
    h.querySelectorAll('[data-act]').forEach((b) => { b.setAttribute('aria-pressed', !!r[b.dataset.act]); if (b.dataset.act === 'hide') b.innerHTML = r.hide ? I.eyeOff : I.eye; }); h.classList.toggle('lk', !!r.lock); });
  ['sub', 'ins', 'vid', 'aud', 'mus'].forEach((k) => { const el = $('t-' + k), r = TR()[k];
    el.classList.toggle('off', k === 'sub' ? !o.text : k === 'ins' ? !o.ins : k === 'vid' ? !o.video : k === 'aud' ? !o.voice : !o.music); el.classList.toggle('lk', !!r.lock); });
  document.querySelectorAll('#tline .tk[data-lane]').forEach((el) => el.classList.toggle('off', o.sfx_off.includes(+el.dataset.lane)));
  document.querySelectorAll('#tline .tk[data-vl]').forEach((el) => el.classList.toggle('off', o.ins_off.includes(+el.dataset.vl)));
}

const ZMAXPPS = 400;
const minPps = () => fitPps() / 4;   // отдалить можно дальше «всего ролика»: ролик в четверть ширины
function fitPps() { const w = $('tlw').clientWidth - 56; return Math.max(2, w / Math.max(1, total())); }   // 09.12: справа место под подпись последней секунды линейки
const zToR = (p) => Math.round(1000 * Math.log(p / minPps()) / Math.log(ZMAXPPS / minPps()));
const rToZ = (r) => minPps() * Math.pow(ZMAXPPS / minPps(), r / 1000);
function zoomTo(p, cx) {
  const w = $('tlw'), old = pps || fitPps(), t = cx != null ? (w.scrollLeft + cx) / old : st;
  pps = Math.min(ZMAXPPS, Math.max(minPps(), p)); fitMode = false;
  draw(); w.scrollLeft = t * pps - (cx != null ? cx : w.clientWidth / 2);
}
const zoom = (f, cx) => zoomTo((pps || fitPps()) * f, cx);
// Низ шкалы волны = фон этого видео (15-й процентиль громкости, не выше −18 и не ниже −60 дБ): фон и тишина ровной линией,
// вдох и шорох маленьким бугорком над ней, речь крупно. Фиксированные −54 дБ в шумном ресторане заливали всю дорожку (08.12)
function waveFloor() {
  if (P.wave.floor == null) { const V = P.wave.v, st_ = Math.max(1, Math.floor(V.length / 4000)), d = [];
    for (let k = 0; k < V.length; k += st_) d.push(20 * Math.log10(V[k] + 1e-6)); d.sort((a, b) => a - b);
    P.wave.floor = Math.min(-18, Math.max(-60, (d[Math.floor(d.length * 0.15)] || -54) + 2)); }
  return P.wave.floor;
}
function draw() {
  if (!P) return;
  if (fitMode || !pps) pps = fitPps();
  const D = total(), S0 = starts(), X = (t) => t * pps, W = Math.max($('tlw').clientWidth - 16, X(D) + 40);
  $('tline').style.width = W + 'px';
  const step = [0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((s) => s * pps >= 70) || 120; let r = '';
  const lab = (t) => (step < 1 ? mmss(t) + ',' + Math.round((t % 1) * 10) : mmss(t));   // мельче секунды: с десятыми, а не «0:00 0:00»
  for (let t = 0; X(t) <= W; t += step) { r += `<i style="left:${X(t)}px">${X(t) + 36 <= W ? `<b>${lab(t)}</b>` : ''}</i>`; for (let k = 1; k < 5 && X(t + step * k / 5) < W - 1; k++) r += `<i class="s" style="left:${X(t + step * k / 5)}px"></i>`; }   // засечки за краем давали прокрутку вбок в «Весь»
  $('ruler').innerHTML = r;
  const piece = (p, i, cls, inner) => `<div class="it ${cls}${isSel('clip', i) && (!selPart || selPart === (cls.startsWith('aud') ? 'a' : 'v')) ? ' sel' : ''}" data-k="clip" data-i="${i}" style="left:${X(S0[i])}px;width:${Math.max(1, X(p.b - p.a))}px;--i:${i}">${inner}<b class="h l"></b><b class="h r"></b></div>`;
  const said = (p) => (P.words || []).filter((w) => (w.s + w.e) / 2 >= p.a && (w.s + w.e) / 2 < p.b).slice(0, 4).map((w) => w.w).join(' ');
  // кадры клипа, как в Premiere (09.12 его «должен быть виден сам клип… точно не субтитры»): плитки из полоски кадров, высота дорожки
  const tiles = (p) => { const SP = P.strip; if (!SP) return ''; const w = X(p.b - p.a), h = Math.max(20, parseFloat(getComputedStyle($('t-vid')).height) - 8), tw = SP.tw * h / SP.th, k = Math.max(1, Math.ceil(w / tw)); let o = '';
    for (let j = 0; j < k && j < 400; j++) { const t = p.a + (j * tw / Math.max(w, 1)) * (p.b - p.a), n = Math.min(SP.n - 1, Math.floor(t * SP.rate)); o += `<i class="fs" style="left:${j * tw}px;width:${tw}px;background-image:url('${url(SP.file)}');background-size:${SP.n * tw}px ${h}px;background-position:-${n * tw}px 0"></i>`; }
    return o; };
  const zlab = (p) => moves(p) ? (X(p.b - p.a) > 52 ? `<em title="${p.z1 > p.z ? 'Наезд' : 'Отъезд'} внутри плана">${zs(p.z)}→${zs(p.z1)}</em>` : '') : p.z > 1.01 && X(p.b - p.a) > 34 ? `<em title="Крупный план">${zs(p.z)}×</em>` : '';
  $('t-vid').innerHTML = P.pieces.map((p, i) => piece(p, i, 'clip' + (p.z > 1.01 ? ' z' : '') + (p.fl ? ' fl' : '') + (P.strip ? ' film' : ''), tiles(p) + zlab(p) + (p.fl ? '<i class="flm" title="Белая вспышка на начале куска"></i>' : p.tr ? `<i class="flm ${p.tr}" title="${p.tr === 'black' ? 'Затемнение' : 'Рывок'} на начале куска"></i>` : '') + (p.sfx ? `<i class="sfm" title="Звук: ${esc(p.sfx.name)}">♪</i>` : ''))).join('');
  $('t-aud').innerHTML = P.pieces.map((p, i) => piece(p, i, 'aud', `<canvas></canvas><b class="vline" style="bottom:${50 + (p.g || 0) / 12 * 45}%" title="Громкость голоса этого куска: тяни вверх или вниз">${p.g && X(p.b - p.a) > 44 ? `<em>${dbs(p.g)}</em>` : ''}</b>`)).join('');
  $('t-sub').innerHTML = P.subs.map((x, i) => `<div class="it sub${x.acc ? ' acc' : ''}${isSel('sub', i) ? ' sel' : ''}" data-k="sub" data-i="${i}" style="left:${X(x.s)}px;width:${Math.max(1, X(x.e - x.s))}px;--i:${i}"><span>${esc(x.t.replace(/\s+/g, ' '))}</span><b class="h l"></b><b class="h r"></b></div>`).join('');
  const gname = (x) => x.t === 'remotion' ? `${(RMETA[x.comp] || {}).name || x.comp}` : `${(window.GFX.T[x.t] || window.GFX.T.title).name}: ${[x.text, x.value, (x.items || []).join(', '), x.left && x.left + ' → ' + x.right].filter(Boolean)[0] || ''}`;
  if (vMax() !== vBuilt) vBuild();
  $('tline').querySelectorAll('.tk[data-vl]').forEach((el) => { const L = +el.dataset.vl, xs = (P.inserts || []).map((x, i) => [x, i]).filter(([x]) => x && insTr(x) === L);
    el.classList.toggle('onlyg', !xs.some(([x]) => x.kind !== 'gfx')); el.innerHTML = xs.map(([x, i]) => `<div class="it ins${isSel('ins', i) ? ' sel' : ''}${x.kind === 'video' ? ' vd' : ''}${x.kind === 'gfx' ? ' gf' : ''}" data-k="ins" data-i="${i}" style="left:${X(x.s)}px;width:${Math.max(1, X(x.e - x.s))}px;--i:${i}${x.kind === 'image' ? `;background-image:url('${url(x.file)}')` : ''}"><span>${x.kind === 'gfx' ? (x.sfx ? '♪ ' : '') + esc(gname(x)) : esc(base(x.file)) + (x.mode === 'card' ? ' · карточка' : '')}</span><b class="h l"></b><b class="h r"></b></div>`).join(''); });
  const mv = P.music ? P.music.vol ?? 50 : 0;   // линия громкости, как в Premiere (09.12 его «не видно ползунка… насколько сильно она играет»): тянется вверх-вниз
  const MB = P.music ? musBounds() : [0, D];   // куски клипа музыки между резами лезвия
  $('t-mus').innerHTML = MB.slice(1).map((b, i) => `<div class="it mus${P.music && P.music.on ? '' : ' off'}${isSel('mus', i) ? ' sel' : ''}" data-k="mus" data-i="${i}" style="left:${X(MB[i])}px;width:${Math.max(1, X(b - MB[i]))}px"><canvas></canvas>${i ? '' : `<span>${P.music ? esc(P.music.name) + (P.music.on ? '' : ' · выключена') : 'Без музыки'}</span>`}${P.music ? `<b class="vline" style="bottom:${mv}%" title="Громкость музыки: тяни вверх или вниз"><em>${mv}</em></b><b class="h l" title="Тяни: начало музыки"></b><b class="h r" title="Тяни: конец музыки"></b>` : ''}</div>`).join('');
  musWaveDraw();
  // 09.12 его «нет строки для SFX»: A3 «Звуки» = все звуки ролика на своих местах; щелчок открывает то, на чём звук (графика или кусок)
  sfxDraw();
  [...$('t-aud').querySelectorAll('canvas')].forEach((c, i) => {   // волна голоса своего куска, по центру дорожки, как в Premiere
    const p = P.pieces[i], w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1; if (!w) return;
    c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d);
    const cs = getComputedStyle(document.documentElement), col = cs.getPropertyValue('--c-wave').trim() || 'rgba(150,230,190,.9)', mid = h / 2, half = mid - 3;
    g.fillStyle = cs.getPropertyValue('--c-wave0').trim() || 'rgba(150,230,190,.25)'; g.fillRect(0, mid - 0.5, w, 1);   // ноль: тишина видна ровной линией
    g.fillStyle = col;
    if (P.wave && P.wave.v && P.wave.v.length) {   // как в Premiere: каждый пиксель = максимум громкости своего отрезка, шкала в дБ (−54…0)
      const V = P.wave.v, R = P.wave.rate, fl = waveFloor(), span = -fl;
      for (let x = 0; x < w; x++) {
        const i0 = Math.floor((p.a + x / w * (p.b - p.a)) * R), i1 = Math.max(i0 + 1, Math.floor((p.a + (x + 1) / w * (p.b - p.a)) * R));
        let v = 0; for (let k = i0; k < i1 && k < V.length; k++) if (V[k] > v) v = V[k];
        const y = Math.max(0, Math.min(1, (20 * Math.log10(v + 1e-6) - fl) / span)) * half;
        if (y > 0.4) g.fillRect(x, mid - y, 1, y * 2);
      }
    } else for (let x = 2; x < w - 1; x += 2) { const t = p.a + x / w * (p.b - p.a), v = P.peaks[Math.min(P.peaks.length - 1, Math.floor(t / P.duration * P.peaks.length))] || 0; const bh = Math.max(1, v * (h - 10)); g.fillRect(x, h / 2 - bh / 2, 1.2, bh); }
  });
  if (assembleNext) { assembleNext = false; $('tline').classList.add('assemble'); clearTimeout(asmT); asmT = setTimeout(() => $('tline').classList.remove('assemble'), 3400); }   // ролик собирается на глазах (из пустого проекта)
  $('zr').value = zToR(pps); applyOuts(); head(); tools(); if (hist.length) autosave();   // любая правка (и чата, и набор текста) проходит через draw
}
function head() {
  $('ph').style.left = st * pps + 'px'; $('tc').textContent = tcode(st);
  $('time').innerHTML = `<b>${fmt(st)}</b> / ${fmt(total())}${spd() > 1 ? ` <span title="Ролик ускорен: столько он будет длиться">· ×${zs(spd())} = ${fmt(total() / spd())}</span>` : ''}`;
}
function tools() {
  if (!P) return;
  $('b-undo').disabled = !hist.length; $('b-redo').disabled = !fut.length; $('b-del').disabled = !selS.length;
  const q = at(st); $('b-split').disabled = locked('clip') || !(st > q.s0 + FR / 2 && st < q.s0 + P.pieces[q.i].b - P.pieces[q.i].a - FR / 2);
  [...$('toolsel').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === tool));
  $('b-snap').setAttribute('aria-pressed', snapOn); $('tline').classList.toggle('razor', tool === 'cut');
}
function setTool(t) { tool = t; $('cutl').hidden = true; tools(); toast(t === 'cut' ? 'Лезвие: щёлкни по клипу или тексту, чтобы разрезать' : 'Выбор'); }
function select(k, i, add) {
  if (!k) clearSel();
  else if (add) setSel(isSel(k, i) ? selS.filter((x) => !(x.k === k && x.i === i)) : [...selS, { k, i }]);
  else setSel([{ k, i }]);
  draw(); if (sel) setTab('prop'); else prop();
}
function vBuild() {   // дорожки V3, V4… над V2, сколько занято; тянешь вставку выше верхней дорожки = новая
  const labs = $('labs'), T = $('tline'); vBuilt = vMax();
  labs.querySelectorAll('.vl').forEach((x) => x.remove()); T.querySelectorAll('.vl').forEach((x) => x.remove());
  for (let L = vBuilt; L > 2; L--) {
    labs.querySelector('.hd[data-tr="ins"]').insertAdjacentHTML('beforebegin', `<div class="hd v vl" data-tr="v${L}"><button class="nm" title="Выделить всю дорожку"><i>V${L}</i><span class="tn">Вставки</span></button><span class="tb"><button data-act="hide" title="Скрыть дорожку">${I.eye}</button><button data-act="lock" title="Замок: дорожку не изменить">${I.lock}</button></span></div>`);
    $('t-ins').insertAdjacentHTML('beforebegin', `<div class="tk t-ins vl" id="t-v${L}" data-tr="v${L}" data-vl="${L}"></div>`);
  }
  tlz.style.setProperty('--vr', vBuilt > 2 ? `repeat(${vBuilt - 2}, calc(50px * var(--tk)))` : ' '); ghostTracks();
}
// дорожка под мышью по раскладке на момент нажатия: новая V-дорожка встаёт сверху и сдвигает остальные вниз, иначе вставка улетает выше и выше
const vRects = () => { const L = [...$('tline').querySelectorAll('.tk[data-vl]')]; return { top: L[0].getBoundingClientRect().top, L: L.map((el) => [+el.dataset.vl, el.getBoundingClientRect().bottom]) }; };
const laneV = (y, R) => { if (y < R.top) return R.L[0][0] + 1;   // выше верхней = одна новая
  for (const [L, b] of R.L) if (y <= b) return L; return 1; };   // ниже V2 = V1, туда нельзя
function selectTrack(tr, add) {   // щелчок по названию дорожки: вся дорожка, как выделение дорожки в Premiere
  if (tr === 'ins' || /^v\d+$/.test(tr)) {   // дорожка вставок: все её вставки и графика (раньше V2 выделяла куски видео)
    if ((TR()[tr] || {}).lock) return toast('Дорожка под замком');
    const L = tr === 'ins' ? 2 : +tr.slice(1), list = (P.inserts || []).map((x, i) => [x, i]).filter(([x]) => x && insTr(x) === L).map(([, i]) => ({ k: 'ins', i }));
    if (!add) sfxSel.clear(); selPart = null; setSel(add ? [...selS, ...list.filter((x) => !isSel(x.k, x.i))] : list); draw(); setTab('prop'); return;
  }
  if (tr === 'sfx' || /^a\d+$/.test(tr)) {   // дорожка звуков: выделить все её звуки, потом тянуть вверх-вниз
    const L = tr === 'sfx' ? 3 : +tr.slice(1), ks = [...tl.querySelectorAll(`.tk[data-lane="${L}"] .sfxit`)].map((el) => el.dataset.o);
    if (!add) setSel([]); sfxSel = new Set(add ? [...sfxSel, ...ks] : ks); draw(); prop(); if (!ks.length) toast('На этой дорожке звуков нет'); return;
  }
  if (!add) sfxSel.clear();
  if (TR()[tr].lock) return toast('Дорожка под замком');
  selPart = tr === 'vid' ? 'v' : tr === 'aud' ? 'a' : null;   // V1 = только картинка всех кусков, A1 = только звук
  const list = tr === 'sub' ? P.subs.map((_, i) => ({ k: 'sub', i })) : tr === 'mus' ? (P.music ? musBounds().slice(1).map((_, i) => ({ k: 'mus', i })) : []) : P.pieces.map((_, i) => ({ k: 'clip', i }));
  setSel(add ? [...selS, ...list.filter((x) => !isSel(x.k, x.i))] : list); draw(); setTab('prop');
}

// мышь: линейка = плейхед; пустое место дорожки = рамка выделения; клип: выбор, край тянет; лезвие режет щелчком
const tl = $('tline');
function snapT(t, skip) {   // прилипание к плейхеду, склейкам и краям текста, как в Premiere (кнопка-магнит и N)
  let ln = document.querySelector('.snapl');
  if (!snapOn) { if (ln) ln.remove(); return t; }
  const S0 = starts(), cand = [st, total(), ...S0, ...P.subs.flatMap((x, i) => (skip === i ? [] : [x.s, x.e]))];
  let best = null; for (const c of cand) if (Math.abs(c - t) * pps < 8 && (best == null || Math.abs(c - t) < Math.abs(best - t))) best = c;
  if (best != null) { if (!ln) { ln = document.createElement('div'); ln.className = 'snapl'; tl.appendChild(ln); } ln.style.left = best * pps + 'px'; return best; }
  if (ln) ln.remove(); return t;
}
function cutAt(k, i, t, all) {   // лезвие: разрезать клип или текст в точке t (время ролика); all = все дорожки
  t = fq(t); let n = 0;
  const cutClip = () => { if (locked('clip')) return; const q = at(t), p = P.pieces[q.i]; if (q.src > p.a + FR / 2 && q.src < p.b - FR / 2) { const zm = zNow(p, q.src - p.a), A = { ...p, b: q.src }, B = { ...p, a: q.src }; delete B.fl; delete B.tr; delete B.sfx;   // вспышка остаётся у первой половины, движение делится в точке реза
      if (moves(p)) { A.z1 = zm; B.z = zm; } P.pieces.splice(q.i, 1, A, B); n++; } };   // рез в любом кадре, и у самого края
  const cutSub = (j) => { const x = P.subs[j]; if (locked('sub') || !x || !(t > x.s + FR / 2 && t < x.e - FR / 2)) return; const w = x.t.split(/\s+/), m = Math.min(w.length - 1, Math.max(1, Math.round(w.length * (t - x.s) / (x.e - x.s))));
    P.subs.splice(j, 1, { ...x, e: t, t: w.length > 1 ? w.slice(0, m).join(' ') : x.t }, { ...x, s: t, t: w.length > 1 ? w.slice(m).join(' ') : x.t }); n++; };
  const cutMus = () => { if (!P.music || locked('mus')) return; const B = musBounds();   // 09.12 лезвие по музыке: метка реза, крайний кусок удаляется Delete
    if (t > B[0] + FR / 2 && t < B[B.length - 1] - FR / 2 && !B.some((c) => Math.abs(c - t) < FR / 2)) { P.music.cuts = [...B.slice(1, -1), t]; n++; } };
  // 12.12 его «научи лезвие резать графику»: Remotion-графика режется на два куска, правый играет дальше с места реза (off = сдвиг внутри анимации, с)
  const cutIns = (j) => { const x = (P.inserts || [])[j]; if (!x || x.t !== 'remotion' || locked('ins', j) || !(t > x.s + FR / 2 && t < x.e - FR / 2)) return;
    const B = { ...x, s: t, off: +((+x.off || 0) + (t - x.s)).toFixed(3) }; delete B.sfx; P.inserts.splice(j, 1, { ...x, e: t }, B); n++; };
  const before = snapshot();
  if (all) { cutSub(P.subs.findIndex((x) => t > x.s && t < x.e)); cutClip(); cutMus(); for (let j = (P.inserts || []).length - 1; j >= 0; j--) cutIns(j); }
  else if (k === 'sub') cutSub(i); else if (k === 'clip') cutClip(); else if (k === 'ins') cutIns(i);
  else if (k === 'mus') cutMus();
  const ln = document.querySelector('.snapl'); if (ln) ln.remove();
  if (n) { hist.push(before); fut = []; clearSel(); draw(); prop(); toast(all ? 'Разрезано на всех дорожках' : 'Разрезано'); }
  return n;
}
const trackAt = (y) => { for (const id of ['t-sub', 't-ins', 't-vid', 't-aud', 't-mus']) { const r = $(id).getBoundingClientRect(); if (y >= r.top && y <= r.bottom) return id.slice(2); } return null; };
tl.addEventListener('pointermove', (e) => {   // лезвие: линия, где будет рез
  if (tool !== 'cut' || !P) return;
  const it = e.target.closest('.it'), r = tl.getBoundingClientRect();
  if (!it || (it.dataset.k === 'ins' && ((P.inserts || [])[+it.dataset.i] || {}).t !== 'remotion')) { $('cutl').hidden = true; return; }   // графику Remotion лезвие режет (12.12)
  const t = fq(snapT(Math.max(0, (e.clientX - r.left) / pps))), tr = $('t-' + (it.dataset.k === 'sub' ? 'sub' : it.closest('.tk').id.slice(2))).getBoundingClientRect();
  const c = $('cutl'); c.hidden = false; c.style.left = t * pps + 'px'; c.style.top = (e.shiftKey ? 34 : tr.top - r.top) + 'px'; c.style.height = (e.shiftKey ? r.height - 34 : tr.height) + 'px';
});
tl.addEventListener('pointerleave', () => { $('cutl').hidden = true; const ln = document.querySelector('.snapl'); if (ln && tool === 'cut') ln.remove(); });
tl.addEventListener('pointerdown', (e) => {
  if (!P || e.button !== 0) return;
  const it = e.target.closest('.it'), rect = tl.getBoundingClientRect(), tAt = (ev) => Math.max(0, (ev.clientX - rect.left) / pps), add = e.shiftKey || e.ctrlKey || e.metaKey;
  selAud = !!e.target.closest('#t-aud');   // 09.12 его «нажимаю в любое место, видео останавливается»: стоп только при правке (тянуть, резать)
  if (e.target.closest('.ruler')) {   // линейка: плейхед, тянется
    halt(); seek(tAt(e)); const mv = (ev) => seek(tAt(ev)); try { tl.setPointerCapture(e.pointerId); } catch (_) {}
    tl.addEventListener('pointermove', mv); tl.addEventListener('pointerup', () => tl.removeEventListener('pointermove', mv), { once: true }); return;   // 12.12 его «играет 10-я секунда, нажал на 4-ю, видео продолжает»: перескок = стоп (halt)
  }
  if (!add) sfxSel.clear();   // щелчок мимо звуков снимает их выбор (Shift/Ctrl добавляет, как в Premiere)
  if (e.target.closest('#t-aud .vline') && tool === 'sel') {   // 09.12 его «нажать на громкость… на сам голос, чтобы сделать его громче»: линия громкости куска голоса, как у музыки
    const it2 = e.target.closest('.it'), p = P.pieces[+it2.dataset.i], r = it2.getBoundingClientRect(); if (!p || TR().aud.lock) return toast('Дорожка под замком'); push(); select('clip', +it2.dataset.i);
    const mv = (ev) => { p.g = Math.round(Math.max(-12, Math.min(12, (((r.bottom - ev.clientY) / r.height * 100) - 50) / 45 * 12)) * 2) / 2; if (Math.abs(p.g) < 0.25) p.g = 0; vgain(); draw(); };
    try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
    tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); prop(); toast('Голос куска: ' + dbs(p.g || 0)); }, { once: true });
    return;
  }
  if (e.target.closest('.vline') && P.music && tool === 'sel') {   // линия громкости музыки: тянуть вверх-вниз (лезвием по ней режется, 09.12)
    const r = e.target.closest('.it').getBoundingClientRect(); push();
    const mv = (ev) => { P.music.vol = Math.round(Math.max(0, Math.min(100, (r.bottom - ev.clientY) / r.height * 100))); if (!mus.paused) mus.volume = musVol(); draw(); };
    try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
    tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); prop(); toast('Музыка: ' + P.music.vol); }, { once: true });
    return;
  }
  if (it && it.dataset.k === 'ins' && tool === 'sel') {   // вставка: щелчок = выбрать, тянуть = двигать, за край = длина
    // 09.12 «вставки V3+»: тянешь вверх-вниз = на V2, V3, V4…; с Shift только вверх-вниз, по времени не съезжает (как в Premiere); выбрано несколько = едут все
    const i = +it.dataset.i, x = P.inserts[i]; if (!x || locked('ins', i)) return toast('Дорожка под замком');
    const edge = e.target.classList.contains('l') ? 0 : e.target.classList.contains('r') ? 1 : -1, t0 = tAt(e), s0 = x.s, e0 = x.e, la = insTr(x), VR = vRects(), off0 = +x.off || 0; let pushed = false, warned = false;
    if (!(edge < 0 && !add && isSel('ins', i) && selS.length > 1)) select('ins', i, add);   // щелчок по одной из выбранных: тянутся все
    const grp = edge < 0 && isSel('ins', i) ? selS.filter((q) => q.k === 'ins').map((q) => P.inserts[q.i]).filter(Boolean) : [x], S = grp.map((q) => [q.s, q.e, insTr(q)]);
    const mv = (ev) => { const dt = tAt(ev) - t0, L = edge < 0 ? laneV(ev.clientY, VR) : la;
      if (!pushed && Math.abs(dt) * pps <= 2 && L === la) return; if (!pushed) { push(); pushed = true; if (edge < 0 && (e.altKey || ev.altKey)) { grp.forEach((q) => P.inserts.push(JSON.parse(JSON.stringify(q)))); toast(grp.length > 1 ? `Копии (${grp.length})` : 'Копия'); } }   // 12.12 Alt+тянуть как в Premiere: на месте остаётся копия, тянется выбранное
      if (edge === 0) { x.s = Math.min(e0 - 0.3, Math.max(0, x.t === 'remotion' ? s0 - off0 : 0, snapT(s0 + dt)));   // Remotion: левый край подрезает анимацию, как видео (12.12)
        if (x.t === 'remotion') { const o = off0 + (x.s - s0); if (o > 0.001) x.off = +o.toFixed(3); else delete x.off; } } else if (edge === 1) x.e = Math.max(s0 + 0.3, Math.min(total(), snapT(e0 + dt)));
      else {
        const lo = Math.min(...S.map((q) => q[0])), hi = Math.max(...S.map((q) => q[1])), d = ev.shiftKey ? 0 : Math.max(-lo, Math.min(total() - hi, snapT(s0 + dt) - s0));
        if (L < 2 && !warned && Math.min(...S.map((q) => q[2])) === 2) { warned = true; toast('Ниже V2 только сам ролик: вставки лежат на V2 и выше'); }
        const dl = Math.max(2 - Math.min(...S.map((q) => q[2])), Math.min(9 - Math.max(...S.map((q) => q[2])), Math.max(2, L) - la));
        grp.forEach((q, j) => { q.s = S[j][0] + d; q.e = S[j][1] + d; if (S[j][2] + dl > 2) q.tr = S[j][2] + dl; else delete q.tr; });
      }
      draw(); frame(); };
    try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
    tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); const ln = document.querySelector('.snapl'); if (ln) ln.remove(); draw(); prop();
      if (pushed && insTr(x) !== la) { const el = tl.querySelector(`.it.ins[data-i="${i}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); const ls = [...new Set(grp.map(insTr))].sort((a, b) => a - b).map((v) => 'V' + v).join(', '); toast(grp.length > 1 ? `Вставки (${grp.length}) на ${ls}` : 'На ' + ls); } }, { once: true });
    return;
  }
  if (tool === 'cut' && it) { if (it.dataset.k !== 'ins' || ((P.inserts || [])[+it.dataset.i] || {}).t === 'remotion') { halt(); cutAt(it.dataset.k, +it.dataset.i, snapT(tAt(e)), e.shiftKey); $('cutl').hidden = true; } return; }
  const k0 = it && it.dataset.k, body = it && k0 === 'clip' && !e.target.classList.contains('h');
  if (!it || body) {   // пустое место или тело куска видео / голоса: рамка выделения (зажал и протянул по нужным кускам)
    if (body && locked('clip')) return toast('Дорожка под замком');
    const x0 = e.clientX - rect.left, y0 = e.clientY - rect.top, band = $('band'), keep = add ? selS.slice() : [], keepS = [...sfxSel], one = body ? { k: 'clip', i: +it.dataset.i } : null;
    if (body) { const part = !linkOn || e.altKey ? (it.closest('#t-aud') ? 'a' : 'v') : null; if (!add || selPart !== part) selPart = part; }   // щелчок по телу куска: только эта дорожка (связь выключена или Alt)
    let moved = false;
    const mv = (ev) => {
      const x1 = ev.clientX - rect.left, y1 = ev.clientY - rect.top; if (!moved && Math.hypot(x1 - x0, y1 - y0) < 4) return; moved = true;
      const L = Math.min(x0, x1), R = Math.max(x0, x1), T = Math.min(y0, y1), B = Math.max(y0, y1);
      Object.assign(band.style, { left: L + 'px', top: T + 'px', width: R - L + 'px', height: B - T + 'px' }); band.hidden = false;
      const hit = [];
      tl.querySelectorAll('.it').forEach((el) => { const b = el.getBoundingClientRect(), l = b.left - rect.left, t = b.top - rect.top;
        if (l < R && l + b.width > L && t < B && t + b.height > T) { const k = el.dataset.k, i = +el.dataset.i; if (!hit.some((x) => x.k === k && x.i === i)) hit.push({ k, i }); } });
      if (!linkOn) { const lanes = new Set([...tl.querySelectorAll('.it')].filter((el) => { const b = el.getBoundingClientRect(), l = b.left - rect.left, t = b.top - rect.top; return el.dataset.k === 'clip' && l < R && l + b.width > L && t < B && t + b.height > T; }).map((el) => (el.closest('#t-aud') ? 'a' : 'v'))); selPart = lanes.size === 1 ? [...lanes][0] : null; }
      setSel([...keep, ...hit.filter((x) => !keep.some((y) => y.k === x.k && y.i === x.i))]);
      sfxSel = new Set([...keepS, ...[...tl.querySelectorAll('.sfxit')].filter((el) => { const b = el.getBoundingClientRect(), l = b.left - rect.left, t = b.top - rect.top; return l < R && l + b.width > L && t < B && t + b.height > T; }).map((el) => el.dataset.o)]);
      tl.querySelectorAll('.sfxit').forEach((el) => el.classList.toggle('sel', sfxSel.has(el.dataset.o)));
      tl.querySelectorAll('.it').forEach((el) => el.classList.toggle('sel', isSel(el.dataset.k, +el.dataset.i) && (el.dataset.k !== 'clip' || !selPart || selPart === (el.closest('#t-aud') ? 'a' : 'v'))));
    };
    try { tl.setPointerCapture(e.pointerId); } catch (_) {}
    tl.addEventListener('pointermove', mv);
    tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); band.hidden = true;
      if (!moved) { if (one) { if (add) setSel(isSel(one.k, one.i) ? selS.filter((x) => !(x.k === one.k && x.i === one.i)) : [...selS, one]); else setSel([one]); } else if (!add) clearSel(); }
      draw(); if (selS.length) setTab('prop'); else prop(); }, { once: true });
    return;
  }
  const k = it.dataset.k, i = +it.dataset.i, edge = e.target.classList.contains('l') ? 0 : e.target.classList.contains('r') ? 1 : -1;
  if (locked(k)) return toast('Дорожка под замком');
  if (k === 'mus') {   // 09.12 клип музыки: щелчок = выбрать кусок, крайний край = подрезать начало или конец (как в Premiere), край у реза = двигать рез, тело = сдвинуть клип
    select('mus', i, add); if (add || !P.music) return;
    const m0 = JSON.stringify(P.music), B0 = musBounds(), N = B0.length - 1, x0 = e.clientX; let moved = false;
    const mv = (ev) => { const dt = (ev.clientX - x0) / pps; if (!moved && Math.abs(ev.clientX - x0) < 3) return;
      if (!moved) { moved = true; halt(); push(); }
      const m = Object.assign(P.music, JSON.parse(m0)), s0 = m.start || 0, cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      if (edge === 0 && i === 0) { const a = fq(cl(snapT(B0[0] + dt), Math.max(0, B0[0] - s0 * spd()), B0[1] - MIN)); m.start = Math.max(0, s0 + (a - B0[0]) / spd()); m.pos = a; }
      else if (edge === 1 && i === N - 1) { const b = fq(cl(snapT(B0[N] + dt), B0[N - 1] + MIN, Math.min(total(), B0[0] + (musDur() - s0) * spd()))); m.end = b >= total() - FR / 2 ? null : b; }
      else if (edge >= 0) { const j = edge === 0 ? i : i + 1; m.cuts = B0.slice(1, -1); m.cuts[j - 1] = fq(cl(snapT(B0[j] + dt), B0[j - 1] + MIN, B0[j + 1] - MIN)); }
      else { const d = fq(cl(snapT(B0[0] + dt) - B0[0], -B0[0], total() - MIN - B0[0])); m.pos = B0[0] + d; m.cuts = B0.slice(1, -1).map((c) => c + d); if (m.end != null) m.end += d; }
      if (['start', 'pos', 'end'].some((q) => Math.abs((m[q] ?? -1) - (JSON.parse(m0)[q] ?? -1)) > 1e-6)) m.set = true;   // прилип обратно = ничего не менялось
      draw(); };
    try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
    tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); const ln = document.querySelector('.snapl'); if (ln) ln.remove();
      if (moved && JSON.stringify(P.music) === m0) { hist.pop(); tools(); } if (moved) { musSync(); prop(); } draw(); tools(); }, { once: true });
    return;
  }
  if (k === 'clip') { const part = !linkOn || e.altKey ? (it.closest('#t-aud') ? 'a' : 'v') : null; if (!add || selPart !== part) selPart = part; }
  if (add) { select(k, i, true); return; }
  if (!isSel(k, i) || selS.length > 1 && edge >= 0) { setSel([{ k, i }]); setTab('prop'); }
  const base = snapshot(), x0 = e.clientX; let moved = false;
  const mv = (ev) => {
    const dt = (ev.clientX - x0) / pps; if (!moved && Math.abs(ev.clientX - x0) < 3) return;
    if (!moved) { moved = true; halt(); hist.push(base); fut = []; }
    Object.assign(P, JSON.parse(base));
    if (k === 'clip' && edge >= 0) {   // край куска: магнитная дорожка, всё после него едет
      const p = P.pieces[i], S0 = starts(), s0 = S0[i];
      if (edge === 0) { const a = Math.min(p.b - MIN, Math.max(0, fq(p.a + dt))); ripple(s0, -(a - p.a)); p.a = a; seek(s0); }
      else { const end0 = s0 + p.b - p.a, tEnd = snapT(end0 + dt), b = Math.min(P.duration || 1e9, Math.max(p.a + MIN, fq(p.b + (tEnd - end0)))); ripple(Math.min(end0, s0 + b - p.a), b - p.b); p.b = b; seek(Math.max(s0, s0 + b - p.a - FR)); }
    } else if (k === 'sub') {
      const x = P.subs[i], prev = P.subs[i - 1], next = P.subs[i + 1], lo = prev ? prev.e : 0, hi = next ? next.s : total();
      // край вплотную к соседу двигает и соседа (как «прокатка» в Premiere): субтитры идут сплошняком, иначе их не растянуть
      if (edge === 0) { const glued = prev && x.s - prev.e < 0.05, l0 = glued ? prev.s + MIN : lo; x.s = Math.min(x.e - MIN, Math.max(l0, snapT(x.s + dt, i))); if (glued) prev.e = x.s; }
      else if (edge === 1) { const glued = next && next.s - x.e < 0.05, h0 = glued ? next.e - MIN : hi; x.e = Math.max(x.s + MIN, Math.min(h0, snapT(x.e + dt, i))); if (glued) next.s = x.e; }
      else { const d = x.e - x.s; let s = snapT(x.s + dt, i); if (Math.abs(s - (x.s + dt)) < 1e-9) s = snapT(x.e + dt, i) - d; s = Math.min(hi - d, Math.max(lo, s)); x.s = s; x.e = s + d; }
      seek(edge === 1 ? x.e - FR : x.s);
    }
    draw(); prop();
  };
  try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
  tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv); const ln = document.querySelector('.snapl'); if (ln) ln.remove(); draw(); tools(); }, { once: true });
  draw(); prop();
});
tl.addEventListener('dblclick', (e) => {   // двойной щелчок: текст править, кусок видео смотреть с начала
  const it = e.target.closest('.it'); if (!it || tool !== 'sel') return;
  if (it.dataset.k === 'sub') { setTab('prop'); setTimeout(() => { const t = $('i-text'); if (t) { t.focus(); t.select(); } }, 30); }
  else if (it.dataset.k === 'clip') { halt(); seek(starts()[+it.dataset.i]); }
});
$('tlw').addEventListener('wheel', (e) => {
  if (!P) return;
  if (e.ctrlKey || e.metaKey || e.altKey) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - $('tlw').getBoundingClientRect().left); }
  else if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('tlw').scrollLeft += e.deltaY; }
}, { passive: false });
$('labs').addEventListener('click', (e) => {   // кнопки дорожек: глаз, M, S, замок; название = выделить дорожку
  const h = e.target.closest('.hd'); if (!h || !P || !h.dataset.tr) return;
  const b = e.target.closest('[data-act]'), r = TR()[h.dataset.tr] || (TR()[h.dataset.tr] = {});   // A4, A5… заводятся, когда на них лёг звук
  if (b) { r[b.dataset.act] = !r[b.dataset.act]; if (r.lock) setSel(selS); draw(); frame(); prop(); toast({ hide: r.hide ? 'Дорожка скрыта' : 'Дорожка видна', mute: r.mute ? 'Звук дорожки выключен' : 'Звук дорожки включён', solo: r.solo ? 'Соло: слышно только её' : 'Соло снято', lock: r.lock ? 'Дорожка под замком' : 'Замок снят' }[b.dataset.act]); return; }
  if (e.target.closest('.nm')) selectTrack(h.dataset.tr, e.shiftKey || e.ctrlKey);
});

// ---------- действия ----------
function split() {   // рез на плейхеде: выбранные тексты под плейхедом или видео (S, Ctrl+K как в Premiere, Ctrl+B как в CapCut)
  const subs = selS.filter((x) => x.k === 'sub' && P.subs[x.i] && st > P.subs[x.i].s + FR / 2 && st < P.subs[x.i].e - FR / 2);
  if (subs.length) return cutAt('sub', subs[0].i, st);
  if (selS.some((x) => x.k === 'mus') && musTT(st) != null) return cutAt('mus', 0, st);   // выбрана музыка: Ctrl+B режет её
  const gi = selS.find((x) => x.k === 'ins' && ((P.inserts || [])[x.i] || {}).t === 'remotion');   // выбрана графика Remotion: Ctrl+B режет её (12.12)
  if (gi && cutAt('ins', gi.i, st)) return;
  if (!cutAt('clip', 0, st)) toast('Здесь резать нечего: плейхед у самого края куска');
}
function remove(ripple_) {   // удалить всё выбранное: видео со сдвигом (магнитная дорожка), тексты оставляют место
  if (sfxSel.size) {   // 12.12: выбранные звуки Delete убирает (свободный звук целиком, у куска и графики снимается звук)
    push(); let n = 0; const ks = [...sfxSel];
    ks.filter((k) => k[0] !== 'f').map(sfxOwner).forEach((o) => { if (o && o.sfx) { o.sfx = null; n++; } });
    ks.filter((k) => k[0] === 'f').map((k) => +k.slice(1)).sort((a, b) => b - a).forEach((i) => { P.sounds.splice(i, 1); n++; });
    sfxSel.clear(); setSel(selS.filter((x) => x.k !== 'snd')); draw(); prop(); autosave(); toast(n === 1 ? 'Звук убран' : `Звуков убрано: ${n}`); if (!selS.length) return;
  }
  if (!selS.length) return;
  const clips = selS.filter((x) => x.k === 'clip').map((x) => x.i), subs = selS.filter((x) => x.k === 'sub').map((x) => x.i), ins = selS.filter((x) => x.k === 'ins').map((x) => x.i);
  if (clips.length >= P.pieces.length) return toast('Нельзя удалить все куски: ролик станет пустым');
  // 09.12 музыка: удалить весь клип = выключить (как было); крайний кусок после лезвия = подрезка с магнитом (как V1): слева удалил,
  // музыка стоит на том же месте, но играет с точки реза. shortcut: дыру из середины музыки не вырезать (сборка знает один отрезок трека), понадобится = массив отрезков в mix_takt
  const mi = P.music ? selS.filter((x) => x.k === 'mus').map((x) => x.i) : [], MB = P.music ? musBounds() : [], MN = MB.length - 1;
  let mL = 0, mR = 0; while (mi.includes(mL)) mL++; while (mi.includes(MN - 1 - mR)) mR++;
  if (mi.length && mi.length < MN && mL + mR < mi.length) return toast('Из середины музыки вырезать нельзя: удали крайний кусок');
  push();
  if (mi.length && mi.length >= MN) P.music.on = false;
  else if (mi.length) { const m = P.music, d = MB[mL] - MB[0];
    if (mR) m.end = MB[MN - mR];
    if (mL) { m.start = (m.start || 0) + d / spd(); if (m.end != null) m.end -= d; }
    m.cuts = MB.slice(1 + mL, MN - mR).map((c) => c - d); m.set = true; }
  subs.sort((a, b) => b - a).forEach((i) => P.subs.splice(i, 1));
  ins.sort((a, b) => b - a).forEach((i) => P.inserts.splice(i, 1));
  clips.sort((a, b) => b - a).forEach((i) => { const s0 = starts()[i], p = P.pieces[i]; P.pieces.splice(i, 1); ripple(s0, -(p.b - p.a)); });
  const n = selS.length; clearSel(); seek(Math.min(st, total() - FR)); draw(); prop(); toast(n > 1 ? `Удалено: ${n}` : 'Удалено');
}
function trimTo(side) {   // Q и W как в Premiere: срезать начало (Q) или конец (W) куска до плейхеда, остальное сдвигается
  if (locked('clip')) return toast('Дорожка под замком');
  const q = at(st), p = P.pieces[q.i];
  if (side === 0 ? q.src - p.a < FR / 2 : p.b - q.src < FR / 2) return;   // 09.12 его «нужно на 3 кадра перейти… чтобы я мог отрезать ровно там, где хочу. Всегда»: запас полкадра, а не 0,1 с
  if (side === 0 ? p.b - q.src < FR : q.src - p.a < FR) return toast('Кусок станет короче кадра');
  push();
  if (side === 0) { ripple(q.s0, -(q.src - p.a)); p.a = q.src; seek(q.s0); }
  else { ripple(st, -(p.b - q.src)); p.b = q.src; seek(st - FR); }
  draw(); prop(); toast(side === 0 ? 'Начало куска срезано до плейхеда' : 'Конец куска срезан от плейхеда');
}
function edgeJump(dir) {   // ↑ и ↓: к соседней склейке, как в Premiere
  const pts = [0, ...starts().slice(1), total()]; const t = dir < 0 ? [...pts].reverse().find((x) => x < st - 1e-3) : pts.find((x) => x > st + 1e-3);
  if (t != null) seek(t);
}
function addGfx(how) {   // графика на плейхеде: заголовок из фразы под плейхедом (how = 'text': «Новый текст», кнопка «Текст»), дальше «Правка» или чат
  if (locked('ins')) return toast('Дорожка под замком');
  const x = P.subs.find((q) => st >= q.s && st < q.e), words = how === 'text' ? 'Новый текст' : x ? x.t.replace(/\s+/g, ' ').split(' ').slice(0, 4).join(' ') : 'Главная мысль';
  push(); const a = Math.min(st, Math.max(0, total() - 1)); (P.inserts = P.inserts || []).push({ kind: 'gfx', t: 'title', text: words, s: a, e: Math.min(total(), a + 2.5) });
  P.inserts.sort((p, q) => p.s - q.s); sfxAuto(); gfxKey = ''; select('ins', P.inserts.findIndex((q) => q.kind === 'gfx' && q.s === a)); frame();
  if (how === 'text') setTimeout(() => { const t = document.querySelector('#p-prop [data-f="text"]'); if (t) { t.focus(); t.select(); } }, 40);
}
function addText() { return addGfx('text'); }
// 12.12 его «нажал Ctrl+C, звук не копируется… и для клипов, и графики, и вообще для всего»: буфер внутри Takt, Ctrl+V ставит на плейхед (первое из скопированного = плейхед)
let CLIP = null;
function copySel() {
  const evT = new Map(sfxItems().map(([o, t]) => [o, t])), S0 = starts(), J = (x) => JSON.parse(JSON.stringify(x));
  const snd = [...sfxSel].map(sfxOwner).filter((o) => o && o.sfx && o.sfx.file).map((o) => ({ t: evT.get(o), sfx: { ...J(o.sfx), auto: false } }));
  const ins = selS.filter((x) => x.k === 'ins').map((x) => (P.inserts || [])[x.i]).filter(Boolean).map(J);
  const subs = selS.filter((x) => x.k === 'sub').map((x) => P.subs[x.i]).filter(Boolean).map(J);
  const cl = selS.filter((x) => x.k === 'clip' && P.pieces[x.i]).sort((a, b) => a.i - b.i), clips = cl.map((x) => J(P.pieces[x.i]));
  const n = snd.length + ins.length + subs.length + clips.length; if (!n) return toast('Выдели, что скопировать');
  const t0 = Math.min(...snd.map((q) => q.t - (q.sfx.peak || 0)), ...ins.map((q) => q.s), ...subs.map((q) => q.s), ...cl.map((x) => S0[x.i]));
  CLIP = { snd, ins, subs, clips, t0 }; toast(`Скопировано: ${n}. Ctrl+V ставит на плейхед`);
}
function pasteClip() {
  if (!CLIP) return toast('Буфер пуст: выдели и нажми Ctrl+C'); halt();
  const before = snapshot(), h = hist.length, J = (x) => JSON.parse(JSON.stringify(x)); let n = 0, skip = 0; const nIns = [], nSub = [], nSnd = [];
  if (CLIP.clips.length && !locked('clip')) {   // куски видео: магнитная дорожка, вставка на плейхеде со сдвигом всего после (как вставка в CapCut)
    cutAt('clip', 0, st); hist.length = h;   // рез под плейхедом без своего шага отмены
    const S0 = [...starts(), total()], k = S0.reduce((b, s, i) => (Math.abs(s - st) < Math.abs(S0[b] - st) ? i : b), 0), at0 = S0[k], dur = CLIP.clips.reduce((v, p) => v + p.b - p.a, 0);
    ripple(at0, dur); (P.sounds || []).forEach((q) => { if (q.t >= at0 - 1e-6) q.t = +(q.t + dur).toFixed(3); }); P.pieces.splice(k, 0, ...CLIP.clips.map(J)); n += CLIP.clips.length;
  }
  const d = st - CLIP.t0, D = total();
  for (const q0 of CLIP.ins) { if (locked('ins')) break; const q = J(q0); q.s = +(q.s + d).toFixed(3); q.e = +Math.min(D, q.e + d).toFixed(3); if (q.e - q.s < 0.3) { skip++; continue; }
    let L = insTr(q); while (L < 9 && (P.inserts || []).some((x) => x && insTr(x) === L && x.s < q.e - 1e-6 && x.e > q.s + 1e-6)) L++;   // своя дорожка, если место занято
    if (L > 2) q.tr = L; else delete q.tr; (P.inserts = P.inserts || []).push(q); nIns.push(q); n++; }
  for (const q0 of CLIP.subs) { if (locked('sub')) break; const q = J(q0); q.s = +(q.s + d).toFixed(3); q.e = +Math.min(D, q.e + d).toFixed(3);
    if (q.e - q.s < MIN || P.subs.some((x) => x.s < q.e - 1e-6 && x.e > q.s + 1e-6)) { skip++; continue; } P.subs.push(q); nSub.push(q); n++; }   // текст не ложится на текст
  P.subs.sort((a, b) => a.s - b.s);
  const len = (q) => +q.sfx.len || (SFXL.find((x) => x.file === q.sfx.file) || {}).dur || 0.6;
  for (const q0 of CLIP.snd) { const q = J(q0); q.t = +(q.t + d).toFixed(3); const a = q.t - (q.sfx.peak || 0); if (a >= D) { skip++; continue; }
    let L = sfxTr(q); while (L < 15 && sfxItems().some(([o, t]) => o.sfx && o.sfx.file && sfxTr(o) === L && t - (o.sfx.peak || 0) < a + len(q) && t - (o.sfx.peak || 0) + len(o) > a)) L++;
    if (L > 3) q.sfx.tr = L; else delete q.sfx.tr; (P.sounds = P.sounds || []).push(q); nSnd.push(q); n++; }
  if (!n) { Object.assign(P, JSON.parse(before)); return toast(skip ? 'Сюда не встало: место занято или конец ролика' : 'Нечего вставить'); }
  hist.push(before); if (hist.length > 200) hist.shift(); fut = []; tools(); autosave();
  setSel([...nIns.map((q) => ({ k: 'ins', i: P.inserts.indexOf(q) })), ...nSub.map((q) => ({ k: 'sub', i: P.subs.indexOf(q) }))]); sfxSel = new Set(nSnd.map((q) => 'f' + P.sounds.indexOf(q)));
  insKey = ''; gfxKey = ''; draw(); frame(); prop(); toast(`Вставлено: ${n}${skip ? `, не встало: ${skip}` : ''}`);
}
// ---------- горячие клавиши (09.12 его «в настройках шорткаты… под кэпкатовские, под премьеровские или под мои… упрощённые для чайника»):
// действие = id; набор = какие клавиши у каких действий (код клавиши, не буква: работает и в русской раскладке); любую можно поменять в «Настройках»
function selAll() { setSel([...P.subs.map((_, i) => ({ k: 'sub', i })), ...P.pieces.map((_, i) => ({ k: 'clip', i }))]); draw(); setTab('prop'); }
const ACT = [
  ['Инструменты', [['sel', 'Выбор', () => setTool('sel')], ['cut', 'Лезвие (щелчок режет, Shift+щелчок все дорожки)', () => setTool('cut')]]],
  ['Монтаж', [['split', 'Разрезать на плейхеде', () => split()], ['splitAll', 'Разрезать все дорожки на плейхеде', () => cutAt(null, 0, st, true)], ['del', 'Удалить выбранное', () => remove()],
    ['trimS', 'Срезать начало куска до плейхеда', () => trimTo(0)], ['trimE', 'Срезать конец куска от плейхеда', () => trimTo(1)], ['text', 'Свой текст поверх ролика', () => addText()], ['gfx', 'Графика на плейхеде', () => addGfx()]]],
  ['Просмотр', [['play', 'Играть / стоп', () => splay(sv.paused)], ['playL', 'Играть', () => splay(true)], ['stop', 'Стоп', () => splay(false)],
    ['fPrev', 'Кадр назад', () => stepTo(st - FR)], ['fNext', 'Кадр вперёд', () => stepTo(st + FR)], ['f5Prev', '5 кадров назад', () => stepTo(st - 5 * FR)], ['f5Next', '5 кадров вперёд', () => stepTo(st + 5 * FR)],
    ['ePrev', 'К прошлой склейке', () => { halt(); edgeJump(-1); }], ['eNext', 'К следующей склейке', () => { halt(); edgeJump(1); }], ['home', 'В начало', () => stepTo(0)], ['end', 'В конец', () => stepTo(total())]]],
  ['Таймлайн и выделение', [['zIn', 'Приблизить', () => zoom(1.5)], ['zOut', 'Отдалить', () => zoom(1 / 1.5)], ['fit', 'Весь ролик', () => $('b-fit').click()], ['snap', 'Прилипание вкл / выкл', () => $('b-snap').click()],
    ['all', 'Выделить всё', selAll], ['none', 'Снять выделение', () => select(null)], ['keys', 'Окно горячих клавиш', () => keysShow($('keys').hidden)]]],
];
const ACTS = Object.fromEntries(ACT.flatMap(([, r]) => r.map(([id, n, f]) => [id, { n, f }])));
const PR_BASE = { sel: ['KeyV'], cut: ['KeyC'], split: ['KeyS', 'Ctrl+KeyK'], splitAll: ['Ctrl+Shift+KeyK'], del: ['Delete', 'Backspace'], trimS: ['KeyQ'], trimE: ['KeyW'], text: ['KeyT'], gfx: ['KeyG'],
  play: ['Space'], playL: ['KeyL'], stop: ['KeyK'], fPrev: ['ArrowLeft'], fNext: ['ArrowRight'], f5Prev: ['Shift+ArrowLeft'], f5Next: ['Shift+ArrowRight'], ePrev: ['ArrowUp'], eNext: ['ArrowDown'],
  home: ['Home'], end: ['End'], zIn: ['Equal'], zOut: ['Minus'], fit: ['Backslash'], snap: ['KeyN'], all: ['Ctrl+KeyA'], none: ['Escape'], keys: ['Shift+Slash'] };
const PRESETS = {
  kirill: ['Premiere и A, D', 'Premiere + кадр на A и D, все дорожки Ctrl+Shift+C', { ...PR_BASE, fPrev: ['ArrowLeft', 'KeyA'], fNext: ['ArrowRight', 'KeyD'], splitAll: ['Ctrl+Shift+KeyC', 'Ctrl+Shift+KeyK'] }],
  premiere: ['Premiere', 'Клавиши Premiere Pro', PR_BASE],
  capcut: ['CapCut', 'Клавиши CapCut', { ...PR_BASE, sel: ['KeyA'], cut: ['KeyB'], split: ['Ctrl+KeyB'], splitAll: [], playL: [], stop: [], snap: ['KeyN'], fit: ['Shift+KeyZ'] }],
  simple: ['Простые', 'Только главное, для новичка', { split: ['KeyS'], del: ['Delete', 'Backspace'], text: ['KeyT'], play: ['Space'], fPrev: ['ArrowLeft'], fNext: ['ArrowRight'], zIn: ['Equal'], zOut: ['Minus'], fit: ['Backslash'], none: ['Escape'], keys: ['Shift+Slash'] }],
};
let KM = (() => { try { const j = JSON.parse(localStorage.getItem('takt-keys'));   // не ls(): он объявлен ниже, тут был бы всегда набор по умолчанию
 if (j && j.map) return j; } catch (_) {} return { preset: 'kirill', map: PRESETS.kirill[2] }; })();
const saveKM = () => { try { localStorage.setItem('takt-keys', JSON.stringify(KM)); } catch (_) {} keysHTML(); };
const combo = (e) => (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.shiftKey ? 'Shift+' : '') + (e.altKey ? 'Alt+' : '') + e.code;
const KN = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Equal: '=', Minus: '−', Backslash: '\\', Slash: '/', Space: 'Пробел', Escape: 'Esc', Backquote: '`', BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Semicolon: ';', Quote: "'" };
const keyName = (k) => (k === 'Shift+Slash' ? '?' : k.split('+').map((p) => KN[p] || p.replace(/^Key|^Digit|^Numpad/, '')).join('+'));
const actOf = (c) => Object.keys(KM.map).find((id) => ACTS[id] && (KM.map[id] || []).includes(c));
function keysHTML() {   // окно «?»: из нынешнего набора
  const rows = ACT.map(([g, r]) => [g, r.filter(([id]) => (KM.map[id] || []).length).map(([id, n]) => [KM.map[id].map(keyName).join(', '), n])]).filter(([, r]) => r.length);
  rows.push(['Всегда', [['Ctrl+Z / Ctrl+Shift+Z', 'Отменить / вернуть'], ['Ctrl+колесо', 'Масштаб под мышью'], ['Ctrl+C / Ctrl+V', 'Копировать / вставить на плейхед'], ['Alt+тянуть', 'Копия звука или графики'], ['Shift или Ctrl+щелчок', 'Добавить к выделению'], ['Зажать и протянуть', 'Выделить рамкой']]]);
  $('keys').innerHTML = `<div class="kbox"><div class="khd"><b>Горячие клавиши · ${esc((PRESETS[KM.preset] || ['Свои'])[0])}</b><button class="link" id="keys-x">Закрыть</button></div><div class="kcols">${rows.map(([g, r]) => `<div><h3>${g}</h3>${r.map(([k, v]) => `<p><kbd>${esc(k)}</kbd><span>${esc(v)}</span></p>`).join('')}</div>`).join('')}</div><p class="m" style="margin:14px 0 0">Поменять: «Настройки» → «Горячие клавиши»</p></div>`;
}
keysHTML();
const keysShow = (on) => { $('keys').hidden = !on; };
$('keys').onclick = (e) => { if (e.target === $('keys') || e.target.id === 'keys-x') keysShow(false); };
$('b-keys').onclick = () => keysShow($('keys').hidden);
$('toolsel').onclick = (e) => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); };
$('b-gfx').onclick = () => addGfx();
$('b-safe2').onclick = (e) => { e.stopPropagation(); $('b-safe').click(); };   // 09.12 его «хочу кнопку проверить сейф-зону»: на экране, где смотришь, с подписью
$('b-safe').onclick = () => { safeOn = !safeOn; try { localStorage.setItem('takt-safe', safeOn ? '1' : '0'); } catch (_) {} safeUI(); toast(safeOn ? `Так ролик выглядит в ${P && P.fmt === '16:9' ? 'YouTube' : 'Instagram'}: важное держи внутри пунктира` : 'Сейф-зона скрыта'); };
$('b-undo').onclick = undo; $('b-redo').onclick = redo; $('b-split').onclick = split; $('b-del').onclick = () => remove(); $('b-text').onclick = addText;
$('b-zin').onclick = () => zoom(1.5); $('b-zout').onclick = () => zoom(1 / 1.5); $('b-fit').onclick = () => { fitMode = true; draw(); $('tlw').scrollLeft = 0; };
$('zr').oninput = (e) => zoomTo(rToZ(+e.target.value));
$('b-link').onclick = () => { linkOn = !linkOn; try { localStorage.setItem('takt-link', linkOn ? '1' : '0'); } catch (_) {} $('b-link').setAttribute('aria-pressed', linkOn); if (linkOn && selPart) { selPart = null; draw(); prop(); } toast(linkOn ? 'Связь включена: картинка и звук куска выделяются вместе' : 'Связь выключена: выделяется только та дорожка, по которой щёлкнул'); };
$('b-link').setAttribute('aria-pressed', linkOn);
$('b-snap').onclick = () => { snapOn = !snapOn; try { localStorage.setItem('takt-snap', snapOn ? '1' : '0'); } catch (_) {} tools(); toast(snapOn ? 'Прилипание включено' : 'Прилипание выключено'); };
addEventListener('keydown', (e) => {
  if (!P || $('s-studio').hidden || exporting) return;
  if (e.target.closest && e.target.closest('.md')) return;   // клавиши на карточке панели «Проект» (Delete убирает материал) таймлайн не слушает
  const typing = /TEXTAREA|INPUT/.test(e.target.tagName) && e.target.type !== 'range', ctrl = e.ctrlKey || e.metaKey, c = e.code;
  if (!$('sheet').hidden || !$('nsheet').hidden || !$('rsheet').hidden || ($('sbbox') && !$('sbbox').hidden) || ($('mockbox') && !$('mockbox').hidden)) return;   // под окнами «Новый проект» и «Что сделать» таймлайн не слушает
  if (!$('xsheet').hidden) { if (e.key === 'Escape') $('xsheet').hidden = true; return; }   // под окном экспорта таймлайн не слушает (Gemini 08.12)
  if (!$('bmenu').hidden && e.key === 'Escape') return bmenu(false);
  if (!$('keys').hidden) { if (e.key === 'Escape' || e.key === '?' || (e.shiftKey && c === 'Slash')) keysShow(false); return; }   // русская раскладка: та же клавиша
  if (ctrl && c === 'KeyZ' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && c === 'KeyY' && !typing) { e.preventDefault(); redo(); return; }
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  if (ctrl && !e.shiftKey && !e.altKey && (c === 'KeyC' || c === 'KeyV')) { e.preventDefault(); return c === 'KeyC' ? copySel() : pasteClip(); }   // 12.12, всегда, в любом наборе клавиш
  const id = actOf(combo(e)); if (!id) return;   // клавиша из набора «Настроек» (наборы: PRESETS)
  e.preventDefault(); ACTS[id].f();
});

// ---------- предпросмотр ----------
// фраза в предпросмотре: главное слово (самое длинное, как в сборке) по стилю, у «Слово загорается» несказанные приглушены
// выделенное слово: acc строкой = это слово (выбрала нейросеть или человек), true = самое длинное во фразе (как в сборке)
const norm = (w) => w.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}-]/gu, '');
function accIndex(ws, acc) {
  if (!acc) return -1;
  if (typeof acc === 'string') { const a = norm(acc); const k = ws.findIndex((w) => norm(w) === a); return k >= 0 ? k : ws.findIndex((w) => a && norm(w).startsWith(a.slice(0, Math.max(3, a.length - 2)))); }
  return ws.reduce((b, w, k) => (w.length > ws[b].length ? k : b), 0);
}
// Строки фразы по правилу пирамиды, те же, что у сборки (engine/subs_edit.py pyramid и blog_layout; его правило 08.12):
// влезает = одна строка, иначе две, верхняя не длиннее нижней, строка не кончается предлогом; в «Блоге» акцент посреди фразы
// идёт с хвостом второй строкой (третьей строки нет). Ширины в долях размера буквы: от размера окна не зависят.
const WEAKW = new Set('с и в у а о к я на по за от до из не но что как ли бы при для без под над между через даже если чтобы'.split(' '));
const bareW = (w) => norm(w).replace(/-/g, '');
const fontOf = {}, mctx = document.createElement('canvas').getContext('2d');
function fontFor(sty, acc) {   // шрифт стиля из CSS (тот же, что рисует просмотр), один раз на стиль
  const k = sty.id + (acc ? 'a' : '');
  if (!fontOf[k]) { const d = document.createElement('div'); d.className = 'cap s-' + sty.id; d.style.cssText = 'position:absolute;visibility:hidden;left:-9999px';
    d.innerHTML = `<span class="k${acc ? ' a' : ''}">Ж</span>`; document.body.appendChild(d); const c = getComputedStyle(d.firstChild); fontOf[k] = `${c.fontWeight} 100px ${c.fontFamily}`; d.remove(); }
  return fontOf[k];
}
const em = (t, f) => { mctx.font = f; return mctx.measureText(t).width / 100; };
function pyramidLines(ws, sty, ai, wide) {
  const up = (w) => (sty.caps ? w.toUpperCase() : w), n = ws.length, all = [[...ws.keys()]];
  if (sty.id === 'blog') {
    if (ai > 0 && ws.slice(0, ai).every((w) => WEAKW.has(bareW(w)))) return all;   // «В ТЕЛЕГРАМЕ», «В ПЕРВЫЙ РАЗ»: предлог строкой не висит
    if (ai > 0 && ai < n - 1) return [[...Array(ai).keys()], [...Array(n - ai).keys()].map((k) => k + ai)];
    if (ai === n - 1 && n > 1) return [[...Array(ai).keys()], [ai]];
    if (ai === 0 && n > 1) return [[0], [...Array(n - 1).keys()].map((k) => k + 1)];
    const t = (a, b) => ws.slice(a, b).join(' ').replace(/[.,;]+$/, '').length;
    if (t(0, n) <= 18 || n < 2) return all;
    const ks = [...Array(n - 1).keys()].map((k) => k + 1).filter((k) => !WEAKW.has(bareW(ws[k - 1])));
    if (!ks.length) return all;
    const sc = (k) => (t(0, k) > t(k, n) ? 1000 : 0) + Math.abs(t(0, k) - t(k, n)), k = ks.reduce((b, q) => (sc(q) < sc(b) ? q : b));
    return [[...Array(k).keys()], [...Array(n - k).keys()].map((q) => q + k)];
  }
  const f = fontFor(sty, false), fa = fontFor(sty, true), wl = ws.map((w, k) => em(up(w), k === ai ? fa : f)), sp = em(' ', f);
  const maxw = (sty.maxw || 880) / sty.size * (wide ? 1.6 : 1), sum = (a, b) => wl.slice(a, b).reduce((s, v) => s + v, 0) + sp * Math.max(0, b - a - 1);
  const ch = (a, b) => ws.slice(a, b).join(' ').replace(/[.…]/g, '').replace(/[,;—–\s]+$/, '').length, mc = sty.maxch, one = sty.oneline != null ? sty.oneline : mc;   // как build.py ClodexCut; oneline: его «должно быть 2 строки» (09.12)
  if (n < 2 || (sum(0, n) <= maxw && (!mc || ch(0, n) <= one))) return all;
  let best = null;
  for (let mw = maxw, g = 0; !best && g < 6; mw /= 0.9, g++)   // как сборка: не влезло = буквы на 10 % меньше (= строка шире в долях буквы)
    for (let k = 1; k < n; k++) {
      const top = sum(0, k), bot = sum(k, n); if (top > mw || bot > mw || (mc && WEAKW.has(bareW(ws[k - 1])))) continue;   // как ClodexCut: строка не кончается предлогом, нет переноса = одна строка
      const cost = (top <= bot ? bot - top : 1000 + top - bot) + (WEAKW.has(bareW(ws[k - 1])) ? 400 : 0) + (mc ? 500 * ((ch(0, k) > mc) + (ch(k, n) > mc)) : 0);
      if (!best || cost < best[0]) best = [cost, k];
    }
  if (!best) return all;   // и в две не влезает: одна строка, frame() уменьшит буквы (как сборка)
  return [[...Array(best[1]).keys()], [...Array(n - best[1]).keys()].map((q) => q + best[1])];
}
function capHTML(x, sty, tt, wide) {
  if (!x) return '';
  const ws = x.t.replace(/\n/g, ' ').trim().split(/\s+/), up = (w) => (sty.caps ? w.toUpperCase() : w);
  const ai = accIndex(ws, x.acc);
  let lit = ws.length;
  if (sty.dim != null && tt != null) {   // те же начала слов, что у сборки (word_times в subs_edit.py)
    const L = ws.map((w) => w.length + 1), tot = L.reduce((a, b) => a + b, 0), d = x.e - x.s; let acc = 0; lit = 0;
    L.forEach((l) => { if (x.s + d * 0.9 * acc / tot <= tt + 1e-6) lit++; acc += l; });
  }
  const lines = pyramidLines(ws, sty, ai, wide);
  if (sty.id === 'blog') return lines.map((ln) => ln.some((k) => k === ai) ? `<div class="ln a">${esc(ln.map((k) => up(ws[k])).join(' '))}</div>` : `<div class="ln">${esc(ln.map((k) => up(ws[k])).join(' '))}</div>`).join('');
  return lines.map((ln) => `<div class="ln">${ln.map((k) => `<span class="k${k === ai ? ' a' : ''}${k >= lit ? ' d' : ''}">${esc(up(ws[k]))}</span>`).join(' ')}</div>`).join('');
}
function fitCap(cap) {   // слово шире кадра (CAPCUT-МОНТАЖЁР): буквы меньше, как в сборке, а не вылезают за край (его снимки 1–2, 08.12)
  cap.style.fontSize = '';
  const w = cap.clientWidth, sw = Math.max(...[...cap.children].map((c) => c.scrollWidth), 0);
  if (w && sw > w + 1) cap.style.fontSize = (parseFloat(getComputedStyle(cap).fontSize) * w / sw * 0.98) + 'px';
}
// вставка на плейхеде в окне просмотра: картинка во весь кадр с наездом (как сборка: +3 % в секунду, до 12 %), карточкой или видео
let insKey = '';
let gfxKey = '';
// 09.12 графика Remotion (его «нет, ремоушен»): компоненты remotion/components, поля из ui/remotion/meta.json; в окне Remotion Player
// в изолированном iframe (sandbox allow-scripts: код графики, который пишет нейросеть, не видит window.api и файлы)
let RMETA = {}, rgIf = null, rgReady = false, rgPending = null;
const rmetaLoad = () => fetch('remotion/meta.json?' + Date.now()).then((r) => r.json()).then((j) => { RMETA = j || {}; }).catch(() => {});
rmetaLoad();
// 12.12 его «писал, что ничего не меняется… нажал скрыть дорожку и открыть, и после этого увидел»: плеер в iframe держит сборку графики на момент загрузки,
// новой графики в ней нет = пустой кадр. После сборки новой графики плееры грузятся заново (rgFrame и layFrame создадут их сами)
function rgReset() { rgIf = null; rgReady = false; document.querySelectorAll('#lays .lay iframe').forEach((f) => f.closest('.lay').remove()); }
window.addEventListener('message', (e) => { if (rgIf && e.source === rgIf.contentWindow && e.data && e.data.type === 'rg-ready') { rgReady = true; if (rgPending) rgIf.contentWindow.postMessage(rgPending, '*'); return; }
  const l = e.data && e.data.type === 'rg-ready' && [...document.querySelectorAll('#lays .lay')].find((x) => { const f = x.querySelector('iframe'); return f && e.source === f.contentWindow; });   // Remotion в нижнем слое
  if (l) { l._ready = true; if (l._pend) e.source.postMessage(l._pend, '*'); } });
function rgFrame(el, x) {
  if (!rgIf || !el.contains(rgIf)) { el.innerHTML = ''; rgIf = document.createElement('iframe'); rgIf.setAttribute('sandbox', 'allow-scripts'); rgIf.className = 'rgif'; rgIf.src = 'rplayer.html'; el.append(rgIf); rgReady = false; }
  gfxKey = 'rg';
  const [w, h] = P.fmt === '16:9' ? [1920, 1080] : [1080, 1920];
  rgPending = { type: 'rg', comp: x.comp, props: x.props || {}, place: rgPlace(x), frame: Math.round((st - x.s + (+x.off || 0)) * 25), frames: Math.max(1, Math.round((x.e - x.s + (+x.off || 0)) * 25)), w, h };
  if (rgReady) rgIf.contentWindow.postMessage(rgPending, '*');
}
// верхняя видимая вставка или графика на плейхеде (правка графики мышью на экране берёт её)
const topIns = (gfx) => { const off = outs().ins_off; return (P.inserts || []).filter((q) => q && (q.kind === 'gfx') === gfx && st >= q.s && st < q.e && !off.includes(insTr(q))).sort((a, b) => insTr(b) - insTr(a))[0]; };
function gfxFrame(x = topIns(true)) {   // графика на плейхеде тем же кодом, что рисует сборка (gfx.js), в наборе проекта
  const el = $('gfxv');
  if (!x) { if (gfxKey) { el.innerHTML = ''; gfxKey = ''; } return; }
  if (x.t === 'remotion') return rgFrame(el, x);
  const k = JSON.stringify(x) + (P.gstyle || '') + P.fmt; if (k !== gfxKey) { gfxKey = k; window.GFX.mount(el, x, P.fmt, gsOf()); }
  window.GFX.draw(el, x, st - x.s, x.e - x.s);
}
const gsOf = () => (P && window.GFX.STYLES[P.gstyle] ? P.gstyle : 'business');   // набор графики проекта; по умолчанию спокойный «Бизнес», не стиль одного автора
// 09.12 его «сделай и в окне все слои сразу»: на плейхеде видны все вставки и вся графика, каждая своим слоем по дорожке V2, V3… (верхняя поверх, на одной
// дорожке графика поверх картинки, как в экспорте). Верхняя картинка в #insv и верхняя графика в #gfxv (на них правка графики мышью), остальные слоями .lay в #lays
function insFrame() {
  const off = outs().ins_off, act = (P.inserts || []).map((q, i) => [q, i]).filter(([q]) => q && st >= q.s && st < q.e && !off.includes(insTr(q)))
    .sort((a, b) => insTr(a[0]) - insTr(b[0]) || (a[0].kind === 'gfx') - (b[0].kind === 'gfx') || a[1] - b[1]);
  const tI = act.filter(([q]) => q.kind !== 'gfx').pop(), tG = act.filter(([q]) => q.kind === 'gfx').pop(), z = (a) => String(act.indexOf(a) + 1);
  gfxFrame(tG ? tG[0] : null); $('gfxv').style.zIndex = tG ? z(tG) : '';
  layFrame(act.filter((a) => a !== tI && a !== tG), z);
  const el = $('insv'), x = tI && tI[0]; el.style.zIndex = tI ? z(tI) : '';
  if (!x) { if (insKey) { el.innerHTML = ''; insKey = ''; } return; }
  const k = x.file + '|' + x.mode + '|' + x.s;
  if (k !== insKey) { insKey = k; el.className = 'insv ' + (x.mode === 'card' ? 'card' : 'full');
    el.innerHTML = x.kind === 'video' ? `<video muted playsinline src="${url(x.file)}"></video>` : `<img src="${url(x.file)}" alt="">`; }
  insPaint(el, x);
}
function layFrame(list, z) {   // нижние слои: свой div на вставку (ключ = номер и вид), лишние убираются
  const box = $('lays'), keep = new Set();
  for (const a of list) { const [x, i] = a, id = i + (x.kind === 'gfx' ? 'g' : 'i'); keep.add(id); let el = box.querySelector(`.lay[data-id="${id}"]`);
    if (!el) { el = document.createElement('div'); el.className = 'insv lay' + (x.kind === 'gfx' ? ' gfxv' : ''); el.dataset.id = id; box.append(el); }
    el.style.zIndex = z(a);
    if (x.kind !== 'gfx') { const k = x.file + '|' + x.mode + '|' + x.s; if (k !== el._k) { el._k = k; el.classList.toggle('card', x.mode === 'card'); el.classList.toggle('full', x.mode !== 'card');
      el.innerHTML = x.kind === 'video' ? `<video muted playsinline src="${url(x.file)}"></video>` : `<img src="${url(x.file)}" alt="">`; } insPaint(el, x); continue; }
    if (x.t === 'remotion') { let f = el.querySelector('iframe');   // Remotion: свой плеер в слое, как rgFrame
      if (!f) { el.innerHTML = ''; f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.className = 'rgif'; f.src = 'rplayer.html'; el.append(f); el._ready = false; el._k = 'rg'; }
      const [w, h] = P.fmt === '16:9' ? [1920, 1080] : [1080, 1920]; el._pend = { type: 'rg', comp: x.comp, props: x.props || {}, place: rgPlace(x), frame: Math.round((st - x.s + (+x.off || 0)) * 25), frames: Math.max(1, Math.round((x.e - x.s + (+x.off || 0)) * 25)), w, h };
      if (el._ready) f.contentWindow.postMessage(el._pend, '*'); continue; }
    const k = JSON.stringify(x) + (P.gstyle || '') + P.fmt; if (k !== el._k) { el._k = k; window.GFX.mount(el, x, P.fmt, gsOf()); }
    window.GFX.draw(el, x, st - x.s, x.e - x.s);
  }
  box.querySelectorAll('.lay').forEach((el) => { if (!keep.has(el.dataset.id)) el.remove(); });
}
function insPaint(el, x) {   // наплыв 0,2 с, видео в такт ролику, медленный наезд на картинку
  const m = el.firstChild, t = st - x.s; el.style.opacity = Math.max(0, Math.min(1, t / 0.2, (x.e - st) / 0.2));
  if (x.kind === 'video') { const want = (x.trim || 0) + t; if (Math.abs(m.currentTime - want) > 0.15) m.currentTime = want; if (!sv.paused && m.paused) m.play().catch(() => {}); if (sv.paused && !m.paused) m.pause(); }
  else if (x.mode !== 'card') m.style.transform = `scale(${1 + Math.min(0.12, 0.03 * t)})`;
}
// 09.12 его «маской обрезать держатель… фон тоже должен увеличиваться… цвета посочнее»: фон отдельным слоем (растёт с зумом в frame()),
// маска сверху clip-path по исходнику (идёт за зумом), цвет CSS-фильтром на человека; сборка повторяет это в engine/kadr_takt.py
const CC0 = { s: 1, c: 1, b: 1 }, ccOf = () => ({ ...CC0, ...((P && P.cc) || {}) });
// 09.12 его «сейф-зона… как в ClodexCut… и в Premiere»: границы из .claude/premiere-panel/assets/safezone.html (замер Instagram Reels 18.10),
// поверх ролика интерфейс соцсети (его «прям как с интерфейсом Инстаграма… горизонтальное с интерфейсом Ютуба»), рисунок в ui/safe.js
const SAFE = { '9:16': { x0: 65 / 1080, x1: 1015 / 1080, y0: 240 / 1920, y1: 1680 / 1920, rx: 900 / 1080, ry: 950 / 1920 }, '16:9': { x0: 0.05, x1: 0.95, y0: 0.11, y1: 0.88 } };   // 16:9 низ: полоса и кнопки плеера
const safeOf = () => SAFE[P && P.fmt === '16:9' ? '16:9' : '9:16'];
function gfxSafe(x) {   // графика от нейросети: собрать в скрытом кадре размера экрана, измерить, сдвинуть внутрь сейф-зоны
  const sc = $('screen').getBoundingClientRect(); if (!sc.width) return;
  const box = document.createElement('div'); box.className = 'insv gfxv'; box.style.cssText = `position:fixed;left:-9999px;top:0;width:${sc.width}px;height:${sc.height}px;visibility:hidden`;
  document.body.appendChild(box);
  try { window.GFX.mount(box, x, P.fmt, gsOf()); window.GFX.draw(box, x, Math.max(0.1, (x.e - x.s) / 2), x.e - x.s);
    const rs = [...box.querySelectorAll('.gw > *')].map((n) => n.getBoundingClientRect()).filter((r) => r.width); if (!rs.length) return;
    const b0 = box.getBoundingClientRect(), L = (Math.min(...rs.map((r) => r.left)) - b0.left) / b0.width, R = (Math.max(...rs.map((r) => r.right)) - b0.left) / b0.width,
      T = (Math.min(...rs.map((r) => r.top)) - b0.top) / b0.height, B = (Math.max(...rs.map((r) => r.bottom)) - b0.top) / b0.height, z = safeOf();
    const xr = z.ry && B > z.ry && (L + R) / 2 > 0.52 ? z.rx : z.x1;   // справа кнопки Reels; плашку по центру не толкаем влево (11.12 его «неровно по центру»): её ширина и так до кнопок
    const dx = L < z.x0 ? z.x0 - L : R > xr ? xr - R : 0, dy = T < z.y0 ? z.y0 - T : B > z.y1 ? z.y1 - B : 0;
    if (Math.abs(dx) > 0.003 || Math.abs(dy) > 0.003) { x.gx = (x.gx || 0) + dx; x.gy = (x.gy || 0) + dy; }
  } finally { box.remove(); } }
function safeFrame(p) {   // кадр от нейросети: глаза не уходят за сейф-зону (крупность вокруг глаз, поэтому глаза = P.eye + y)
  const z = safeOf(), ey = P.eye + (p.y || 0), ex = (P.fx ?? 0.5) + (p.x || 0), xr = z.ry && ey > z.ry ? z.rx : z.x1;
  p.y = Math.max(z.y0 + 0.05, Math.min(Math.min(0.62, z.y1 - 0.15), ey)) - P.eye; p.x = Math.max(z.x0 + 0.1, Math.min(xr - 0.1, ex)) - (P.fx ?? 0.5); }
let safeOn = (() => { try { return localStorage.getItem('takt-safe') === '1'; } catch (_) { return false; } })();
function safeUI() { const el = $('safe'), w = P && P.fmt === '16:9'; if (!el) return; el.toggleAttribute('hidden', !safeOn || !P); $('b-safe') && $('b-safe').setAttribute('aria-pressed', safeOn); $('b-safe2') && $('b-safe2').setAttribute('aria-pressed', safeOn);   // у SVG нет свойства hidden, только атрибут
  if (!safeOn || !P) return;
  el.setAttribute('viewBox', w ? '0 0 1920 1080' : '0 0 1080 1920'); el.setAttribute('preserveAspectRatio', 'none');
  el.innerHTML = w ? window.SAFE_UI.yt : window.SAFE_UI.ig;   // ui/safe.js: интерфейс Instagram Reels или плеера YouTube поверх ролика
}
function keyUI() { const k = P && P.key && P.key.on, sc = $('screen'), c = ccOf();
  sc.classList.toggle('keyed', !!k); sc.style.setProperty('--kbg', k && P.key.bg ? `url('${url(P.key.bg)}')` : '');
  sc.style.setProperty('--ktop', (k ? (P.key.top || 0) * 100 : 0) + '%'); ['left', 'right', 'bottom'].forEach((x) => sc.style.setProperty('--k' + x, (k ? (P.key[x] || 0) * 100 : 0) + '%'));   // 09.12 маска сбоку и снизу
  sc.style.setProperty('--ccf', `saturate(${c.s}) contrast(${c.c}) brightness(${c.b})`);
  if (P && P.work && (P.greenTop === undefined || (k && P.key.top == null))) autoTop(); safeUI(); }
let topWait = null;
async function autoTop(force) {   // держатель сверху: где начинается зелёный (main.js green-top по трём кадрам). Нейросеть кадр не видит, меряем мы
  if (!P || !P.work || topWait === P.work) return; const w = P.work;
  if (P.greenTop === undefined) { topWait = w; let t = null; try { t = await window.api.greenTop(w); } catch (e) {} finally { if (topWait === w) topWait = null; }
    if (!P || P.work !== w) return; P.greenTop = t; }
  if (P.greenTop != null && P.key && P.key.on && (P.key.top == null || force)) { P.key.top = P.greenTop; keyUI(); draw(); }
  if (tab === 'prop' && !sel) prop(); }
let capKey = '';
// ---------- голос (09.12 его «голос громче не умею», «обработай голос студийно… не умею») ----------
// Сборка: engine/voice_takt.py (его цепочка 16.11 и громкость по кускам). Окно: громкость через WebAudio (у видео потолок 1),
// студийный звук = копия просмотра со студийным голосом (main.js voice-studio); пока её нет, сырой голос выравнивается до −16 LUFS, как в сборке
let selAud = false, AC = null, vsWait = '';
const GN = new Map(), dbs = (d) => (d > 0 ? '+' : d < 0 ? '−' : '') + String(Math.abs(Math.round(d * 10) / 10)).replace('.', ',') + ' дБ';
const voiceOf = () => ({ gain: 0, studio: true, ...(P.voice || {}) });
function vgainInit() {
  if (AC) return; try { AC = new AudioContext(); const lim = AC.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.08; lim.connect(AC.destination);
    [sv, sb].forEach((v) => { const g = AC.createGain(); AC.createMediaElementSource(v).connect(g).connect(lim); GN.set(v, g); }); } catch (e) { AC = null; }
}
function vgain() {
  if (!AC || !P) return; const p = P.pieces[at(st).i] || {}, v = voiceOf(), raw = P.video !== P.vstudio;
  const db = v.gain + (p.g || 0) + (raw && voiceL != null ? Math.max(-10, Math.min(20, -16 - voiceL)) : 0), k = Math.pow(10, db / 20);
  GN.forEach((g) => { if (Math.abs(g.gain.value - k) > 1e-3) g.gain.value = k; });
}
function setVideo(f) {   // источник просмотра: подмена сразу на паузе, во время просмотра на следующей паузе
  if (!P || !f) return; if (P.video === f) { P.videoNext = null; return; }   // студию выключили, пока ждала подмена: старая подмена не нужна (Gemini 09.12)
  if (!sv.paused) { P.videoNext = f; return; } P.video = f; sv.src = sb.src = url(f); sv.onloadeddata = () => { seek(st); vgain(); };
}
async function voiceSrc() {
  if (!P || !P.work) return; const w = P.work, base = P.vbase || P.video;
  if (voiceOf().studio === false) { setVideo(base); vgain(); voiceMsg(); return; }
  if (P.vstudio && P.vstudioOf === base) { setVideo(P.vstudio); vgain(); voiceMsg(); return; }
  if (vsWait === w + base) return; vsWait = w + base; voiceMsg();
  let r = null; try { r = await window.api.voiceStudio(w, base); } catch (e) {} if (vsWait === w + base) vsWait = '';
  if (!P || P.work !== w || (P.vbase || P.video) !== base) return;
  if (r && r.video) { P.vstudio = r.video; P.vstudioOf = base; if (voiceOf().studio !== false) setVideo(r.video); } else P.vstudioErr = true;
  vgain(); voiceMsg();
}
function voiceMsg() { const m = $('v-stm'); if (!m || !P) return; const v = voiceOf();
  m.textContent = v.studio === false ? 'Голос как снят, громкость выровнена (−16 LUFS)' : 'Шумодав, эквалайзер, компрессор, без шипящих, ровная громкость (−16 LUFS). '
    + (P.video === P.vstudio ? 'Так и звучит в окне' : P.vstudioErr ? 'В окне пока без обработки, в ролике будет' : 'Готовлю звук для окна, минуту…'); }
function voiceUI(pre) {   // ползунки голоса: всего ролика (и куска, если выбран кусок голоса)
  const v = voiceOf(), p = sel && sel.k === 'clip' && selAud ? P.pieces[sel.i] : null;
  return `${pre || ''}${p ? `<div class="rowi"><span>Этот кусок</span><input type="range" id="v-g" min="-12" max="12" step="0.5" value="${p.g || 0}"><b class="rv" id="v-gv">${dbs(p.g || 0)}</b></div>` : ''}
    <div class="rowi"><span>${p ? 'Весь голос' : 'Громкость'}</span><input type="range" id="v-G" min="-12" max="12" step="0.5" value="${v.gain}"><b class="rv" id="v-Gv">${dbs(v.gain)}</b></div>
    <div class="rowi"><span>Студийный звук</span><button class="sw" id="v-st" aria-pressed="${v.studio !== false}"></button></div><p class="m" style="margin:0" id="v-stm"></p>
    ${v.ext && v.ext.file ? `<div class="li">${I.mus}<div><b>${esc(base(v.ext.file))}</b><span>Голос из отдельной записи, сдвиг ${String(v.ext.offset).replace('.', ',')} с${Math.abs(v.ext.drift || 0) > 0.04 ? `, к концу уходит на ${String(v.ext.drift).replace('.', ',')} с` : ''}</span></div></div><button class="ghost" id="v-cam">Голос с камеры</button>`
      : `<button class="ghost" id="v-ext" title="Петличка, диктофон, телефон: Takt сам совместит запись со звуком камеры">Голос из отдельной записи</button>`}${extMsg ? `<p class="m" style="margin:0">${esc(extMsg)}</p>` : ''}`;
}
// 09.12 его «синхрон»: голос из отдельной записи (main.js voice-ext: сдвиг по звуку камеры, копия просмотра с этой записью, сборка берёт её)
let extMsg = '';
async function voiceExt(file) {   // file = путь записи, '' = снова звук камеры
  if (!P || !P.work) return false; const w = P.work; P.vcam = P.vcam || P.vbase || P.video;
  if (!file) { P.voice = { ...voiceOf(), ext: null }; P.vbase = P.vcam; P.vstudio = null; extMsg = ''; voiceL = null; voiceSrc(); musInfo(); prop(); return true; }
  extMsg = 'Совмещаю запись со звуком камеры…'; prop();
  const r = await window.api.voiceExt(w, file, P.vcam).catch(() => null); if (!P || P.work !== w) return false;
  if (!r || r.error) { extMsg = (r && r.error) || 'Не получилось совместить запись'; prop(); return false; }
  P.voice = { ...voiceOf(), ext: { file, offset: r.offset, score: r.score, drift: r.drift || 0 } }; P.vbase = r.video; P.vstudio = null; extMsg = ''; voiceL = null;
  voiceSrc(); musInfo(); prop(); return true;
}
const extSync = () => { const e = voiceOf().ext; if (e && e.file) voiceExt(e.file); else if (P.vcam && P.vbase !== P.vcam) { P.vbase = P.vcam; P.vstudio = null; } };   // отмена и открытие проекта
function voiceBind() {
  if ($('v-ext')) $('v-ext').onclick = async () => { const r = await window.api.pickMusic(); if (!r) return; push(); voiceExt(r.file); };
  if ($('v-cam')) $('v-cam').onclick = () => { push(); voiceExt(''); };
  const p = sel && sel.k === 'clip' && selAud ? P.pieces[sel.i] : null;
  const rg = (id, f) => { const r = $(id); if (!r) return; r.onpointerdown = () => push(); r.oninput = (e) => { f(+e.target.value); $(id + 'v').textContent = dbs(+e.target.value); vgain(); }; r.onchange = () => draw(); };
  rg('v-g', (x) => { p.g = x; }); rg('v-G', (x) => { P.voice = { ...voiceOf(), gain: x }; });
  if ($('v-st')) $('v-st').onclick = () => { push(); P.voice = { ...voiceOf(), studio: voiceOf().studio === false }; $('v-st').setAttribute('aria-pressed', String(P.voice.studio)); voiceSrc(); };
  voiceMsg();
}
// 26.12 субтитр не ложится на графику (как в блоге и ClodexCut): пока она на экране, его нет; огрызок фразы короче 0,35 с тоже не мелькает.
// То же самое в сборке: engine/subs_edit.py bez_grafiki
function capOn(x, t) { const off = outs().ins_off; let a = x.s, b = x.e;
  for (const q of P.inserts || []) { if (!q || q.kind !== 'gfx' || off.includes(insTr(q)) || q.e <= x.s || q.s >= x.e) continue; if (t >= q.s && t < q.e) return false; if (q.e <= t) a = Math.max(a, q.e); else b = Math.min(b, q.s); }
  return b - a >= 0.35 || (a === x.s && b === x.e); }
function frame() {
  const q = at(st), p = P.pieces[q.i], sty = STY(); vgain();
  const tn = trNow(st), zn = zNow(p, st - q.s0) * (1 + tn.zk); zoomOf(sv, zn, p); zoomOf($('kbg'), zn, null); insFrame();
  $('trv').style.opacity = tn.bk.toFixed(3); $('screen').style.setProperty('--trb', (tn.bl * $('screen').clientWidth / (P.fmt === '16:9' ? 1920 : 1080)).toFixed(2) + 'px');
  $('flv').style.opacity = p.fl && st - q.s0 < 0.4 ? (1 - (st - q.s0) / 0.4).toFixed(3) : 0;
  const i = P.subs.findIndex((x) => st >= x.s && st < x.e && capOn(x, st)), x = P.subs[i], cap = $('cap');
  const key = i + '|' + sty.id + '|' + (x ? x.t + x.acc : '');
  if (key !== capKey) cap.className = 'cap s-' + sty.id;
  cap.innerHTML = capHTML(x, sty, st, P.fmt === '16:9'); cap.style.top = (P.top * 100) + '%'; cap.style.setProperty('--in', (sty.intro || 0.28) + 's');
  cap.classList.toggle('w169', P.fmt === '16:9'); fitCap(cap);
  if (key !== capKey) {   // новая фраза: вход из блюра заново (во время проигрывания и при перемотке)
    capKey = key;
    if (x && sty.intro && st - x.s < 0.5) { void cap.offsetWidth; cap.classList.add('in'); }
  }
  head();
}
function seek(t) { st = fq(Math.min(Math.max(0, total() - FR), Math.max(0, t))); sv.currentTime = at(st).src; pre = -1; sb.pause(); sb.style.opacity = 0; sv.style.opacity = 1; if (P.music) { mus.pause(); musSync(); } frame(); tools();
  const w = $('tlw'), x = st * pps; if (x < w.scrollLeft || x > w.scrollLeft + w.clientWidth - 30) w.scrollLeft = x - w.clientWidth / 3; }
// Музыка в просмотре так же тихо под голосом, как в сборке (09.12 его «музыка громкая… не должна перебивать голос»): сборка ставит голос
// около −14,5 LUFS, музыку на −45 + 0,2 × громкость (50 = −35). В окне голос играет как снят (voiceL), значит музыка = voiceL + (цель + 14,5)
let musL = null, voiceL = null, musWave = null; const MW = {};   // MW[файл] = {words, text}: есть ли слова в треке (main.js music-words)
function musVol() {
  const v = P && P.music ? P.music.vol ?? 50 : 50; if (musL == null) return Math.min(1, 0.01 + v / 1400);   // пока громкость не измерена: тихо
  // 12.12 его «в такте звучит не так, как твой ролик»: в проекте без съёмки музыка главная, как в экспорте (montazh.py nosrc: −30 + 0,2·vol LUFS, 70 = −16)
  const db = P && P.nosrc ? (-30 + 0.2 * v) - musL : -16 + (-45 + 0.2 * v + 14.5) - musL;   // голос в окне всегда около −16 LUFS (студийная копия или выровненный сырой, vgain)
  return Number.isFinite(db) ? Math.max(0, Math.min(1, Math.pow(10, db / 20))) : 0.05;
}
async function musInfo() {   // громкость музыки и сырого голоса (голос мерится и без музыки: окно выравнивает его до −16, Gemini 09.12)
  if (!P) return; const cur = P, f = P.music ? P.music.file : '', w = P.work || '';
  const r = await Promise.all([f ? window.api.loud(f) : null, w ? window.api.loud(w + (voiceOf().ext ? '\\.takt\\voice_ext.wav' : '\\src.wav')).then((x) => x ?? window.api.loud(w + '\\src.mp4')) : null, f ? window.api.wave(f) : null]);
  if (P !== cur) return; [musL, voiceL, musWave] = r; vgain();
  if (P.music && P.music.start == null && musWave) { const a = musActive(); P.music.start = a ?? 0; P.music.set = a > 0; if (a) { musSync(); autosave(); prop(); } }   // 09.12 его «да, по умолчанию»: новый трек сразу с активной фазы (шаг отмены тот же, что выбор трека)
  if (f && !MW[f]) window.api.musicWords(f).then((x) => { if (x) { MW[f] = x; if (sel && sel.k === 'mus') prop(); } }).catch(() => {});
  if (!sv.paused && P.music) mus.volume = musVol(); draw();
}
function musWaveDraw() {
  if (!musWave || !P || !P.music) return; const MB = musBounds();
  $('t-mus').querySelectorAll('canvas').forEach((c, k) => musWaveOne(c, (P.music.start || 0) + (MB[k] - MB[0]) / spd()));
}
function musWaveOne(c, s0) {   // волна куска клипа: s0 = секунда трека у его левого края
  const w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1; if (!w) return;
  c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d);
  g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c-wave').trim() || '#8ce1b9'; g.globalAlpha = P.music.on ? 0.85 : 0.35;
  const V = musWave.v, R = musWave.rate, sc =0.25 + 0.75 * (P.music.vol ?? 50) / 100, mid = h / 2;   // волна громче, когда громкость выше
  for (let x = 0; x < w; x += 2) { const t = s0 + x / pps / spd(), i = Math.floor(t * R); if (i >= V.length) break; const y = V[i] * sc * (mid - 3); if (y > 0.4) g.fillRect(x, mid - y, 1.4, y * 2); }
}
// ---------- звуки (09.12 его «SFX к графике и отъездам») ----------
// Звук живёт на самой графике (вход) и на куске (начало: вспышка, наезд, отъезд): двигаешь графику, звук едет с ней.
// x.sfx: undefined = решает автомат, null = человек убрал, {file, name, role, peak, db, g, auto}. Правила: 02_Процессы/Правила SFX.md
let SFXL = [], sfxLast = 0, sfxPlayed = [];
const SFX_ROLE = { whoosh: 'Вуш', pop: 'Поп', click: 'Клик', camera: 'Затвор', glitch: 'Глитч', idea: 'Колокольчик', hit: 'Удар', riser: 'Нарастание', drop: 'Дроп', money: 'Деньги', paper: 'Бумага', marker: 'Маркер', tear: 'Рвётся, мнётся' };
const SFX_GFX = { title: 'whoosh', number: 'pop', list: 'click', compare: 'whoosh', badge: 'pop' };
// 09.12 набор «Бумага»: звук самого материала (шлепок листа, маркер, разрыв), не вуш; нет таких звуков на ПК = обычные роли
const SFX_GFX_PAPER = { title: 'paper', number: 'marker', list: 'marker', compare: 'tear', badge: 'paper' };
const gfxRole = (k, q) => { if (k === 'remotion') { const m = (RMETA[q && q.comp] || {}).sfx; return m && SFXL.some((s) => s.role === m) ? m : 'whoosh'; } const r = gsOf() === 'paper' && SFX_GFX_PAPER[k]; return r && SFXL.some((s) => s.role === r) ? r : SFX_GFX[k] || 'whoosh'; };
const sfxLvl = (x) => Math.max(-30, Math.min(6, -12 - (x.db || 0) + (x.g || 0)));   // пик файла на −12 дБ + прибавка, как сборка (montazh.apply_project)
function sfxItems() {   // всё, на чём может быть звук: [объект, время события, какой звук нужен по правилам, приоритет]
  const S0 = starts(), out = P.pieces.map((p, i) => [p, S0[i], p.fl || p.tr === 'zoom' ? 'whoosh' : moves(p) && Math.abs(p.z1 - p.z) >= 0.2 ? 'whoosh' : null, p.fl || p.tr === 'zoom' ? 0 : 2]);
  (P.inserts || []).forEach((q) => { if (q && q.kind === 'gfx') out.push([q, q.s, gfxRole(q.t, q), 1]); });
  (P.sounds || []).forEach((q) => { if (q && q.sfx) out.push([q, q.t, null, 9]); });   // свободные звуки: автомат их не трогает
  return out;
}
function sfxPick(role, prev) {   // файл роли, не тот же, что прошлый звук (его правило: один файл два раза подряд не ставить)
  const L = SFXL.filter((s) => s.role === role); if (!L.length) return null;
  const s = L[(L.findIndex((q) => q.file === prev) + 1) % L.length];
  return { file: s.file, name: s.name, role, peak: s.peak, db: s.db, g: 0, auto: true };
}
function sfxAuto() {   // расставить там, где решает автомат: 5–12 на ролик (до 30 с не больше 7), между звуками от 1,5 с
  if (!P || !SFXL.length) return false; let ch = false; const it = sfxItems();
  const trs = new Map(it.map(([o]) => [o, o.sfx && o.sfx.tr]));   // звук перенесли на A4…: новый звук автомата остаётся на той же дорожке
  for (const [o, , want] of it) if (o.sfx && o.sfx.auto && o.sfx.role !== want) { delete o.sfx; ch = true; }   // вспышку сняли, графику сменили: свой звук уходит
  const busy = it.filter(([o]) => o.sfx).map(([o, t]) => [t, o.sfx.file]), max = total() <= 30 ? 7 : 12;
  for (const [o, t, want] of it.filter(([o, , w]) => o.sfx === undefined && w).sort((a, b) => a[3] - b[3] || a[1] - b[1])) {
    if (busy.length >= max || busy.some(([u]) => Math.abs(u - t) < 1.5)) continue;
    const same = (f) => (SFXL.find((q) => q.file === f) || {}).role === want, prev = busy.filter(([u, f]) => u < t && same(f)).sort((a, b) => b[0] - a[0])[0], x = sfxPick(want, prev && prev[1]);   // по кругу внутри роли: вуши разные
    if (x) { if (trs.get(o)) x.tr = trs.get(o); o.sfx = x; busy.push([t, x.file]); ch = true; }
  }
  return ch;
}
const sfxEvents = () => { const off = outs().sfx_off; return sfxItems().filter(([o]) => o.sfx && o.sfx.file && !off.includes(sfxTr(o))).map(([o, t]) => ({ t, t0: t - (o.sfx.peak || 0), x: o.sfx })); };
const sfxBuf = new Map();
function sfxLoad(f) { if (!sfxBuf.has(f)) sfxBuf.set(f, fetch(url(f)).then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).catch(() => null)); return sfxBuf.get(f); }
// 12.12 его баг «остановил таймлайн, а звук доигрывает»: живые звуки окна, пауза их глушит
const sfxLive = new Set();
const sfxStopAll = () => { for (const s of sfxLive) { try { s.stop(); } catch (_) {} } sfxLive.clear(); };
// 12.12 длина звука x.len (обрезка с затуханием, как сведение real-sfx) и конец ролика: maxd = сколько осталось до конца ролика от начала звука
async function sfxPlay(x, off = 0, maxd = Infinity) {   // в окне так же тихо под голосом, как в ролике: голос в окне −16, в ролике около −14,5 (sborka_blog volume 1,25)
  vgainInit(); if (!AC) return; if (AC.state === 'suspended') AC.resume(); const b = await sfxLoad(x.file); if (!b) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; const v = Math.pow(10, (sfxLvl(x) - (P && P.nosrc ? 0 : 1.5)) / 20); g.gain.value = v; s.connect(g).connect(AC.destination);   // без голоса (nosrc) как в экспорте, под голосом −1,5. 12.12: этот код был внутри комментария, звуки молчали
  const L = Math.min(+x.len || b.duration, maxd, b.duration) - Math.max(0, off); if (L <= 0.02) return;
  const now = AC.currentTime, fd = Math.min(0.12, L / 2); g.gain.setValueAtTime(v, now + L - fd); g.gain.linearRampToValueAtTime(0, now + L);
  s.start(0, Math.max(0, off), L); sfxLive.add(s); s.onended = () => sfxLive.delete(s);
  sfxPlayed.push({ name: x.name, at: +st.toFixed(2) }); if (sfxPlayed.length > 50) sfxPlayed.shift();
}
function sfxTick(a, b) { if (b < a || b - a > 0.5) return; for (const e of sfxEvents()) if (e.t0 > a && e.t0 <= b) sfxPlay(e.x, 0, total() - e.t0); }   // перескок = не играть пачкой
function sfxStart() { sfxLast = st; if (!SFXL.length) return; for (const e of sfxEvents()) { sfxLoad(e.x.file); if (e.t0 <= st && st < e.t0 + (+e.x.len || 9)) sfxPlay(e.x, st - e.t0, total() - e.t0); } }   // начал прямо на вспышке: вуш слышно
function sfxUI(o) {
  if (!SFXL.length) return '<p class="m" style="margin:0">На этом компьютере пока нет набора звуков</p>';
  const roles = [...new Set(SFXL.map((s) => s.role))], cur = o.sfx && o.sfx.file;
  return `<div class="rowi"><span>Звук</span><select id="i-sfx"><option value="">Без звука</option>${roles.map((r) => `<optgroup label="${SFX_ROLE[r] || r}">${SFXL.filter((s) => s.role === r).map((s) => `<option value="${esc(s.file)}"${s.file === cur ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select>${cur ? '<button class="ghost sfp" id="i-sfx-p" title="Послушать">▶</button>' : ''}</div>
    ${cur ? `<div class="rowi"><span>Громкость звука</span><input type="range" id="i-sfx-g" min="-12" max="12" step="0.5" value="${o.sfx.g || 0}"><b class="rv" id="i-sfx-gv">${dbs(o.sfx.g || 0)}</b></div>` : ''}`;
}
function sfxBind(o) {
  const s = $('i-sfx'); if (!s) return;
  s.onchange = () => { push(); const f = SFXL.find((q) => q.file === s.value); o.sfx = f ? { file: f.file, name: f.name, role: f.role, peak: f.peak, db: f.db, g: (o.sfx && o.sfx.g) || 0, auto: false, tr: o.sfx && o.sfx.tr } : null;
    if (!o.sfx && (P.sounds || []).includes(o)) { P.sounds.splice(P.sounds.indexOf(o), 1); clearSel(); } draw(); prop(); if (o.sfx) sfxPlay(o.sfx); };   // свободный звук без файла не живёт
  if ($('i-sfx-p')) $('i-sfx-p').onclick = () => sfxPlay(o.sfx);
  const r = $('i-sfx-g'); if (r) { r.onpointerdown = () => push(); r.oninput = () => { o.sfx.g = +r.value; o.sfx.auto = false; $('i-sfx-gv').textContent = dbs(+r.value); }; r.onchange = () => sfxPlay(o.sfx); }
}
window.api.sfxList().then((L) => { SFXL = Array.isArray(L) ? L : []; if (P && sfxAuto()) { draw(); autosave(); } }).catch(() => {});
// 09.12 его «нажал влево на один кадр… таймлайн не останавливается, а продолжает играть»: шаг по кадрам и прыжки сначала ставят на паузу, как в Premiere
const halt = () => { if (!sv.paused) splay(false); };
const stepTo = (t) => { halt(); seek(t); };
function splay(on) {
  if (on) { vgainInit(); if (AC && AC.state === 'suspended') AC.resume(); vgain(); if (st >= total() - 0.1) seek(0); sfxStart(); sv.defaultPlaybackRate = sb.defaultPlaybackRate = sv.playbackRate = sb.playbackRate = spd(); sv.muted = !outs().voice; sv.play().catch(() => {}); musSync(); requestAnimationFrame(loop); }
  else { sv.pause(); sb.pause(); mus.pause(); sfxStopAll(); if (P && P.videoNext) { P.video = P.videoNext; P.videoNext = null; sv.src = sb.src = url(P.video); sv.onloadeddata = () => { seek(st); vgain(); }; } }   // st, а не запомненное: шаг стрелкой сразу после паузы не откатывается   // чёткая копия пришла во время просмотра
  $('screen').classList.toggle('on', on); $('b-play-i').innerHTML = on ? I.pause : I.play;
}
function loop() {
  if (sv.paused || $('s-studio').hidden) return;
  const S0 = starts(), q = at(st), p = P.pieces[q.i], n = P.pieces[q.i + 1], jump = n && Math.abs(n.a - p.b) > 0.03;
  const ready = () => { sb.muted = true; sb.currentTime = n.a; zoomOf(sb, n.z, n); pre = q.i + 1; };
  if (jump && pre !== q.i + 1 && p.b - sv.currentTime < 1.5) ready();   // второй плеер заранее на начало следующего куска
  if (sv.currentTime >= p.b - FR / 2) {   // склейка
    if (!n) { splay(false); return; }
    if (jump) {
      if (pre !== q.i + 1) ready();
      const old = sv; sv = sb; sb = old; sv.muted = !outs().voice; sv.play().catch(() => {}); old.pause(); old.muted = true;
      sv.style.opacity = 1; old.style.opacity = 0; pre = -1;
    }
    st = S0[q.i + 1] + 0.001;
  } else st = S0[q.i] + Math.max(0, sv.currentTime - p.a);
  sfxTick(sfxLast, st); sfxLast = st; musSync(); musLift();
  frame(); const w = $('tlw'), x = st * pps; if (x > w.scrollLeft + w.clientWidth - 40) w.scrollLeft = x - 60;
  requestAnimationFrame(loop);
}
let scrMoved = false;
let gWheelT = 0;
$('screen').addEventListener('wheel', (e) => {   // 11.12 колесо над графикой = размер (как масштаб в Premiere), одно действие на один жест для Ctrl+Z
  if (!P) return; const g = gfxAt(e); if (!g) return; e.preventDefault();
  if (!gWheelT) push(); clearTimeout(gWheelT); gWheelT = setTimeout(() => { gWheelT = 0; prop(); }, 500);
  const gi = P.inserts.indexOf(g); if (!(sel && sel.k === 'ins' && sel.i === gi)) { select('ins', gi); setTab('prop'); }
  g.gs = +gsClamp((g.gs || 1) * Math.exp(-e.deltaY * 0.0012)).toFixed(3); if (Math.abs(g.gs - 1) < 0.02) delete g.gs; gfxKey = ''; frame();
  const sl = $('i-gs'); if (sl) { sl.value = Math.round((g.gs || 1) * 100); $('i-gsv').textContent = sl.value + ' %'; }
}, { passive: false });
$('screen').onclick = $('b-play').onclick = (e) => { if (scrMoved && e && e.currentTarget === $('screen')) { scrMoved = false; return; } splay(sv.paused); };
$('screen').addEventListener('pointerdown', (e) => {   // кусок выбран: тянуть по экрану = сдвиг кадра (как в Premiere за рамку на экране)
  if (!P || e.button !== 0) return;
  const g = gfxAt(e);   // 09.12 его «нажимаю и не могу её подвинуть… зажать и двинуть куда хочу»: графику под мышью берём сразу, без выбора на дорожке
  if (g) { const gi = P.inserts.indexOf(g); if (!(sel && sel.k === 'ins' && sel.i === gi)) { select('ins', gi); setTab('prop'); } gfxDrag(e, g); scrMoved = true; return; }   // щелчок по графике = выбрать, не play
  if (sel && sel.k === 'ins' && P.inserts[sel.i] && P.inserts[sel.i].kind === 'gfx') return gfxDrag(e, P.inserts[sel.i]);
  if (!sel || sel.k !== 'clip') return; const p = P.pieces[sel.i]; if (!p) return;
  const r = $('screen').getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, px = p.x || 0, py = p.y || 0; let pushed = false; scrMoved = false;
  const mv = (ev) => { let [dx, dy] = axis(ev, x0, y0, r); if (!pushed && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 3) { push(); pushed = true; scrMoved = true; } if (!pushed) return;
    let nx = px + dx, ny = py + dy; const sx = ev.ctrlKey && Math.abs(nx) < 0.03, sy = ev.ctrlKey && Math.abs(ny) < 0.03; if (sx) nx = 0; if (sy) ny = 0; guides(sx, sy);   // Ctrl: кадр к центру
    p.x = Math.max(-0.4, Math.min(0.4, nx)); p.y = Math.max(-0.4, Math.min(0.4, ny)); frame(); };
  $('screen').setPointerCapture(e.pointerId); $('screen').addEventListener('pointermove', mv);
  endDrag(mv, () => { if (pushed) { draw(); prop(); } });
});
// Shift = строго по одной оси (как в Premiere), по тому, куда больше сдвинули; доли кадра
function axis(ev, x0, y0, r) { let dx = (ev.clientX - x0) / r.width, dy = (ev.clientY - y0) / r.height; if (ev.shiftKey) { if (Math.abs(ev.clientX - x0) >= Math.abs(ev.clientY - y0)) dy = 0; else dx = 0; } return [dx, dy]; }
function guides(v, h) {   // линии по центру кадра, пока Ctrl притянул к центру
  let a = $('cguide-v'), b = $('cguide-h');
  if (!a) { $('screen').insertAdjacentHTML('beforeend', '<i class="cguide v" id="cguide-v" hidden></i><i class="cguide h" id="cguide-h" hidden></i>'); a = $('cguide-v'); b = $('cguide-h'); }
  a.hidden = !v; b.hidden = !h;
}
// 11.12 его «изменить размер графики по скейлу… двигать в любое место… любую графику»: gx, gy (сдвиг в долях кадра), gs (масштаб) у всех,
// у Remotion тоже (её плеер и рендер оборачивают кадр тем же сдвигом). Рамку Remotion окно не видит (iframe): берём зону, где она рисуется по правилам
const GMOVE = 0.9, gsClamp = (v) => Math.max(0.3, Math.min(3, +v || 1));
const rgOrigin = (x) => (x.full ? [50, 50] : [50, 70]);
function rgBox(x) {   // рамка Remotion в долях кадра с учётом сдвига и масштаба
  const b = x.full ? [0, 0, 1, 1] : P.fmt === '16:9' ? [0.45, 0.5, 0.95, 0.9] : [0.08, 0.55, 0.92, 0.85], [ox, oy] = rgOrigin(x).map((v) => v / 100), s = x.gs || 1;
  return [ox + (b[0] - ox) * s + (x.gx || 0), oy + (b[1] - oy) * s + (x.gy || 0), ox + (b[2] - ox) * s + (x.gx || 0), oy + (b[3] - oy) * s + (x.gy || 0)];
}
const rgPlace = (x) => ({ __gx: x.gx || 0, __gy: x.gy || 0, __gs: x.gs || 1, __ox: rgOrigin(x)[0], __oy: rgOrigin(x)[1] });
function gszBind(x) {   // ползунок «Размер» и «Вернуть на место» (место и размер) в панели любой графики
  let pushed = false; const sl = $('i-gs');
  sl.oninput = () => { if (!pushed) { push(); pushed = true; } const v = sl.value / 100; if (Math.abs(v - 1) < 0.02) delete x.gs; else x.gs = v; $('i-gsv').textContent = sl.value + ' %'; gfxKey = ''; frame(); };
  sl.onchange = () => { pushed = false; };
  if ($('i-g0')) $('i-g0').onclick = () => { push(); delete x.gx; delete x.gy; delete x.gs; gfxKey = ''; draw(); frame(); prop(); };
}
function gfxAt(e) {   // графика на плейхеде под мышью (по рамкам её частей, с запасом 8 px)
  const x = topIns(true); if (!x || locked('ins', P.inserts.indexOf(x))) return null;
  if (x.t === 'remotion') { const r = $('screen').getBoundingClientRect(), b = rgBox(x), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; return u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3] ? x : null; }
  return [...$('gfxv').querySelectorAll('.gw > *')].some((n) => { const b = n.getBoundingClientRect(); return b.width && e.clientX >= b.left - 8 && e.clientX <= b.right + 8 && e.clientY >= b.top - 8 && e.clientY <= b.bottom + 8; }) ? x : null;
}

// 09.12 его «графику, которую ты сделал… двигать… подвинул в другую сторону»: выбранная графика тянется по экрану (gx, gy в долях кадра)
function gfxDrag(e, x) {
  const r = $('screen').getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, gx = x.gx || 0, gy = x.gy || 0; let pushed = false; scrMoved = false;
  let c0 = null;   // середина графики в долях кадра до сдвига: мерится, когда она уже на экране (после перемотки на неё; Gemini 09.12), Ctrl тянет её к центру
  const mid = () => { if (x.t === 'remotion') { const b = rgBox(x); return [(b[0] + b[2]) / 2 - ((x.gx || 0) - gx), (b[1] + b[3]) / 2 - ((x.gy || 0) - gy)]; }
    const bs = [...$('gfxv').querySelectorAll('.gw > *')].map((n) => n.getBoundingClientRect()).filter((b) => b.width); if (!bs.length) return null;
    return [(Math.min(...bs.map((b) => b.left)) + Math.max(...bs.map((b) => b.right))) / 2 - r.left, (Math.min(...bs.map((b) => b.top)) + Math.max(...bs.map((b) => b.bottom))) / 2 - r.top].map((v, k) => v / (k ? r.height : r.width) - (k ? (x.gy || 0) - gy : (x.gx || 0) - gx)); };
  const mv = (ev) => { if (!pushed && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 3) { push(); pushed = true; scrMoved = true;
      if (!(st >= x.s && st < x.e)) seek(x.s + Math.min(0.8, (x.e - x.s) / 2)); }   // тянет, а плейхед не на графике: показать её (простой щелчок = play, как был)
    if (!pushed) return; if (!c0) c0 = mid();
    const [dx, dy] = axis(ev, x0, y0, r); let nx = gx + dx, ny = gy + dy, sx = false, sy = false;
    if (ev.ctrlKey && c0) { if (Math.abs(c0[0] + dx - 0.5) < 0.03) { nx = gx + 0.5 - c0[0]; sx = true; } if (Math.abs(c0[1] + dy - 0.5) < 0.03) { ny = gy + 0.5 - c0[1]; sy = true; } }
    guides(sx, sy); x.gx = Math.max(-GMOVE, Math.min(GMOVE, nx)); x.gy = Math.max(-GMOVE, Math.min(GMOVE, ny)); gfxKey = ''; frame(); };   // 11.12 в любое место кадра
  $('screen').setPointerCapture(e.pointerId); $('screen').addEventListener('pointermove', mv);
  endDrag(mv, () => { if (pushed) { draw(); prop(); } });
}
function endDrag(mv, done) {   // конец перетаскивания по экрану: отпустил или окно увели (Alt+Tab, Gemini 09.12), обработчик не остаётся висеть
  const sc = $('screen'), T = ['pointerup', 'pointercancel', 'lostpointercapture'];
  const end = () => { T.forEach((t) => sc.removeEventListener(t, end)); sc.removeEventListener('pointermove', mv); guides(false, false); done(); };
  T.forEach((t) => sc.addEventListener(t, end));
}

// ---------- боковая панель ----------
function setTab(t) { tab = t; requestAnimationFrame(() => window.OBOI.wake()); [...$('tabs').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === t)); ['chat', 'style', 'prop', 'proj'].forEach((k) => { $('p-' + k).hidden = k !== t; }); if (t === 'proj') projects(); if (t === 'prop') prop(); if (t === 'style') styles(); if (t === 'chat') setTimeout(() => $('chat').scrollTop = 1e9); }
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
function styles() {
  $('styles').innerHTML = window.STYLES.map((s) => `<button class="sty" data-id="${s.id}" aria-pressed="${s.id === P.style}" title="${esc(s.hint)}" aria-label="${esc(s.hint)}"><div class="cap s-${s.id}">${capHTML({ t: 'Это мой самый первый ролик', acc: true, s: 0, e: 1 }, s, 0.45)}</div></button>`).join('');
  requestAnimationFrame(() => document.querySelectorAll('#styles .sty .cap').forEach(fitCap));   // карточка узкая: буквы под её ширину
  // наборы графики (09.12 его «стиль можно выбирать… бьюти, бизнес»): образец каждого тем же кодом, что в ролике
  $('gstyles').innerHTML = LOOKS.map(([k, n]) => `<button class="gsty" data-gs="${k}" aria-pressed="${k === (P.look || 'own')}"><video src="look/${k}-full.webm#t=${STILL}" muted preload="metadata"></video><em>${n}</em></button>`).join('');   // 26.12 один список стилей с окном выбора; прежние наборы шаблонов убраны, старые проекты рисуются как были
}
$('gstyles').onclick = (e) => { const b = e.target.closest('.gsty'); if (!b || !P || b.dataset.gs === (P.look || 'own')) return; P.look = b.dataset.gs; styles(); saveNow(); toast('Новая графика: ' + LOOKS.find((x) => x[0] === P.look)[1]); };
$('styles').onclick = (e) => { const b = e.target.closest('.sty'); if (!b || b.dataset.id === P.style) return; push(); P.style = b.dataset.id; capKey = ''; styles(); frame(); toast('Субтитры сменились'); };
function prop() {
  const el = $('p-prop'); if (!P || tab !== 'prop') return;
  if (selS.length > 1) {   // выбрано несколько: общая правка для всех
    const nc = selS.filter((x) => x.k === 'clip').length, ns = selS.filter((x) => x.k === 'sub').length;
    el.innerHTML = `<h2>Выбрано: ${selS.length}</h2><p class="m">${[nc && `${nc} кусков${selPart === 'a' ? ': только звук' : selPart === 'v' ? ': только картинка' : ' видео'}`, ns && `${ns} текстов`, selS.some((x) => x.k === 'mus') && 'музыка'].filter(Boolean).join(', ')}</p>
      ${nc ? `<div class="rowi"><span>План для всех кусков</span></div><div class="seg" id="m-z"><button data-z="1">Общий</button><button data-z="1.3">Крупный</button></div>` : ''}
      ${nc && selPart === 'a' ? `<div class="rowi"><span>Громкость голоса всем</span><input type="range" id="m-g" min="-12" max="12" step="0.5" value="${(selS.filter((x) => x.k === 'clip').reduce((s, x) => s + (P.pieces[x.i].g || 0), 0) / nc).toFixed(1)}"><b class="rv" id="m-gv"></b></div>` : ''}
      ${nc && selPart === 'v' ? `<div class="rowi"><span>Масштаб всем</span><input type="range" id="m-sc" min="80" max="160" step="1" value="100"><b class="rv" id="m-scv">100 %</b></div><div class="rowi"><span>Сдвиг всем ↔</span><input type="range" id="m-px" min="-40" max="40" step="1" value="${Math.round((P.pieces[selS[0].i].x || 0) * 100)}"></div><div class="rowi"><span>Сдвиг всем ↕</span><input type="range" id="m-py" min="-40" max="40" step="1" value="${Math.round((P.pieces[selS[0].i].y || 0) * 100)}"></div>` : ''}
      ${ns ? `<div class="rowi"><span>Выделить главное слово</span><div class="two" style="flex:none"><button class="ghost" data-acc="1">Всем</button><button class="ghost" data-acc="0">Снять</button></div></div>` : ''}
      <button class="del" id="m-del">Удалить выбранное</button>`;
    const mz = $('m-z'); if (mz) mz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; push(); selS.filter((x) => x.k === 'clip').forEach((x) => { P.pieces[x.i].z = +b.dataset.z; }); draw(); frame(); toast('План поменян'); };
    el.querySelectorAll('[data-acc]').forEach((b) => { b.onclick = () => { push(); selS.filter((x) => x.k === 'sub').forEach((x) => { P.subs[x.i].acc = b.dataset.acc === '1'; }); draw(); frame(); }; });
    const cl = selS.filter((x) => x.k === 'clip').map((x) => P.pieces[x.i]), z0 = cl.map((p) => [p.z, p.z1]); let pushed = false; const once = () => { if (!pushed) { push(); pushed = true; } };
    if ($('m-g')) { const sh = () => { $('m-gv').textContent = dbs(+$('m-g').value); }; sh(); $('m-g').oninput = () => { once(); cl.forEach((p) => { p.g = +$('m-g').value; }); sh(); draw(); }; }
    if ($('m-sc')) $('m-sc').oninput = () => { once(); const k = +$('m-sc').value / 100; $('m-scv').textContent = $('m-sc').value + ' %'; cl.forEach((p, j) => { p.z = Math.min(2, Math.max(1, +(z0[j][0] * k).toFixed(3))); if (z0[j][1] != null) p.z1 = Math.min(2, Math.max(1, +(z0[j][1] * k).toFixed(3))); }); frame(); };
    ['m-px', 'm-py'].forEach((id) => { if ($(id)) $(id).oninput = () => { once(); cl.forEach((p) => { p[id === 'm-px' ? 'x' : 'y'] = +$(id).value / 100; }); frame(); }; });
    if ($('m-sc')) $('m-sc').onchange = () => draw();
    $('m-del').onclick = () => remove(); return;
  }
  const back = `<button class="link" data-go="" style="align-self:flex-start;margin:-6px 0 -6px -8px">‹ Что сделала нейросеть</button>`;
  if (!sel) {
    const cut = Math.max(0, P.duration - total()), z = P.pieces.filter((p) => p.z > 1.01).length;
    el.innerHTML = `<h2>Что сделала нейросеть</h2><p class="m">Нажми на пункт или на дорожку внизу, чтобы поправить</p>
      <div class="li">${I.cut}<div><b>Убрала паузы</b><span>${P.duration ? `ролик короче на ${Math.round(cut)} с` : 'лишнее вырезано'}</span></div></div>
      <button class="li" data-go="clip">${I.plan}<div><b>Расставила планы</b><span>${P.pieces.length} кусков, ${z} крупных</span></div></button>
      <button class="li" data-go="sub">${I.text}<div><b>Сделала субтитры</b><span>${P.subs.length} фраз, ${P.subs.filter((x) => x.acc).length} выделено</span></div></button>
      <button class="li" data-go="mus">${I.mus}<div><b>Подобрала музыку</b><span>${P.music ? esc(P.music.name) : 'без музыки'}</span></div></button>
      <h2 style="margin-top:10px">Картинка всего ролика</h2>
      <div class="rowi"><span>Убрать зелёный фон</span><button class="sw" id="g-key" aria-pressed="${!!(P.key && P.key.on)}"></button></div>
      ${P.key && P.key.on ? `<div class="rowi"><span>Срезать сверху</span><input type="range" id="g-top" min="0" max="30" step="0.5" value="${(P.key.top || 0) * 100}"><b class="rv" id="g-topv">${String(Math.round((P.key.top || 0) * 1000) / 10).replace('.', ',')} %</b></div>
      ${[['left', 'Срезать слева'], ['right', 'Срезать справа'], ['bottom', 'Срезать снизу']].map(([x, n]) => `<div class="rowi"><span>${n}</span><input type="range" id="g-${x}" min="0" max="30" step="0.5" value="${(P.key[x] || 0) * 100}"><b class="rv" id="g-${x}v">${String(Math.round((P.key[x] || 0) * 1000) / 10).replace('.', ',')} %</b></div>`).join('')}
      ${P.greenTop ? `<button class="ghost" id="g-auto" title="Срезать всё, что выше зелёного фона: держатель, потолок, лампы">Срезать держатель (${String(Math.round(P.greenTop * 1000) / 10).replace('.', ',')} %)</button>` : ''}` : ''}
      ${[['s', 'Сочность'], ['c', 'Контраст'], ['b', 'Яркость']].map(([k, n]) => `<div class="rowi"><span>${n}</span><input type="range" id="g-${k}" min="50" max="160" value="${Math.round(ccOf()[k] * 100)}"><b class="rv" id="g-${k}v">${Math.round(ccOf()[k] * 100)} %</b></div>`).join('')}
      <p class="m" style="margin:0">Цвет меняется только на человеке, фон за ним остаётся как есть</p>
      <button class="ghost" id="g-cc0">Цвет как снято</button>
      <h2 style="margin-top:10px">Голос всего ролика</h2>${voiceUI()}
      <div class="rowi"><span>Скорость ролика</span></div><div class="seg" id="g-spd">${[1, 1.1, 1.15, 1.2, 1.25].map((k) => `<button data-k="${k}" aria-pressed="${Math.abs(spd() - k) < 1e-3}">×${zs(k)}</button>`).join('')}</div>
      <p class="m" style="margin:0">Голос тот же, просто быстрее, как в Телеграме. Музыка не ускоряется</p>`;
    voiceBind();
    $('g-key').onclick = () => { push(); P.key = { ...(P.key || {}), on: !(P.key && P.key.on), bg: (P.key && P.key.bg) || null }; keyUI(); draw(); prop(); };
    const rg = (id, f) => { const r = $(id); if (!r) return; r.onpointerdown = () => push(); r.oninput = (e) => { f(+e.target.value); $(id + 'v').textContent = String(e.target.value).replace('.', ',') + ' %'; keyUI(); }; r.onchange = () => draw(); };
    rg('g-top', (v) => { P.key.top = v / 100; });
    ['left', 'right', 'bottom'].forEach((x) => rg('g-' + x, (v) => { P.key[x] = v / 100; }));
    ['s', 'c', 'b'].forEach((k) => rg('g-' + k, (v) => { P.cc = { ...ccOf(), [k]: v / 100 }; }));
    if ($('g-auto')) $('g-auto').onclick = () => { push(); P.key.top = P.greenTop; keyUI(); draw(); prop(); };
    $('g-cc0').onclick = () => { push(); P.cc = null; keyUI(); draw(); prop(); };
    $('g-spd').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; push(); P.speed = +b.dataset.k; sv.playbackRate = sb.playbackRate = spd(); if (P.music) { mus.pause(); musSync(); } head(); prop(); };
    return;
  }
  if (sel.k === 'sub') { const x = P.subs[sel.i]; if (!x) { clearSel(); return prop(); }
    el.innerHTML = `${back}<h2>Текст</h2><textarea id="i-text" spellcheck="false">${esc(x.t)}</textarea>
      <div class="rowi"><span>Выделить главное слово</span><button class="sw" id="i-acc" aria-pressed="${!!x.acc}"></button></div>
      <div class="rowi"><span>На экране</span><span style="color:var(--muted)">${fmt(x.s)} – ${fmt(x.e)}</span></div>
      <p class="m" style="margin:0">Двигай блок на дорожке «Текст» или тяни за края</p><button class="del" id="i-del">Удалить текст</button>`;
    let pushed = false;
    $('i-text').oninput = (e) => { if (!pushed) { push(); pushed = true; } x.t = e.target.value; draw(); frame(); };
    $('i-acc').onclick = () => { push(); x.acc = !x.acc; draw(); frame(); prop(); };
    $('i-del').onclick = remove;
  } else if (sel.k === 'clip' && selAud && P.pieces[sel.i]) { const p = P.pieces[sel.i];
    el.innerHTML = `${back}<h2>Голос</h2><p class="m">Кусок ${(p.b - p.a).toFixed(1).replace('.', ',')} с. Громкость можно тянуть и линией прямо на дорожке «Голос»</p>${voiceUI()}
      <div class="two"><button class="ghost" id="v-0">Громкость как была</button><button class="ghost" id="v-vid">Кадр этого куска</button></div>`;
    voiceBind();
    $('v-0').onclick = () => { push(); p.g = 0; P.voice = { ...voiceOf(), gain: 0 }; vgain(); draw(); prop(); };
    $('v-vid').onclick = () => { selAud = false; prop(); };
  } else if (sel.k === 'clip') { const p = P.pieces[sel.i]; if (!p) { clearSel(); return prop(); }
    el.innerHTML = `${back}<h2>Кусок видео</h2><p class="m">${(p.b - p.a).toFixed(1).replace('.', ',')} с. Тяни за края на дорожке, чтобы удлинить или укоротить</p>
      <div class="rowi"><span>План</span></div><div class="seg" id="i-z"><button data-z="1" aria-pressed="${p.z <= 1.01}">Общий</button><button data-z="1.3" aria-pressed="${p.z > 1.01}">Крупный</button></div>
      <div class="rowi"><span>Масштаб</span><input type="range" id="i-sc" min="100" max="200" value="${Math.round(p.z * 100)}"><b class="rv" id="i-scv">${Math.round(p.z * 100)} %</b></div>
      <div class="rowi"><span>Внутри плана</span></div><div class="seg" id="i-mv"><button data-m="0" aria-pressed="${!moves(p)}">Стоит</button><button data-m="1" aria-pressed="${moves(p) && p.z1 > p.z}">Наезд</button><button data-m="-1" aria-pressed="${moves(p) && p.z1 < p.z}">Отъезд</button></div>
      ${sel.i ? `<div class="rowi"><span>Переход на начале</span></div><div class="seg" id="i-tr">${TRS.map(([k, n]) => `<button data-t="${k}" aria-pressed="${trOf(p) === k}">${n}</button>`).join('')}</div>` : ''}
      ${sfxUI(p)}
      <div class="rowi"><span>Сдвиг ↔</span><input type="range" id="i-px" min="-40" max="40" value="${Math.round((p.x || 0) * 100)}"></div>
      <div class="rowi"><span>Сдвиг ↕</span><input type="range" id="i-py" min="-40" max="40" value="${Math.round((p.y || 0) * 100)}"></div>
      <p class="m" style="margin:0">Кадр можно двигать мышью прямо на экране</p>
      <div class="two"><button class="ghost" id="i-fr0">Кадр как был</button><button class="ghost" id="i-split">Разрезать здесь</button></div><button class="del" id="i-del">Вырезать кусок</button>`;
    const setZ = (z) => { const d = moves(p) ? p.z1 - p.z : null; p.z = z; if (d != null) p.z1 = Math.max(1, Math.min(2, +(z + d).toFixed(3))); };   // движение сохраняет свою разницу
    $('i-z').onclick = (e) => { const b = e.target.closest('button'); if (!b || +b.dataset.z === p.z) return; push(); setZ(+b.dataset.z); draw(); frame(); prop(); };
    $('i-mv').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const m = +b.dataset.m; push();
      if (!m) delete p.z1; else if (m > 0) p.z1 = Math.min(2, +(p.z + 0.3).toFixed(2)); else if (p.z >= 1.3 - 1e-3) p.z1 = Math.max(1, +(p.z - 0.3).toFixed(2)); else { p.z1 = p.z; p.z = Math.min(2, +(p.z + 0.3).toFixed(2)); }   // отъезд с общего = с 1,3 до общего, как в «5 правилах»
      sfxAuto(); draw(); seek(starts()[sel.i]); prop(); };
    if ($('i-tr')) $('i-tr').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; push(); setTr(p, b.dataset.t); sfxAuto(); draw(); seek(starts()[sel.i]); prop(); };
    const fr = (k, f) => { $(k).onpointerdown = () => push(); $(k).oninput = (e) => { f(+e.target.value); frame(); if (k === 'i-sc') $('i-scv').textContent = e.target.value + ' %'; }; $(k).onchange = () => draw(); };
    fr('i-sc', (v) => { setZ(v / 100); }); fr('i-px', (v) => { p.x = v / 100; }); fr('i-py', (v) => { p.y = v / 100; });
    $('i-fr0').onclick = () => { push(); p.z = 1; p.x = 0; p.y = 0; delete p.z1; draw(); frame(); prop(); };
    $('i-split').onclick = split; $('i-del').onclick = remove; sfxBind(p);
  } else if (sel.k === 'ins' && P.inserts[sel.i] && P.inserts[sel.i].kind === 'gfx' && P.inserts[sel.i].t === 'remotion') { const x = P.inserts[sel.i], M = RMETA[x.comp] || { name: x.comp, fields: [] }; x.props = x.props || {};
    const typ = (f) => (f.type === 'color' ? 'color' : f.type === 'number' ? 'number' : 'text');
    el.innerHTML = `${back}<h2>${esc(M.name || x.comp)}</h2><p class="m" style="margin:0">Графика Remotion${M.hint ? ': ' + esc(M.hint) : ''}</p>
      ${(M.fields || []).map((f) => `<label class="gfld"><span>${esc(f.label)}</span><input data-f="${esc(f.key)}" type="${typ(f)}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''} value="${esc(x.props[f.key] != null ? x.props[f.key] : f.def)}" spellcheck="false"></label>`).join('')}
      <label class="gfld gsz"><span>Размер <b id="i-gsv">${Math.round((x.gs || 1) * 100)} %</b></span><input id="i-gs" type="range" min="30" max="300" step="5" value="${Math.round((x.gs || 1) * 100)}"></label>
      <p class="m" style="margin:0">Двигай мышью прямо на экране, колесо над графикой меняет размер</p>
      ${sfxUI(x)}${x.gx || x.gy || x.gs ? '<button class="ghost" id="i-g0">Вернуть на место</button>' : ''}<button class="del" id="i-del">Убрать графику</button>`;
    sfxBind(x); gszBind(x); let pushed = false;
    el.querySelectorAll('[data-f]').forEach((f) => { f.oninput = () => { if (!pushed) { push(); pushed = true; } x.props[f.dataset.f] = f.type === 'number' ? +f.value : f.value; frame(); }; });
    $('i-del').onclick = remove;
  } else if (sel.k === 'ins' && P.inserts[sel.i] && P.inserts[sel.i].kind === 'gfx') { const x = P.inserts[sel.i], G = window.GFX.T;
    const fld = { text: ['Текст', x.text], accent: ['Слово цветом', x.accent], value: ['Цифра', x.value], label: ['Подпись', x.label], items: ['Пункты (каждый с новой строки)', (x.items || []).join('\n')], left: ['Было', x.left], right: ['Стало', x.right] };
    el.innerHTML = `${back}<h2>Графика</h2><div class="seg gtpl" id="i-gt">${Object.entries(G).map(([k, v]) => `<button data-t="${k}" aria-pressed="${x.t === k}" title="${esc(v.hint)}">${v.name}</button>`).join('')}</div>
      ${(G[x.t] || G.title).fields.map((f) => `<label class="gfld"><span>${fld[f][0]}</span>${f === 'items' ? `<textarea data-f="items" rows="3">${esc(fld[f][1] || '')}</textarea>` : `<input data-f="${f}" value="${esc(fld[f][1] || '')}" spellcheck="false">`}</label>`).join('')}
      <label class="gfld gsz"><span>Размер <b id="i-gsv">${Math.round((x.gs || 1) * 100)} %</b></span><input id="i-gs" type="range" min="30" max="300" step="5" value="${Math.round((x.gs || 1) * 100)}"></label>
      <p class="m" style="margin:0">Двигай графику мышью прямо на экране, колесо над ней меняет размер, по времени — блок на дорожке «Вставки». Стиль новой графики меняется во вкладке «Стиль»</p>
      ${sfxUI(x)}
      ${x.gx || x.gy || x.gs ? '<button class="ghost" id="i-g0">Вернуть на место</button>' : ''}<button class="del" id="i-del">Убрать графику</button>`;
    sfxBind(x); gszBind(x);
    $('i-gt').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b || b.dataset.t === x.t) return; push(); x.t = b.dataset.t; sfxAuto(); draw(); frame(); prop(); };
    let pushed = false;
    el.querySelectorAll('[data-f]').forEach((f) => { f.oninput = () => { if (!pushed) { push(); pushed = true; } const k = f.dataset.f; x[k] = k === 'items' ? f.value.split('\n').map((q) => q.trim()).filter(Boolean).slice(0, 4) : f.value; draw(); frame(); }; });
    $('i-del').onclick = remove;
  } else if (sel.k === 'ins') { const x = (P.inserts || [])[sel.i]; if (!x) { clearSel(); return prop(); }
    el.innerHTML = `${back}<h2>Вставка</h2><div class="li">${x.kind === 'video' ? I.vid : I.plan}<div><b>${esc(base(x.file))}</b><span>${fmt(x.s)} – ${fmt(x.e)}</span></div></div>
      ${x.kind === 'image' ? `<div class="seg" id="i-im"><button data-m="full" aria-pressed="${x.mode !== 'card'}">Во весь кадр</button><button data-m="card" aria-pressed="${x.mode === 'card'}">Карточкой</button></div>` : '<p class="m" style="margin:0">Видео поверх, без звука</p>'}
      <p class="m" style="margin:0">Двигай на дорожке «Вставки», тяни за края</p><button class="del" id="i-del">Убрать вставку</button>`;
    if ($('i-im')) $('i-im').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === (x.mode || 'full')) return; push(); x.mode = b.dataset.m; insKey = ''; draw(); frame(); prop(); };
    $('i-del').onclick = remove;
  } else if (sel.k === 'snd') { const o = (P.sounds || [])[sel.i]; if (!o || !o.sfx) { clearSel(); return prop(); }
    el.innerHTML = `${back}<h2>Звук</h2><div class="li">${I.mus}<div><b>${esc(o.sfx.name || '')}</b><span>${fmt(o.t)} · A${sfxTr(o)}</span></div></div>${sfxUI(o)}
      <p class="m" style="margin:0">Тяни по дорожке. Alt+тянуть = копия, Ctrl+C и Ctrl+V = копия на плейхед</p><button class="del" id="i-del">Удалить звук</button>`;
    sfxBind(o); $('i-del').onclick = () => remove();
  } else { const m = P.music;
    el.innerHTML = `${back}<h2>Музыка</h2><div class="li">${I.mus}<div><b>${m ? esc(m.name) : 'Без музыки'}</b><span>${m ? 'играет тихо под голосом' : 'добавь свой трек'}</span></div></div>
      ${m ? `<div class="rowi"><span>Играет</span><button class="sw" id="i-on" aria-pressed="${m.on}"></button></div>
      <div class="rowi"><span>Громкость</span><input type="range" id="i-vol" min="0" max="100" value="${m.vol ?? 50}"></div>
      ${MW[m.file] && MW[m.file].words ? `<p class="m warn" style="margin:0">В треке есть слова${MW[m.file].text ? ` («${esc(MW[m.file].text.slice(0, 60))}…»)` : ''}: они спорят с голосом, зритель хуже слышит обоих. Лучше трек без слов</p>` : ''}
      <div class="rowi"><span>Чуть громче в паузах</span><button class="sw" id="i-lift" aria-pressed="${!!m.lift}" title="Где не говорят дольше 0,6 с, музыка на 4 дБ громче, плавно"></button></div>
      <div class="rowi"><span>Трек с ${fmt(m.start || 0)}${(m.pos || 0) > 0.05 ? `, в ролике с ${fmt(m.pos)}` : ''}</span>${musActive() > 1 && Math.abs(musActive() - (m.start || 0)) > 0.2 ? `<button class="ghost" id="i-act" title="Тихий заход трека пропустить: музыка сразу с громкой части">С активной фазы</button>` : ''}</div>` : ''}
      <button class="ghost" id="i-pick">${m ? 'Другой трек' : 'Выбрать трек'}</button>`;
    if (m) { $('i-on').onclick = () => { push(); m.on = !m.on; if (!m.on) mus.pause(); draw(); prop(); };
      $('i-lift').onclick = () => { push(); m.lift = !m.lift; draw(); prop(); };
      if ($('i-act')) $('i-act').onclick = () => { push(); musFrom(musActive()); toast('Музыка с ' + fmt(m.start)); };
      $('i-vol').onpointerdown = () => push(); $('i-vol').oninput = (e) => { m.vol = +e.target.value; if (!mus.paused) mus.volume = musVol(); draw(); }; }
    $('i-pick').onclick = async () => { const r = await window.api.pickMusic(); if (!r) return; push(); P.music = r; mus.src = url(r.file); musL = musWave = null; musInfo(); draw(); prop(); };   // новый трек: громкость, волна и слова заново
  }
}
$('p-prop').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; const k = b.dataset.go;
  if (!k) return select(null); selAud = false;
  select(k, k === 'clip' ? at(st).i : k === 'sub' ? Math.max(0, P.subs.findIndex((x) => x.e > st)) : 0);
  if (k === 'sub' && P.subs[sel.i]) seek(P.subs[sel.i].s + 0.01); });

// ---------- чат с нейросетью ----------
const CHIPS = ['Выдели самые важные слова', 'Проверь ошибки в субтитрах', 'Сделай музыку потише', 'Чередуй общий и крупный план', 'Поставь вспышки на поворотах мысли', 'Сделай субтитры тоньше и строже'];
// ответ нейросети по строкам (09.12 его «разбито на важное, неважное… абзацы»): первая строка главное, «• » пункты списком, остальное абзацами
function fmtReply(t) {
  const L = String(t || '').replace(/\s+—\s+/g, ', ').split(/\n+/).map((x) => x.trim()).filter(Boolean); let o = '', ul = [];
  const flush = () => { if (ul.length) { o += `<ul class="rl">${ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`; ul = []; } };
  L.forEach((x, i) => { const b = x.match(/^[•\-–*]\s*(.+)/); if (b) return ul.push(b[1]); flush(); o += i === 0 ? `<p class="r0">${esc(x)}</p>` : `<p>${esc(x)}</p>`; });
  flush(); return `<div class="rtxt">${o}</div>`;
}
let chatLog = [];
function say(who, text, extra = '') { const z = $('chat').querySelector('.chat0'); if (z) z.remove(); const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = esc(text) + extra; $('chat').appendChild(d); $('chat').scrollTop = 1e9; return d; }
function context() {   // проект словами для нейросети
  const S0 = starts(), w = P.words || [];
  const clips = P.pieces.map((p, i) => `${i}. ${fmt(S0[i])}–${fmt(S0[i] + p.b - p.a)} ${p.z > 1.01 ? 'крупный' : 'общий'}${moves(p) ? (p.z1 > p.z ? ', наезд до ' : ', отъезд до ') + p.z1 : ''}${p.fl ? ', вспышка на начале' : p.tr === 'black' ? ', затемнение на начале' : p.tr === 'zoom' ? ', рывок на начале' : ''}: «${w.filter((x) => x.s >= p.a - 0.05 && x.s < p.b).map((x) => x.w).join(' ').slice(0, 160)}»`).join('\n');
  const subs = P.subs.map((x, i) => `${i}. ${x.s.toFixed(2)}–${x.e.toFixed(2)}${x.acc ? ` [выделено: ${typeof x.acc === 'string' ? x.acc : 'самое длинное слово'}]` : ''}: ${x.t.replace(/\n/g, ' ')}`).join('\n');
  return `Формат ролика ${P.fmt === '16:9' ? 'горизонтальный 16:9' : 'вертикальный 9:16'}. Длина ролика ${total().toFixed(1)} с. Стиль субтитров: ${P.style} (есть: ${window.STYLES.map((s) => s.id + ' = ' + s.hint).join('; ')}).
Музыка: ${P.music ? `${P.music.name}, ${P.music.on ? 'играет' : 'выключена'}, громкость ${P.music.vol ?? 50}, трек играет с ${(P.music.start || 0).toFixed(1)} с трека${(P.music.pos || 0) > 0.05 ? `, в ролике вступает на ${P.music.pos.toFixed(1)} с` : ''}${musActive() != null ? `; громкая (активная) часть трека с ${(musActive() + 0.3).toFixed(1)} с трека` : ''}` : 'нет'}.
Куски видео (номер, время в ролике, план, что говорят):\n${clips}\nСубтитры (номер, время, текст):\n${subs}
Материалы проекта (для вставок и фона): ${MEDIA_L.filter((x) => x.ok && !x.main && (x.kind === 'image' || x.kind === 'video')).map((x) => `${x.name} (${x.kind === 'image' ? 'картинка' : 'видео'})`).join(', ') || 'нет'}
Вставки сейчас (картинки и видео): ${(P.inserts || []).filter((x) => x.kind !== 'gfx').map((x, i) => `${i}. ${x.s.toFixed(1)}–${x.e.toFixed(1)} ${base(x.file)} ${x.mode || 'full'}`).join('; ') || 'нет'}
Графика Remotion в базе (id: название, что делает, поля): ${Object.entries(RMETA).filter(([k]) => !/^u[a-z0-9]{8}$/.test(k) || (P.inserts || []).some((q) => q && q.comp === k)).map(([k, m]) => `${k}: ${m.name}, ${m.hint || ''} (поля: ${(m.fields || []).map((f) => f.key).join(', ')})`).join('; ') || 'пусто'}
Графика сейчас (номер, время, шаблон, текст): ${(P.inserts || []).filter((x) => x.kind === 'gfx').map((x, i) => `${i}. ${x.s.toFixed(1)}–${x.e.toFixed(1)} ${x.t} «${x.text || x.value || (x.items || []).join(', ') || x.right || ''}»${x.gx || x.gy ? ` сдвиг x ${(x.gx || 0).toFixed(2)}, y ${(x.gy || 0).toFixed(2)}` : ''}`).join('; ') || 'нет'}. Набор графики: ${gsOf()}.
Хромакей: ${P.key && P.key.on ? `включён, фон ${P.key.bg ? base(P.key.bg) : 'свой спокойный'}, маска сверху ${Math.round((P.key.top || 0) * 1000) / 10} %, слева ${Math.round((P.key.left || 0) * 1000) / 10} %, справа ${Math.round((P.key.right || 0) * 1000) / 10} %, снизу ${Math.round((P.key.bottom || 0) * 1000) / 10} % кадра` : 'выключен'}.${P.greenTop != null ? ` Замер кадра: зелёный фон начинается на ${Math.round(P.greenTop * 1000) / 10} % высоты сверху, выше него держатель или потолок.` : ''}
Цвет человека: сочность ${ccOf().s}, контраст ${ccOf().c}, яркость ${ccOf().b} (1 = как снято).
Звуки (вход графики и начало куска; есть роли: ${[...new Set(SFXL.map((x) => x.role))].join(', ') || 'звуков нет'}): ${sfxItems().filter(([o]) => o.sfx).map(([o, t]) => `${fmt(t)} ${SFX_ROLE[o.sfx.role] || o.sfx.role} «${o.sfx.name}» на ${o.kind === 'gfx' ? 'графике ' + (P.inserts || []).filter((z) => z && z.kind === 'gfx').indexOf(o) : 'куске ' + P.pieces.indexOf(o)}${o.sfx.g ? ' ' + o.sfx.g + ' дБ' : ''}`).join('; ') || 'нет'}.
Скорость ролика: ×${spd()}${spd() > 1 ? ` (длина ${total().toFixed(1)} с станет ${(total() / spd()).toFixed(1)} с; время в проекте остаётся обычным)` : ''}. Музыка в паузах речи: ${P.music && P.music.lift ? 'чуть громче' : 'ровно'}.${P.music && MW[P.music.file] ? (MW[P.music.file].words ? ` В треке есть слова («${MW[P.music.file].text.slice(0, 80)}»): посоветуй трек без слов.` : ' Слов в треке нет.') : ''}
Голос: ${voiceOf().ext ? `из отдельной записи «${base(voiceOf().ext.file)}» (совмещена со звуком камеры, сдвиг ${voiceOf().ext.offset} с), ` : 'звук камеры, '}громкость ${voiceOf().gain} дБ, студийная обработка ${voiceOf().studio === false ? 'выключена (как снято)' : 'включена'}${P.pieces.some((p) => p.g) ? '; своя громкость у кусков: ' + P.pieces.map((p, k) => (p.g ? `${k}: ${p.g} дБ` : '')).filter(Boolean).join(', ') : ''}.
Глаза человека на ${Math.round(P.eye * 100)} % высоты кадра (до сдвига куска), середина лица на ${Math.round((P.fx ?? 0.5) * 100)} % ширины; субтитры с ${Math.round(P.top * 100)} % высоты.
Сейф-зона: ${P.fmt === '16:9' ? 'YouTube: важное внутри 5–95 % ширины и 11–88 % высоты (сверху название, снизу полоса и кнопки плеера)' : 'Instagram и Reels: сверху до 12,5 % высоты закрывает шапка, снизу от 87,5 % ник и подпись, справа от 83 % ширины ниже середины кадра кнопки, по бокам 6 % срезает телефон. Лицо, текст и важное только внутри'}.
Звуки в материалах (для музыки): ${MEDIA_L.filter((x) => x.ok && x.kind === 'audio').map((x) => x.name).join(', ') || 'нет'}.${P.look === 'paper' ? '\nСтиль графики проекта: «Бумага и маркер» (тёплая бумага с печатью, красный маркер, фактура, рваные края). Новая графика (rgfx_make) рисуется в нём сама; шаблоны наборов (gfx) не ставь, макеты и эскизы рисуй в этом стиле.' : ''}${P.look === 'blog' ? '\nСтиль графики проекта: «Блог» (один крупный предмет, белый и красный #ff2a2a, шрифт Tactic Sans Extended). Новая графика (rgfx_make) рисуется в нём сама; шаблоны наборов (gfx) не ставь, макеты и эскизы рисуй в этом стиле.' : ''}${P.look === 'promo' ? '\nСтиль графики проекта: «Как промо Takt» (тёмные панели окна Takt, белая плитка со значком, Manrope, один оранжево-красный акцент). Новая графика (rgfx_make) рисуется в нём сама; шаблоны наборов (gfx) не ставь, макеты и эскизы рисуй в этом стиле.' : ''}${REFS.text ? '\n' + REFS.text : ''}`;
}
function applyOps(ops) {   // правки нейросети: каждую проверяем, неизвестное и битое пропускаем
  let n = 0; const S = P.subs, num = (v) => v != null && v !== '' && typeof v !== 'boolean' && Number.isFinite(+v);   // Gemini 09.12: null у нейросети = «не трогать», а не 0
  const delSubs = [], delClips = [];
  for (const o of ops) {
    const i = +o.i;
    if (o.op === 'text' && S[i] && typeof o.text === 'string' && o.text.trim()) { S[i].t = o.text.trim(); n++; }
    else if (o.op === 'accent' && S[i]) { S[i].acc = typeof o.word === 'string' && o.word.trim() ? o.word.trim() : o.on === false ? false : true; n++; }
    else if (o.op === 'del_sub' && S[i]) { delSubs.push(i); n++; }
    else if (o.op === 'add_sub' && num(o.s) && num(o.e) && +o.e - +o.s >= MIN && typeof o.text === 'string') { S.push({ s: Math.max(0, +o.s), e: Math.min(total(), +o.e), t: o.text.trim(), acc: false }); n++; }
    else if (o.op === 'zoom' && P.pieces[i]) { const p = P.pieces[i]; if (o.z != null) p.z = +o.z > 1.01 ? 1.3 : 1;
      if (num(o.z1)) p.z1 = Math.max(1, Math.min(2, +o.z1)); else if ('z1' in o) delete p.z1; n++; }
    else if (o.op === 'sfx') { const q = o.on === 'gfx' ? (P.inserts || []).filter((z) => z && z.kind === 'gfx')[i] : P.pieces[i];
      if (q) { if (o.role === 'none') { q.sfx = null; n++; } else { const x = SFX_ROLE[o.role] ? sfxPick(o.role, q.sfx && q.sfx.file) : q.sfx; if (x) { q.sfx = { ...x, g: num(o.gain) ? Math.max(-12, Math.min(12, +o.gain)) : (q.sfx && q.sfx.g) || 0, auto: false, tr: q.sfx && q.sfx.tr }; n++; } } } }
    else if (o.op === 'sfx_auto' || o.op === 'sfx_off') { sfxItems().forEach(([q]) => { if (o.op === 'sfx_off') q.sfx = null; else delete q.sfx; }); n++; }
    else if (o.op === 'transition' && P.pieces[i] && i > 0 && TRS.some(([k]) => k === o.kind)) { setTr(P.pieces[i], o.kind); n++; }
    else if (o.op === 'flash' && P.pieces[i]) { if (o.on === false) delete P.pieces[i].fl; else P.pieces[i].fl = true; n++; }
    else if (o.op === 'del_clip' && P.pieces[i]) { delClips.push(i); n++; }
    else if (o.op === 'style' && window.STYLES.some((s) => s.id === o.id)) { P.style = o.id; n++; }
    else if (o.op === 'insert' && num(o.s) && num(o.e)) { const m = MEDIA_L.find((q) => q.ok && !q.main && (q.kind === 'image' || q.kind === 'video') && q.name.toLowerCase() === String(o.file || '').toLowerCase().trim());
      const a = Math.max(0, +o.s), b = Math.min(total(), +o.e); if (m && b - a >= 0.3) { (P.inserts = P.inserts || []).push({ file: m.path, kind: m.kind, s: a, e: b, mode: o.mode === 'card' && m.kind === 'image' ? 'card' : 'full', trim: 0 }); n++; } }
    else if (o.op === 'del_insert' && P.inserts && P.inserts.filter((q) => q && q.kind !== 'gfx')[i]) { const q = P.inserts.filter((z) => z && z.kind !== 'gfx')[i]; P.inserts[P.inserts.indexOf(q)] = null; n++; }
    else if (o.op === 'gfx' && num(o.s) && num(o.e) && window.GFX.T[o.t]) { const a = Math.max(0, +o.s), b = Math.min(total(), +o.e);
      if (b - a >= 0.6) { const g = { kind: 'gfx', t: o.t, s: a, e: b }; ['text', 'accent', 'value', 'label', 'left', 'right'].forEach((k) => { if (typeof o[k] === 'string' && o[k].trim()) g[k] = o[k].trim().slice(0, 60); }); if (Array.isArray(o.items)) g.items = o.items.map(String).slice(0, 4); gfxSafe(g); (P.inserts = P.inserts || []).push(g); n++; } }
    else if (o.op === 'rgfx' && num(o.s) && num(o.e) && RMETA[o.comp]) { const a = Math.max(0, +o.s), b = Math.min(total(), +o.e);   // графика Remotion: компонент + поля
      if (b - a >= 0.6) { (P.inserts = P.inserts || []).push({ kind: 'gfx', t: 'remotion', comp: o.comp, s: a, e: b, props: o.props && typeof o.props === 'object' ? o.props : {}, ...(o.full || (RMETA[o.comp] || {}).full ? { full: true } : {}) }); n++; } }
    else if (o.op === 'del_gfx' && P.inserts) { const q = P.inserts.filter((z) => z && z.kind === 'gfx')[i]; if (q) { P.inserts[P.inserts.indexOf(q)] = null; n++; } }
    else if (o.op === 'gstyle' && window.GFX.STYLES[o.id]) { P.gstyle = o.id; n++; }
    else if (o.op === 'safe' && typeof o.on === 'boolean') { safeOn = o.on; try { localStorage.setItem('takt-safe', safeOn ? '1' : '0'); } catch (_) {} safeUI(); }   // показ, не правка проекта: n не растёт
    else if (o.op === 'key' && (typeof o.on === 'boolean' || o.top != null || o.left != null || o.right != null || o.bottom != null)) { const m = MEDIA_L.find((q) => q.ok && q.kind === 'image' && q.name.toLowerCase() === String(o.bg || '').toLowerCase().trim());
      P.key = { ...(P.key || {}), on: typeof o.on === 'boolean' ? o.on : !!(P.key && P.key.on), bg: m ? m.path : o.bg === '' ? null : (P.key && P.key.bg) || null };   // "" = свой спокойный фон   // маска сверху (top) остаётся
      if (num(o.top)) P.key.top = Math.max(0, Math.min(0.4, +o.top)); else if (o.top === 'auto') { delete P.key.top; if (P.greenTop != null) P.key.top = P.greenTop; }
      ['left', 'right', 'bottom'].forEach((x) => { if (num(o[x])) P.key[x] = Math.max(0, Math.min(0.4, +o[x])); }); n++; }
    else if (o.op === 'voice_file') { const f = String(o.file || '').trim(), m = f && MEDIA_L.find((q) => q.ok && q.kind === 'audio' && q.name.toLowerCase() === f.toLowerCase());
      if (!f) { voiceExt(''); n++; } else if (m) { voiceExt(m.path); n++; } }
    else if (o.op === 'voice' && (num(o.gain) || typeof o.studio === 'boolean')) { const cl = (x) => Math.round(Math.max(-12, Math.min(12, +x)) * 2) / 2;
      if (num(o.i)) { if (!P.pieces[i] || !num(o.gain)) continue; P.pieces[i].g = cl(o.gain); }
      else { P.voice = { ...voiceOf() }; if (num(o.gain)) P.voice.gain = cl(o.gain); if (typeof o.studio === 'boolean') P.voice.studio = o.studio; voiceSrc(); }
      vgain(); n++; }
    else if (o.op === 'cc') { const c = ccOf(); ['s', 'c', 'b'].forEach((k) => { if (num(o[k])) c[k] = Math.max(0.5, Math.min(1.6, +o[k])); }); P.cc = c; n++; }
    else if (o.op === 'frame' && (P.pieces[i] || o.i === 'all')) { for (const p of o.i === 'all' ? P.pieces : [P.pieces[i]]) {
        if (num(o.scale)) p.z = Math.max(1, Math.min(2, +o.scale)); if (num(o.scale_mul)) p.z = Math.max(1, Math.min(2, p.z * +o.scale_mul));
        if (num(o.x)) p.x = Math.max(-0.4, Math.min(0.4, +o.x)); if (num(o.y)) p.y = Math.max(-0.4, Math.min(0.4, +o.y)); safeFrame(p); } n++; }
    else if (o.op === 'sub_time' && S[i] && num(o.s) && num(o.e) && +o.e - +o.s >= MIN) { S[i].s = Math.max(0, +o.s); S[i].e = Math.min(total(), +o.e); n++; }
    else if ((o.op === 'move_insert' || o.op === 'move_gfx') && P.inserts) { const q = P.inserts.filter((z) => z && (z.kind === 'gfx') === (o.op === 'move_gfx'))[i];
      if (q && num(o.s) && num(o.e)) { const a = Math.max(0, +o.s), b = Math.min(total(), +o.e); if (b - a >= 0.3) { q.s = a; q.e = b; n++; } }
      if (q && q.kind === 'gfx' && (num(o.x) || num(o.y) || num(o.k))) { if (num(o.x)) q.gx = Math.max(-GMOVE, Math.min(GMOVE, +o.x)); if (num(o.y)) q.gy = Math.max(-GMOVE, Math.min(GMOVE, +o.y)); if (num(o.k)) q.gs = gsClamp(o.k); if (q.t !== 'remotion') gfxSafe(q); gfxKey = ''; n++; } }
    else if (o.op === 'music_file') { const m = MEDIA_L.find((q) => q.ok && (q.kind === 'audio' || (q.kind === 'video' && !q.main)) && q.name.toLowerCase() === String(o.file || '').toLowerCase().trim());   // 09.12: музыкой и видео со звуком (клип с треком), берётся его звук
      if (m) { P.music = { file: m.path, name: m.name.replace(/\.[^.]+$/, ''), on: true, vol: (P.music && P.music.vol) ?? 50, lift: P.music && P.music.lift, start: null }; mus.src = url(m.path); musL = musWave = null; musInfo(); n++; } }
    else if (o.op === 'speed' && num(o.k)) { P.speed = Math.max(1, Math.min(1.5, +o.k)); n++; }
    else if (o.op === 'music_start' && P.music) {   // 09.12 его «перенести сразу в начало активной фазы музыки»: t = секунда ТРЕКА, active = найти громкую часть самому
      if (o.active) { if (musWave) { const a = musActive(); if (a != null) { musFrom(a); n++; } }
        else { const cur = P.music; window.api.wave(cur.file).then((w) => { if (!w || P.music !== cur) return; musWave = w; const a = musActive(w); if (a != null) { musFrom(a); autosave(); } }); n++; } }   // трек только что сменили: волна ещё едет
      else if (num(o.t)) { musFrom(Math.min(+o.t, musDur() - 1)); n++; } }
    else if (o.op === 'music' && P.music) { if (typeof o.lift === 'boolean') P.music.lift = o.lift; if (typeof o.on === 'boolean') P.music.on = o.on; if (num(o.vol)) P.music.vol = Math.max(0, Math.min(100, +o.vol)); n++; }
  }
  [...new Set(delSubs)].sort((a, b) => b - a).forEach((i) => S.splice(i, 1));
  [...new Set(delClips)].sort((a, b) => b - a).forEach((i) => { if (P.pieces.length < 2) return; const s0 = starts()[i], p = P.pieces[i]; P.pieces.splice(i, 1); ripple(s0, -(p.b - p.a)); });
  P.subs = S.filter((x) => x.e - x.s >= MIN - 1e-6).sort((a, b) => a.s - b.s);
  if (P.inserts) P.inserts = P.inserts.filter(Boolean).sort((a, b) => a.s - b.s);
  sfxAuto();
  return n;
}
let aiStopped = false;
// 09.12 его «персонажик… двигался, глазиками моргал бы мило… у антигравити и кодекса тоже»: свои маленькие герои в цветах нейросети
// (не копии фирменных персонажей: приложение для людей). Моргают, смотрят по сторонам, «думают» точками
// Пиксельные персонажи (09.12 его картинка): Claude = оранжевый пиксельный человечек, Codex = белый пиксельный робот-терминал в духе ChatGPT,
// Gemini = своя сине-фиолетовая звёздочка. Моргают, перебирают ножками, подпрыгивают (studio.css .masc)
const PX = (x, y, w = 1, h = 1, c = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${c ? ` class="${c}"` : ''}/>`;
const MASC = {
  claude: `<g class="pb">${PX(2, 1, 8, 5)}${PX(1, 3, 1, 2)}${PX(10, 3, 1, 2)}</g><g class="pe">${PX(4, 3)}${PX(7, 3)}</g><g class="pl1">${PX(2, 6, 1, 2)}${PX(7, 6, 1, 2)}</g><g class="pl2">${PX(4, 6, 1, 2)}${PX(9, 6, 1, 2)}</g>`,
  codex: `<g class="pb">${PX(5, 0, 2, 1, 'pa')}${PX(2, 1, 8, 6)}${PX(3, 2, 6, 4, 'ps')}</g><g class="pe">${PX(4, 3, 1, 2)}${PX(7, 3, 1, 2)}</g><g class="pl1">${PX(3, 7, 2, 1)}</g><g class="pl2">${PX(7, 7, 2, 1)}</g>`,
  agy: `<g class="pb">${PX(5, 0, 2, 3)}${PX(5, 7, 2, 3)}${PX(0, 4, 3, 2)}${PX(9, 4, 3, 2)}${PX(3, 3, 6, 4)}${PX(4, 2, 4, 1)}${PX(4, 7, 4, 1)}</g><g class="pe">${PX(4, 4)}${PX(7, 4)}</g>`,
};
const MCOL = { claude: ['#d97757', '#1b1410'], codex: ['#eceef1', '#111315'], agy: ['url(#gstar)', '#141a33'] };
const mascot = (k, dots = true) => { k = MASC[k] ? k : 'claude'; const [c, e] = MCOL[k];
  return `<span class="masc m-${k}" style="--mc:${c};--me:${e}" title="${esc((BR[k] || {}).name || k)}"><svg viewBox="-1 -1 14 11" shape-rendering="crispEdges">${k === 'agy' ? '<defs><linearGradient id="gstar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#a66bff"/></linearGradient></defs>' : ''}${MASC[k]}</svg>${dots ? '<i></i><i></i><i></i>' : ''}</span>`; };
const who = (k) => `<span class="who">${mascot(k, false)}${esc((BR[k] || {}).name || k)}</span>`;
function busy(on) { aiBusy = on; window.OBOI.busy(on, curBrain()); $('askb').innerHTML = on ? I.stop : I.send; $('askb').setAttribute('aria-label', on ? 'Остановить' : 'Отправить'); $('askb').classList.toggle('stop', on); }
// ---------- голос (как «Попросить» в KE Script: Dictator, текст появляется по мере речи, отправка сама останавливает запись) ----------
let dict = null, micOn = false, micWait = false, micUp = 0, micTa = null, micBtn = null;   // 12.12: микрофон пишет в поле чата или в поле окна «Что сделать»
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
function micMark(on) { const b = micBtn || $('askmic'); b.classList.toggle('rec', on); b.title = on ? 'Остановить запись' : 'Наговорить голосом (Dictator)'; if (!micTa || micTa === $('askt')) $('askt').placeholder = on ? 'Слушаю…' : P ? 'Попроси правку' : 'Опиши ролик'; }
const NOREC = 'Dictator не начал запись: проверь в нём модель и микрофон';
const micUpOff = () => { if (micUp) { micUp = 0; micMark(false); window.api.dictate(true); } };   // передумал, пока Dictator открывается
function micStop() { micUpOff(); if (micOn) window.api.dictate(true); dict = null; micOn = false; micMark(false); }   // смена проекта: запись в чужой чат не уходит
async function mic(ta0, btn0) {
  if (micWait) return; if (micUp) return micUpOff();
  if (!micOn) { micTa = ta0 || $('askt'); micBtn = btn0 || $('askmic'); }
  const ta = micTa || $('askt'), on = !micOn; ta.focus();
  let pre = ta.value.slice(0, ta.selectionStart), post = ta.value.slice(ta.selectionEnd);
  micWait = true; let r = await Promise.resolve(window.api.dictate()).catch(() => null).finally(() => { micWait = false; });
  if (on && r && r.starting) {   // 26.12 Dictator был закрыт: открываем сами, запись идёт с того же щелчка
    const me = micUp = Date.now(); micMark(true); if (ta === $('askt')) ta.placeholder = 'Открываю Dictator…';
    const up = await Promise.resolve(window.api.dictateUp()).catch(() => false); if (micUp !== me) return; micUp = 0;
    if (up !== true || !ta.isConnected) { micMark(false); if (up !== true) toast(up === 'no' ? NOREC : 'Dictator не открылся. Открой его и нажми микрофон ещё раз'); return; }
    pre = ta.value.slice(0, ta.selectionStart); post = ta.value.slice(ta.selectionEnd); micWait = true; r = await Promise.resolve(window.api.dictate()).catch(() => null).finally(() => { micWait = false; });
  }
  if (r && r.starting) { dict = null; micOn = false; micMark(false); return toast('Запускаю Dictator. Нажми микрофон ещё раз через пару секунд'); }
  if (!r || !r.ok) { micMark(micOn); window.dictatorZov({ lang: 'ru', go: () => window.api.studioOpen() }); return; }   // 26.12 «вылезал глазастик и говорил: установи Dictator»
  if (on && r.live) { const d0 = dict = { pre, post, ta, at: Date.now() }; setTimeout(() => { if (dict !== d0 || d0.session || !micOn) return; dict = null; micOn = false; micMark(false); toast('Dictator не начал запись. Нажми микрофон ещё раз'); window.api.dictate(true); }, 10000); }   // 26.12 «Слушаю» без записи не оставляем
  micOn = on; micMark(on);
  if (!on && dict) { const d0 = dict; setTimeout(() => { if (dict === d0) dict = null; }, 45000); }
}
async function micFinish() {   // отправка во время записи: остановить и дождаться точного текста (у Whisper он приходит в конце)
  for (let i = 0; micWait && i < 100; i++) await pause(50);
  micUpOff(); if (!micOn && !dict) return;
  const T = micTa || $('askt'), before = T.value;
  if (micOn) { await mic(); if (micOn) return; }
  const live = !!dict, t0 = Date.now();
  while (Date.now() - t0 < (live ? 25000 : 8000)) { if (live ? !dict : T.value !== before) break; await pause(120); }
  dict = null;
}
window.api.onDictate((d) => {
  if (!dict) return;
  if (!dict.session) dict.session = d.session; else if (d.session !== dict.session) return;
  const sep = dict.pre && !/\s$/.test(dict.pre) && d.text ? ' ' : '', ta = dict.ta || $('askt');
  ta.value = dict.pre + sep + window.SLOVAR.fix(d.text) + dict.post; if (ta === $('askt')) fitAsk();   // 11.12 монтажные слова и слова Dictator пишутся правильно (ui/slovar.js)
  if (d.state === 'done' || d.state === 'cancelled') { dict = null; micOn = false; micMark(false); }
});
$('askmic').onclick = () => mic();

async function ask(text, quiet) {   // quiet: просьба от самого Takt (после монтажа: расставить вставки), без пузыря человека
  if (micOn || dict) { const own = text === $('askt').value; await micFinish(); if (own) text = $('askt').value; }   // чип не подменяется текстом поля
  text = String(text || '').trim(); if (aiBusy) return;
  let shown = false;
  if (!quiet) { const urls = (text.match(/https?:\/\/[^\s«»"']+/g) || []).map((u) => u.replace(/[.,;:!?)\]»]+$/, '')); if (urls.length) refAttach(urls.map((u) => ({ url: u })));   // ссылка в живой фразе: без точки и скобки на хвосте
    if (!text && refQ.length) text = 'Разбери референс'; }
  if (!text) return;
  // 09.12 его: скинул MP4 со словами «вот этот поставь», а Takt разобрал его как референс и не понял, что это трек.
  // Прикреплённый файл = материал проекта (ставить, вставлять, музыкой); разбор референсом только когда просят «как тут», «в стиле», «повтори»
  let attNote = '';
  if (refQ.length && !quiet && !/(как (в|на|тут|здесь|там|у)|похож|в стиле|повтор|так(ой|ую|ое|ие) же|референс|разбер|вдохнов|по примеру)/i.test(text)) {
    const fl = refQ.filter((q) => q.file);
    if (fl.length && workNow()) { say('me', text, refCards(fl)); shown = true; refQ = refQ.filter((q) => !q.file); refBar();
      await importFiles(fl.map((q) => q.file));
      attNote = `
[Прикреплено к этой просьбе, уже в материалах проекта: ${fl.map((q) => base(q.file)).join(', ')}. «Этот», «вот этот», «его» = этот файл]`; }
  }
  if (refQ.length && !quiet) {   // 09.12 его «скинуть референс… ты смотришь, разбираешь и повторяешь»: сначала разбор, потом обычная просьба
    if (!workNow()) return toast('Сначала создай проект: референс ляжет в него');
    const att = refQ.slice(), w0 = workNow(); aiStopped = false; busy(true); $('askt').value = ''; fitAsk(); bmenu(false); $('chips').hidden = true;
    const me = say('me', text, refCards(att)), w = say('ai', '', `${mascot(curBrain())}<span class="think">смотрит референс</span>`); w.classList.add('wait'); refWait = w;
    let rr; try { rr = await refsSend(); } finally { w.remove(); refWait = null; busy(false); }
    if (aiStopped || workNow() !== w0) return aiStopped && say('ai', 'Остановлено');   // остановили или ушли в другой проект: просьбу не отправляем
    if (rr.error) return say('ai', rr.error, rr.code ? `<div class="done"><button data-copy="${esc(rr.code)}">Скопировать код ошибки</button></div>` : '');
    rr.refs.forEach((r, i) => { const im = me.querySelectorAll('.rcard')[i]; if (im && r.sheet) im.innerHTML = `<img src="${url(r.sheet)}" alt=""><em>${esc(r.name)}</em>`; });
    shown = true; }
  if (!P && EP) return planAsk(text, shown);
  const k = curBrain(); aiStopped = false; busy(true); $('askt').value = ''; fitAsk(); bmenu(false);
  if (!quiet) document.querySelectorAll('#chat .choices button').forEach((b) => { b.disabled = true; });   // новая просьба: прошлые кнопки-ответы уже не к месту
  if (!quiet && !shown) say('me', text); const w = say('ai', '', `${mascot(k)}<span class="think">${quiet ? 'добавляет графику' : 'думает'}</span>`); w.classList.add('wait');
  // 09.12: к просьбе кадр под плейхедом (как видит человек: видео, субтитры, графика); кнопка сейф-зоны на снимок не попадает
  let frameF = null, frameNote = ''; if (P && !$('s-studio').hidden && !quiet) { document.body.classList.add('shoot'); await new Promise((r2) => requestAnimationFrame(() => requestAnimationFrame(r2)));
    try { const b = $('screen').getBoundingClientRect(); frameF = await window.api.frameShot({ x: b.left, y: b.top, width: b.width, height: b.height }); } catch (e) {} document.body.classList.remove('shoot');
    if (frameF) frameNote = `\n[К просьбе приложен кадр ролика под плейхедом, ${fmt(st)}: так человек видит его сейчас. «Тут», «здесь», «вот это» = на этом кадре]`; }
  let r; try { r = await window.api.ai(text + attNote + frameNote, context(), k, chatLog.slice(-10), !!quiet, frameF); } catch (e) { r = { error: 'Нейросеть не ответила. Попробуй ещё раз', code: String(e.message || e) }; } finally { w.remove(); busy(false); }
  if (aiStopped) { say('ai', 'Остановлено'); return; }
  if (r.error) { say('ai', r.error, r.code ? `<div class="done"><button data-copy="${esc(r.code)}">Скопировать код ошибки</button></div>` : ''); return; }
  const before = snapshot(), n = r.ops.length ? applyOps(r.ops) : 0;
  if (n) { hist.push(before); fut = []; clearSel(); insKey = ''; gfxKey = ''; keyUI(); $('tline').classList.add('popins'); setTimeout(() => $('tline').classList.remove('popins'), 1600); seek(Math.min(st, total() - 0.05)); draw(); styles(); prop(); }
  $('chips').hidden = true;
  r.ops.forEach((o) => { const q = o && o.op === 'rgfx_make' && MOCKS && MOCKS.items[(+o.mock || 0) - 1]; if (!q) return;   // «делай второй» = графика по макету 2
    if (!o.brief) o.brief = q.brief || q.cap; if (o.s == null || o.e == null) { o.s = MOCKS.s; o.e = MOCKS.e; } if (o.full == null) o.full = MOCKS.full; o.mockFile = q.file; });
  const mk = r.ops.find((o) => o && o.op === 'rgfx_make' && Number.isFinite(+o.s) && Number.isFinite(+o.e) && +o.e > +o.s && o.brief);   // новая графика Remotion: рисуется отдельно, 1–3 мин
  if (mk) setTimeout(() => rgMake({ ...mk, brief: `${String(text).slice(0,500)}\nЗадание на сцену: ${mk.brief}` }, k), 0);
  if (!quiet) chatLog.push({ who: 'me', text }); chatLog.push({ who: 'ai', text: r.reply + (n ? ` [сделано правок: ${n}]` : '') });   // разговор для следующей просьбы
  const m = say('ai', '', fmtReply(r.reply) + (n ? `<div class="done">Правок: ${n}<button data-undo="1">Отменить</button></div>` : '')); m.insertAdjacentHTML('afterbegin', who(k)); $('chat').scrollTop = 1e9;
  if (n) m.querySelector('[data-undo]').onclick = (e) => { const k = hist.lastIndexOf(before); if (k < 0) return; fut.push(snapshot()); restore(before); hist.length = k; tools(); e.target.parentNode.textContent = 'Отменено'; };
  const sbo = !quiet && r.ops.find((o) => o && o.op === 'storyboard');   // 12.12 раскадровка из чата: есть = открыть, нет или new = сделать по просьбе
  if (sbo) setTimeout(async () => { if (!sbo.new && await sbGet()) sbOpen(); else sbMake({ gm: /(весь|всему|всего|целиком)[^.]{0,12}ролик|много графики/i.test(text) ? 'full' : 'some', look: P.look || 'own', wish: text }); }, 0);
  const mo = r.ops.find((o) => o && o.op === 'mockup' && Array.isArray(o.items) && o.items.length);
  if (!(mo && await mockShow(mo, m, k))) choicesUI(m, r.choices);   // у макетов свои кнопки: «Делай 1», «Делай 2», «Другие варианты»
}
// 12.12 его «чтобы он мог делать предпросмотр, создавать макеты… показывать перед тем, как начинать, чтобы не тратить время впустую»:
// нейронка в ответе рисует эскизы SVG, Takt кладёт каждый поверх экрана просмотра на его секунде и снимает кадр (как frame-shot) = картинка в чате.
// SVG идёт только через <img> (скрипты и ссылки в нём не работают). Выбор: щелчок по макету или «делай второй» = rgfx_make по брифу, снимок макета = референс
let MOCKS = null;
const mockT = (x, o) => [x.t, o.s, st].map((v) => (v == null || v === '' ? NaN : +v)).find((v) => Number.isFinite(v));
const svgUrl = (s) => { let v = String(s || '').trim(); if (!/xmlns=/.test(v)) v = v.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"'); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v); };
// снимки экрана просмотра: [{t, svg}] → файлы в .takt/makety (эскиз svg поверх кадра на секунде t; svg пустой = чистый кадр). Окна раскадровки и просмотра на время снимка прячутся
async function screenShots(list, label, k) {
  const w0 = P && P.work; if (!w0 || $('s-studio').hidden) return list.map(() => null);
  splay(false); const t0 = st, sc = $('screen'), ov = document.createElement('img'), shots = []; ov.className = 'mockov'; ov.alt = '';
  const wait = (ms) => new Promise((r2) => setTimeout(r2, ms)), raf2 = () => new Promise((r2) => requestAnimationFrame(() => requestAnimationFrame(r2)));
  const hid = ['sbbox', 'mockbox'].map((id) => $(id)).filter((el) => el && !el.hidden); hid.forEach((el) => { el.hidden = true; });
  document.body.classList.add('shoot'); const wt = label ? say('ai', '', `${mascot(k || curBrain())}<span class="think">${esc(label)}</span>`) : null; if (wt) wt.classList.add('wait');
  try {
    for (const x of list) {
      seek(Math.min(total() - 0.05, Math.max(0, +x.t || 0)));   // 12.12: ждём конец перемотки до 3 с (тяжёлый исходник); кадр на паузе событием кадра не приходит
      await Promise.race([new Promise((r2) => { if (!sv.seeking && sv.readyState >= 2) r2(); else sv.addEventListener('seeked', () => r2(), { once: true }); }), wait(3000)]);
      if (x.svg) { ov.src = svgUrl(x.svg); try { await ov.decode(); } catch (e) { shots.push(null); continue; } sc.appendChild(ov); }
      await raf2(); await wait(250);   // графика Remotion в iframe дорисовывает кадр
      const b = sc.getBoundingClientRect(); let f = null; try { f = await window.api.frameShot({ x: b.left, y: b.top, width: b.width, height: b.height }); } catch (e) {}
      ov.remove(); shots.push(f ? await window.api.mockKeep(w0, f) : null);
    }
  } finally { ov.remove(); if (wt) wt.remove(); document.body.classList.remove('shoot'); hid.forEach((el) => { el.hidden = false; }); if (P && P.work === w0) seek(t0); }
  return P && P.work === w0 ? shots : list.map(() => null);
}
async function mockShow(o, m, k) {
  const w0 = P && P.work; if (!w0 || $('s-studio').hidden) return;
  const items = o.items.filter((x) => x && /^\s*<svg[\s>]/i.test(String(x.svg || '')) && String(x.svg).length < 40000).slice(0, 4);
  if (!items.length) return say('ai', 'Макеты не нарисовались. Попроси ещё раз');
  const shots = await screenShots(items.map((x) => ({ t: mockT(x, o), svg: x.svg })), 'кладёт макеты на кадр', k);
  if (!P || P.work !== w0) return;
  const s = +o.s, e = +o.e, ok = items.map((x, i) => ({ cap: String(x.cap || '').slice(0, 80), brief: String(x.brief || x.cap || '').slice(0, 1500), file: shots[i] })).filter((x) => x.file);
  if (!ok.length) return say('ai', 'Макеты не нарисовались. Попроси ещё раз');
  MOCKS = { s, e, full: !!o.full, items: ok };
  const wide = P.fmt === '16:9';
  // 12.12 его «нажимаю, чтобы увеличить и посмотреть, а он сразу пишет «Делай макет 1»»: щелчок = просмотр на весь экран, делать = кнопкой
  const M = MOCKS; m.insertAdjacentHTML('beforeend', `<div class="mocks${wide ? ' w' : ''}">${ok.map((x, i) => `<button class="mock" data-mock="${i}" title="Посмотреть крупно"><img src="${url(x.file)}" alt=""><em>${i + 1}. ${esc(x.cap)}</em></button>`).join('')}</div>`);
  m.querySelectorAll('[data-mock]').forEach((bt) => { bt.onclick = () => mockView(M, +bt.dataset.mock); });
  choicesUI(m, [...ok.map((x, i) => ({ t: ok.length > 1 ? `Делай ${i + 1}` : 'Делай', go: () => mockPick(M, i) })), { t: 'Другие варианты' }]);
  chatLog.push({ who: 'ai', text: `[Показал макеты${Number.isFinite(s) && Number.isFinite(e) ? ` на ${fmt(s)}–${fmt(e)}` : ''}: ${ok.map((x, i) => `${i + 1} «${x.cap}»`).join('; ')}. Выбор = rgfx_make с "mock"]` });
  $('chat').scrollTop = 1e9; return true;
}
function mockPick(M, i) {   // делать графику по макету i (кнопка под макетами или в просмотре)
  const q = M && M.items[i]; if (!q) return; if (rgN >= 3) return toast('Уже рисую три графики, подожди');
  const t = M.items.length > 1 ? `Делай макет ${i + 1}` : 'Делай этот макет';
  if (!(Number.isFinite(M.s) && Number.isFinite(M.e) && M.e > M.s)) return ask(t);
  say('me', t); chatLog.push({ who: 'me', text: t }); rgMake({ brief: q.brief, s: M.s, e: M.e, full: M.full, mockFile: q.file }, curBrain());
}
function mockView(M, i) {   // макет на весь экран: стрелки и щелчки листают, Esc или щелчок мимо закрывает, «Делать этот» = mockPick
  let el = $('mockbox'); if (!el) { el = document.createElement('div'); el.id = 'mockbox'; document.body.appendChild(el); }
  const n = M.items.length, show = () => { const x = M.items[i];
    el.innerHTML = `<div class="mb-in"><div class="mb-fr"><img src="${url(x.file)}" alt="">${x.ov ? `<img class="mb-ov" src="${x.ov}" alt="">` : ''}</div><div class="mb-bar">${n > 1 ? '<button class="ghost" data-mb="-1" aria-label="Предыдущий">‹</button>' : ''}<b>${n > 1 ? `${i + 1} из ${n}. ` : ''}${esc(x.cap)}</b>${n > 1 ? '<button class="ghost" data-mb="1" aria-label="Следующий">›</button>' : ''}${M.noPick ? '' : '<button class="mb-go" data-mb="go">Делать этот</button>'}<button class="ghost" data-mb="x" aria-label="Закрыть">✕</button></div></div>`; };
  const close = () => { el.hidden = true; removeEventListener('keydown', key, true); };
  const step = (d) => { i = (i + d + n) % n; show(); };
  const key = (e) => { if (!['Escape', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return; e.preventDefault(); e.stopPropagation();   // стрелки не двигают плейхед под окном
    if (e.key === 'Escape') close(); else if (e.key === 'Enter') { close(); if (!M.noPick) mockPick(M, i); } else step(e.key === 'ArrowLeft' ? -1 : 1); };
  el.onclick = (e) => { const b = e.target.closest('[data-mb]'); if (!b) { if (!e.target.closest('.mb-fr')) close(); return; }
    const a = b.dataset.mb; if (a === 'x') close(); else if (a === 'go') { close(); mockPick(M, i); } else step(+a); };
  show(); el.hidden = false; addEventListener('keydown', key, true);
}
// 12.12 его «если что-то предлагает, всегда дать варианты ответов… внедрить везде»: кнопки под ответом нейронки; щелчок = этот ответ (или своё действие go)
function choicesUI(m, list) {
  list = (list || []).map((c) => (typeof c === 'string' ? { t: c } : c)).filter((c) => c && c.t); if (!list.length) return;
  const old = m.querySelector('.choices'); if (old) old.remove();
  const box = document.createElement('div'); box.className = 'choices';
  list.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chc' + (i === 0 ? ' first' : ''); b.textContent = c.t;
    b.onclick = () => { if (aiBusy) return toast('Нейросеть ещё думает, подожди'); box.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.classList.add('on'); if (c.go) c.go(); else ask(c.t); };
    box.appendChild(b); });
  m.appendChild(box); $('chat').scrollTop = 1e9;
}
$('chat').addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) navigator.clipboard.writeText(b.dataset.copy); });
function sfxDraw() {   // звуки по своим дорожкам A3, A4… (09.12 его «нет строки для SFX» + перенос между дорожками)
  if (!P) return; if (sfxMax() !== ghostMax) return ghostTracks();   // звук ушёл ниже последней дорожки: дорожки строятся заново и зовут sfxDraw
  const X = (t) => t * pps, by = {};
  sfxItems().filter(([o]) => o.sfx && o.sfx.file).forEach(([o, t]) => { const s = SFXL.find((q) => q.file === o.sfx.file) || {}, t0 = t - (o.sfx.peak || 0), gi = (P.inserts || []).indexOf(o), fi = (P.sounds || []).indexOf(o), key = gi >= 0 ? 'g' + gi : fi >= 0 ? 'f' + fi : 'c' + P.pieces.indexOf(o);
    (by[sfxTr(o)] = by[sfxTr(o)] || []).push(`<div class="sfxit r-${esc(o.sfx.role || '')}${fi >= 0 ? ' free' : ''}${sfxSel.has(key) ? ' sel' : ''}" data-o="${key}" data-t="${t}" style="left:${X(Math.max(0, t0))}px;width:${Math.max(16, X(Math.min(+o.sfx.len || s.dur || 0.6, total() - Math.max(0, t0))))}px" title="${esc(o.sfx.name || '')}: ${fi >= 0 ? 'тяни по времени и на другую дорожку, Delete убирает' : 'тяни вверх-вниз на другую дорожку'}">${esc(SFX_ROLE[o.sfx.role] || o.sfx.name || '')}</div>`); });
  tl.querySelectorAll('.tk[data-lane]').forEach((el) => { el.innerHTML = (by[+el.dataset.lane] || []).join(''); });
}
const laneAtY = (y) => { const L = [...tl.querySelectorAll('.tk[data-lane]')], top = L[0].getBoundingClientRect().top; if (y < top) return 2;   // 2 = выше звуков (музыка, голос)
  for (const el of L) { const r = el.getBoundingClientRect(); if (y <= r.bottom) return +el.dataset.lane; } return +L[L.length - 1].dataset.lane + 1; };   // ниже последней = новая дорожка
// 09.12 его «взять, выделить звуки… через Shift… и перенести вниз или вверх»: щелчок = выбрать звук и открыть то, на чём он стоит; Shift/Ctrl+щелчок, рамка
// или щелчок по названию A3 добавляют в выбор; тянешь = все выбранные уходят вверх-вниз вместе. По времени звук стоит на своей графике или куске, поэтому тянется
// только по вертикали (как Shift при перетаскивании в Premiere). Выше A3 не поднимается: голос выше музыки, музыка выше звуков
tl.addEventListener('pointerdown', (e) => { const it = e.target.closest('.sfxit'); if (!it || !P || e.button !== 0) return; e.stopPropagation(); e.preventDefault();
  const key = it.dataset.o, t = +it.dataset.t, add = e.shiftKey || e.ctrlKey || e.metaKey;
  if (add) { if (sfxSel.has(key)) sfxSel.delete(key); else sfxSel.add(key); } else if (!sfxSel.has(key)) sfxSel = new Set([key]);
  sfxDraw(); if (!sfxSel.has(key)) return;
  const objs = [...sfxSel].map(sfxOwner).filter((o) => o && o.sfx), L0 = objs.map(sfxTr), la = sfxTr(sfxOwner(key)), base = snapshot(); let moved = false, warned = false;
  const rect = tl.getBoundingClientRect(), tAt = (ev) => Math.max(0, (ev.clientX - rect.left) / pps);   // 12.12: своя, как у клипов; без неё бралась tAt(L, x) из index.html и звук по времени не ехал
  const T0 = tAt(e), FT = objs.map((o) => ((P.sounds || []).includes(o) ? o.t : null));   // свободные звуки едут и по времени
  const altDup = () => {   // 12.12 его «Alt и перетягиваю, прошлый остаётся, новый встаёт, где отпущу»: на месте остаётся копия; звук куска или графики тянется копией-свободным звуком
    const evT = new Map(sfxItems().map(([o, t]) => [o, t])); P.sounds = P.sounds || [];
    objs.forEach((o, j) => { const c = { t: FT[j] != null ? o.t : evT.get(o), sfx: { ...o.sfx, auto: false } }; P.sounds.push(c); if (FT[j] == null) { objs[j] = c; FT[j] = c.t; } });
    sfxSel = new Set(objs.map((o) => { const fi = P.sounds.indexOf(o); return fi >= 0 ? 'f' + fi : [...sfxSel].find((k) => sfxOwner(k) === o); })); toast(objs.length > 1 ? `Копии (${objs.length})` : 'Копия'); };
  const mv = (ev) => { const L = laneAtY(ev.clientY), dt = FT.some((v) => v != null) ? snapT(tAt(ev)) - snapT(T0) : 0;
    if (L < 3 && !warned && Math.min(...L0) === 3) { warned = true; toast('Звуки всегда ниже музыки: выше A3 не поднять'); }
    const d = Math.max(3 - Math.min(...L0), Math.min(15 - Math.max(...L0), Math.max(3, L) - la));
    if (!moved && !d && Math.abs(dt) * pps <= 2) return; if (!moved) { moved = true; halt(); hist.push(base); if (hist.length > 200) hist.shift(); fut = []; if (e.altKey || ev.altKey) altDup(); }
    objs.forEach((o, j) => { if (L0[j] + d > 3) o.sfx.tr = L0[j] + d; else delete o.sfx.tr; if (FT[j] != null) o.t = +Math.max(o.sfx.peak || 0, Math.min(total(), FT[j] + dt)).toFixed(3); }); sfxDraw(); applyOuts(); };
  try { tl.setPointerCapture(e.pointerId); } catch (_) {} tl.addEventListener('pointermove', mv);
  tl.addEventListener('pointerup', () => { tl.removeEventListener('pointermove', mv);
    if (moved) { draw(); autosave(); const lo = tl.querySelector(`.sfxit[data-o="${key}"]`); if (lo) lo.scrollIntoView({ block: 'nearest' }); const ls = [...new Set(objs.map(sfxTr))].sort((a, b) => a - b).map((x) => 'A' + x).join(', '); toast(objs.length > 1 ? `Звуки (${objs.length}) на ${ls}` : 'Звук на ' + ls); return; }
    if (moved) autosave();
    if (add) return; halt(); seek(t); const o = sfxOwner(key), gi = (P.inserts || []).indexOf(o), ci = P.pieces.indexOf(o), fi = (P.sounds || []).indexOf(o);
    if (fi >= 0) select('snd', fi); else if (gi >= 0) select('ins', gi); else if (ci >= 0) select('clip', ci); draw(); prop(); }, { once: true });   // 12.12 его «нажал на SFX, должна вылезти громкость»: свободный звук открывает свои свойства
}, true);
// 09.12 его просьба: нажал на персонажа в чате, он оживает: Claude подпрыгивает и топает, Codex дёргается по-роботски, Antigravity крутится
$('chat').addEventListener('click', (e) => { const m = e.target.closest('.masc'); if (!m) return; const k = (/m-(claude|codex|agy)/.exec(m.className) || [])[1] || 'claude';
  m.classList.remove('mjump', 'mrobot', 'mspin'); void m.offsetWidth; m.classList.add(k === 'agy' ? 'mspin' : k === 'codex' ? 'mrobot' : 'mjump'); });
// 09.12 новая графика Remotion по просьбе (main.js 'rgfx-make'): Claude пишет компонент, ворота кадрами, взгляд рядом с референсом, потом на таймлайн
let rgWait = null, rgN = 0;   // 12.12: до трёх график сразу, у каждой своя строка хода (жетон)
window.api.onRgStage((d) => { const m = d && d.tok && document.querySelector(`#chat [data-rgtok="${d.tok}"] .think`); if (m) m.textContent = d.text; });
async function rgMake(o, k) {
  const w0 = P && P.work; if (!w0) return;
  await refsLoad(); let refs = (REFS.list || []).map((r) => r.sheet || (r.kind === 'image' ? r.file : null)).filter(Boolean).slice(-3);
  if (o.mockFile) { refs = [o.mockFile, ...refs].slice(0, 3); o = { ...o, brief: `Первая картинка = макет, который человек выбрал: кадр ролика, поверх него эскизом нарисовано новое. Всё, что было в кадре ролика (значок, надписи, фон), в ролике УЖЕ есть и останется под графикой: НЕ рисуй это заново, иначе задвоится. Нарисуй только новое из эскиза, на тех же местах и того же размера, чисто и живо, с движением. Эскиз задаёт раскладку. Материал, вид и движение возьми из задания и выбранного стиля. ${o.brief}` }; }
  // чат не блокируется: графика рисуется в фоне, статус своей строкой со своей кнопкой «Стоп»
  const tok = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), wt = say('ai', '', `${mascot(k)}<span class="think">пишет графику${o.label ? ' · ' + esc(o.label) : ''}</span><button class="ghost rgstop">Стоп</button>`); wt.classList.add('wait'); wt.dataset.rgtok = tok; rgN++; rgWait = wt;
  wt.querySelector('.rgstop').onclick = (e) => { e.target.disabled = true; window.api.rgfxStop(); };
  let r; try { r = await window.api.rgfxMake(w0, String(o.brief), P.fmt, refs, +o.e - +o.s, !!o.full, !!P.nosrc, o.look || P.look || '', tok); } catch (e) { r = { error: 'Графика не нарисовалась', code: String(e.message || e) }; } finally { wt.remove(); rgN--; if (!rgN) rgWait = null; }   // 12.12 стиль проекта (look): «Как промо Takt» рисуется своим набором
  if (!P || P.work !== w0) return r;
  if (r.error) { say('ai', r.error, r.code ? `<div class="done"><button data-copy="${esc(r.code)}">Скопировать код ошибки</button></div>` : ''); return r; }
  await rmetaLoad(); rgReset();
  const before = snapshot();
  if (o.swap) P.inserts = (P.inserts || []).filter((q) => !(q && q.kind === 'gfx' && Math.min(q.e, +o.e) - Math.max(q.s, +o.s) > 0.5 * Math.min(q.e - q.s, +o.e - +o.s)));   // 26.12 сцена раскадровки встаёт вместо прежней графики, а не поверх неё
  const n = applyOps([{ op: 'rgfx', comp: r.comp, s: +o.s, e: +o.e, full: !!o.full }]);
  if (n) { hist.push(before); fut = []; clearSel(); gfxKey = ''; sfxAuto(); seek(+o.s); draw(); prop(); }
  chatLog.push({ who: 'ai', text: `Нарисовал новую графику «${r.name}» (${r.comp})` });
  const m = say('ai', '', fmtReply(`Новая графика «${r.name}» готова\n• стоит на ${fmt(+o.s)}–${fmt(+o.e)}, поля в панели справа${r.notes ? (r.visualChecked === false ? '\n• ' : '\n• замечания: ') + String(r.notes).replace(/\s+/g, ' ').slice(0, 220) : ''}`) + (n ? `<div class="done">Правок: ${n}<button data-undo="1">Отменить</button></div>` : ''));
  m.insertAdjacentHTML('afterbegin', who(k)); $('chat').scrollTop = 1e9;
  if (n) m.querySelector('[data-undo]').onclick = (e) => { const i = hist.lastIndexOf(before); if (i < 0) return; fut.push(snapshot()); restore(before); hist.length = i; tools(); e.target.parentNode.textContent = 'Отменено'; };
  return r;   // 12.12: очередь раскадровки смотрит, нарисовано или остановили
}
// ---------- 12.12 раскадровка графики (его «кнопка начать с раскадровки… окно, как у нас в артефактах… написать либо продиктовать, что поменять… утвердил, и ты делал графику по раскадровке»)
// SB = { work, gm, look, wish, scenes: [{s, e, quote, do, brief, full, svg, frame, ft, ch}], reply, choices, approved }; хранится в .takt/raskadrovka.json (main.js sb-save)
// Карточка = кадр ролика (снимок экрана без графики) + эскиз SVG поверх через <img>: правка эскиза меняет карточку сразу, без нового снимка
let SB = null, sbBusy = false;
// черновой эскиз сразу, без нейронки: плашка в цветах стиля с «что происходит»; настоящий эскиз приходит следом и встаёт на его место
function sbDraft(x) {
  const wide = P && P.fmt === '16:9', W = wide ? 1920 : 1080, H = wide ? 1080 : 1920, look = SB && SB.look;
  const pal = look === 'blog' ? { bg: '#141416', ink: '#ffffff', acc: '#ff2a2a' } : look === 'paper' ? { bg: '#f2eee6', ink: '#17171a', acc: '#e2312f' } : { bg: '#222226', ink: '#f2f2f4', acc: '#ff542e' };
  const words = String(x.do || x.quote || '').toUpperCase().split(/\s+/).filter(Boolean), lines = []; let ln = '';
  for (const wd of words) { if ((ln + ' ' + wd).trim().length > (x.full ? 14 : 20) && ln) { lines.push(ln); ln = wd; } else ln = (ln + ' ' + wd).trim(); } if (ln) lines.push(ln);
  const L = lines.slice(0, 5), fs = x.full ? 92 : 64, lh = fs * 1.2, e = (s) => s.replace(/[<&>]/g, (m) => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' })[m]);
  if (x.full) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${look === 'paper' ? '#2a2622' : '#18181b'}"/><rect x="${W * 0.12}" y="${H / 2 - lh * L.length / 2 - 60}" width="${W * 0.76}" height="${lh * L.length + 120}" rx="34" fill="${pal.bg}"/>${L.map((t, i) => `<text x="${W / 2}" y="${H / 2 - lh * L.length / 2 + lh * (i + 0.8)}" text-anchor="middle" font-family="Segoe UI, Arial" font-weight="800" font-size="${fs}" fill="${pal.ink}">${e(t)}</text>`).join('')}</svg>`;
  const y0 = H * (wide ? 0.68 : 0.64), bw = W * (wide ? 0.5 : 0.8), bx = (W - bw) / 2, bh = lh * L.length + 70;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect x="${bx}" y="${y0}" width="${bw}" height="${bh}" rx="30" fill="${pal.bg}"/><rect x="${bx + 40}" y="${y0 + bh - 26}" width="${bw * 0.25}" height="8" rx="4" fill="${pal.acc}"/>${L.map((t, i) => `<text x="${W / 2}" y="${y0 + 35 + lh * (i + 0.8)}" text-anchor="middle" font-family="Segoe UI, Arial" font-weight="800" font-size="${fs}" fill="${pal.ink}">${e(t)}</text>`).join('')}</svg>`;
}
const sbT = (x) => +Math.min(x.e - 0.05, x.s + Math.min(1, (x.e - x.s) / 2)).toFixed(2);   // кадр под сценой: секунда от начала, но внутри сцены
const sbInfo = () => ({ gm: SB.gm, look: SB.look, wish: SB.wish, fmt: P.fmt });
const sbSave = () => { if (SB && P && SB.work === P.work) window.api.sbSave(P.work, { ...SB, work: undefined }); };
async function sbGet() { if (!P) return null; if (SB && SB.work === P.work) return SB; SB = null; try { const j = await window.api.sbLoad(P.work); if (j && Array.isArray(j.scenes) && j.scenes.length) SB = { ...j, work: P.work }; } catch (e) {} return SB; }
function sbClean(L) { const T = total(); return (L || []).map((x) => ({ ...x, s: Math.max(0, Math.min(T - 0.3, +x.s)), e: Math.min(T, +x.e) })).filter((x) => x.e - x.s >= 0.3).sort((a, b) => a.s - b.s); }
async function sbFrames(k) {   // чистые кадры ролика под сценами, только где кадра нет или сцена сдвинулась
  const need = SB.scenes.filter((x) => !x.frame || x.ft !== sbT(x)); if (!need.length) return;
  const f = await screenShots(need.map((x) => ({ t: sbT(x), svg: '' })), 'кладёт сцены на кадры ролика', k);
  need.forEach((x, i) => { if (f[i]) { x.frame = f[i]; x.ft = sbT(x); } });
}
async function sbMake(o = {}) {   // новая раскадровка: o = { gm, look, wish }
  if (!P) return; if (aiBusy || sbBusy) return toast('Нейросеть ещё думает, подожди');
  const k = curBrain(), w0 = P.work; SB = { work: w0, gm: o.gm === 'full' ? 'full' : 'some', look: o.look || 'own', wish: String(o.wish || ''), scenes: [], approved: false };
  sbBusy = true; busy(true); const w = say('ai', '', `${mascot(k)}<span class="think">пишет раскадровку</span>`); w.classList.add('wait');
  let r; try { r = await window.api.sb('', context(), k, [], sbInfo()); } catch (e) { r = { error: 'Нейросеть не ответила. Попробуй ещё раз', code: String(e.message || e) }; } finally { w.remove(); busy(false); sbBusy = false; }
  if (!P || P.work !== w0) return;
  if (r.error) return say('ai', r.error, r.code ? `<div class="done"><button data-copy="${esc(r.code)}">Скопировать код ошибки</button></div>` : '');
  SB.scenes = sbClean(r.scenes.map((x) => ({ ...x, i: undefined, ch: false }))); SB.reply = r.reply; SB.choices = r.choices;
  if (!SB.scenes.length) return say('ai', 'Раскадровка не получилась. Попроси ещё раз');
  await sbFrames(k); sbSave();   // эскизы ниже, в sbSketch: окно открывается сразу со сценами
  chatLog.push({ who: 'ai', text: `[Сделал раскадровку графики: ${SB.scenes.length} сцен, ${SB.scenes.map((x, i) => `${i + 1} ${fmt(x.s)} «${x.do}»`).join('; ')}. Окно раскадровки открыто, человек правит её там]` });
  sbNote(k); sbOpen(); await sbSketch(k);
}
// эскизы: только сценам без svg; пачки по 4, три пачки сразу; первые готовые эскизы идут образцом вида следующим пачкам
const svgValid = (s) => { try { return !new DOMParser().parseFromString(String(s), 'image/svg+xml').querySelector('parsererror'); } catch (e) { return false; } };   // битый XML = битая картинка в карточке
async function sbSketch(k) {
  if (!SB || !P) return; const w0 = P.work, need = SB.scenes.filter((x) => !x.svg); if (!need.length) return;
  sbBusy = true; let got = 0; const say = () => { if (!sbBox().hidden) { sbDraw(); $('sb-say').innerHTML = `<span class="think">рисует эскизы ${got} из ${need.length}</span>`; } }; say();
  const packs = [], splitPacks = (scenes) => {
    const grouped = new Map();
    for (const x of scenes) { const key = x.visual || ''; if (!grouped.has(key)) grouped.set(key,[]); grouped.get(key).push(x); }
    return [...grouped.values()].flatMap(L => Array.from({length:Math.ceil(L.length/3)},(_,i)=>L.slice(i*3,i*3+3)));
  };
  packs.push(...splitPacks(need));
  const run = async (pack) => {
    const done = SB.scenes.filter((x) => x.svg && x.visual === pack[0].visual).slice(0, 2).map((x) => x.svg.slice(0, 3000));
    let r; try { r = await window.api.sbSvg(context(), k, pack.map((x) => ({ ...x, i: SB.scenes.indexOf(x) + 1 })), { ...sbInfo(), visual:pack[0].visual }, done); } catch (e) { r = { error: String(e.message || e) }; }
    if (!SB || !P || P.work !== w0) return;
    (r.svgs || []).forEach((q) => { const x = SB.scenes[q.i - 1]; if (x && pack.includes(x) && svgValid(q.svg)) { x.svg = q.svg; got++; } }); say();
  };
  try { for (let i = 0; i < packs.length; i += 6) await Promise.all(packs.slice(i, i + 6).map(run));
    const again = need.filter((x) => !x.svg); if (again.length && SB && P && P.work === w0) await Promise.all(splitPacks(again).map(run));   // битые и пропавшие эскизы: ещё одна попытка
  } finally { sbBusy = false; }
  if (!SB || !P || P.work !== w0) return;
  const miss = need.filter((x) => !x.svg).length; sbSave(); if (!sbBox().hidden) sbDraw();
  if (miss) SB.reply = `Эскизы готовы, кроме ${miss}: эти сцены нарисуются по описанию`;
  if (!sbBox().hidden) sbDraw();
}
function sbNote(k) {   // строка в чате: раскадровка есть, открыть её снова
  const m = say('ai', '', fmtReply(`Раскадровка: ${SB.scenes.length} ${SB.scenes.length < 5 ? 'сцены' : 'сцен'}\nПоправь словами или голосом и утверди`) + '<div class="done"><button data-sbopen="1">Открыть раскадровку</button></div>');
  m.insertAdjacentHTML('afterbegin', who(k)); m.querySelector('[data-sbopen]').onclick = async () => { if (await sbGet()) sbOpen(); else toast('Раскадровки в этом проекте нет'); }; $('chat').scrollTop = 1e9;
}
function sbBox() {
  let el = $('sbbox'); if (el) return el;
  document.body.insertAdjacentHTML('beforeend', `<div id="sbbox" hidden><div class="sb-in" role="dialog" aria-label="Раскадровка">
    <div class="sb-top"><b>Раскадровка</b><span class="sb-meta" id="sb-meta"></span><button class="link" id="sb-x">Свернуть</button></div>
    <div class="sb-grid" id="sb-grid"></div>
    <div class="sb-say" id="sb-say"></div><div class="choices sb-chips" id="sb-chips"></div>
    <div class="sb-bar"><div class="rs-ask"><textarea id="sb-t" rows="1" placeholder="Что поменять? Например: «во второй цифру крупнее». Можно голосом"></textarea><button type="button" class="rs-ib" id="sb-mic" title="Наговорить голосом (Dictator)"></button><button type="button" class="rs-ib" id="sb-send" title="Отправить"></button></div><button class="pick" id="sb-ok">Утвердить и делать графику</button></div>
  </div></div>`);
  el = $('sbbox'); $('sb-mic').innerHTML = $('askmic').innerHTML; $('sb-send').innerHTML = I.send;
  el.addEventListener('click', (e) => {
    if (e.target.id === 'sb-x' || e.target === el) return sbClose();
    const c = e.target.closest('[data-sbi]'); if (c) { const L = SB.scenes; return mockView({ noPick: true, items: L.map((x, i) => ({ file: x.frame, ov: x.svg ? svgUrl(x.svg) : '', cap: `${fmt(x.s)}–${fmt(x.e)} · ${x.do}` })) }, +c.dataset.sbi); }
    if (e.target.closest('#sb-mic')) return mic($('sb-t'), $('sb-mic'));
    if (e.target.closest('#sb-send')) return sbEdit($('sb-t').value);
    if (e.target.closest('#sb-ok')) return sbApprove();
  });
  $('sb-t').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sbEdit($('sb-t').value); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden && (!$('mockbox') || $('mockbox').hidden)) sbClose(); });
  return el;
}
function sbClose() { if (micOn && dict && dict.ta === $('sb-t')) micStop(); sbBox().hidden = true; }
function sbOpen() { if (!SB || !P) return; sbBox().hidden = false; sbDraw(); $('sb-t').focus(); }
function sbDraw() {
  const L = SB.scenes, wide = P.fmt === '16:9', n = L.length;
  $('sb-meta').textContent = `${n} ${n < 5 ? 'сцены' : 'сцен'} · ${fmt(total())} · ${SB.gm === 'full' ? 'по всему ролику' : 'на главных мыслях'}${SB.approved ? ' · утверждена' : ''}`;
  $('sb-grid').className = 'sb-grid' + (wide ? ' w' : '');
  $('sb-grid').innerHTML = L.map((x, i) => `<button class="sbc${x.ch ? ' ch' : ''}" data-sbi="${i}" title="Посмотреть крупно"><span class="fr">${x.frame ? `<img src="${url(x.frame)}" alt="">` : ''}${x.svg ? `<img class="ov" src="${svgUrl(x.svg)}" alt="" onerror="this.remove()">` : `<img class="ov draft" src="${svgUrl(sbDraft(x))}" alt="">${sbBusy ? '<span class="drw">рисую эскиз</span>' : ''}`}<span class="n">${i + 1}</span>${x.ch ? '<span class="bd">Поправил</span>' : ''}${x.full ? '<span class="fl">на весь кадр</span>' : ''}${x.done ? '<span class="dn">✓ на таймлайне</span>' : ''}</span>
    <span class="tx"><small>${fmt(x.s)}–${fmt(x.e)}</small>${x.quote ? `<q>${esc(x.quote)}</q>` : ''}<em>${esc(x.do)}</em></span></button>`).join('');
  $('sb-say').textContent = SB.reply || '';
  const ch = $('sb-chips'); ch.innerHTML = ''; (SB.choices || []).forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chc' + (i === 0 ? ' first' : ''); b.textContent = t;
    b.onclick = () => (/^(утвержд|утверди|всё ок|все ок|ок|good|норм|делай)/i.test(t) ? sbApprove() : sbEdit(t)); ch.appendChild(b); });
  const nd = L.filter((x) => x.done).length; $('sb-ok').textContent = !nd ? 'Утвердить и делать графику' : nd < n ? `Дорисовать (${n - nd})` : 'Всё нарисовано';
  $('sb-ok').disabled = sbBusy || rgN > 0 || nd === n; $('sb-send').disabled = sbBusy;
}
async function sbEdit(text) {   // правка словами: нейронка возвращает только изменённые сцены
  text = String(text || '').trim(); if (micOn || dict) { await micFinish(); text = $('sb-t').value.trim(); }
  if (!text || !SB) return; if (sbBusy || aiBusy) return toast('Нейросеть ещё думает, подожди');
  const k = curBrain(), w0 = P.work; sbBusy = true; $('sb-t').value = ''; SB.choices = []; sbDraw(); $('sb-say').innerHTML = `<span class="sb-me">Ты: ${esc(text)}</span><span class="think">думает</span>`;
  let r; try { r = await window.api.sb(text, context(), k, SB.scenes, sbInfo()); } catch (e) { r = { error: 'Нейросеть не ответила. Попробуй ещё раз' }; } finally { sbBusy = false; }
  if (!P || P.work !== w0 || !SB) return;
  if (r.error) { SB.reply = r.error; SB.choices = []; return sbDraw(); }
  const L = SB.scenes.map((x) => ({ ...x, ch: false })), del = new Set(r.del.map((v) => v - 1));
  r.scenes.forEach((x) => { const c = { ...x, ch: true, done: false }; delete c.i; if (x.i && L[x.i - 1]) L[x.i - 1] = { ...L[x.i - 1], ...c }; else L.push(c); });
  SB.scenes = sbClean(L.filter((x, i) => !del.has(i))); SB.reply = r.reply; SB.choices = r.choices; SB.approved = false;
  chatLog.push({ who: 'me', text: `[Правка раскадровки] ${text}` }); chatLog.push({ who: 'ai', text: `[Раскадровка] ${r.reply}` });
  await sbFrames(k); sbSave(); sbOpen(); await sbSketch(k);
}
async function sbApprove() {   // утвердил: эскизы на кадрах = референсы, сцены рисуются по очереди, каждая сразу на таймлайн
  if (!SB || !P) return; if (rgN || sbBusy) return toast('Уже рисую графику, подожди');
  const k = curBrain(), w0 = P.work, L = SB.scenes.filter((x) => !x.done); if (!L.length) return toast('Все сцены уже нарисованы');   // уже нарисованные не рисуются второй раз
  SB.approved = true; SB.reply = 'Утверждена, рисую графику по сценам'; SB.choices = []; sbSave(); sbClose();
  say('me', 'Утверждаю раскадровку'); chatLog.push({ who: 'me', text: 'Утверждаю раскадровку' });
  const mocks = await screenShots(L.map((x) => ({ t: sbT(x), svg: x.svg })), 'готовит сцены', k);
  const q = say('ai', '', `${who(k)}<b class="rh">Графика по раскадровке</b><br><span class="sbq">0 из ${L.length}</span>`); let ok = 0, bad = 0;
  let next = 0, stopped = false;   // 12.12 три сцены рисуются сразу: каждый работник берёт следующую по порядку
  const upd = () => { q.querySelector('.sbq').textContent = `рисую по 3 сразу, готово ${ok} из ${L.length} · каждая 2–3 мин`; }; upd();
  const worker = async () => { while (!stopped && next < L.length) { const i = next++, x = L[i]; if (!P || P.work !== w0) return;
    const r = await rgMake({ brief: `${String(SB.wish || "").slice(0,450)}\nСцена ${i + 1} из ${L.length} утверждённой раскадровки (вид у всех сцен единый). ${x.brief || x.do}`, s: x.s, e: x.e, full: x.full, swap: true, look: x.visual ? "scene:"+x.visual : SB.look, mockFile: mocks[i] || x.frame, label: `сцена ${i + 1}` }, k);
    if (r && r.stopped) { stopped = true; return; } if (r && r.comp) { ok++; x.done = true; sbSave(); } else bad++; upd(); } };
  await Promise.all([worker(), worker(), worker()]);
  if (!P || P.work !== w0) return;
  if (stopped) { q.querySelector('.sbq').textContent = `остановлено: готово ${ok} из ${L.length}`; SB.reply = `Остановил: готово ${ok} из ${L.length}. «Дорисовать» продолжит с места`; sbSave(); return; }
  q.querySelector('.sbq').textContent = `готово ${ok} из ${L.length}${bad ? `, не вышло ${bad}: попроси в чате ещё раз` : ''}`;
  SB.reply = bad ? `Нарисовано ${ok} из ${L.length}, не вышло ${bad}: «Дорисовать» попробует ещё раз` : `Вся графика нарисована: ${ok} из ${L.length}`; sbSave();
  chatLog.push({ who: 'ai', text: `[Нарисовал графику по раскадровке: ${ok} из ${L.length}]` });
}
// Пустой проект: просьба в чат → нейросеть смотрит материалы проекта (main.js 'plan'), говорит, что сделает, и запускает монтаж выбранного видео
async function planAsk(text, shown) {
  const k = curBrain(); aiStopped = false; busy(true); $('askt').value = ''; fitAsk(); bmenu(false); $('chips').hidden = true;
  if (!shown) say('me', text); const w = say('ai', '', `${mascot(k)}<span class="think">смотрит проект</span>`); w.classList.add('wait');
  let r; try { r = await window.api.plan(text, EP.work, window.STYLES.map((x) => `${x.id} = ${x.hint}${x.id === defStyle() ? ' (по умолчанию)' : ''}`).join('; '), k); } catch (e) { r = { error: 'Нейросеть не ответила. Попробуй ещё раз', code: String(e.message || e) }; } finally { w.remove(); busy(false); }
  if (aiStopped) return say('ai', 'Остановлено');
  if (r.error) return say('ai', r.error, r.code ? `<div class="done"><button data-copy="${esc(r.code)}">Скопировать код ошибки</button></div>` : '');
  // 09.12 его «минимум текста, максимум информации»: ответ одной фразой, выбор нейросети строками, чего не умеем — тихой строкой
  const style = window.STYLES.some((x) => x.id === r.style) ? r.style : null, sn = style && window.STYLES.find((x) => x.id === style).hint;
  const facts = r.video ? `<dl class="facts"><dt>Видео</dt><dd>${esc(base(r.video))}</dd>${sn ? `<dt>Субтитры</dt><dd>${esc(sn)}</dd>` : ''}<dt>Музыка</dt><dd>${r.music === 'none' ? 'без музыки' : r.music ? esc(base(r.music).replace(/\.[^.]+$/, '')) : 'из Takt'}</dd></dl>` : '';
  const m = say('ai', r.reply, facts + (r.note ? `<p class="mnote">${esc(r.note)}</p>` : '')); m.insertAdjacentHTML('afterbegin', who(k)); $('chat').scrollTop = 1e9;
  if (!r.video) return;
  addVideo(r.video, { style, gstyle: r.gstyle, music: r.music || null, key: r.key ? { on: true, bg: r.bg || null } : null, ask: text });
}
// ---------- референсы в чате (main.js refAdd: скачать, разобрать, Claude смотрит кадры; разбор идёт нейросети словами) ----------
let REFS = { list: [], text: '' }, refQ = [], refWait = null;   // refQ: прикреплено к следующей просьбе
const workNow = () => (P || EP || {}).work;
async function refsLoad() { const w = workNow(); try { REFS = w ? await window.api.refs(w) : { list: [], text: '' }; } catch (e) { REFS = { list: [], text: '' }; } }
const refName = (x) => (x.url ? x.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 34) : x.data ? 'Скриншот' : base(x.file));
const refCards = (L) => `<div class="refs">${L.map((q) => `<span class="rcard">${q.thumb ? `<img src="${q.thumb}" alt="">` : I.vid}<em>${esc(q.name)}</em></span>`).join('')}</div>`;
function refBar() { const el = $('refbar'); if (!el) return; el.hidden = !refQ.length;
  el.innerHTML = refQ.map((q, i) => `<span class="rchip${q.err ? ' err' : ''}"><i>${q.thumb ? `<img src="${q.thumb}" alt="">` : I.vid}</i><span><b>${esc(q.name)}</b><small>${esc(q.err || q.state || 'референс · отправь с просьбой')}</small></span><button type="button" data-rq="${i}" title="Убрать">×</button></span>`).join(''); }
function refAttach(items) {
  for (const x of items) { const key = x.url || x.file || 'paste' + Date.now() + Math.random(); if (refQ.some((q) => q.key === key)) continue;
    refQ.push({ ...x, key, name: refName(x), thumb: x.data || (x.file && /\.(jpe?g|png|webp|bmp)$/i.test(x.file) ? url(x.file) : ''), state: '' }); }
  refBar(); $('askt').focus(); }
async function refsSend() {   // всё прикреплённое: скачать и разобрать по очереди
  const w = workNow(), styles = window.STYLES.map((x) => `${x.id} = ${x.hint}`).join('; '), got = [];
  for (const q of refQ) { q.state = 'разбираю'; q.err = ''; refBar();
    let r; try { r = q.data ? await window.api.refPaste(w, q.data, styles) : await window.api.refAdd(w, q.url || q.file, styles); } catch (e) { r = { error: 'Не получилось разобрать референс', code: String(e.message || e) }; }
    if (r.error) { refQ = refQ.filter((x) => x !== q); refBar(); return r; } if (r.warn) say('ai', r.warn); got.push(r.ref); }   // битый (ссылка без входа) не застревает в очереди
  refQ = []; refBar(); await refsLoad(); return { refs: got }; }
$('refbar').addEventListener('click', (e) => { const b = e.target.closest('[data-rq]'); if (!b || aiBusy) return; refQ.splice(+b.dataset.rq, 1); refBar(); });
$('askclip').onclick = async () => { if (!workNow()) return toast('Сначала создай проект: референс ляжет в него'); const L = await window.api.pickRef(); if (L.length) refAttach(L.map((f) => ({ file: f }))); };
window.api.onRefStage((d) => { if (d.work !== workNow()) return; const q = refQ.find((x) => x.key === d.key || x.file === d.key || x.url === d.key);
  if (q) { q.state = d.text; refBar(); } if (refWait) { const t = refWait.querySelector('.think'); if (t) t.textContent = d.text; } });
$('askt').addEventListener('paste', (e) => {   // скриншот или файл из буфера = референс; ссылка остаётся текстом и разбирается при отправке
  const it = [...(e.clipboardData.items || [])].find((x) => x.kind === 'file'); if (!it) return;
  const f = it.getAsFile(), p = f && window.api.pathOf(f); e.preventDefault();
  if (p) return refAttach([{ file: p }]);
  if (f && f.type.startsWith('image/')) { const rd = new FileReader(); rd.onload = () => refAttach([{ data: rd.result }]); rd.readAsDataURL(f); }
});
const fitAsk = () => { const t = $('askt'); t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; $('askf').classList.toggle('tall', t.scrollHeight > 40); };
$('askt').oninput = fitAsk;
$('askt').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask($('askt').value); } };
$('askf').onsubmit = (e) => { e.preventDefault(); if (aiBusy) { aiStopped = true; if (analyzing) window.api.cancel(); else window.api.aiStop(); return; } ask($('askt').value); };
const BLANK_CHIPS = ['Смонтируй динамично, как блог', 'Спокойно и лампово, тихая музыка', 'Только нарезка, без музыки', 'Что лежит в проекте?'];
function chipsSet(L) { $('chips').innerHTML = L.map((c) => `<button>${esc(c)}</button>`).join(''); $('chips').hidden = false; }
chipsSet(CHIPS);
$('chips').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('chips').scrollLeft += e.deltaY; } }, { passive: false });
$('chips').onclick = (e) => { const b = e.target.closest('button'); if (b) ask(b.textContent); };

// ---------- настройки: нейросеть, субтитры по умолчанию, внешний вид ----------
// 08.12 его слова: «приложение отдельное… вкладка настроек, где ты подключаешь свою нейронку, где ты выбираешь стиль, где ты выбираешь
// внешний вид… в наших цветах… плюс от себя добавь оттенки». Лист поверх окна из шапки (решили с Gemini: нужен и до открытия проекта).
// Темы: пять KE (KE Studio и KE Script), две свои (Бронза, Хвоя: предложила Gemini, тёмные под ночной монтаж). Ставит index.html до отрисовки.
const LOGO = { claude: 'logo-claude.webp', codex: 'logo-codex.webp', agy: 'logo-antigravity.svg' };   // настоящие знаки, как в KE Script
const THEMES = [['temnaya', 'Тёмная'], ['grafit', 'Графит'], ['sinyaya', 'Синяя'], ['svetlaya', 'Светлая'], ['rozovaya', 'Розовая'], ['bronza', 'Бронза'], ['hvoya', 'Хвоя'], ['svoya', 'Свой цвет']];
const svoya = () => { let j = {}; try { j = JSON.parse(ls('takt-svoya') || '{}'); } catch (_) {} return { c: /^#[0-9a-f]{6}$/i.test(j.c || '') ? j.c : '#6a7cff', a: +j.a || 0.16 }; };
const oboiRot = () => { const v = ls('takt-oboi-rot'); return v === null ? 10 : +v || 0; };   // 11.12 его: по умолчанию фон сменяется раз в 10 мин, «Нет» и «30» на выбор
const oboiK = () => { const k = ls('takt-oboi'); return k === null ? 'night' : k; };   // ещё не выбирал = «Ночное небо»; '' = выбрал «Без фона»
function oboi() { const k = oboiK(), f = ls('takt-oboi-img') || ''; window.OBOI.set(k === 'img' && !f ? '' : k, f ? url(f) : ''); window.OBOI.rotate(k === '' || k === 'img' ? 0 : oboiRot()); }   /* 21.12: «Без фона» и своя картинка сами на «Ночное небо» не меняются */
let BR = {};
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
const defStyle = () => (window.STYLES.some((x) => x.id === ls('odna-style')) ? ls('odna-style') : 'two');   // 09.12 его «2 веса… пусть это будет субтитры по умолчанию»
function curBrain() {   // выбранная; не стоит на этом компьютере: первая найденная
  const want = ls('odna-brain') || 'claude';
  return BR[want] && BR[want].ok ? want : Object.keys(BR).find((k) => BR[k].ok) || want;
}
function setTheme(t) {
  if (!THEMES.some(([k]) => k === t)) return;
  ls('odna-theme', t); const H = document.documentElement; H.dataset.theme = t; H.classList.toggle('lt', t === 'svetlaya' || t === 'rozovaya');
  if (t === 'svoya') { const s = svoya(); window.taktSvoya(s.c, s.a); } else window.taktSvoyaOff();
  if (P && !$('s-studio').hidden) draw();
}
function setBrain(k) { if (!BR[k] || !BR[k].ok) return; ls('odna-brain', k); brainUI(); toast('В чате теперь ' + BR[k].name); }
function brainUI() {   // значок у поля чата, меню у поля и строки в «Настройках»
  const k = curBrain(); window.api.brainNow(k); $('asklg').innerHTML = mascot(k, false);   // у поля и в меню выбора персонажи, в «Настройках» логотипы $('askbr').title = `Отвечает ${(BR[k] || {}).name || 'Claude'}. Нажми, чтобы выбрать другую нейросеть`;
  const row = (id, b, cls) => `<button type="button" class="${cls}" data-brain="${id}" aria-pressed="${id === k}"${b.ok ? '' : ' disabled'}>${cls === 'bm' ? mascot(id, false) : `<img src="${LOGO[id]}" alt="">`}<span><b>${esc(b.name)}</b><small>${b.ok ? esc(b.model) : 'Нет на этом компьютере: поставь и войди в аккаунт'}</small></span>${cls === 'br' ? '<i class="rad"></i>' : I.check}</button>`;
  $('bmenu').innerHTML = Object.entries(BR).map(([id, b]) => row(id, b, 'bm')).join('') + '<button type="button" class="bm more" data-set="1">Настройки нейросети</button>';
  if ($('set-brains')) $('set-brains').innerHTML = Object.entries(BR).map(([id, b]) => row(id, b, 'br')).join('');
  // 12.12 модель выбранной нейросети: «Лучшая» = из облака KE Studio, обновляется сама; руками = на свой риск
  const b = BR[k], ml = $('set-model'); if (!ml) return;
  ml.hidden = !(b && b.ok && b.list && b.list.length > 1); if (ml.hidden) return;
  const bn = (b.list.find((x) => x[0] === b.best) || [0, b.best])[1];
  ml.innerHTML = `<p class="m orl">Модель ${esc(b.name)}. «Лучшая» сама переходит на новую, когда та выходит</p><div class="seg mons">`
    + [['', 'Лучшая: ' + bn], ...b.list.filter((x) => x[0] !== b.best)].map(([id, n]) => `<button type="button" data-model="${esc(id)}" aria-pressed="${id === (b.pick || '')}">${esc(n)}</button>`).join('') + '</div>';
}
function bmenu(on) { $('bmenu').hidden = !on; $('askbr').setAttribute('aria-expanded', on); }
$('askbr').onclick = () => bmenu($('bmenu').hidden);
$('bmenu').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; bmenu(false); if (b.dataset.set) return openSheet(); setBrain(b.dataset.brain); };
addEventListener('pointerdown', (e) => { if (!$('bmenu').hidden && !e.target.closest('#bmenu, #askbr')) bmenu(false); });
$('export').insertAdjacentHTML('beforebegin', `<button class="setb" id="setb" title="Нейросеть, субтитры, внешний вид">${SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')}Настройки</button>`);
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="sheet" hidden><div class="sbox" role="dialog" aria-label="Настройки">
  <div class="shd"><b>Настройки</b><button class="link" id="sheet-x">Закрыть</button></div>
  <div class="scols"><div class="scol">
  <section><h3>Нейросеть</h3><p class="m">Делает в Takt всю работу: монтаж, чат, графику, разбор референсов</p><div class="brs" id="set-brains"></div><div id="set-model" hidden></div></section>
  <section><h3>Внешний вид</h3><p class="m">Цвет окон. «Свой цвет»: любой оттенок и плотность окон</p><div class="ths" id="set-themes"></div><div class="svoya" id="set-svoya"></div></section>
  <section><h3>Фон чата</h3><p class="m">Как обои в Телеграме. Живые едва двигаются, а пока нейросеть думает, оживают</p><div class="obpv" id="set-obpv"><canvas></canvas><div class="pvm me">Сделай музыку потише</div><div class="pvm ai">Готово: музыка −30 под речью, в паузах чуть громче</div></div><div class="obs" id="set-oboi"></div>
    <p class="m orl">Сменять фон сам, плавно</p><div class="seg mons" id="set-orot"><button data-orot="0">Нет</button><button data-orot="10">Раз в 10 мин</button><button data-orot="30">Раз в 30 мин</button></div></section>
  <section><h3>Вертикальное видео</h3><p class="m">Где стоит экран у роликов 9:16, как в Premiere</p><div class="seg mons" id="set-mon"><button data-mon="l">Слева</button><button data-mon="r">Справа</button></div></section></div>
  <section><h3>Субтитры</h3><p class="m">Для новых роликов</p><div class="styles s2" id="set-styles"></div></section></div>
  <section><h3>Чему Takt научился</h3><p class="m">Что ты менял после нейросети в роликах, которые экспортировал, и о чём просил. Нейросеть делает так сразу. Лишнее убери</p><div class="vk" id="set-vkus"></div></section>
  <section><h3>Горячие клавиши</h3><p class="m">Набор как в привычной программе. Любую клавишу можно поменять: нажми на неё и нажми новую (Esc = не менять)</p>
    <div class="seg kps" id="set-kp"></div><div class="kmap" id="set-keys"></div></section></div></div>`);
function sheetUI() {
  brainUI(); vkusUI(); const ds = defStyle(), th = ls('odna-theme') || 'temnaya';
  $('set-styles').innerHTML = window.STYLES.map((x) => `<button class="sty" data-id="${x.id}" aria-pressed="${x.id === ds}" title="${esc(x.hint)}" aria-label="${esc(x.hint)}"><div class="cap s-${x.id}">${capHTML({ t: 'Это мой самый первый ролик', acc: true, s: 0, e: 1 }, x, 0.45)}</div></button>`).join('');
  requestAnimationFrame(() => document.querySelectorAll('#set-styles .sty .cap').forEach(fitCap));
  $('set-orot').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.orot === String(oboiRot())));
  $('set-mon').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mon === (ls('takt-mon') === 'l' ? 'l' : 'r')));
  $('set-themes').innerHTML = THEMES.map(([k, t]) => `<button class="th th-${k}" data-theme-set="${k}" aria-pressed="${k === th}"><i${k === 'svoya' ? ` style="background:${svoya().c}"` : ''}></i>${t}</button>`).join('');
  const sv = svoya(); $('set-svoya').innerHTML = th === 'svoya' ? `<label class="rowi"><span>Цвет окон</span><input type="color" id="sv-c" value="${sv.c}"></label>
    <div class="rowi"><span>Плотность окон</span><input type="range" id="sv-a" min="6" max="32" value="${Math.round(sv.a * 100)}"></div>` : '';
  if ($('sv-c')) { const put = () => { const j = { c: $('sv-c').value, a: +$('sv-a').value / 100 }; ls('takt-svoya', JSON.stringify(j)); window.taktSvoya(j.c, j.a); const i = document.querySelector('.th-svoya i'); if (i) i.style.background = j.c; };
    $('sv-c').oninput = put; $('sv-a').oninput = put; }
  const ob = oboiK(); let th0 = '';   // значки живых фонов = кадр самой сцены (oboi.js thumb)
  $('set-oboi').innerHTML = window.OBOI.KINDS.map(([k, n]) => `<button class="ob-k ob-${k || 'none'}" data-oboi="${k}" aria-pressed="${k === ob}"><i${(th0 = window.OBOI.thumb(k)) ? ` style="background:center/cover no-repeat url(${th0}),var(--field)"` : ''}></i>${n}</button>`).join('');
  // 09.12 его «предпоказ темы»: живой показ над плитками, по наведению та, на которую навёл, иначе выбранная
  const pvc = document.querySelector('#set-obpv canvas'), pimg = ls('takt-oboi-img') ? url(ls('takt-oboi-img')) : '', pv = (k) => window.OBOI.preview(pvc, k, pimg);
  pv(ob); $('set-oboi').onmouseover = $('set-oboi').onfocusin = (e) => { const b = e.target.closest('[data-oboi]'); if (b) pv(b.dataset.oboi); }; $('set-oboi').onmouseleave = () => pv(oboiK());
  $('set-kp').innerHTML = Object.entries(PRESETS).map(([k, [n, h]]) => `<button data-kp="${k}" title="${esc(h)}" aria-pressed="${KM.preset === k}">${esc(n)}</button>`).join('') + (PRESETS[KM.preset] || localStorage.getItem('takt-keys-own') ? `<button data-kp="own" aria-pressed="${!PRESETS[KM.preset]}">Свои</button>` : '');
  $('set-keys').innerHTML = ACT.map(([g, r]) => `<div class="kg"><h4>${g}</h4>${r.map(([id, n]) => `<div class="kr"><span>${esc(n)}</span><button class="kb${kcap === id ? ' cap' : ''}" data-kid="${id}">${kcap === id ? 'Нажми клавишу…' : esc((KM.map[id] || []).map(keyName).join(', ') || 'нет')}</button></div>`).join('')}</div>`).join('');
}
let kcap = '';   // действие, которому сейчас ждём новую клавишу
addEventListener('keydown', (e) => {   // ловим раньше всех: новая клавиша не должна сработать как команда
  if (!kcap) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
  if (e.key !== 'Escape') {
    const c = combo(e), was = actOf(c), map = { ...KM.map };
    if (was && was !== kcap) map[was] = map[was].filter((x) => x !== c);   // одна клавиша = одно действие
    map[kcap] = [c]; KM = { preset: 'own', map }; saveKM();
    toast(`${ACTS[kcap].n}: ${keyName(c)}` + (was && was !== kcap ? ` (у «${ACTS[was].n}» клавиша снята)` : ''));
  }
  kcap = ''; sheetUI();
}, true);
async function vkusUI(a) { a = a || await window.api.vkus(); const el = $('set-vkus'); if (!el) return;
  el.innerHTML = a.length ? [...a.entries()].reverse().map(([i, e]) => `<div class="vkp"><b>${esc(e.name)}</b><small>${new Date(e.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</small>${e.lessons.map((l, j) => `<p><span>${esc(l)}</span><button class="mdx" data-vk="${i}" data-vj="${j}" title="Забыть">×</button></p>`).join('')}</div>`).join('') + '<button class="link" data-vk="all">Забыть всё</button>'
    : '<p class="m vk0">Пока пусто. Поправь ролик после нейросети и экспортируй: Takt запомнит, что ты поменял</p>'; }
$('sheet') && $('sheet').addEventListener('click', async (e) => { const b = e.target.closest('[data-vk]'); if (!b) return; e.stopPropagation(); vkusUI(await window.api.vkusDel(b.dataset.vk === 'all' ? 'all' : +b.dataset.vk, b.dataset.vj == null ? null : +b.dataset.vj)); }, true);
async function openSheet() { BR = await window.api.brains(); sheetUI(); $('sheet').hidden = false; }
const closeSheet = () => { $('sheet').hidden = true; kcap = ''; };
$('setb').onclick = openSheet;
$('sheet').onclick = (e) => {
  if (e.target === $('sheet') || e.target.id === 'sheet-x') return closeSheet();
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.brain) { setBrain(b.dataset.brain); sheetUI(); }
  else if (b.dataset.model !== undefined) { const k = curBrain(); window.api.modelSet(k, b.dataset.model).then(async () => { BR = await window.api.brains(); sheetUI(); toast(`${BR[k].name}: ${BR[k].model}`); }); }
  else if (b.dataset.themeSet) { setTheme(b.dataset.themeSet); sheetUI(); }
  else if (b.dataset.oboi !== undefined) { const k = b.dataset.oboi;
    if (k === 'img') { window.api.pickOboi().then((f) => { if (!f) return; ls('takt-oboi-img', f); ls('takt-oboi', 'img'); oboi(); sheetUI(); }); return; }
    ls('takt-oboi', k); oboi(); sheetUI(); }
  else if (b.dataset.orot) { ls('takt-oboi-rot', b.dataset.orot); oboi(); sheetUI(); }
  else if (b.dataset.mon) { ls('takt-mon', b.dataset.mon); sheetUI(); if (P) layoutFor(P.fmt); toast(b.dataset.mon === 'l' ? 'Вертикальный экран слева' : 'Вертикальный экран справа'); }
  else if (b.classList.contains('sty')) { ls('odna-style', b.dataset.id); sheetUI(); toast('Эти субтитры будут в новых роликах'); }
  else if (b.dataset.kp === 'own') { let m = null; try { m = JSON.parse(localStorage.getItem('takt-keys-own')); } catch (_) {} if (m && !PRESETS[KM.preset]) return; if (m) { KM = { preset: 'own', map: m }; saveKM(); kcap = ''; sheetUI(); toast('Клавиши: свои'); } }   /* 21.12: свои клавиши помнятся, вернуть кнопкой «Свои» */
  else if (b.dataset.kp && PRESETS[b.dataset.kp]) { if (!PRESETS[KM.preset]) try { localStorage.setItem('takt-keys-own', JSON.stringify(KM.map)); } catch (_) {} KM = { preset: b.dataset.kp, map: PRESETS[b.dataset.kp][2] }; saveKM(); kcap = ''; sheetUI(); toast('Клавиши: ' + PRESETS[b.dataset.kp][0]); }
  else if (b.dataset.kid) { kcap = kcap === b.dataset.kid ? '' : b.dataset.kid; sheetUI(); }
};
addEventListener('keydown', (e) => { if (!$('sheet').hidden && e.key === 'Escape') closeSheet(); });
// 09.12 его «как в Premiere: клавиша под Esc разворачивает панель на всё окно»: панель под мышкой (таймлайн, проект, чат, просмотр), ещё раз = назад
let mxEl = null, mxHover = null;
addEventListener('pointermove', (e) => { mxHover = e.target; }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.code !== 'Backquote' || e.ctrlKey || e.altKey || e.metaKey || $('s-studio').hidden) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable) return;
  e.preventDefault();
  const off = () => { if (mxEl) mxEl.classList.remove('maxed'); document.body.classList.remove('mx-tl'); mxEl = null; };
  if (mxEl || document.body.classList.contains('mx-tl')) off();
  else { const h = mxHover && mxHover.closest ? mxHover : document.body;
    if (h.closest('.tlz, .tools')) document.body.classList.add('mx-tl');   // дорожки своей высоты, ниже пустые A4, A5… (как Premiere)
    else { const p = h.closest('#s-studio .bin, #s-studio .side, #s-studio .stage'); if (!p) return toast('Наведи мышку на панель: таймлайн, проект, чат или просмотр'); mxEl = p; p.classList.add('maxed'); } }
  requestAnimationFrame(() => { ghostTracks(); if (P) { draw(); frame(); } });
});
function ghostTracks() {   // дорожки звуков A4, A5… (где лежит звук) и пустые ниже на всё свободное место таймлайна (высота как у A2)
  const labs = $('labs'), tl = $('tline'); if (!labs || !tl) return;
  labs.querySelectorAll('.xl').forEach((x) => x.remove()); tl.querySelectorAll('.xl').forEach((x) => x.remove()); tlz.style.setProperty('--xr', ' '); ghostMax = sfxMax();
  const tk = parseFloat(getComputedStyle(tlz).getPropertyValue('--tk')) || 1, rh = Math.round(42 * tk), r3 = Math.round(30 * tk), u = ghostMax - 3,   // занятые A4… высотой как A3, пустые как раньше
    used = getComputedStyle(labs).gridTemplateRows.split(' ').reduce((s, v) => s + (parseFloat(v) || 0), 0) + 14, free = tlz.clientHeight - used - 2 - u * r3, g = Math.max(0, Math.min(12, Math.floor(free / rh))), n = u + g;
  if (n) tlz.style.setProperty('--xr', [...Array(u).fill(r3 + 'px'), ...Array(g).fill(rh + 'px')].join(' '));
  for (let k = 0; k < n; k++) { const L = 4 + k, on = L <= ghostMax;   // занятая дорожка: M и S, как у A3; пустая бледная
    labs.insertAdjacentHTML('beforeend', on ? `<div class="hd a xl" data-tr="a${L}"><span class="nm" title="Звуки: щёлкни, выделятся все звуки дорожки"><i>A${L}</i><span class="tn">Звуки</span></span><span class="tb"><button data-act="mute" class="tx" title="Выключить звук дорожки">M</button><button data-act="solo" class="tx" title="Соло: слышно только эту дорожку">S</button></span></div>` : `<div class="hd a ghost xl"><span class="nm"><i>A${L}</i></span></div>`);
    tl.insertAdjacentHTML('beforeend', `<div class="tk t-sfx xl${on ? '' : ' ghost'}" data-lane="${L}"></div>`); }
  if (P) { applyOuts(); sfxDraw(); }
}
addEventListener('resize', () => requestAnimationFrame(ghostTracks));
window.api.brains().then((b) => { BR = b; brainUI(); });

// ---------- открыть и собрать ----------
// Субтитр меняется на резе (его правило): фраза, которая заезжает через склейку меньше чем на 0,3 с, обрезается по склейке,
// соседняя начинается с неё. Иначе на стыке висит слово прошлого куска поверх нового (08.12 «ВСЕ» на 0:05,44).
function glueToCuts() {   // по словам: часть фразы по ту сторону склейки, где не сказано ни слова, отрезается
  const S0 = starts(), W = [];
  (P.words || []).forEach((w) => { const m = (w.s + w.e) / 2, k = P.pieces.findIndex((p) => m >= p.a && m < p.b); if (k >= 0) W.push(S0[k] + m - P.pieces[k].a); });
  if (!W.length) return;
  for (const c of S0.slice(1)) P.subs.forEach((x, k) => {
    if (!(x.s < c - 1e-3 && x.e > c + 1e-3)) return;
    const before = W.some((t) => t >= x.s && t < c), after = W.some((t) => t >= c && t < x.e), n = P.subs[k + 1], pv = P.subs[k - 1];
    if (before && !after && c - x.s >= MIN) { const e0 = x.e; x.e = c; if (n && Math.abs(n.s - e0) < 1e-3) n.s = c; }
    else if (after && !before && x.e - c >= MIN) { const s0 = x.s; x.s = c; if (pv && Math.abs(pv.e - s0) < 1e-3) pv.e = c; }
  });
}
function openStudio(p, o = {}) {   // o.keep: чат не стирать (монтаж из пустого проекта), o.assemble: ролик собирается на таймлайне на глазах
  micStop();
  if (aiBusy) { aiStopped = true; window.api.aiStop(); }   // ответ про прошлый проект к новому не применяется
  EP = null; document.body.classList.remove('blank'); $('addv').hidden = true;
  P = p; document.body.classList.toggle('nosrc', !!P.nosrc);   // 12.12 проект без съёмки (только графика): V1 и A1 не показываются
  P.style = P.style || defStyle(); if (P.music && P.music.vol == null) P.music.vol = 50; glueToCuts();
  clearSel(); tool = 'sel'; st = 0; hist = []; fut = []; saveBad = false; fitMode = true; pps = 0;
  sv.src = sb.src = url(P.video); sv.style.opacity = 1; sb.style.opacity = 0; if (P.music) mus.src = url(P.music.file); P.vbase = P.video; P.vcam = null; extMsg = ''; voiceSrc(); extSync();
  document.body.classList.remove('empty'); $('intro').hidden = true; $('screen').hidden = false;
  P.inserts = P.inserts || []; insKey = ''; $('insv').innerHTML = ''; keyUI(); sfxAuto();   // звуки там, где их ещё не решали (старый проект, новая графика)
  P.fmt = P.fmt === '16:9' ? '16:9' : '9:16'; $('screen').classList.toggle('w169', P.fmt === '16:9'); fmtUI(); layoutFor(P.fmt); projects();
  $('pname').textContent = P.name || String(P.work || '').split(/[\\/]/).pop().replace(/^_|\s*работа$/g, '');
  show('studio'); document.title = 'studio';
  if (!o.keep) { $('chat').innerHTML = ''; chatLog = []; refQ = []; refBar(); } chipsSet(CHIPS); $('askt').placeholder = 'Что поправить?'; refsLoad();
  assembleNext = !!o.assemble; document.body.classList.remove('working'); $('beam') && $('beam').remove(); $('tline').classList.remove('stg-pause', 'stg-plan', 'stg-subs');
  const k = P.takes || {}, was = P.duration ? mmss(P.duration) + ' → ' + mmss(total()) : '';
  // что сделала нейросеть, словами: дубли честно (не выбраны = так и сказать), без пересказа процесса
  const mdl = (m) => String(m || '').replace(/claude-opus-(\d)-(\d)\S*/, 'Claude Opus $1.$2').replace(/claude-sonnet-(\d)-(\d)\S*/, 'Claude Sonnet $1.$2').replace(/gpt-(\d)\.(\d)-([a-z]+)/, (_, a, b, n) => `GPT-${a}.${b} ${n[0].toUpperCase()}${n.slice(1)}`).replace(/gemini-(\d)-neon\S*/, 'Gemini $1 Neon');
  // коротко (09.12 его «минимум текста, максимум информации»): итог строкой, цифры мелко, решение по дублям одной строкой
  const fx = [`${P.pieces.length} планов`, `${P.subs.length} субтитров`, P.music ? 'музыка' : 'без музыки', o.assemble && k.model ? 'дубли: ' + mdl(k.model.split(',')[0]).replace(/^(Claude|GPT-|Gemini) ?/, (x) => (x.startsWith('GPT') ? x : '')) : ''].filter(Boolean).join(' · ');
  const why = !o.assemble ? '' : k.ai === false ? `Дубли не выбраны${k.why ? ` (${k.why})` : ''}: убрала только паузы` : k.ai ? k.note || '' : '';
  say('ai', '', `<b class="sum">${o.assemble ? 'Готово' : 'Проект открыт'}${was ? ': ' + esc(was) : ''}</b><span class="sfx">${esc(fx)}</span>${why ? `<span class="sfx">${esc(why)}</span>` : ''}`);
  if (P.warn) say('ai', P.warn);
  setTab('chat'); requestAnimationFrame(() => { if (!P) return; draw(); styles(); seek(0); });   // 22.12 проект успели закрыть до первого кадра
  musL = voiceL = musWave = null; musInfo(); const pw = P.work; window.api.strip(P.work, P.video).then((sp) => { if (P && P.work === pw && sp) { P.strip = sp; draw(); } });
  sv.onloadeddata = () => seek(st);
}

// ---------- проекты (08.12 его «нет памяти, нет возможности выбрать проект… простенько и понятно») ----------
// В 9:16 своя панель слева от чата (место, которое освободил вертикальный экран), в 16:9 вкладка «Проекты»
async function projects() {
  const L = await window.api.recent(), cur = (P || EP || {}).work;
  const cards = L.map((x) => `<button class="bp${x.work === cur ? ' on' : ''}" data-work="${esc(x.work)}" title="${esc(x.work)}">
      <span class="th${x.fmt === '16:9' ? ' w' : ''}">${x.thumb ? `<img src="${url(x.thumb)}" alt="">` : I.vid}</span>
      <span class="bt"><b>${esc(x.name)}</b><small>${x.fmt}${x.empty ? ' · без видео' : ''} · ${new Date(x.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}${x.work === cur ? ' · открыт' : ''}</small></span></button>`).join(''), none = '<p class="m">Здесь будут твои ролики. Закинь видео, и проект появится</p>';
  $('hgrid').innerHTML = cards || none;   // список проектов только на предокне (09.12 его «папка не проекты, папка проекта… одного»)
  mediaUI();
}
// ---------- панель «Проект»: материалы одного проекта, как в Premiere (09.12) ----------
// Перетащить файлы в панель или дважды щёлкнуть по ней = добавить; × или Delete = убрать из проекта (файл на диске остаётся).
// Видео пустого проекта на таймлайн (перетащить или дважды щёлкнуть) = монтаж нейросетью
let binSel = '', MEDIA_L = [];
async function mediaUI() {
  const cur = P || EP; if (!cur) { ['bin', 'p-proj'].forEach((id) => { $(id).innerHTML = ''; }); return; }
  const L = await window.api.media(cur.work); if ((P || EP) !== cur) return; MEDIA_L = L;
  const kind = { video: 'видео', image: 'картинка', audio: 'звук', font: 'шрифт', text: 'текст' };
  if ($('hw1')) { $('hw1').classList.toggle('ok', L.length > 0); $('hw1s').textContent = L.length ? `В проекте ${L.length}, из них видео ${L.filter((x) => x.kind === 'video').length}` : 'Видео, где говоришь в камеру, музыка, картинки'; }
  const cards = L.map((x) => `<div class="bp md${x.path === binSel ? ' on' : ''}${x.ok ? '' : ' miss'}" data-path="${esc(x.path)}" draggable="${x.ok && /^(video|image|audio)$/.test(x.kind)}" tabindex="0" title="${esc(x.path)}">
      <span class="th w">${x.thumb ? `<img src="${url(x.thumb)}" alt="">` : x.kind === 'audio' ? I.mus : x.kind === 'font' ? '<em class="aa">Aa</em>' : x.kind === 'text' ? I.text : I.vid}${x.main ? '<em class="tlb">на таймлайне</em>' : ''}</span>
      <span class="bt"><b>${esc(x.name)}</b><small>${x.ok ? kind[x.kind] || 'файл' : 'файл не найден'}</small></span><button class="mdx" data-del title="Убрать из проекта (файл на диске останется)">×</button></div>`).join('');
  const note = EP ? 'Опиши ролик в чате или брось видео на таймлайн' : L.some((x) => !x.main) ? 'Картинку или видео перетащи на таймлайн или щёлкни дважды: встанет вставкой на плейхеде' : '';
  const html = `<div class="bhd"><h2>Проект</h2><span class="bacts"><button class="ghost sm" data-act="imp" title="Добавить файлы (или щёлкни дважды по панели)">${I.file}<span>Файлы</span></button><button class="ghost sm" data-act="impd" title="Добавить папку целиком">${I.folder}<span>Папка</span></button></span></div>
    <div class="blist mlist">${cards || '<p class="m">Брось сюда видео, музыку, картинки или папку. Или щёлкни дважды</p>'}</div>${note ? `<p class="bnote">${note}</p>` : ''}`;
  ['bin', 'p-proj'].forEach((id) => { $(id).innerHTML = html; });
}
// 12.12 его «не могу перенести звук на таймлайн… из папки… из проекта»: звук = свободный звук (P.sounds) с начала в точке t на дорожке L (занята = ниже), громкость как у библиотеки
const AUD = /\.(mp3|wav|m4a|aac|flac|ogg|opus|aiff?)$/i;
const sndLen = (o) => +o.sfx.len || (SFXL.find((x) => x.file === o.sfx.file) || {}).dur || 0.6;
const freeSnd = (L, a, len) => { const busy = (l) => sfxItems().some(([o, u]) => o.sfx && o.sfx.file && sfxTr(o) === l && u - (o.sfx.peak || 0) < a + len - 1e-6 && u - (o.sfx.peak || 0) + sndLen(o) > a + 1e-6); while (L < 15 && busy(L)) L++; return L; };   // занято = ниже
const freeIns = (L, a, e) => { while (L < 9 && (P.inserts || []).some((x) => x && insTr(x) === L && x.s < e - 1e-6 && x.e > a + 1e-6)) L++; return L; };   // занято = выше
// 12.12 его «когда перетаскиваешь на таймлайн, превью, как это встанет, как в Premiere»: призрак клипа на дорожке под мышью, там, где он встанет после броска
let DRG = null;   // что тянут из «Проекта»: { path, kind, name, dur }; из проводника путь до броска не виден: вид по типу файла, длина примерная
const NOIMG = new Image(); NOIMG.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';   // карточка не едет за курсором, вместо неё призрак на дорожке
const dKind = (f) => (AUD.test(f) ? 'audio' : /\.(mp4|mov|m4v|mkv|avi|webm|mts)$/i.test(f) ? 'video' : VIS.test(f) ? 'image' : '');
function ghostOff() { const g = $('dghost'); if (g) g.remove(); }
function ghostAt(e) {
  if (!P || !e.target.closest || !e.target.closest('#tline') || e.target.closest('#t-mus')) return ghostOff();
  let d = DRG; if (!d) { const it = [...(e.dataTransfer.items || [])].find((x) => x.kind === 'file'), ty = it ? it.type : '', k = /^audio\//.test(ty) ? 'audio' : /^video\//.test(ty) ? 'video' : /^image\//.test(ty) ? 'image' : ''; if (!k) return ghostOff(); d = { kind: k, name: { audio: 'Звук', video: 'Видео', image: 'Картинка' }[k], dur: k === 'audio' ? 1 : 2.5 }; }
  if (!d.kind) return ghostOff();
  const D = total(), r = $('tline').getBoundingClientRect(), a = Math.max(0, Math.min(D - 0.05, (e.clientX - r.left) / pps)), len = Math.max(0.1, Math.min(d.dur || 2.5, D - a));
  let L, lane;
  if (d.kind === 'audio') { L = freeSnd(Math.max(3, Math.min(15, laneAtY(e.clientY))), a, len); lane = tl.querySelector(`.tk[data-lane="${L}"]`) || [...tl.querySelectorAll('.tk[data-lane]')].pop(); }
  else { L = freeIns(Math.max(2, laneV(e.clientY, vRects())), a, a + len); lane = tl.querySelector(`.tk[data-vl="${L}"]`) || tl.querySelector('.tk[data-vl]'); }
  if (!lane) return ghostOff();
  let g = $('dghost'); if (!g) { g = document.createElement('div'); g.id = 'dghost'; } if (g.parentNode !== lane) lane.appendChild(g);
  g.className = 'dghost ' + d.kind; g.style.left = a * pps + 'px'; g.style.width = Math.max(14, len * pps) + 'px'; g.textContent = `${d.name} · ${d.kind === 'audio' ? 'A' : 'V'}${L} · ${fmt(a)}`;
}
async function soundAt(f, t, L = 3, o = {}) {
  if (!P) return; const low = (x) => String(x || '').toLowerCase(), m = MEDIA_L.find((q) => q.ok && low(q.path) === low(f)) || MEDIA_L.find((q) => q.ok && low(q.name) === low(base(f))), file = m ? m.path : f;
  const k = SFXL.find((q) => low(q.file) === low(f) || low(q.file) === low(file)), meta = o.db != null ? { dur: o.len, db: o.db } : k ? { dur: k.dur, db: k.db } : await window.api.sfxMeta(file);
  if (!meta || !meta.dur) return toast('Этот звук не читается: ' + base(file));
  const a = +Math.max(0, Math.min(total() - 0.05, t)).toFixed(3), len = o.len || meta.dur;
  L = freeSnd(L, a, len);
  if (!o.keepSel) push(); else autosave();   // звук видео = тот же шаг отмены, что вставка (push уже был)
  P.sounds = P.sounds || []; const q = { t: a, sfx: { file, name: base(file).replace(/\.[^.]+$/, ''), role: k ? k.role : '', peak: 0, db: meta.db, g: o.g || 0, auto: false, len } }; if (L > 3) q.sfx.tr = L;
  P.sounds.push(q); if (o.keepSel) { draw(); return q; } sfxSel = new Set(['f' + (P.sounds.length - 1)]); select('snd', P.sounds.length - 1); toast(`Звук ${q.sfx.name} на A${L}`); return q;
}
const VIS = /\.(mp4|mov|m4v|mkv|avi|webm|mts|jpe?g|png|webp|gif|bmp|svg)$/i;
const vDur = (f) => new Promise((ok) => { const v = document.createElement('video'); const done = (d) => { v.removeAttribute('src'); ok(d); }; v.preload = 'metadata'; v.onloadedmetadata = () => done(isFinite(v.duration) ? v.duration : 0); v.onerror = () => done(0); setTimeout(() => done(0), 4000); v.src = url(f); });
async function insertAt(f, t, L = 2) {   // материал проекта вставкой на время t (из панели «Проект»: дважды щёлкнуть или перетащить на таймлайн)
  const m = MEDIA_L.find((q) => q.path === f) || MEDIA_L.find((q) => q.ok && String(q.path).toLowerCase() === String(f).toLowerCase()); if (!P || !m || m.main || !(m.kind === 'image' || m.kind === 'video')) return toast('Вставкой можно картинку или видео из проекта');
  if (locked('ins')) return toast('Дорожка под замком');
  // 12.12: видео целиком (как в Premiere), картинка 2,5 с; дорожка под мышью, занята = выше; звук видео ложится рядом на A3+ (вставка сама без звука)
  const D = total(), a = +Math.max(0, Math.min(D - 0.5, t)).toFixed(3), d = m.kind === 'video' ? (await vDur(m.path)) || 2.5 : 2.5, e = +Math.min(D, a + d).toFixed(3);
  L = freeIns(L, a, e);
  push(); const q = { file: m.path, kind: m.kind, s: a, e, mode: 'full', trim: 0 }; if (L > 2) q.tr = L; (P.inserts = P.inserts || []).push(q);
  P.inserts.sort((x, y) => x.s - y.s); insKey = ''; select('ins', P.inserts.indexOf(q)); frame(); toast(`Вставка: ${m.name} на V${L}`);
  if (m.kind === 'video') { const z = await window.api.sfxMeta(m.path); if (z && z.dur && z.db > -80) await soundAt(m.path, a, 3, { len: +(e - a).toFixed(3), g: +Math.min(12, 12 + z.db).toFixed(1), db: z.db, keepSel: true }); }   // родная громкость видео
  return q;
}
async function importFiles(paths) {
  const cur = P || EP; if (!cur || !paths || !paths.length) return;
  const r = await window.api.mediaAdd(cur.work, paths); if (r.error) return toast(r.error); if (r.warn) say('ai', r.warn);
  toast(r.added ? `Добавлено в проект: ${r.added}` + (r.skip ? `, пропущено ${r.skip} (уже есть или не видео, картинка, звук)` : '') : 'Ничего не добавлено: уже есть в проекте или это не видео, картинка, звук');
  await mediaUI();
}
async function delMedia(f) {
  const cur = P || EP; if (!cur || analyzing || exporting) return;
  const main = !!P && f === P.source;
  if (main && !confirm('Убрать видео из проекта?\n\nМонтаж с таймлайна уйдёт: его файлы лягут в папку «_удалено …» внутри проекта, ничего не стирается. Само видео останется на диске.')) return;
  if (!main) { const r = await window.api.mediaDel(cur.work, f); if (r.error) return toast(r.error); if (r.warn) say('ai', r.warn); binSel = ''; toast('Убрано из проекта'); return mediaUI(); }
  if (!await saveLeave()) return;
  const w = cur.work; closeProject();   // плеер отпускает файлы проекта, иначе Windows не даст их переложить
  const r = await window.api.mediaDel(w, f); if (r.error) toast(r.error);
  const q = await window.api.project(w); if (q.error) { alert(q.error); return openHome(); }
  if (q.empty) openBlank(q); else openStudio(q);
  if (!r.error) toast('Видео убрано из проекта');
}
['bin', 'p-proj'].forEach((id) => {
  const el = $(id);
  el.onclick = async (e) => {
    if (e.target.closest('[data-act="imp"]')) return importFiles(await window.api.pickMedia());
    if (e.target.closest('[data-act="impd"]')) return importFiles(await window.api.pickMediaDir());
    const c = e.target.closest('.md'); if (!c) return;
    if (e.target.closest('[data-del]')) return delMedia(c.dataset.path);
    binSel = c.dataset.path; el.querySelectorAll('.md').forEach((x) => x.classList.toggle('on', x === c));
  };
  el.ondblclick = async (e) => {
    const c = e.target.closest('.md');
    if (!c) { if (!e.target.closest('button')) importFiles(await window.api.pickMedia()); return; }   // двойной щелчок по пустому месту панели: выбрать файлы, как в Premiere
    if (EP && c.draggable && /\.(mp4|mov|m4v|mkv|avi|webm|mts)$/i.test(c.dataset.path)) return addVideo(c.dataset.path);   // 12.12: тянутся и звуки с картинками, пустой проект берёт только видео
    if (P) return AUD.test(c.dataset.path) ? soundAt(c.dataset.path, st) : insertAt(c.dataset.path, st);   // звук из «Проекта» дважды = на плейхед, A3
  };
  el.onkeydown = (e) => { const c = e.target.closest('.md'); if (c && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopPropagation(); delMedia(c.dataset.path); } };
  el.ondragstart = (e) => { const c = e.target.closest('.md'); if (!c) return; const f = c.dataset.path, k = dKind(f); e.dataTransfer.setData('text/takt-media', f); e.dataTransfer.effectAllowed = 'copy';
    if (!P || !k) return; e.dataTransfer.setDragImage(NOIMG, 0, 0); const lib = SFXL.find((q) => q.file.toLowerCase() === f.toLowerCase()); DRG = { path: f, kind: k, name: base(f).replace(/\.[^.]+$/, ''), dur: k === 'image' ? 2.5 : lib ? lib.dur : k === 'audio' ? 1 : 2.5 };
    const my = DRG; if (k === 'audio' && !lib) window.api.sfxMeta(f).then((z) => { if (z && DRG === my) my.dur = z.dur; }); if (k === 'video') vDur(f).then((v) => { if (v && DRG === my) my.dur = v; }); };   // длина для призрака
});
async function openWork(work) {
  if (analyzing || exporting || ((P || EP) && work === (P || EP).work)) return;
  await shotThumb();
  if (!await saveLeave()) return;
  const r = await window.api.project(work); if (r.error) return alert(r.error);   // объяснение остаётся на экране, пока не прочитают
  if (r.empty) return openBlank(r);
  openStudio(r); projects();
}
async function openFolder() { const w = await window.api.pickProject(); if (!w) return; if (w.error) return toast(w.error); openWork(w); }

// ---------- предокно, новый проект, пустой проект ----------
let analyzing = false, EP = null;   // EP: открытый проект без видео {work, name, fmt}
const progAt = (id) => { $(id).appendChild($('prog')); $('prog').hidden = false; };   // прогресс на месте экрана: разбор видео и смена формата
function closeProject() {
  micStop();
  if (aiBusy) { aiStopped = true; window.api.aiStop(); }
  splay(false); P = null; EP = null; hist = []; fut = []; clearSel(); [sv, sb].forEach((v) => { v.removeAttribute('src'); v.load(); }); mus.removeAttribute('src');
  ['t-sub', 't-ins', 't-vid', 't-aud', 't-mus', 't-sfx', 'ruler'].forEach((id) => { $(id).innerHTML = ''; }); document.querySelectorAll('#tline .tk[data-lane], #tline .tk.vl').forEach((x) => { x.innerHTML = ''; }); $('cap').innerHTML = ''; $('time').innerHTML = ''; $('pname').textContent = '';
  document.body.classList.remove('blank', 'empty', 'working'); $('prog').hidden = true; $('addv').hidden = true; $('tline').classList.remove('assemble', 'cutting'); const bm = $('beam'); if (bm) bm.remove();
}
async function shotThumb() {   // карточка проекта = кадр окна просмотра без сейф-зоны и кнопки play
  if (!P || !P.work || $('s-studio').hidden || $('screen').hidden || sv.readyState < 2) return; const sc = $('screen'); sc.classList.add('shot');
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try { await window.api.thumb(P.work, sc.getBoundingClientRect().toJSON()); } finally { sc.classList.remove('shot'); } }
async function openHome() {
  if (analyzing || exporting) return;
  await shotThumb();
  if (!await saveLeave()) return;
  closeProject(); show('home'); document.title = 'home'; await projects();
}
// Окно «Новый проект» как в Premiere: название, где лежит (KE Hub\Takt, если KE Studio его сделала; иначе предлагаем Документы\Takt
// или последнюю выбранную папку), формат. Видео, брошенное на предокно, сразу ляжет в созданный проект
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="nsheet" hidden><div class="sbox xbox" role="dialog" aria-label="Новый проект">
  <div class="shd"><b>Новый проект</b><button class="link" id="ns-x">Отмена</button></div>
  <label class="xrow"><span>Название</span><input id="ns-name" spellcheck="false" maxlength="80"></label>
  <div class="xrow"><span>Где</span><div class="xdir"><b id="ns-dir"></b><button class="ghost sm" id="ns-pick">Изменить…</button></div></div>
  <div class="xrow"><span>Формат</span><div class="seg fmts" id="fmt0" title="Можно поменять и потом, в редакторе"><button data-fmt="9:16"><i class="r v"></i>Вертикальный 9:16</button><button data-fmt="16:9"><i class="r h"></i>Горизонтальный 16:9</button></div></div>
  <p class="m" id="ns-info"></p><p class="m xwarn" id="ns-err" hidden></p>
  <button class="pick" id="ns-go">${I.plus}Создать проект</button></div></div>`);
const ns = { dir: '', hub: '', video: null };
document.addEventListener('load', (e) => { const im = e.target; if (!(im instanceof HTMLImageElement) || !im.closest('.bp .th')) return;   // вертикальное превью: целиком, не кусок середины
  const th = im.closest('.th'), v = im.naturalHeight > im.naturalWidth * 1.1; th.classList.toggle('v', v); }, true);
async function openNew(video) {
  if (analyzing || exporting) return;
  const r = await window.api.projRoot(), d0 = ls('takt-pdir');
  ns.hub = r.hub; ns.dir = r.hub ? r.dir : d0 || r.dir; ns.video = typeof video === 'string' ? video : null;
  $('ns-name').value = await window.api.projFree(ns.dir, ns.video ? base(ns.video).replace(/\.[^.]+$/, '') : 'Новый проект');   // сразу свободное имя, как «Новый проект 5»
  nsUI(); $('ns-err').hidden = true; $('nsheet').hidden = false; $('ns-name').focus(); $('ns-name').select();
}
function nsUI() {
  $('ns-dir').textContent = ns.dir; $('ns-dir').title = ns.dir; fmtUI();
  $('ns-info').textContent = (ns.hub && ns.dir.startsWith(ns.hub) ? 'Папка проекта появится в KE Hub › Takt. ' : !ns.hub ? 'Папки KE Hub нет: выбери, где будет проект. ' : '')
    + (ns.video ? `Видео «${base(ns.video)}» сразу ляжет в проект.` : 'Видео добавишь уже в проекте.');
}
$('ns-pick').onclick = async () => { const d = await window.api.pickDir(ns.dir, 'Где создать проект Takt'); if (d) { ns.dir = d; if (!ns.hub) ls('takt-pdir', d); nsUI(); } };
$('nsheet').onclick = (e) => { if (e.target.id === 'nsheet' || e.target.id === 'ns-x') $('nsheet').hidden = true; };
$('ns-name').onkeydown = (e) => { if (e.key === 'Enter') $('ns-go').click(); if (e.key === 'Escape') $('nsheet').hidden = true; };
let nsBusy = false;   // двойной щелчок или Enter + щелчок давали «Тест» и «Тест 2»
$('ns-go').onclick = async () => {
  if (nsBusy) return; nsBusy = true;
  const r = await window.api.projNew(ns.dir, $('ns-name').value, fmt0()); nsBusy = false;
  if (r.error) { $('ns-err').textContent = r.error; $('ns-err').hidden = false; return; }
  if (r.exists) {   // как Premiere: такой уже есть — открыть его или назвать по-другому (заменять не предлагаем: удалило бы его работу)
    $('ns-err').innerHTML = `Проект «${esc(r.name)}» уже есть в этой папке.<span class="nsx">${r.work ? '<button class="ghost sm" id="ns-open">Открыть его</button>' : ''}<button class="ghost sm" id="ns-free">Назвать «${esc(r.free)}»</button></span>`; $('ns-err').hidden = false;
    if ($('ns-open')) $('ns-open').onclick = async () => { $('nsheet').hidden = true; const v = ns.video; ns.video = null; if (P && hist.length) await saveNow(); await openWork(r.work); if (v && (P || EP || {}).work === r.work) addVideo(v); };
    $('ns-free').onclick = () => { $('ns-name').value = r.free; $('ns-err').hidden = true; $('ns-name').focus(); };
    $('ns-name').select(); return; }
  $('nsheet').hidden = true; const v = ns.video; ns.video = null;
  if (P && hist.length) await saveNow();
  await openWork(r.work); if (v && (P || EP || {}).work === r.work) addVideo(v);   // проект не открылся: видео не уходит в прежний
};
// Пустой проект: рабочее окно сразу, видео бросают в окно, на таймлайн или в «Проекты» (или кнопкой), нейросеть монтирует, дальше таймлайн
function openBlank(p) {
  closeProject(); EP = p; ls('takt-fmt', p.fmt); refQ = []; refBar(); refsLoad();
  document.body.classList.add('blank'); $('pname').textContent = p.name;
  $('screen').hidden = true; $('intro').hidden = false; $('addv').hidden = $('tlhint').hidden = false;
  layoutFor(p.fmt); show('studio'); document.title = 'blank'; projects();
  $('chat').innerHTML = ''; chipsSet(BLANK_CHIPS); setTab('chat'); $('askt').placeholder = 'Опиши ролик';
  $('chat').innerHTML = '<div class="chat0">Опиши ролик: настроение, музыка. Посмотрю материалы проекта и соберу</div>'; if (p.warn) say('ai', p.warn);
}
// Шаги монтажа в чате: настоящие этапы движка по мере прихода (ничего не выдумываем), последний = сборка на таймлайне
const RUN = ['Готовлю видео', 'Слушаю речь', 'Нейросеть выбирает дубли', 'Убираю паузы', 'Расставляю планы', 'Делаю субтитры', 'Собираю ролик на таймлайне'];
let runBox = null;
function runMark(text) {
  const L = runList(); if (!runBox) return; const i = L.indexOf(text); if (i < 0) return;
  [...runBox.querySelectorAll('li')].forEach((li, k) => { li.className = k < i ? 'ok' : k === i ? 'now' : ''; });
  $('pg-s').textContent = `Шаг ${i + 1} из ${L.length}`;
}
// ---------- 11.12 его «сначала выбрать, что ты хочешь сделать… не хочет планы или субтитры… с графикой или без, стиль»: окно перед монтажом, выбор запоминается
const STEPS = [['takes', 'Дубли', 'Нейросеть оставит лучший дубль', 'Нейросеть выбирает дубли'], ['plans', 'Планы', 'Наезды, отъезды, вспышки', 'Расставляю планы'],
  ['subs', 'Субтитры', 'Текст речи в кадре', 'Делаю субтитры'], ['music', 'Музыка', 'Трек под настроение ролика', null]];
const runPrefs = () => { let s = {}; try { s = JSON.parse(ls('takt-run') || '{}') || {}; } catch (_) {}
  return { steps: Object.fromEntries(STEPS.map(([k]) => [k, !(s.steps && s.steps[k] === false)])), gm: ['none', 'full'].includes(s.gm) ? s.gm : 'some', gs: LOOKS.some(([k]) => k === s.gs) ? s.gs : 'blog', wish: '', refs: [] }; };   /* 21.12: стиль графики тоже запоминается, как шаги */
// 26.12 его «выбор графики странный, непонятный» → «вот это намного лучше выглядит, мне нравится»: три стиля крупно на кадре его видео, живые образцы ui/look/*.webm
// (графика поверх него и на весь экран). «Как промо Takt» из рилсов убран («можно попробовать, да»): в прежних проектах и по словам в чате работает
const LOOKS = [['blog', 'Блог', 'Крупный предмет, белый и красный'], ['paper', 'Бумага и маркер', 'Листы, скотч, надписи от руки'], ['own', 'Сам по словам', 'По твоим словам и референсам']];
// «Сколько графики»: полоски = где она встанет в ролике, [начало, длина] в процентах
const GM = [['none', 'Без неё', []], ['some', 'На главном', [[6, 8], [34, 9], [58, 8], [86, 9]]], ['full', 'Почти везде', [[2, 10], [15, 9], [27, 13], [43, 9], [55, 12], [70, 9], [82, 15]]]];
const STILL = 3.3;   // секунда образца, на которой он стоит: действие закончилось
let runSteps = null;   // шаги идущего монтажа: выключенные не показываются в ходе и прогрессе
const runList = () => RUN.filter((x) => !STEPS.some(([k, , , t]) => t === x && runSteps && runSteps[k] === false));
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="rsheet" hidden><div class="sbox rbox" role="dialog" aria-label="Какая будет графика">
  <div class="shd"><b>Какая будет графика</b><button class="link" id="rs-x">Отмена</button></div>
  <div class="rs-looks" id="rs-gs"></div>
  <div class="rs-two"><section><h3>Сколько графики</h3><div class="rs-gm" id="rs-gm">${GM.map(([k, n, L]) => `<button type="button" data-gm="${k}"><b>${n}</b><span class="ln">${L.map(([x, w]) => `<i style="left:${x}%;width:${w}%"></i>`).join('')}</span></button>`).join('')}</div></section>
  <section><h3>Пожелание, если есть</h3><div class="rs-ask"><button type="button" class="rs-ib" id="rs-clip" title="Референс: видео или картинка, что нравится"></button><textarea id="rs-t" rows="1" placeholder="Например: цифры крупно, в конце мой значок"></textarea><button type="button" class="rs-ib" id="rs-mic" title="Наговорить голосом (Dictator)"></button></div>
  <div class="rs-refs" id="rs-refs" hidden></div></section></div>
  <div class="rsteps" id="rs-steps" hidden></div>
  <div class="rs-ft"><span id="rs-sum"></span><button type="button" class="link" id="rs-ed">Изменить</button><button type="button" class="pick2" id="rs-go">Сразу монтаж</button><button type="button" class="pick" id="rs-sb" title="Сначала сцены с эскизами: поправишь словами и утвердишь, потом графика">Показать раскадровку</button></div></div></div>`);
let rs = null, rsDone = null;
function rsDraw() {
  $('rs-steps').innerHTML = STEPS.map(([k, n, h]) => `<button class="rst" data-k="${k}" aria-pressed="${rs.steps[k]}"><i class="ck"></i><b>${n}</b><small>${h}</small></button>`).join('');
  const on = STEPS.filter(([k]) => rs.steps[k]).map(([, n]) => n.toLowerCase());
  $('rs-sum').textContent = `Сделаю ещё: ${['паузы', ...on].join(', ').replace('музыка', 'музыку')}`; $('rs-ed').textContent = $('rs-steps').hidden ? 'Изменить' : 'Свернуть';
  $('rs-gm').querySelectorAll('[data-gm]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.gm === rs.gm));
  $('rs-gs').classList.toggle('off', rs.gm === 'none');
  $('rs-gs').querySelectorAll('.rlook').forEach((b) => b.setAttribute('aria-pressed', b.dataset.gs === rs.gs && rs.gm !== 'none'));
  const sbOn = rs.gm !== 'none'; $('rs-sb').hidden = !sbOn; $('rs-go').className = sbOn ? 'pick2' : 'pick'; $('rs-go').textContent = sbOn ? 'Сразу монтаж' : 'Начать монтаж';
  $('rs-refs').hidden = !rs.refs.length; $('rs-refs').innerHTML = rs.refs.map((f, i) => `<span class="rchip"><span><b>${esc(base(f))}</b><small>референс</small></span><button type="button" data-rr="${i}" title="Убрать">×</button></span>`).join('');
  rsPlay();
}
// образец движется у выбранного стиля и у того, на который навели; остальные стоят на готовом кадре
const rsCalm = matchMedia('(prefers-reduced-motion: reduce)');
function rsPlay(hov) { $('rs-gs').querySelectorAll('.rlook').forEach((b) => { const go = !rsCalm.matches && (b === hov || b.getAttribute('aria-pressed') === 'true');
  b.querySelectorAll('video').forEach((v) => { if (go) v.play().catch(() => {}); else { v.pause(); v.currentTime = STILL; } }); }); }
$('rs-gs').addEventListener('pointerover', (e) => rsPlay(e.target.closest('.rlook')));
$('rs-gs').addEventListener('pointerleave', () => rs && rsPlay());
function runChoose(f, o) {
  rs = runPrefs(); if (o.music === 'none') rs.steps.music = false;   // из чата: что выбрала нейросеть
  $('rs-t').value = o.ask || '';   // просьба из чата пустого проекта = пожелание, можно дописать
  return new Promise((ok) => {
    rsDone = (v) => { if (micOn && dict && dict.ta === $('rs-t')) micStop(); $('rsheet').hidden = true; $('rs-gs').innerHTML = ''; rsDone = null; ok(v); };
    $('rsheet').hidden = false;
    $('rs-clip').innerHTML = $('askclip').innerHTML; $('rs-mic').innerHTML = $('askmic').innerHTML;
    $('rs-steps').hidden = true;
    $('rs-gs').innerHTML = LOOKS.map(([k, n, h]) => `<button type="button" class="rlook" data-gs="${k}"><span class="pv">${['over', 'full'].map((v) => `<span class="${v}"><video src="look/${k}-${v}.webm#t=${STILL}" muted loop playsinline preload="auto"></video></span>`).join('')}</span><b>${n}</b><em>${h}</em></button>`).join('');
    window.api.lookFrame(f).then((p) => { if (p && rsDone) $('rs-gs').querySelectorAll('.over').forEach((x) => { x.style.backgroundImage = `url("${url(p)}")`; }); }).catch(() => {});   // кадр его видео; не вышло = остаётся силуэт
    rsDraw(); (rs.gm === 'none' ? $('rs-go') : $('rs-sb')).focus();
  });
}
$('rsheet').onclick = async (e) => {
  if (e.target.id === 'rsheet' || e.target.id === 'rs-x') return rsDone && rsDone(null);
  const s = e.target.closest('.rst'); if (s) { rs.steps[s.dataset.k] = !rs.steps[s.dataset.k]; return rsDraw(); }
  const g = e.target.closest('[data-gm]'); if (g && !g.disabled) { rs.gm = g.dataset.gm; return rsDraw(); }
  if (e.target.id === 'rs-ed') { $('rs-steps').hidden = !$('rs-steps').hidden; return rsDraw(); }
  const y = e.target.closest('.rlook'); if (y && !y.disabled) { rs.gs = y.dataset.gs; if (rs.gm === 'none') rs.gm = 'some'; return rsDraw(); }
  const rr = e.target.closest('[data-rr]'); if (rr) { rs.refs.splice(+rr.dataset.rr, 1); return rsDraw(); }
  if (e.target.closest('#rs-clip')) { const L = await window.api.pickRef(); if (L && L.length) { rs.refs = [...new Set([...rs.refs, ...L])].slice(0, 5); rsDraw(); } return; }
  if (e.target.closest('#rs-mic')) return mic($('rs-t'), $('rs-mic'));
  const goB = e.target.closest('#rs-go, #rs-sb'); if (goB && !goB.disabled) { if (micOn || dict) await micFinish(); rs.sb = goB.id === 'rs-sb'; rs.wish = $('rs-t').value.trim(); ls('takt-run', JSON.stringify({ steps: rs.steps, gm: rs.gm, gs: rs.gs })); if (rsDone) rsDone(rs); }
};
addEventListener('keydown', (e) => { if ($('rsheet').hidden || !rsDone) return; if (e.key === 'Escape') rsDone(null); });
// таймер монтажа (11.12 его «чтобы запускался таймер, сколько времени процесс идёт»): в прогрессе и в строке хода в чате
let tmI = 0;
function tmStart(t0) { clearInterval(tmI); $('pg-tm').hidden = false; const f = () => { const s = mmss((Date.now() - t0) / 1000); $('pg-tm').textContent = s; const e = runBox && runBox.querySelector('.rtm'); if (e) e.textContent = s; }; f(); tmI = setInterval(f, 1000); }
function tmStop() { clearInterval(tmI); tmI = 0; $('pg-tm').hidden = true; }
async function addVideo(f, o = {}) {
  if (analyzing || !f || !EP || rsDone) return;
  if (!o.steps) { const c = await runChoose(f, o); if (!c || analyzing || !EP) return; o = { ...o, steps: c.steps, gm: c.gm, look: c.gs, ask: c.wish || o.ask, wrefs: c.refs, sb: !!c.sb }; }
  runSteps = o.steps; if (o.steps.music === false) o.music = 'none';
  window.api.mediaAdd(EP.work, [f]).then(mediaUI).catch(() => {});   // 26.12 видео сразу лежит в «Проекте»: остановил монтаж, искать файл заново не надо
  analyzing = true; busy(true); $('addv').hidden = $('tlhint').hidden = true; progAt('intro');
  document.body.classList.add('working'); magicStart(); magicPrep(f);
  $('chips').hidden = true;
  const t0 = Date.now();
  runBox = say('ai', '', `${who(curBrain())}<b class="rh">Монтирую «${esc(base(f))}»<span class="rtm"></span></b><ul class="run">${runList().map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`); runBox.classList.add('runm');
  tmStart(t0); progress({ k: 1, n: 9, text: 'Готовлю видео' });
  const r = await window.api.analyze(f, curBrain(), EP.fmt, EP.work, { music: o.music || null, takes: o.steps.takes !== false });
  analyzing = false; busy(false); tmStop(); runSteps = null;
  const box = runBox; runBox = null;
  if (r.cancelled || !r.project) {
    magicStop(); $('prog').hidden = true; $('addv').hidden = $('tlhint').hidden = false;
    const at = box && box.querySelector('li.now'), step = at ? ` на шаге «${esc(at.textContent)}»` : '';   // ход сворачивается в одну строку: что случилось и где
    const html = r.cancelled ? `<span class="rdone">Остановил${step}. Можно попросить снова</span>` : `<span class="rdone">${esc(r.error || 'Не получилось смонтировать')}${step}</span>${r.code ? `<div class="done"><button data-copy="${esc(r.code)}">Скопировать код ошибки</button></div>` : ''}`;
    if (box) { box.innerHTML = html; box.classList.remove('runm'); box.classList.add('stopped'); } else say('ai', '', html);
    return;
  }
  const nL = box ? box.querySelectorAll('li').length : 0; if (box) [...box.querySelectorAll('li')].forEach((li, k) => { li.className = k < nL - 1 ? 'ok' : 'now'; });
  if (o.steps.plans === false) r.project.pieces.forEach((p) => { p.z = 1; delete p.z1; delete p.fl; delete p.tr; });   // без планов: кадр как снят, без наездов и вспышек
  if (o.steps.subs === false) r.project.subs = [];
  await magicCut();   // паузы вспыхивают и уходят
  $('prog').hidden = true;
  openStudio({ ...r.project, takes: r.timeline && r.timeline.takes }, { keep: true, assemble: true });
  if (o.style && P) { P.style = o.style; capKey = ''; styles(); frame(); saveNow(); }
  if (P && (o.steps.plans === false || o.steps.subs === false)) saveNow();   // выбор окна запуска остаётся в проекте: при новом открытии без субтитров и наездов
  if (o.key && P) { P.key = o.key; keyUI(); saveNow(); }
  // материалы проекта (картинки, видео) нейросеть сама расставляет вставками по смыслу речи (09.12 его «биролы, вставки… надо, чтобы она умела»)
  if (o.gstyle && P) P.gstyle = o.gstyle;
  if (o.look && P) { P.look = o.look; saveNow(); }   // 12.12 стиль графики проекта: вся новая графика рисуется в нём
  const mats = P && MEDIA_L.some((x) => x.ok && !x.main && String(x.path).toLowerCase() !== String(f).toLowerCase() && (x.kind === 'image' || x.kind === 'video'));   // 12.12: список ещё до пометки «главное», сам смонтированный ролик материалом не считается (его «Вставлять нечего» посреди раскадровки)   // после монтажа нейросеть ставит графику по смыслу и материалы проекта вставками
  const gNo = o.gm === 'none';   // 11.12 «без графики»: нейросеть графику не ставит, материалы проекта вставками всё равно
  // 12.12 окно «Что сделать»: пожелание словами и референсы идут нейронке графики; «По всему ролику» = графики много; стиль «Сам по словам» = нейронка решает сама
  const wish = o.ask || 'сделай хорошо и понятно', full = o.gm === 'full';
  const gAsk = `${full ? 'Графика ПО ВСЕМУ РОЛИКУ (человек выбрал сам): почти на каждой мысли, паузы без графики не дольше 4 с, правило «не чаще раза в 5 с» сейчас не действует; где мысль крупная, перебивка на весь кадр (rgfx_make full:true, одна за раз). ' : 'Добавь анимированную графику по смыслу речи на главных мыслях. '}`
    + `${o.look === 'blog' ? 'Если пожелание не задаёт иной вид, стиль графики «Блог»: графику делай только новой (rgfx_make, она нарисуется в этом стиле), шаблоны наборов не бери. ' : o.look === 'promo' ? 'Если пожелание не задаёт иной вид, стиль графики «Как промо Takt»: графику делай только новой (rgfx_make, она нарисуется в стиле промо) или из базы в этом стиле, шаблоны наборов не бери. ' : o.look === 'paper' ? 'Если пожелание не задаёт иной вид, стиль графики «Бумага и маркер»: графику делай новой (rgfx_make, она нарисуется бумагой) или из базы бумажную (Сминание листков), шаблоны наборов не бери. ' : o.look === 'own' ? 'Стиль графики человек не выбирал: подбери его по словам человека, референсам и смыслу ролика. ' : ''}${mats ? 'Расставь материалы проекта вставками. ' : ''}Пожелание человека: ${wish}`;
  if (P) setTimeout(async () => { const w = P.work;
    if (o.wrefs && o.wrefs.length && !gNo) { refQ = o.wrefs.map((f) => ({ file: f, key: f, name: base(f), thumb: /\.(jpe?g|png|webp|bmp)$/i.test(f) ? url(f) : '', state: '' })); refBar(); const rr = await refsSend(); if (rr && rr.error) say('ai', rr.error); }   // референсы из окна разбираются до графики
    if (!P || P.work !== w) return;
    if (o.sb && !gNo) { if (mats) await ask(`Расставь материалы проекта вставками по смыслу речи. Графику не добавляй: её сделаем по раскадровке. Пожелание человека: ${wish}`, true); if (P && P.work === w) await sbMake({ gm: o.gm, look: o.look, wish: o.ask || '' }); }   // 12.12 «Сначала раскадровка»: графика только после утверждения
    else if (!gNo || mats) await ask(gNo ? `Расставь материалы проекта вставками по смыслу речи. Графику не добавляй. Пожелание человека: ${wish}` : gAsk, true);
    if (P && P.work === w) window.api.learnBase(w, JSON.parse(snapshot())); }, 3000);   // черновик нейросети: с ним сравним то, что человек экспортирует (обучение)
  if (box) setTimeout(() => { box.innerHTML = `<span class="rdone">✓ Смонтировал «${esc(base(f))}» · ${mmss((Date.now() - t0) / 1000)}</span>`; box.classList.remove('runm'); }, 2600);   // ход сворачивается в строку
}
// ---------- «магия» на таймлайне (09.12 его «видел, как на таймлайне появляется что-то, как нейронка думает… это завораживает»):
// 1) пока слушает: луч бежит по пустым дорожкам; 2) услышала (main.js heard): настоящая волна, слова и паузы исходника, луч идёт по ним,
// пока нейросеть выбирает дубли; 3) готово: паузы вспыхивают красным и уходят, ролик собирается кусок за куском, текст, музыка
function magicStart() {
  ['t-sub', 't-ins', 't-vid', 't-aud', 't-mus', 't-sfx', 'ruler'].forEach((id) => { $(id).innerHTML = ''; }); document.querySelectorAll('#tline .tk[data-lane], #tline .tk.vl').forEach((x) => { x.innerHTML = ''; });
  $('tline').style.width = '';
  if (!$('beam')) $('tline').insertAdjacentHTML('beforeend', '<div class="beam" id="beam"></div>');
}
// 11.12 его «пока готовится видео и слушается речь, на таймлайне ничего не происходит»: 1) сразу длина, линейка и кадры самого видео на V1,
// 2) «Слушаю речь»: волна голоса на A1 (main.js wave), 3) слова и паузы (heard), 4) паузы, планы, субтитры подсвечиваются на своём шаге. Всё из настоящего видео
let mgCv = [], mgDur = 0, mgName = '';
const mgW = () => Math.max(200, $('tlw').clientWidth - 56);
function mgRuler(dur) {
  const W = mgW(), X = (t) => (t / dur) * W; $('tline').style.width = (W + 40) + 'px';
  let r = ''; const step = [1, 2, 5, 10, 15, 30, 60].find((x) => X(x) >= 70) || 60;
  for (let t = 0; X(t) + 36 <= W; t += step) r += `<i style="left:${X(t)}px"><b>${mmss(t)}</b></i>`;
  $('ruler').innerHTML = r; return { W, X };
}
function mgFrames() { const b = $('t-vid').querySelector('.raw .mgf'); if (b) mgCv.forEach((c) => b.appendChild(c)); }
function mgRaw(label) { const { W } = mgRuler(mgDur); $('t-vid').innerHTML = `<div class="it clip mg raw" style="left:0;width:${W}px"><div class="mgf"></div><span>${esc(label)}</span></div>`; mgFrames(); return W; }
function mgWave(c, v) {
  const w = c.clientWidth, h = c.clientHeight, dp = devicePixelRatio || 1; if (!w) return;
  c.width = w * dp; c.height = h * dp; const g = c.getContext('2d'); g.scale(dp, dp); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c-wave').trim() || '#8ce1b9';
  const mx = Math.max(...v, 1e-6); v.forEach((x, i) => { const y = Math.sqrt(x / mx) * (h / 2 - 3); g.fillRect(i / v.length * w, h / 2 - y, Math.max(1, w / v.length - 0.5), y * 2); });
}
function magicPrep(f) {
  mgCv = []; mgDur = 0; mgName = base(f); const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = url(f);
  v.onloadedmetadata = async () => {
    if (!analyzing || !isFinite(v.duration) || !v.duration) return;
    mgDur = v.duration; if (!$('t-vid').innerHTML) mgRaw(`${mgName} · ${mmss(mgDur)}`);
    const k = Math.min(16, Math.max(4, Math.round(mgW() / 80))), ar = v.videoWidth / v.videoHeight || 1;
    for (let i = 0; i < k && analyzing; i++) {
      await new Promise((ok) => { const t = setTimeout(ok, 3000); v.onseeked = v.onerror = () => { clearTimeout(t); ok(); }; v.currentTime = (i + 0.5) * mgDur / k; });
      const c = document.createElement('canvas'); c.height = 72; c.width = Math.round(72 * ar); c.style.width = (100 / k) + '%'; c.style.setProperty('--i', i);
      try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch (_) { break; }
      mgCv.push(c); const b = $('t-vid').querySelector('.raw .mgf'); if (b) b.appendChild(c);
    }
    v.removeAttribute('src'); v.load();
  };
}
window.api.onWave((d) => {
  if (!analyzing || !EP || !d || !d.dur) return; mgDur = d.dur;
  const W = mgRaw(`${mgName} · исходник ${mmss(d.dur)}`);
  $('t-aud').innerHTML = `<div class="it aud mg raw" style="left:0;width:${W}px"><canvas></canvas></div>`; mgWave($('t-aud').querySelector('canvas'), d.v);
  $('pg-s').textContent = 'Слышу голос, расшифровываю слова';
});
function magicStop() { tmStop(); document.body.classList.remove('working'); $('tline').classList.remove('stg-pause', 'stg-plan', 'stg-subs'); const b = $('beam'); if (b) b.remove(); ['t-sub', 't-ins', 't-vid', 't-aud', 't-mus', 't-sfx', 'ruler'].forEach((id) => { $(id).innerHTML = ''; }); document.querySelectorAll('#tline .tk[data-lane], #tline .tk.vl').forEach((x) => { x.innerHTML = ''; }); }
window.api.onPreview((d) => { if (!P || P.work !== d.work) return; if (voiceOf().ext) { P.vcam = d.video; return voiceExt(voiceOf().ext.file); } P.vbase = d.video; if (voiceOf().studio === false) setVideo(d.video); else voiceSrc(); });   // чёткая копия: студийный звук делается и к ней
window.api.onHeard((d) => {
  if (!analyzing || !EP || !d || !d.dur) return;
  mgDur = d.dur; const { W, X } = mgRuler(d.dur);
  $('t-sub').innerHTML = d.words.map((w, i) => `<div class="it sub mg" style="left:${X(w.s)}px;width:${Math.max(2, X(w.e) - X(w.s))}px;--i:${i}"><span>${esc(w.w)}</span></div>`).join('');
  const gaps = []; let t0 = 0; (d.keep || []).forEach(([a, b]) => { if (a > t0 + 0.05) gaps.push([t0, a]); t0 = b; }); if (d.keep && d.keep.length && d.dur > t0 + 0.05) gaps.push([t0, d.dur]);
  const gapHTML = gaps.map(([a, b]) => `<b class="gap" style="left:${X(a)}px;width:${X(b) - X(a)}px"></b>`).join('');
  $('t-vid').innerHTML = `<div class="it clip mg raw" style="left:0;width:${W}px"><div class="mgf"></div><span>${esc(d.name)} · исходник ${mmss(d.dur)} · слов ${d.words.length}, пауз ${gaps.length}</span></div>${gapHTML}`; mgFrames();
  $('t-aud').innerHTML = `<div class="it aud mg raw" style="left:0;width:${W}px"><canvas></canvas></div>${gapHTML}`;
  mgWave($('t-aud').querySelector('canvas'), d.v);
  $('pg-s').textContent = `Услышал ${d.words.length} слов и ${gaps.length} пауз. Нейросеть выбирает лучшие дубли`;
});
const magicCut = () => new Promise((ok) => { if (!document.querySelector('#t-vid .gap')) return ok(); $('tline').classList.add('cutting'); setTimeout(() => { $('tline').classList.remove('cutting'); ok(); }, 900); });

$('addf').onclick = async () => importFiles(await window.api.pickMedia());
$('addd').onclick = async () => importFiles(await window.api.pickMediaDir());
$('s-home').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-work]'); if (b) return openWork(b.dataset.work);
  if (e.target.closest('#openv')) return openNew();
  if (e.target.closest('#hopen')) openFolder();
});
// Формат (08.12 его «интерфейс под вертикальный и горизонтальный»): выбор на пустом экране запоминается, в редакторе меняется кнопкой в шапке
$('export').insertAdjacentHTML('beforebegin', `<div class="seg fmts fmtb" id="fmtb" title="Формат ролика. Правки остаются, заново готовится только картинка"><button data-fmt="9:16"><i class="r v"></i>9:16</button><button data-fmt="16:9"><i class="r h"></i>16:9</button></div>`);
const fmt0 = () => (ls('takt-fmt') === '16:9' ? '16:9' : '9:16');
function fmtUI() {
  $('fmt0').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fmt === fmt0()));
  $('fmtb').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', !!P && b.dataset.fmt === P.fmt));
}
$('fmt0').onclick = (e) => { const b = e.target.closest('[data-fmt]'); if (b) { ls('takt-fmt', b.dataset.fmt); fmtUI(); } };
$('fmtb').onclick = async (e) => {
  const b = e.target.closest('[data-fmt]'); if (!b || !P || exporting || analyzing || b.dataset.fmt === P.fmt) return;
  const f = b.dataset.fmt; splay(false); await saveNow();
  [sv, sb].forEach((v) => { v.removeAttribute('src'); v.load(); });   // плеер держит preview.mp4: иначе Windows не даст его заменить (Gemini 08.12)
  analyzing = true; document.body.classList.add('empty'); $('screen').hidden = true; $('intro').hidden = false; progAt('intro');
  progress({ k: 1, n: 1, text: f === '16:9' ? 'Делаю горизонтальный кадр' : 'Делаю вертикальный кадр' }); $('pg-s').textContent = 'Правки остаются, заново готовится только картинка';
  const r = await window.api.format(P.work, f);
  analyzing = false;
  if (!r.project) { document.body.classList.remove('empty'); $('intro').hidden = true; $('screen').hidden = false; setTab('chat'); sv.src = sb.src = url(P.video); seek(st);
    return say('ai', r.cancelled ? 'Смену формата отменил: проект как был.' : (r.error || 'Формат не поменялся') + (r.code ? ` (${r.code})` : '')); }
  // только картинка и геометрия: куски, субтитры, история отмены, чат, дорожки и плейхед остаются (Gemini 08.12: раньше всё сбрасывалось)
  const q = r.project; Object.assign(P, { fmt: q.fmt, eye: q.eye, fx: q.fx, top: q.top, video: q.video });
  document.body.classList.remove('empty'); $('intro').hidden = true; $('screen').hidden = false;
  const v = url(P.video) + '?v=' + Date.now(); sv.src = sb.src = v; sv.onloadeddata = () => seek(st); P.vbase = P.video; P.vstudio = null; voiceSrc();
  $('screen').classList.toggle('w169', P.fmt === '16:9'); layoutFor(P.fmt); capKey = ''; draw(); frame();
  ls('takt-fmt', f); fmtUI(); projects(); toast(f === '16:9' ? 'Горизонтальный 16:9' : 'Вертикальный 9:16');
};
// Вид по формату, как в Premiere (08.12 его слова): 9:16 = вертикальный экран на всю высоту справа или слева (в «Настройках»),
// рядом панель проектов; 16:9 = экран над таймлайном, как было
function layoutFor(fmt) {
  const st_ = document.querySelector('.st'), v = fmt === '9:16';
  st_.classList.toggle('v916', v); st_.classList.toggle('monl', v && ls('takt-mon') === 'l');
  if (v && tab === 'proj') setTab('chat');
  requestAnimationFrame(() => { hdw = setHdw(hdw); if (P) draw(); });   // ширина таймлайна в 9:16 и 16:9 разная: предел шапки заново
}
const STG = { 'Убираю паузы': 'stg-pause', 'Расставляю планы': 'stg-plan', 'Делаю субтитры': 'stg-subs' };
function progress(d) { if (runSteps && RUN.includes(d.text) && !runList().includes(d.text)) return;
  if (analyzing) ['stg-pause', 'stg-plan', 'stg-subs'].forEach((c) => $('tline').classList.toggle(c, STG[d.text] === c));
  runMark(d.text); $('pg-t').textContent = d.text; $('pg-s').textContent = `Шаг ${d.k} из ${d.n}`; $('pg-f').style.width = Math.round(Math.max(0.03, (d.k - 0.5) / d.n) * 100) + '%'; }
$('pg-x').onclick = () => window.api.cancel();
// Перетаскивание: на предокно видео = новый проект с ним. В проекте: в панель «Проект» = материал; на таймлайн или экран = материал и,
// если проект пустой, монтаж этого видео. Из панели «Проект» на таймлайн = монтаж
const dropOK = () => !analyzing && $('nsheet').hidden && $('xsheet').hidden && $('rsheet').hidden && (!$('s-home').hidden || (!!(P || EP) && !$('s-studio').hidden));
addEventListener('dragover', (e) => { if (!dropOK()) return; e.preventDefault(); document.body.classList.add('dragv'); ghostAt(e); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) { document.body.classList.remove('dragv'); ghostOff(); } });
addEventListener('dragend', () => { DRG = null; ghostOff(); document.body.classList.remove('dragv'); });
addEventListener('drop', async (e) => {
  document.body.classList.remove('dragv'); ghostOff(); DRG = null; if (!dropOK()) return; e.preventDefault();
  const inner = e.dataTransfer.getData('text/takt-media'), paths = inner ? [] : [...e.dataTransfer.files].map((f) => window.api.pathOf(f)).filter(Boolean);
  if (!$('s-home').hidden) { const v = paths.find((p) => /\.(mp4|mov|m4v|mkv|avi|webm|mts)$/i.test(p)); return v ? openNew(v) : toast('Сюда нужно видео'); }
  if (e.target.closest('#p-chat') && (P || EP)) {   // в чат = референс, не материал и не монтаж; неподходящее не проваливается дальше
    const u = (e.dataTransfer.getData('text/uri-list') || '').split(/\r?\n/).find((x) => /^https?:/.test(x));
    const fs0 = (inner ? [inner] : paths).filter((p) => /\.(mp4|mov|m4v|mkv|avi|webm|mts|jpe?g|png|webp|bmp)$/i.test(p));
    if (fs0.length || u) refAttach([...fs0.map((f) => ({ file: f })), ...(u ? [{ url: u }] : [])]); else toast('Референсом может быть видео, картинка или ссылка');
    return; }
  // 09.12 его «перетащить свой трек на строку музыки»: звук или видео со звуком на A2 = музыка ролика (с отменой)
  if (P && e.target.closest('#t-mus, .hd[data-tr="mus"]')) { const f = inner || paths[0]; if (!f) return; if (!/\.(mp3|wav|m4a|aac|flac|ogg|opus|mp4|mov|m4v|mkv|webm)$/i.test(f)) return toast('На музыку нужен звук или видео со звуком');
    if (paths.length) await importFiles(paths); const m = MEDIA_L.find((q) => q.ok && q.path === f) || MEDIA_L.find((q) => q.ok && q.name.toLowerCase() === base(f).toLowerCase());
    if (!m || m.main) return toast('Это видео ролика, его звук уже голос');
    const before = snapshot(), n = applyOps([{ op: 'music_file', file: m.name }]); if (n) { hist.push(before); fut = []; tools(); draw(); prop(); toast('Музыка: ' + m.name.replace(/\.[^.]+$/, '')); } return; }
  const inBin = !!e.target.closest('#bin, #p-proj');
  if (paths.length) await importFiles(paths);
  if (inBin) return;
  const auds = (inner ? [inner] : paths).filter((p) => AUD.test(p));   // звук на таймлайн или экран = свободный звук там, где отпустил (на экран: на плейхеде, A3)
  if (P && auds.length) { const onT = !!e.target.closest('#tline'), r = $('tline').getBoundingClientRect(), t = onT ? Math.max(0, (e.clientX - r.left) / pps) : st, L = onT ? Math.max(3, Math.min(15, laneAtY(e.clientY))) : 3;
    for (const f of auds) await soundAt(f, t, L); return; }
  // 12.12 его «вставить вообще всё, что угодно… свою картинку… базово, как в Premiere или CapCut»: картинки и видео из проводника и из «Проекта»
  // встают вставкой там, где отпустил, на дорожку под мышью (занято = выше); на экран = на плейхеде; несколько файлов = друг за другом
  if (P) { const vis = (inner ? [inner] : paths).filter((p) => VIS.test(p)); if (!vis.length) return;
    const onT = !!e.target.closest('#tline'), r = $('tline').getBoundingClientRect(); let t = onT ? Math.max(0, (e.clientX - r.left) / pps) : st; const L = onT ? Math.max(2, laneV(e.clientY, vRects())) : 2;
    for (const f of vis) { const q = await insertAt(f, t, L); if (q) t = q.e; } return; }
  const v = inner || paths.find((p) => /\.(mp4|mov|m4v|mkv|avi|webm|mts)$/i.test(p)); if (!v) return;
  if (EP) return addVideo(v);
});
$('export').insertAdjacentHTML('beforebegin', `<button class="setb newb" id="newb" title="Создать новый проект: название, папка, формат">${I.plus}Новый проект</button>`);
$('newb').onclick = () => openNew();
$('newb').insertAdjacentHTML('beforebegin', `<button class="setb homeb" id="homeb" title="Все проекты: предокно">${SVG('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>')}Все проекты</button>`);
$('homeb').onclick = openHome;
addEventListener('beforeunload', () => { if (P && hist.length) saveNow(); });
addEventListener('resize', () => { if (P && !$('s-studio').hidden) { draw(); frame(); } });   // fitCap заново под новый размер кадра
// Высота таймлайна как панель в Premiere: тянуть границу над инструментами (двойной щелчок: побольше / как было). Дорожки растут вместе с панелью.
const tlz = document.querySelector('.tlz');
// 09.12 его «важно, чтобы пропорции всегда сохранялись»: высота хранится долей окна (odna-tlhr), верху (чат, проекты) не меньше 38 % окна
// (шапка 52 + граница 12 + инструменты 55 = 119; при 32 % чату на 980×680 оставалась полоска, разбор Gemini 09.12)
const tlMax = () => Math.max(220, Math.round(innerHeight - 119 - Math.max(260, innerHeight * 0.38)));
function setTlh(h) {
  h = Math.round(Math.min(tlMax(), Math.max(220, h)));
  requestAnimationFrame(ghostTracks); tlz.style.height = h + 'px'; tlz.style.setProperty('--tk', Math.min(2.4, Math.max(0.8, (h - 90) / 234)).toFixed(3));
  if (P && !$('s-studio').hidden) draw(); return h;
}
let tlr = parseFloat(ls('odna-tlhr')) || Math.min(0.55, Math.max(0.25, parseFloat(ls('odna-tlh')) / (screen.availHeight || 1000))) || 0.36, tlh = 0;   // старое odna-tlh в px сохранялось на полном экране
const tlDef = () => Math.round(innerHeight * 0.36);
const keepTlh = () => { tlr = tlh / innerHeight; ls('odna-tlhr', tlr.toFixed(4)); };
tlh = setTlh(tlr * innerHeight);
$('grip').addEventListener('pointerdown', (e) => {
  const y0 = e.clientY, h0 = tlh;
  const mv = (ev) => { tlh = setTlh(h0 + (y0 - ev.clientY)); };
  try { $('grip').setPointerCapture(e.pointerId); } catch (_) {}
  $('grip').addEventListener('pointermove', mv);
  $('grip').addEventListener('pointerup', () => { $('grip').removeEventListener('pointermove', mv); keepTlh(); }, { once: true });
});
$('grip').addEventListener('dblclick', () => { tlh = setTlh(tlh < tlMax() - 20 ? tlMax() : tlDef()); keepTlh(); });
addEventListener('resize', () => { tlh = setTlh(tlr * innerHeight); hdw = setHdw(hdw); });   // доля, а не прошлые пиксели: окно меньше и снова больше = тот же вид
// Ширина шапки дорожек как в Premiere (08.12 его слова: «чтобы я мог налево, слева направо его подвинуть»): граница справа от шапки тянется,
// ширина запоминается. Узкая шапка прячет слово дорожки, плашка V1 и кнопки остаются (studio.css, @container)
// сохранённая ширина остаётся как есть, на деле шапка не шире 36 % таймлайна (широкая шапка из большого окна не съедает дорожки в маленьком)
const HDW0 = 220, setHdw = (w) => { w = Math.round(Math.min(300, Math.max(148, w))); tlz.style.setProperty('--hdw', Math.round(Math.max(148, Math.min(w, (tlz.clientWidth || innerWidth) * 0.36))) + 'px'); if (P && !$('s-studio').hidden) draw(); return w; };
let hdw = 0; try { hdw = parseFloat(localStorage.getItem('odna-hdw')) || 0; } catch (_) {}
hdw = setHdw(hdw || HDW0);
const saveHdw = () => { try { localStorage.setItem('odna-hdw', hdw); } catch (_) {} };
$('vgrip').addEventListener('pointerdown', (e) => {
  const x0 = e.clientX, w0 = Math.round($('labs').getBoundingClientRect().width), g = $('vgrip'), mv = (ev) => { hdw = setHdw(w0 + ev.clientX - x0); };   // от видимой ширины: сохранённая могла быть зажата пределом
  try { g.setPointerCapture(e.pointerId); } catch (_) {} g.classList.add('on'); g.addEventListener('pointermove', mv);
  const end = () => { g.removeEventListener('pointermove', mv); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => g.removeEventListener(t, end)); g.classList.remove('on'); saveHdw(); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => g.addEventListener(t, end));
});
$('vgrip').addEventListener('dblclick', () => { hdw = setHdw(HDW0); saveHdw(); });
// Окно экспорта, как в CapCut (08.12 его «сразу начинает собирать… не даёт выбрать настройки, в каком ты хочешь, куда ты хочешь»):
// имя, папка, качество, субтитры отдельным файлом. Выбор запоминается (кроме имени). Файл с таким именем не затирается: будет «… 2»
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="xsheet" hidden><div class="sbox xbox" role="dialog" aria-label="Экспорт">
  <div class="shd"><b>Экспорт</b><button class="link" id="xs-x">Отмена</button></div>
  <label class="xrow"><span>Название</span><input id="xs-name" spellcheck="false"></label>
  <div class="xrow"><span>Папка</span><div class="xdir"><b id="xs-dir"></b><button class="ghost sm" id="xs-pick">Изменить…</button></div></div>
  <div class="xrow"><span>Качество</span><div class="seg" id="xs-q"><button data-q="1080">1080p · полное</button><button data-q="720">720p · файл меньше</button></div></div>
  <div class="xrow"><span>Субтитры отдельным файлом</span><button class="sw" id="xs-srt" aria-pressed="false" title="Файл .srt рядом с роликом (для YouTube). В самом ролике субтитры есть всегда"></button></div>
  <p class="m" id="xs-info"></p><p class="m xwarn" id="xs-warn" hidden></p>
  <button class="pick" id="xs-go">${I.exp}Экспортировать</button></div></div>`);
const xs = { q: ls('takt-xq') === '720' ? '720' : '1080', srt: ls('takt-xsrt') === '1', dir: '' };
const dirOf = (f) => String(f || '').replace(/[\\/][^\\/]*$/, '');
async function xsUI() {
  $('xs-dir').textContent = xs.dir; $('xs-dir').title = xs.dir;
  $('xs-q').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === xs.q)); $('xs-srt').setAttribute('aria-pressed', xs.srt);
  const [w, h] = P.fmt === '16:9' ? [1920, 1080] : [1080, 1920], k = xs.q === '720' ? 720 / 1080 : 1;
  $('xs-info').textContent = `${P.fmt === '16:9' ? 'Горизонтальный' : 'Вертикальный'} ${P.fmt} · ${Math.round(w * k)}×${Math.round(h * k)} · 25 к/с · MP4 · ${fmt(total())}`;
  const nm = cleanName($('xs-name').value), f = xs.dir + '\\' + nm + '.mp4', ex = nm && await window.api.exists(f);
  $('xs-warn').hidden = !ex; $('xs-warn').textContent = ex ? 'Файл с таким именем уже есть: новый ляжет рядом с номером, старый не затрётся' : '';
}
const cleanName = (v) => String(v || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\.mp4$/i, '').trim();
async function exportIt() {
  if (exporting || analyzing || !P) return;   // пока меняется формат или идёт разбор, рабочее видео перезаписывается: сборка с ним упадёт
  splay(false);
  const d0 = ls('takt-xdir');
  xs.dir = d0 && await window.api.exists(d0) ? d0 : dirOf(P.source) || dirOf(P.work);   // запомненной папки больше нет: рядом с видео
  $('xs-name').value = (P.name || String(P.work || '').split(/[\\/]/).pop().replace(/^_|\s*работа$/g, '')) + ' монтаж' + (P.fmt === '16:9' ? ' 16x9' : '');
  await xsUI(); $('xsheet').hidden = false; $('xs-name').focus(); $('xs-name').select();
}
$('xs-name').oninput = () => xsUI();
$('xs-q').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) { xs.q = b.dataset.q; ls('takt-xq', xs.q); xsUI(); } };
$('xs-srt').onclick = () => { xs.srt = !xs.srt; ls('takt-xsrt', xs.srt ? '1' : '0'); xsUI(); };
$('xs-pick').onclick = async () => { const d = await window.api.pickDir(xs.dir); if (d) { xs.dir = d; ls('takt-xdir', d); xsUI(); } };
$('xsheet').onclick = (e) => { if (e.target.id === 'xsheet' || e.target.id === 'xs-x') $('xsheet').hidden = true; };
$('xs-name').onkeydown = (e) => { if (e.key === 'Enter') $('xs-go').click(); if (e.key === 'Escape') $('xsheet').hidden = true; };
$('xs-go').onclick = () => { const nm = cleanName($('xs-name').value); if (!nm) return $('xs-name').focus(); $('xsheet').hidden = true; runExport({ name: nm, dir: xs.dir, q: xs.q, srt: xs.srt }); };
async function runExport(exp) {
  if (exporting || analyzing || !P) return;
  exporting = true; splay(false); clearSel(); draw(); $('export').disabled = true; setTab('prop');
  $('p-prop').innerHTML = `<h2 id="x-title">Собираю ролик</h2><p class="m">Можно свернуть окно: скажу, когда будет готово</p><div class="track"><i id="x-fill" style="width:3%"></i></div><button class="link" id="x-cancel" style="align-self:flex-start">Отменить</button>`;
  $('x-cancel').onclick = () => window.api.cancel();
  await saveNow();   // в проект идёт всё, со скрытыми дорожками; сборка берёт свой снимок
  const r = await window.api.export({ gstyle: gsOf(), fmt: P.fmt, work: P.work, source: P.source, pieces: P.pieces, subs: P.subs, music: P.music, style: P.style, outs: outs(), inserts: (P.inserts || []).filter((q) => q && !outs().ins_off.includes(insTr(q))), sounds: P.sounds || [], nosrc: !!P.nosrc, key: P.key || null, cc: P.cc || null, voice: P.voice || null, look: P.look || null, speed: P.speed || 1, exp });
  exporting = false; $('export').disabled = false;
  if (r.cancelled) return prop();
  if (r.out) { await shotThumb(); window.api.learn(P.work, P.name || '', JSON.parse(snapshot()), chatLog.filter((m) => m.who === 'me').map((m) => m.text)).then((L) => { if (L && L.length) toast(`Takt запомнил твои правки: ${L.length}. Список в «Настройках»`); });   // shortcut: просьбы только этого открытия проекта, чат не хранится в проекте
    out = r.out; $('video').src = url(out); document.querySelector('#s-done .sub').textContent = `${base(out)} · папка ${base(dirOf(out))}`; $('s-done').classList.toggle('w169', P.fmt === '16:9'); document.title = 'done'; $('again').textContent = 'Вернуться в редактор'; show('done'); window.OBOI.done(P.by || curBrain()); return; }   // 12.12 на ролике сидит нейросеть, которая монтировала (старые проекты: выбранная)
  fail(r);
}
$('export').onclick = exportIt;
$('again').onclick = () => { $('video').pause(); if (P && $('again').textContent === 'Вернуться в редактор') { $('video').removeAttribute('src'); $('video').load(); show('studio'); draw(); return; } $('video').removeAttribute('src'); $('video').load(); file = null; openHome(); };

// ---------- запуск для проверок ----------
const studio_ = Q.get('studio');
if (studio_) (async () => { const r = await window.api.project(studio_); if (r.error) return fail(r); openStudio(r); })();
if (Q.get('auto')) (async () => {
  if (Q.get('fmt')) ls('takt-fmt', Q.get('fmt'));   // проверка без рук в нужном формате
  const v = Q.get('auto'), np = await window.api.projNew(v.replace(/[\\/][^\\/]*$/, ''), base(v).replace(/\.[^.]+$/, '') + ' проект', fmt0());   // как человек: новый проект рядом с видео, видео в него
  if (np.error) return fail(np); await openWork(np.work); await addVideo(v);
  if (!P) return fail({ error: $('chat').innerText.slice(-300) || 'разбор не удался' });
  if (Q.get('fix')) {   // правки «как человек»: текст и выделение первого субтитра, крупность второго куска, последний кусок вырезан, стиль, музыка тише
    P.subs[0].t = 'Проверка правки'; P.subs[0].acc = true; P.pieces[1].z = P.pieces[1].z > 1.01 ? 1 : 1.3;
    setSel([{ k: 'clip', i: P.pieces.length - 1 }]); remove(); P.style = 'glow'; if (P.music) P.music.vol = 20; draw();
  }
  if (Q.get('stop')) { document.title = 'done'; return; }
  runExport(null);
})();

if (!Q.get('demo') && !studio_ && !Q.get('auto')) openHome();   // обычный запуск: предокно
window.OBOI.init({ mascot, brain: curBrain }); oboi();   // 09.12 живой фон чата (ui/oboi.js)
window.Studio = { musState: () => (P && P.music ? { ...P.music, bounds: musBounds(), active: musActive(), tt: musTT(st), ct: +mus.currentTime.toFixed(2), playing: !mus.paused, wave: !!musWave } : null), vext: (f) => voiceExt(f), sfxState: () => ({ n: SFXL.length, ev: sfxEvents().map((e) => ({ t: +e.t.toFixed(2), name: e.x.name, role: e.x.role, g: e.x.g || 0, auto: !!e.x.auto })), played: sfxPlayed, ctx: context().split(String.fromCharCode(10)).find((l) => l.startsWith('Звуки')) }), pick: (k, i) => { select(k, i); setTab('prop'); prop(); }, gfxState: () => ({ sel, st, g: (P.inserts || []).map((q, i) => q && q.kind === 'gfx' ? { i, s: q.s, e: q.e, gx: q.gx || 0, gy: q.gy || 0 } : null).filter(Boolean), paused: sv.paused }), seek: (t) => seek(t), voiceState: () => ({ video: P.video, vstudio: P.vstudio, voice: P.voice, g: P.pieces.map((p) => p.g || 0), gain: [...GN.values()].map((g) => +g.gain.value.toFixed(2)), ctx: context().split(String.fromCharCode(10)).find((l) => l.startsWith('Голос')), panel: ($('p-prop').querySelector('h2') || {}).textContent, mus: [musL, voiceL, !!musWave], musv: +mus.volume.toFixed(3), musOn: !mus.paused, msg: ($('v-stm') || {}).textContent }), play: splay, mascot: (k) => mascot(k), exportTo: (dir, name, q = '720') => runExport({ name, dir, q, srt: false }), keys: () => KM, importFiles, delMedia, mediaUI, cap: capHTML, fit: fitCap, empty: openHome, create: (f, o = {}) => addVideo(f, { steps: runPrefs().steps, ...o }), home: openHome, newp: async (dir, name, fmt) => { const r = await window.api.projNew(dir, name, fmt); if (!r.error) await openWork(r.work); return r; }, newSheet: openNew, analyzing: () => analyzing, progress, sheet: openSheet, theme: setTheme, brain: (k) => (k ? (ls('odna-brain', k), brainUI()) : curBrain()), hdw: (w) => (w == null ? hdw : (hdw = setHdw(w))), open: openStudio, exporting: () => exporting, dbg: () => ({ st, P, at: at(st), starts: starts(), cur: sv.currentTime, seeking: sv.seeking, sel, selS, tool, pps, fit: fitPps(), outs: outs(), muted: sv.muted }), seek: (t) => seek(t), ops: (o) => { const n = applyOps(o); keyUI(); draw(); frame(); return n; }, rgNew: async (reset = true) => { await rmetaLoad(); if (reset) rgReset(); }, sbOpen: async () => { if (await sbGet()) sbOpen(); return !!SB; }, sbMake: (o) => sbMake(o), shots: (L) => screenShots(L, ''), gfxSafe: (x) => (gfxSafe(x), x), ref: (L) => refAttach(L.map((f) => (/^https?:/.test(f) ? { url: f } : { file: f }))) };
}


/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Вкладка «Инструменты», вторая часть (14.11.2026, его «да, делай» по макету TRF8xbVkKCCsL4Z8ajb7TL):
 * три колонки без дыр (слева прекомпозиции, шейк, клик-эффекты; посередине плавность, ключи, стекло и буфер; справа якорь и счётчик),
 * превью шейка и клик-эффектов в подсказке, счётчик, ключи (растянуть, лесенка, цикл), жидкое стекло, вставка из буфера.
 * Грузится после extras.js (берёт window.ccTool, add, esc, look, path, os, fs, execFile). Движок: host/tools.jsx (cct_*). */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const tl = document.querySelector('[data-pane="tools"] .tl');
  if (!tl || !window.ccTool) return;
  const SV = (p, extra) => `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"${extra || ''}>${p}</svg>`;
  const ib = (id, svg, tip, cls, pv) => `<button class="ib${cls ? ' ' + cls : ''}" id="${id}" data-tip="${tip}"${pv ? ` data-pv="${pv}"` : ''}>${svg}</button>`;
  const accent = () => { const v = getComputedStyle(document.documentElement).getPropertyValue('--a-rgb').split(',').map((x) => +x.trim()); return v.length === 3 && v.every((x) => x >= 0) ? '#' + v.map((x) => x.toString(16).padStart(2, '0')).join('') : '#ffffff'; };
  async function run(label, fn, args, say) {
    try { const r = await window.ccTool(fn, args); for (const n of (r && r.notes) || []) add('hint', esc(n)); return r; }   // 15.11 его слова: «в чат отправляется сдвинул, раздвинул ключи… убрать»: в чат только ошибки и предупреждения
    catch (e) { add('msg err', esc(label + ': ' + e.message)); return null; }
  }

  /* ---------- превью в подсказке: короткая анимация того, что сделает кнопка ---------- */
  const PX = Array.from({ length: 160 }, (_, i) => `<i style="animation-delay:${((i * 37) % 90) / 100}s"></i>`).join('');   // 16×10 блоков
  const SHF = '<em class="shf"><i></i><i></i><i></i><i></i></em>';
  // 14.11 ночь его слова: «изображения… не очень понятны… чтобы наглядно было, как это будет выглядеть». Настоящие ролики из AE (assets/pv/<ключ>.webm,
  // эффект на одной картине, 256×144); нет ролика = прежняя CSS-анимация
  let PV = new Set();
  try { PV = new Set(fs.readdirSync(path.join(path.dirname(decodeURIComponent(location.pathname).replace(/^\/(\w:)/, '$1')), 'assets', 'pv')).map((f) => f.replace(/\.webm$/, ''))); } catch (e) {}
  const pvVideo = (k) => PV.has(k) ? `<div class="tpv tpv-vid"><video src="assets/pv/${k}.webm" autoplay loop muted playsinline></video></div>` : '';
  // 15.11 его слова: «инструкции в нашем стиле… максимально просто, чтобы сразу понял суть». У кнопок ключей в подсказке мини-таймлайн: ромбы-ключи двигаются так, как сделает кнопка
  const KT = '<span class="kt"><i></i><i></i><i></i><b></b></span>', KR = '<span class="kr"><em></em></span><span class="kr"><em></em></span><span class="kr"><em></em></span>';
  const KEYPV = { 'k-wide': KT, 'k-narrow': KT, 'k-first': KT, 'k-last': KT, 'k-cti': KT, 'k-stgA': KR, 'k-stgD': KR, 'k-stgR': KR };
  // 23.11 его слова: «навожусь на превью, и мне вообще непонятно, что они делают». Повтор анимации наглядно: сверху квадрат двигается так,
  // как будет двигаться слой; под ним график: сплошная линия = твоя анимация между двумя ключами, пунктир = что будет после последнего ключа;
  // по графику идёт линия времени. Один цикл 3 с: 0–1 с твоя анимация, дальше повтор
  const LOOP_PATH = {
    cycle: 'M60 22 L60 66 C78 66 88 22 108 22 L108 66 C126 66 136 22 156 22',
    ping: 'M60 22 C78 22 88 66 108 66 C126 66 136 22 156 22',
    cont: 'M60 22 L90 -8',
  };
  const loopPV = (m) => `<div class="tpv tpv-loop tpv-l-${m}"><svg viewBox="0 0 168 96">
    <rect class="lp-track" x="8" y="80" width="152" height="10" rx="5"/><rect class="lp-obj" x="0" y="80" width="10" height="10" rx="3"/>
    <path class="lp-grid" d="M12 66H160M12 22H160"/>
    <path class="lp-own" d="${m === 'cont' ? 'M12 66 L60 22' : 'M12 66 C30 66 40 22 60 22'}"/>
    <path class="lp-loop" d="${LOOP_PATH[m]}"/>
    <rect class="lp-key" x="8.5" y="62.5" width="7" height="7" rx="1.2" transform="rotate(45 12 66)"/><rect class="lp-key" x="56.5" y="18.5" width="7" height="7" rx="1.2" transform="rotate(45 60 22)"/>
    <line class="lp-ph" x1="12" y1="6" x2="12" y2="74"/></svg></div>`;


  // 23.11 его слова: «в баунсах… предпоказ, чтобы понятней; в текст… в стекло». Баунс: слева график значения во времени (пунктир = место ключа),
  // справа квадрат двигается, растёт или крутится по тому же графику. Кадры анимации считаются из той же кривой, что и график
  const bnCurve = {
    elastic: (u) => u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-8 * u) * Math.cos(8 * Math.PI * u),   // как в AE по умолчанию (частота 2, затухание 4) на 2 с превью
    bounce: (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375; return n * (u -= 2.625 / d) * u + 0.984375; },
  };
  const bnAt = (kind, t) => t < 0.08 ? 0 : t > 0.86 ? 1 : bnCurve[kind]((t - 0.08) / 0.78);   // цикл: пауза, баунс, держит место
  const BN_TF = { pos: (p) => `translateY(${(-p * 52).toFixed(1)}px)`, scale: (p) => `scale(${(0.2 + 0.8 * p).toFixed(3)})`, rot: (p) => `rotate(${(-(1 - p) * 150).toFixed(1)}deg)` };
  (() => {   // кадры @keyframes один раз
    let css = '';
    for (const kind of Object.keys(bnCurve)) for (const prop of Object.keys(BN_TF)) {
      css += `@keyframes bn-${prop}-${kind}{`; for (let i = 0; i <= 100; i += 2) css += `${i}%{transform:${BN_TF[prop](bnAt(kind, i / 100))}}`; css += '}';
    }
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  })();
  const bnPath = (kind) => { let d = ''; for (let i = 0; i <= 100; i += 1) d += (i ? 'L' : 'M') + (6 + i * 0.94).toFixed(1) + ' ' + (78 - bnAt(kind, i / 100) * 52).toFixed(1); return d; };
  const bnPV = (prop, kind) => { const pr = prop === 'sel' ? 'pos' : prop;
    return `<div class="tpv tpv-loop tpv-bn"><svg viewBox="0 0 168 96">
    <path class="lp-grid" d="M6 78H100"/><path class="bn-tgt" d="M6 26H100"/><path class="lp-own" d="${bnPath(kind)}"/>
    <line class="lp-ph bn-ph" x1="6" y1="10" x2="6" y2="86"/>
    <rect class="bn-stage" x="112" y="8" width="50" height="80" rx="8"/>${pr === 'pos' ? '<path class="bn-tgt" d="M118 26H156"/>' : ''}
    <rect class="bn-obj bn-${pr}" x="${pr === 'pos' ? 131 : 125}" y="${pr === 'pos' ? 72 : 36}" width="${pr === 'pos' ? 12 : 24}" height="${pr === 'pos' ? 12 : 24}" rx="${pr === 'pos' ? 3 : 5}" style="animation-name:bn-${pr}-${kind}"/></svg></div>`; };
  // «Разбить текст»: пунктирная рамка у каждого куска = свой слой, куски появляются по очереди
  const SP_TXT = { chars: [['П', 'р', 'и', 'в', 'е', 'т']], words: [['Новый', 'ролик']], lines: [['Новый ролик'], ['уже вышел']] };
  const spPV = (m) => { let i = 0; return `<div class="tpv tpv-sp tpv-sp-${m}"><div class="sp-w">${SP_TXT[m].map((ln) => `<div>${ln.map((x) => `<i style="--i:${i++}">${x}</i>`).join(m === 'chars' ? '' : ' ')}</div>`).join('')}</div></div>`; };
  // «Жидкое стекло»: форма и оттенок поверх живого фона (полосы едут под стеклом)
  const glPV = (shape, tone) => `<div class="tpv tpv-gl tpv-gl-${tone}"><div class="gl-bg"></div><div class="gl-sh gl-${shape} gl-${tone}"></div></div>`;
  const curOn = (id, attr, d) => { const b = document.querySelector('#' + id + ' .on'); return b ? b.dataset[attr] : d; };
  const PV2 = (k) => {
    let m;
    if ((m = /^bn-(pos|scale|rot|sel)$/.exec(k))) return bnPV(m[1], curOn('tBnK', 'k', 'elastic'));
    if ((m = /^bn-(elastic|bounce)$/.exec(k))) return bnPV(curOn('tBnP', 'p', 'pos'), m[1]);
    if ((m = /^sp-(chars|words|lines)$/.exec(k))) return spPV(m[1]);
    if ((m = /^gl-(pill|card|circle)$/.exec(k))) return glPV(m[1], curOn('tGlT', 't', 'light'));
    if ((m = /^gl-(light|dark)$/.exec(k))) return glPV(curOn('tGlS', 's', 'pill'), m[1]);
    if (k === 'gl-make') return glPV(curOn('tGlS', 's', 'pill'), curOn('tGlT', 't', 'light'));
    return '';
  };
  const LOOPK = { 'k-cycle': 'cycle', 'k-ping': 'ping', 'k-cont': 'cont' };
  window.ccPreviewHTML = (k) => PV2(k) || (LOOPK[k] ? loopPV(LOOPK[k]) : '') || pvVideo(k) || (KEYPV[k] ? `<div class="tpv tpv-key tpv-${k}">${KEYPV[k]}</div>` : '') || `<div class="tpv tpv-${k}">` + ({
    // превью шейка: кадр-картинка с полосами, рывок вниз-вверх с размытием, у вида своя добавка (CSS .tpv-sh-*)
    'sh-basic': SHF, 'sh-quick': SHF, 'sh-wave': SHF, 'sh-wave2': SHF, 'sh-warp': SHF, 'sh-lens': SHF, 'sh-bin': SHF, 'sh-bout': SHF, 'sh-sqy': SHF, 'sh-sqx': SHF,
    'clk-ripple': '<span class="dt"></span>', 'clk-pixel': `<span class="px">${PX}</span>`,
  }[k] || '') + '</div>';

  /* ---------- новые карточки ---------- */
  const card = (cls, title, html) => { const s = document.createElement('section'); s.className = 'tl-card ' + cls; s.innerHTML = `<h4>${title}</h4>` + html; return s; };
  const click = card('tl-click', 'Клик-эффекты', `
    <div class="ib-row">${ib('tClkWave', SV('<circle cx="9" cy="9" r="2.6"/><circle cx="9" cy="9" r="6.4" opacity=".5"/>'), 'Волна от клика', '', 'clk-ripple')}
      ${ib('tClkPx', '<svg viewBox="0 0 18 18" fill="currentColor"><rect x="3" y="3" width="3" height="3"/><rect x="7.5" y="3" width="3" height="3" opacity=".45"/><rect x="12" y="3" width="3" height="3"/><rect x="3" y="7.5" width="3" height="3" opacity=".45"/><rect x="7.5" y="7.5" width="3" height="3"/><rect x="12" y="7.5" width="3" height="3" opacity=".45"/><rect x="3" y="12" width="3" height="3"/><rect x="7.5" y="12" width="3" height="3" opacity=".45"/><rect x="12" y="12" width="3" height="3"/></svg>', 'Проявить пикселями', '', 'clk-pixel')}
      ${ib('tClkClear', SV('<path d="M4 5h10M7 5V3.5h4V5M5.5 5l.7 9.5h5.6l.7-9.5"/>'), 'Убрать клики')}</div>
    <div class="tl-sl"><span>Размер</span><input type="range" id="tClkSize" min="10" max="100" value="100"><output id="tClkSizeV">100</output></div>
    <div class="clk-f"><label data-tip="Цвет волны и пикселей"><input type="color" id="tClkCol" value="#ffffff"></label><label><span>Время</span><input class="tk-in" id="tClkDur" value="2,5 с" data-tip="Сколько расходится волна: 0,5–10 с"></label></div>
    <div class="tl-foot">В плейхед, на выделенный слой или в центр</div>`);
  // 14.11 ночь его слова: «много ключей… хочу, чтобы время между ними стало больше… чтобы сразу было понятно… от playhead, что это значит, не понимаю… лупы понятнее».
  // Всё словами: «Раздвинуть / Сдвинуть», что стоит на месте, повтор с примером в подсказке
  const keys = card('tl-keys', 'Ключи', `
    <div class="kx-l">Выдели ключи и раздвинь или сдвинь</div>
    <div class="kx-row"><button class="kx" id="tKWide" data-pv="k-wide" data-tip="Раздвинуть: анимация станет медленнее">${'<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9H2M5 6 2 9l3 3M11 9h5M13 6l3 3-3 3"/></svg>'}Раздвинуть</button>
      <button class="kx" id="tKNarrow" data-pv="k-narrow" data-tip="Сдвинуть: анимация станет быстрее">${'<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9h5M4 6l3 3-3 3M16 9h-5M14 6l-3 3 3 3"/></svg>'}Сдвинуть</button>
      <label class="kx-x" data-tip="Во сколько раз раздвинуть или сдвинуть"><span>×</span><input class="tk-in" id="tStr" value="1,25"></label></div>
    <div class="kx-l">Что стоит на месте</div>
    <div class="seg3" id="tKAnch"><button class="on" data-a="first" data-pv="k-first" data-tip="Первый ключ на месте">Первый ключ</button><button data-a="last" data-pv="k-last" data-tip="Последний ключ на месте">Последний</button><button data-a="cti" data-pv="k-cti" data-tip="Ключи расходятся от линии времени">Линия времени</button></div>
    <div class="ly-row"><div><div class="kx-l">Слои лесенкой</div>
        <div class="tk-row"><input class="tk-in" id="tStep" value="2 к" data-tip="Сдвиг каждого следующего слоя: кадры (к) или секунды (с)">
          <div class="ib-row">${ib('tStgA', SV('<path d="M3 4h5M5 8h5M7 12h5M9 16h5"/>'), 'Сверху вниз: каждый следующий слой позже на шаг')}${ib('tStgD', SV('<path d="M9 4h5M7 8h5M5 12h5M3 16h5"/>'), 'Снизу вверх')}${ib('tStgR', SV('<path d="M6 4h5M3 8h5M9 12h5M5 16h5"/>'), 'Вразброс')}</div></div></div>
    <div><div class="kx-l">Слой</div>
    <div class="ib-row">${ib('tNullP', SV('<rect x="6.5" y="2" width="5" height="5" rx="1"/><path d="M9 7v3M4.5 13.5 9 10l4.5 3.5"/><circle cx="4.5" cy="14.5" r="1.4"/><circle cx="13.5" cy="14.5" r="1.4"/>'), 'Нуль-родитель: нуль в центр выделенных, они к нему привязаны')}${ib('tTrimK', SV('<path d="M5 3v12M13 3v12M5 9h8"/><path d="M3 7l2 2-2 2M15 7l-2 2 2 2"/>'), 'Обрезать слой по первому и последнему ключу')}${ib('tRound', SV('<path d="M4.5 14V9a4 4 0 0 1 4-4H14" stroke-width="3.2"/>'), 'Круглые концы и углы у обводок шейпа')}${ib('tPathN', SV('<path d="M3 13 9 4l6 9z" opacity=".55"/><rect x="1.6" y="11.6" width="2.8" height="2.8"/><rect x="7.6" y="2.6" width="2.8" height="2.8"/><rect x="13.6" y="11.6" width="2.8" height="2.8"/>'), 'Нули из пути: выдели путь маски или шейпа, точки потянутся нулями')}</div></div>
    <div class="dr-box"><div class="kx-l" data-tip="Мягкий дрейф выделенных слоёв">Покачивание</div><div class="dr-row">
      <div class="tl-sl dr-sl"><span>Сила</span><input type="range" id="tDrA" min="2" max="80" value="14" data-tip="На сколько точек слой уходит от места"><output id="tDrAV">14</output><span>Скорость</span><input type="range" id="tDrF" min="1" max="30" value="5" data-tip="Сколько раз в секунду меняет направление"><output id="tDrFV">0,5</output></div><div class="ib-row">${ib('tDrGo', SV('<path d="M4 9.5 7.5 13 14 5"/>', ' stroke-width="1.8"'), 'Покачать выделенные слои', 'pri')}${ib('tDrOff', SV('<path d="M4 5h10M7 5V3.5h4V5M5.5 5l.7 9.5h5.6l.7-9.5"/>'), 'Убрать покачивание')}</div></div></div></div>
    <div class="kx-l">Повтор анимации</div>
    <div class="seg4"><button id="tLoopC" data-pv="k-cycle" data-tip="По кругу: после последнего ключа снова с начала">По кругу</button><button id="tLoopP" data-pv="k-ping" data-tip="Туда-обратно: вперёд, назад и снова вперёд">Туда-обратно</button><button id="tLoopN" data-pv="k-cont" data-tip="Продолжить: дальше с той же скоростью">Продолжить</button><button id="tLoopOff" data-tip="Убрать повтор с выделенных свойств">Снять</button></div>
`);   // 23.11 его слова: «опять пространство незанятое»: покачивание из «Баунса» сюда, колонки снова одной высоты   // 23.11 его «все шесть» из подборки по соседним панелям   // 23.11 его слова: «баунсер должен быть как на скриншоте, прототип этого плагина» (BOUNCr: свойство, вид, Bounce It, ползунки на слое)
  const count = card('tl-count', 'Счётчик', `
    <div class="cnt" id="tCnt" data-tip="Щёлкни: проиграть">12 500 ₽</div>
    <div class="cnt-f3"><label><span>От</span><input class="tk-in" id="tCFrom" value="0"></label><label><span>До</span><input class="tk-in" id="tCTo" value="12500"></label><label><span>Время</span><input class="tk-in" id="tCDur" value="1,2 с"></label></div>
    <div class="cnt-ps"><input class="tk-in" id="tCPre" value="" placeholder="Перед" data-tip="Текст перед числом"><div class="cur-row" id="tCur">${[['₽', 'Рубль'], ['$', 'Доллар'], ['€', 'Евро'], ['₸', 'Тенге'], ['смн', 'Сомони'], ['£', 'Фунт']].map(([c, n]) => `<button class="cur" data-c="${c}" data-tip="${n}">${c}</button>`).join('')}</div><input class="tk-in" id="tCSuf" value="₽" placeholder="После" data-tip="Текст после числа: валюта или своё"></div>
    <div class="sp-row"><button class="cur sp on" id="tCThou" data-tip="Пробел между тысячами: щёлкни, чтобы убрать">12 500</button><button class="cur sp on" id="tCGap" data-tip="Пробел перед знаком валюты: щёлкни, чтобы убрать">500 ₽</button>${ib('tCGo', SV('<path d="M4 9.5 7.5 13 14 5"/>', ' stroke-width="1.8"'), 'Создать счётчик: над выделенным слоем или в центре', 'pri')}</div>`);
  // 23.11 его слова: «не очень нравится жидкое стекло… так много места… что-то туда засунуть»: форма, оттенок, объём линзы и размытие
  // 23.11 его слова: «ключи не будешь менять, добавь bounce там, где крестик, в освободившееся место» = своя карточка под счётчиком
  const bnCard = card('tl-bounce', 'Баунс', `
    <div class="seg4" id="tBnP"><button class="on" data-p="pos" data-pv="bn-pos" data-tip="Позиция выделенных слоёв"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 1.5v11M1.5 7h11M7 1.5 5.3 3.2M7 1.5l1.7 1.7M12.5 7l-1.7-1.7M12.5 7l-1.7 1.7"/></svg><span>Позиция</span></button><button data-p="scale" data-pv="bn-scale" data-tip="Масштаб выделенных слоёв"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="6.5" width="6" height="6" rx="1"/><path d="M8 6l4.5-4.5M8.6 1.5h3.9v3.9"/></svg><span>Масштаб</span></button><button data-p="rot" data-pv="bn-rot" data-tip="Поворот выделенных слоёв"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7a5 5 0 1 1-1.6-3.7"/><path d="M12.3 1.6v2.6H9.7"/></svg><span>Поворот</span></button><button data-p="sel" data-pv="bn-sel" data-tip="Выделенные свойства с ключами"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2.2 11.8 7 7 11.8 2.2 7z"/></svg><span>Свойства</span></button></div>
    <div class="bn-row"><div class="seg3 bn-k" id="tBnK"><button class="on" data-k="elastic" data-pv="bn-elastic" data-tip="Перелёт: проскакивает место и качается к нему"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 11.5C3 11.5 4 2 6.5 2.5S8 8 9.5 7.4 11 5.6 13 6"/></svg><span>Перелёт</span></button><button data-k="bounce" data-pv="bn-bounce" data-tip="Отскок: ударяется и подпрыгивает"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12.5h12"/><path d="M1.5 2.5C2.5 2.5 4 12.5 4 12.5S5.5 6 7 6s3 6.5 3 6.5 .8-3 1.6-3 1.4 3 1.4 3"/></svg><span>Отскок</span></button></div>
      ${ib('tBnGo', SV('<path d="M4 9.5 7.5 13 14 5"/>', ' stroke-width="1.8"'), 'Добавить баунс. Сила, частота и затухание потом ползунками в Effect Controls', 'pri')}${ib('tBnOff', SV('<path d="M4 5h10M7 5V3.5h4V5M5.5 5l.7 9.5h5.6l.7-9.5"/>'), 'Убрать баунс')}</div>`);
  const glass = card('tl-glass', 'Жидкое стекло', `
    <div class="seg3 gl-s" id="tGlS"><button class="on" data-s="pill" data-pv="gl-pill" data-tip="Пилюля: края полностью круглые"><i class="gs gs-pill"></i><span>Пилюля</span></button><button data-s="card" data-pv="gl-card" data-tip="Плашка: мягкие углы"><i class="gs gs-card"></i><span>Плашка</span></button><button data-s="circle" data-pv="gl-circle" data-tip="Круг"><i class="gs gs-circle"></i><span>Круг</span></button></div>
    <div class="gl-tr"><div class="seg3 gl-t" id="tGlT"><button class="on" data-t="light" data-pv="gl-light" data-tip="Светлое стекло"><i class="gs gs-light"></i><span>Светлое</span></button><button data-t="dark" data-pv="gl-dark" data-tip="Тёмное стекло: под светлым фоном"><i class="gs gs-dark"></i><span>Тёмное</span></button></div>${ib('tGlass', SV('<rect x="2.5" y="5" width="13" height="8" rx="3.5"/><path d="M5 7.5h3"/>'), 'Стекло под выделенное или в центр', 'pri', 'gl-make')}</div>
    <div class="tl-sl" data-tip="Насколько стекло выпуклое и гнёт картинку под собой"><span>Объём</span><input type="range" id="tGlL" min="0" max="100" value="50"><output id="tGlLV">50</output></div>
    <div class="tl-sl" data-tip="Размытие под стеклом"><span>Размытие</span><input type="range" id="tGlB" min="0" max="100" value="40"><output id="tGlBV">40</output></div>`);
  const paste = card('tl-paste', 'Из буфера', `
    <div class="ib-row">${ib('tPaste', SV('<rect x="4" y="3.5" width="10" height="12" rx="2"/><path d="M7 3.5V2.5h4v1M7 9h4M9 7v4"/>'), 'Скопированная картинка или SVG встанет в композицию', 'pri')}
      <span class="pst-t"><b>Вставить</b><span>или Ctrl+V</span></span></div>
    <div class="kx-l">Разбить текст</div>
    <div class="seg3 sp-t" id="tSplit"><button data-m="chars" data-pv="sp-chars" data-tip="Каждая буква своим слоем"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3.5" width="3.4" height="7" rx=".8"/><rect x="5.3" y="3.5" width="3.4" height="7" rx=".8"/><rect x="9.6" y="3.5" width="3.4" height="7" rx=".8"/></svg><span>Буквы</span></button><button data-m="words" data-pv="sp-words" data-tip="Каждое слово своим слоем"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4.5" width="5.5" height="5" rx="1"/><rect x="7.5" y="4.5" width="5.5" height="5" rx="1"/></svg><span>Слова</span></button><button data-m="lines" data-pv="sp-lines" data-tip="Каждая строка своим слоем"><svg class="bi" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="2.5" width="12" height="3.6" rx="1"/><rect x="1" y="7.9" width="8.5" height="3.6" rx="1"/></svg><span>Строки</span></button></div>`);   // 14.11 ночь его слова: «много текста… непонятно… попроще: Ctrl+V либо нажми»

  /* ---------- 23.11 его слова: «привести всё к равномерности, пропорциональности… красиво при любых обстоятельствах, при смене положения»:
     узкая карточка (меньше 240 px) получает .tight и перестраивается сама (значки вместо слов, ряды столбиком), без обрезанных «Пи…» ---------- */
  // порог свой у карточки: ширина, при которой слова ещё влезают целиком (замер 23.11 в панели 1160/900/520)
  const TIGHT = { 'tl-glass': 150, 'tl-paste': 150, 'tl-bounce': 300, 'tl-shake': 290, 'tl-count': 280 };
  // 24.11: спрятанная вкладка даёт ширину 0, раньше карточки помечались узкими и первый кадр показа был выше (знакомство ждало рамку)
  const tightRO = new ResizeObserver((es) => { for (const e of es) { if (!e.contentRect.width) continue; const k = [...e.target.classList].find((x) => TIGHT[x]); e.target.classList.toggle('tight', e.contentRect.width < (k ? TIGHT[k] : 240)); } });
  for (const c of [click, keys, count, glass, paste, bnCard]) tightRO.observe(c);   // шейк и остальные из extras.js: ниже, после сборки сетки
  setTimeout(() => { for (const c of tl.querySelectorAll('.tl-card')) tightRO.observe(c); }, 0);

  // 23.11 Todoist «Шейк (Mac): текст впритык к карточке»: у кнопок шейка постоянный отступ (css), а если слово с отступом не влезает,
  // в ряду меньше кнопок (5 → 4 → 3 → 2); последний ряд растягивается на всю ширину (flex), дыр нет
  const shP = document.getElementById('tShakeP');
  let shW = 0;
  // force: из tlFit при пробной ширине (ResizeObserver срабатывает позже, а масштаб вкладки считается по высоте сразу)
  const shFit = (force) => {
    const w = shP ? shP.clientWidth : 0; if (!w || (w === shW && !force)) return; shW = w;
    // ширина слова через Range (scrollWidth не видит правый отступ); вкладка бывает уменьшена transform, делю на её масштаб
    const tight = (b) => { const r = document.createRange(); r.selectNodeContents(b); const s = b.getBoundingClientRect().width / b.offsetWidth || 1; return r.getBoundingClientRect().width / s + 13 > b.clientWidth; };   // отступ 6 + 6 и 1 на округление
    for (const n of [5, 4, 3, 2]) { shP.style.setProperty('--shc', n); if (![...shP.children].some(tight)) break; }
  };
  // 23.11: сетка «Якоря» во всю свободную высоту, кнопки центровки сбоку. Размер скриптом: CSS-сетка считает ширину столбца раньше высоты, и квадрат налезал на кнопки
  const anC = tl.querySelector('.tl-anch'), anG = anC && anC.querySelector('.anch'), anB = anC && anC.querySelector(':scope > .ib-row');
  const anFit = () => {
    if (!anG || !anC.offsetWidth) return;   // вкладка спрятана: размер не сбрасывать, иначе при показе первый кадр выше и рамка прыгает (знакомство ждало лишние 0,2 с)
    const on = !document.documentElement.classList.contains('lay-strip') && tl.classList.contains('tl3') && !tl.classList.contains('tl-narrow');
    if (!on) { anG.style.removeProperty('width'); anG.style.removeProperty('height'); return; }
    const cs = getComputedStyle(anC), h4 = anC.querySelector('h4');
    const h = anC.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - h4.offsetHeight - 13;   // 13 = зазор под заголовком = низ карточки (отступ 12 + рамка): сетка ровно посередине
    const w = anC.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (anB ? anB.offsetWidth : 40) - 14;
    const z = Math.max(150, Math.floor(Math.min(h, w, 260)));
    anG.style.width = anG.style.height = z + 'px';
  };
  if (anC) new ResizeObserver(anFit).observe(anC);

  if (shP) {
    new ResizeObserver(() => shFit()).observe(shP);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { shFit(true); tlFit(); });
  }

  /* ---------- три колонки по макету ---------- */
  const pick = (cls) => tl.querySelector('.' + cls);
  // 14.11 вечер его слова: «всё строго по линии… интервалы везде одинаковые». Сетка 3×2: строки общие для всех колонок, края карточек на одной линии
  const duo = document.createElement('div'); duo.className = 'tl-duo'; duo.appendChild(glass); duo.appendChild(paste);
  const stack = (list) => { const c = document.createElement('div'); c.className = 'tl-col'; for (const el of list) if (el) c.appendChild(el); return c; };
  const cells = [stack([pick('tl-pre'), pick('tl-shake')]), pick('tl-ease'), pick('tl-anch'), stack([click, duo]), keys, stack([count, bnCard])];   // 14.11 ночь: «Ключи» словами выросли, стекло и буфер ушли под клики (там было пусто)
  tl.innerHTML = '';
  tl.classList.add('tl3');
  for (const el of cells) if (el) tl.appendChild(el);
  // 24.11 его слова: «как раньше, панель пропорционально подстраивалась… а здесь отключилось и стало просто пустое пространство».
  // Скрыл одну карточку из пары в столбце: вторая остаётся одна на всю высоту ряда. В каждой карточке место .tl-fill (высоту ряда не задаёт,
  // contain: size): лишняя высота от 64 px = живой предпоказ инструмента (баунс, стекло, ролик шейка и кликов, зона вставки), а у
  // «Прекомпозиций» и «Счётчика» растут сами кнопки и число (.roomy). Замер всех скрытий: scratchpad hm.js / dock-gate «скрыто»
  const FILL = {
    'tl-bounce': () => bnPV(curOn('tBnP', 'p', 'pos'), curOn('tBnK', 'k', 'elastic')),
    'tl-glass': () => glPV(curOn('tGlS', 's', 'pill'), curOn('tGlT', 't', 'light')),
    'tl-shake': () => { let k = 'basic'; try { k = localStorage.getItem('cc.x.shakeKind') || 'basic'; } catch (e) {} return pvVideo('sh-' + k) || pvVideo('sh-basic'); },
    'tl-click': () => pvVideo('clk-ripple'),
    'tl-paste': () => `<button class="pst-zone" data-tip="Скопированная картинка или SVG встанет в композицию">${SV('<rect x="4" y="3.5" width="10" height="12" rx="2"/><path d="M7 3.5V2.5h4v1M7 9h4M9 7v4"/>')}<b>Вставь картинку или SVG</b><span>Ctrl+V</span></button>`,
  };
  const GROW = { 'tl-pre': 1, 'tl-count': 1 };
  const FILL_AT = { 'tl-bounce': '#tBnP', 'tl-paste': ':scope > .ib-row', 'tl-shake': ':scope > .tl-sl', 'tl-click': ':scope > .clk-f', 'tl-pre': ':scope > .ib-row', 'tl-count': ':scope > .cnt', 'tl-glass': ':scope > .tl-sl:last-of-type' };
  for (const [key, sel] of Object.entries(FILL_AT)) {
    const c = tl.querySelector('section.' + key), after = c && c.querySelector(sel);
    if (!after) continue;
    const f = document.createElement('div'); f.className = 'tl-fill'; after.after(f);
    const draw = () => { if (FILL[key] && f.classList.contains('on')) f.innerHTML = FILL[key](); };
    // пустое место не добавляет карточке лишний зазор между элементами (иначе все карточки выше на 8–10 px и вкладка мельче): отступ минус зазор
    const gapOf = () => parseFloat(getComputedStyle(c).rowGap) || 0;
    const shut = (x) => { f.style.marginTop = x ? -gapOf() + 'px' : ''; };
    shut(true);
    new ResizeObserver(() => {
      const open = f.classList.contains('on') || c.classList.contains('roomy');
      const spare = f.clientHeight + (open ? gapOf() : 0), room = c.classList.contains('roomy');
      if (GROW[key]) { const r = (room ? spare * 2 : spare) >= 64; if (r !== room) { c.classList.toggle('roomy', r); shut(!r); } return; }   // в .roomy место делит с кнопками пополам
      const on = spare >= 64;
      if (on !== f.classList.contains('on')) { f.classList.toggle('on', on); shut(!on); if (on) draw(); else f.innerHTML = ''; }
    }).observe(f);
    if (FILL[key]) c.addEventListener('click', (e) => { if (e.target.closest('.tl-fill')) { if (e.target.closest('.pst-zone')) $('tPaste').click(); return; } setTimeout(draw, 0); });   // выбрал вид, форму, свойство: предпоказ следом
  }
  // 23.11 его слова: «где-то прям под завязку, а где-то наоборот»: в «Прекомпозициях» справа было пусто, у значков подписи (в узкой раскладке прячутся) (ищу в сетке: getElementById не видит ещё не вставленные карточки)
  for (const [id, w] of [['tUn', 'Достать'], ['tPreEach', 'По одному'], ['tPreAll', 'Все в один'], ['tClkWave', 'Волна'], ['tClkPx', 'Пиксели']]) { const b = tl.querySelector('#' + id); if (b) { b.classList.add('ib-w'); b.insertAdjacentHTML('beforeend', `<span>${w}</span>`); } }


  /* ---------- клик-эффекты ---------- */
  const clkCol = () => document.documentElement.style.setProperty('--clk', $('tClkCol').value);   // превью в цвет волны
  // 14.11 вечер: цвет и время как у TAKE Tools («можно выбрать цвет… и так далее»), помнятся
  const mem = (id, key) => { try { const v = localStorage.getItem(key); if (v) $(id).value = v; } catch (e) {} $(id).addEventListener('change', () => { try { localStorage.setItem(key, $(id).value); } catch (e) {} }); };
  mem('tClkDur', 'cc.x.clkDur'); mem('tClkSize', 'cc.x.clkSize');
  // 14.11 вечер его слова: «стандартный цвет в зависимости от темы… в дефолтной белый, в розовой розовый». Свой цвет держится до смены темы
  const themeCol = () => { let v = ''; try { v = localStorage.getItem('cc.x.clkCol') || ''; } catch (e) {} $('tClkCol').value = v || accent(); };
  themeCol();
  $('tClkCol').addEventListener('change', () => { try { localStorage.setItem('cc.x.clkCol', $('tClkCol').value); } catch (e) {} });
  if ($('themes')) $('themes').addEventListener('click', (e) => { if (!e.target.closest('.swatch')) return; try { localStorage.removeItem('cc.x.clkCol'); } catch (er) {} setTimeout(() => { themeCol(); clkCol(); }, 0); });
  clkCol(); $('tClkCol').addEventListener('input', clkCol);
  const sz = () => +$('tClkSize').value;
  $('tClkSizeV').textContent = $('tClkSize').value;
  $('tClkSize').addEventListener('input', () => { $('tClkSizeV').textContent = $('tClkSize').value; });
  const clk = (kind, label) => run(label, 'click', { kind, size: sz(), color: $('tClkCol').value || accent(), dur: parseFloat(String($('tClkDur').value).replace(',', '.')) || 2.5 }, (r) => r.done + (r.at ? ' в ' + r.at.join(', ') : ''));
  $('tClkWave').addEventListener('click', () => clk('ripple', 'Волна'));
  $('tClkPx').addEventListener('click', () => clk('pixel', 'Пиксели'));
  $('tClkClear').addEventListener('click', () => run('Клики убраны', 'tool_clear', {}, (r) => 'слоёв ' + r.done));

  /* ---------- ключи ---------- */
  // «150 %», «12 к», «0,5 с» → { value, unit }
  const unit = (s, def) => {
    const m = /(-?[\d.,]+)\s*(%|к|f|кадр\S*|с|s|сек\S*)?/i.exec(String(s).trim());
    if (!m) return null;
    const v = parseFloat(m[1].replace(',', '.')), u = (m[2] || def).toLowerCase();
    return { value: v, unit: u === '%' ? '%' : /^(к|f|кадр)/.test(u) ? 'f' : 's' };
  };
  const str = (anchor, label, u) => { u = u || unit($('tStr').value, '%'); if (!u) return add('msg err', 'Ключи: напиши «150 %», «12 к» или «0,5 с»'); run(label, 'stretch', Object.assign(u, { anchor }), (r) => 'свойств ' + r.done); };
  let kAnch = 'first';
  for (const b of $('tKAnch').children) b.addEventListener('click', () => { kAnch = b.dataset.a; for (const x of $('tKAnch').children) x.classList.toggle('on', x === b); });
  // 15.11 его слова: «задать значение, допустим в 2 раза, и оно в это число раздвинулось или сдвинулось». Поле = во сколько раз
  const times = () => Math.min(10, Math.max(1.01, parseFloat(String($('tStr').value).replace(',', '.')) || 1.25));
  $('tKWide').addEventListener('click', () => str(kAnch, 'Раздвинул ключи ×' + String(times()).replace('.', ','), { value: times() * 100, unit: '%' }));
  $('tKNarrow').addEventListener('click', () => str(kAnch, 'Сдвинул ключи ÷' + String(times()).replace('.', ','), { value: 100 / times(), unit: '%' }));
  for (const [id, pv] of [['tStgA', 'k-stgA'], ['tStgD', 'k-stgD'], ['tStgR', 'k-stgR']]) if ($(id)) $(id).dataset.pv = pv;
  const stg = (order, label) => { const u = unit($('tStep').value, 'к'); if (!u || u.unit === '%') return add('msg err', 'Лесенка: шаг в кадрах «2 к» или секундах «0,1 с»'); run(label, 'stagger', Object.assign(u, { order }), (r) => 'слоёв ' + r.done); };
  $('tStgA').addEventListener('click', () => stg('asc', 'Лесенка'));
  $('tStgD').addEventListener('click', () => stg('desc', 'Лесенка обратно'));
  $('tStgR').addEventListener('click', () => stg('rand', 'Лесенка вразброс'));
  const loop = (mode, label) => run(label, 'loop', { mode }, (r) => 'свойств ' + r.done);
  $('tLoopC').addEventListener('click', () => loop('cycle', 'Цикл по кругу'));
  $('tLoopP').addEventListener('click', () => loop('pingpong', 'Цикл туда-обратно'));
  $('tLoopN').addEventListener('click', () => loop('continue', 'Продолжать движение'));
  $('tLoopOff').addEventListener('click', () => loop('off', 'Цикл снят'));
  // 23.11 баунс как BOUNCr: свойство и вид, ✓ ставит выражение и ползунки на слой (настраиваются в Effect Controls), корзина снимает. Выбор помнится
  const segPick = (id, attr, key) => {
    const box = $(id), set = (v) => { for (const x of box.children) x.classList.toggle('on', x.dataset[attr] === v); };
    try { const v = localStorage.getItem(key); if (v && box.querySelector(`[data-${attr}="${v}"]`)) set(v); } catch (e) {}
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; set(b.dataset[attr]); try { localStorage.setItem(key, b.dataset[attr]); } catch (er) {} });
    return () => (box.querySelector('.on') || box.children[0]).dataset[attr];
  };
  const bnProp = segPick('tBnP', 'p', 'cc.x.bnP'), bnKind = segPick('tBnK', 'k', 'cc.x.bnK');
  $('tBnGo').addEventListener('click', () => run('Баунс', 'bounce', { mode: bnKind(), prop: bnProp() }));
  $('tBnOff').addEventListener('click', () => run('Баунс', 'bounce', { mode: 'off', prop: bnProp() }));
  // 23.11 его слова: «заполнить, возможно, новыми функциями»: сила и скорость покачивания до нажатия (раньше только ползунками на слое)
  const drF = () => +$('tDrF').value / 10, drShow = () => { $('tDrAV').textContent = $('tDrA').value; $('tDrFV').textContent = String(drF()).replace('.', ','); };
  mem('tDrA', 'cc.x.drA'); mem('tDrF', 'cc.x.drF'); drShow();
  for (const id of ['tDrA', 'tDrF']) $(id).addEventListener('input', drShow);
  $('tDrGo').addEventListener('click', () => run('Покачивание', 'drift', { mode: 'on', amp: +$('tDrA').value, freq: drF() }));
  $('tDrOff').addEventListener('click', () => run('Покачивание', 'drift', { mode: 'off' }));
  $('tNullP').addEventListener('click', () => run('Нуль-родитель', 'null_parent', {}));
  $('tTrimK').addEventListener('click', () => run('Обрезать по ключам', 'trim_keys', {}));
  $('tRound').addEventListener('click', () => run('Круглые концы', 'round_caps', {}));
  $('tPathN').addEventListener('click', () => run('Нули из пути', 'path_nulls', {}));
  $('tSplit').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) run('Разбить текст', 'split_text', { mode: b.dataset.m }); });

  /* ---------- счётчик: живое превью (разгон и мягкая остановка, тысячи через пробел) и создание в AE ---------- */
  const val = (id) => $(id).value;
  const num = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.')) || 0;
  // 14.11 ночь его слова: «убрать у счётчика пробелы… 12, пробел 500… после 500 пробел рубль… все или один». Кнопки-примеры: щёлкнул, пробел пропал
  const sp = { thou: true, gap: true };
  try { Object.assign(sp, JSON.parse(localStorage.getItem('cc.x.cntSp') || '{}')); } catch (e) {}
  const fmt = (n) => { const s0 = String(Math.round(Math.abs(n))); return sp.thou ? s0.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s0; };
  let cntRaf = 0;
  function cntPlay() {
    cancelAnimationFrame(cntRaf);
    const from = num(val('tCFrom')), to = num(val('tCTo')), dur = Math.max(0.2, num(val('tCDur')) || 1.2) * 1000, pre = val('tCPre'), suf = val('tCSuf'), t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4), v = from + (to - from) * e;
      const g = sp.gap ? ' ' : '';
      $('tCnt').textContent = (pre ? pre + g : '') + (v < 0 ? '−' : '') + fmt(v) + (suf ? g + suf : '');
      if (k < 1) cntRaf = requestAnimationFrame(step);
    };
    cntRaf = requestAnimationFrame(step);
  }
  $('tCnt').addEventListener('click', cntPlay);
  for (const id of ['tCFrom', 'tCTo', 'tCDur', 'tCPre', 'tCSuf']) $(id).addEventListener('change', cntPlay);
  const spShow = () => {
    const c = val('tCSuf') || val('tCPre') || '₽';
    $('tCThou').textContent = sp.thou ? '12 500' : '12500'; $('tCThou').classList.toggle('on', sp.thou);
    $('tCGap').textContent = sp.gap ? '500 ' + c : '500' + c; $('tCGap').classList.toggle('on', sp.gap);
    try { localStorage.setItem('cc.x.cntSp', JSON.stringify(sp)); } catch (e) {}
  };
  window.ccCntSp = (v) => { Object.assign(sp, v); spShow(); cntPlay(); };   // для сброса карточки
  $('tCThou').addEventListener('click', () => { sp.thou = !sp.thou; spShow(); cntPlay(); });
  $('tCGap').addEventListener('click', () => { sp.gap = !sp.gap; spShow(); cntPlay(); });
  for (const id of ['tCPre', 'tCSuf']) $(id).addEventListener('change', spShow);
  spShow();
  $('tCGo').addEventListener('click', () => run('Счётчик', 'counter', { from: num(val('tCFrom')), to: num(val('tCTo')), dur: num(val('tCDur')) || 1.2, pre: val('tCPre'), suf: val('tCSuf'), thou: sp.thou, gap: sp.gap, font: 'TacticSansExd-Bld', size: 120 }, () => 'стоит, число правится ползунком «Число»'));

  /* ---------- валюты: у многих их нет на клавиатуре (14.11 вечер его слова: «евро, рубль, доллар, сомони… тенге… чтобы можно было нажать») ---------- */
  let curField = 'tCSuf';
  for (const id of ['tCPre', 'tCSuf']) $(id).addEventListener('focus', () => { curField = id; });
  const CUR = /^(₽|\$|€|₸|смн|£)$/;
  $('tCur').addEventListener('click', (e) => {
    const b = e.target.closest('.cur'); if (!b) return;
    const f = $(curField), other = $(curField === 'tCPre' ? 'tCSuf' : 'tCPre');
    f.value = f.value === b.dataset.c ? '' : b.dataset.c;                       // повторный щелчок убирает
    if (CUR.test(other.value.trim())) other.value = '';                          // валюта одна, не с двух сторон
    for (const x of $('tCur').children) x.classList.toggle('on', x.dataset.c === $('tCPre').value || x.dataset.c === $('tCSuf').value);
    cntPlay();
  });
  for (const x of $('tCur').children) x.classList.toggle('on', x.dataset.c === $('tCSuf').value);

  /* ---------- поля тянутся мышью (14.11 вечер его слова: «время ползунком довести… и цифру ползунком подвести… минималистичный»).
     Как синие цифры в самом AE: зажал и ведёшь влево-вправо; Shift быстрее, Ctrl точнее; щелчок без движения = печатать.
     У полей с пределом (время) заливка показывает, где значение в диапазоне ---------- */
  function scrub(id, o) {
    const el = $(id); if (!el) return;
    el.classList.add('scr');
    const parse = () => { const m = /(-?[\d\s]*[.,]?\d+)\s*(.*)$/.exec(el.value.trim()); return m ? { v: parseFloat(m[1].replace(/\s/g, '').replace(',', '.')), u: m[2] } : { v: o.def || 0, u: o.unit || '' }; };
    const show = (v, u) => {
      const d = o.dec !== undefined ? o.dec : /^(с|s|сек)/i.test(u) ? 1 : 0;      // секунды с десятыми, кадры и проценты целые
      el.value = (d ? v.toFixed(d).replace('.', ',') : String(Math.round(v))) + (u ? ' ' + u : '');
      if (o.max !== undefined) el.style.setProperty('--p', Math.round((v - o.min) / (o.max - o.min) * 100) + '%');
    };
    const p0 = parse(); if (o.max !== undefined) el.style.setProperty('--p', Math.round((Math.min(o.max, Math.max(o.min, p0.v)) - o.min) / (o.max - o.min) * 100) + '%');
    let x0 = 0, st = null, moved = false;
    el.addEventListener('pointerdown', (e) => { if (e.button !== 0 || document.activeElement === el) return; x0 = e.clientX; st = parse(); moved = false; el.setPointerCapture(e.pointerId); e.preventDefault(); });
    el.addEventListener('pointermove', (e) => {
      if (!st) return;
      const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 3) return;
      moved = true; el.classList.add('scr-on');
      const step = typeof o.step === 'function' ? o.step(st.v) : o.step;
      let v = st.v + dx * step * (e.shiftKey ? 10 : 1) * (e.ctrlKey ? 0.1 : 1);
      if (o.min !== undefined) v = Math.max(o.min, v); if (o.max !== undefined) v = Math.min(o.max, v);
      show(v, st.u || o.unit || '');
    });
    el.addEventListener('pointerup', () => {
      if (!st) return; const was = moved; st = null; el.classList.remove('scr-on');
      if (was) el.dispatchEvent(new Event('change')); else { el.focus(); el.select(); }
    });
    el.addEventListener('change', () => { const p = parse(); if (o.max !== undefined) el.style.setProperty('--p', Math.round((Math.min(o.max, Math.max(o.min, p.v)) - o.min) / (o.max - o.min) * 100) + '%'); });
  }
  const big = (v) => Math.max(1, Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1)) - 1));   // 12 500 → по 100 за пиксель, 0 → по 1
  scrub('tClkDur', { min: 0.5, max: 10, step: 0.02, dec: 1, unit: 'с', def: 2.5 });
  scrub('tCDur', { min: 0.2, max: 10, step: 0.02, dec: 1, unit: 'с', def: 1.2 });
  scrub('tCFrom', { step: big }); scrub('tCTo', { step: big });
  scrub('tStr', { min: 1.05, max: 4, step: 0.01, dec: 2, unit: '', def: 1.25 });
  scrub('tStep', { min: 0, max: 30, step: 0.15, unit: 'к', def: 2 });

  /* ---------- жидкое стекло ---------- */
  $('tGlB').addEventListener('input', () => { $('tGlBV').textContent = $('tGlB').value; });
  $('tGlL').addEventListener('input', () => { $('tGlLV').textContent = $('tGlL').value; });
  const glShape = segPick('tGlS', 's', 'cc.x.glS'), glTone = segPick('tGlT', 't', 'cc.x.glT');
  $('tGlass').addEventListener('click', () => run('Стекло', 'glass', { blur: +$('tGlB').value, lens: +$('tGlL').value, shape: glShape(), tone: glTone() }, (r) => r.w + '×' + r.h));

  /* ---------- вставка из буфера: PowerShell достаёт картинку (PNG) или SVG-текст, файл рядом с проектом, потом в композицию ---------- */
  $('tPaste').addEventListener('click', async () => {
    try {
      const st = await window.ccTool('active_proj', {}).catch(() => ({}));
      const dir = st && st.dir ? path.join(st.dir, 'Из буфера ClodexCut') : path.join(os.tmpdir(), 'clodexcut-paste');
      fs.mkdirSync(dir, { recursive: true });
      const base = path.join(dir, 'буфер-' + new Date().toISOString().replace(/[:.]/g, '-'));
      if (PLAT.MAC) {   // 20.11: на Mac буфер читает AppKit через osascript (JXA): SVG-текст, картинка PNG/TIFF → PNG, файл из Finder
        const jxa = `ObjC.import('AppKit'); function run(a) { var b = a[0], pb = $.NSPasteboard.generalPasteboard;
          var t = pb.stringForType($.NSPasteboardTypeString); t = t.isNil() ? '' : t.js;
          if (t.indexOf('<svg') >= 0) { $(t).writeToFileAtomicallyEncodingError(b + '.svg', true, $.NSUTF8StringEncoding, null); return 'svg'; }
          var d = pb.dataForType($.NSPasteboardTypePNG);
          if (d.isNil()) { var tf = pb.dataForType($.NSPasteboardTypeTIFF); if (!tf.isNil()) d = $.NSBitmapImageRep.imageRepWithData(tf).representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()); }
          if (!d.isNil()) { d.writeToFileAtomically(b + '.png', true); return 'png'; }
          var u = pb.stringForType('public.file-url'); if (!u.isNil()) return $.NSURL.URLWithString(u).path.js;
          return 'none'; }`;
        const kind = await new Promise((res, rej) => execFile('osascript', ['-l', 'JavaScript', '-e', jxa, base], { timeout: 20000 }, (e, so) => (e ? rej(e) : res(String(so).trim()))));
        if (kind === 'none') return add('msg err', 'В буфере нет картинки или SVG');
        const file = kind === 'svg' ? base + '.svg' : kind === 'png' ? base + '.png' : kind;
        return run('Из буфера', 'paste_file', { file, svg: /\.svg$/i.test(file) }, (r) => r.name);
      }
      const qb = base.replace(/'/g, "''");                // путь в PowerShell-строке '…': кавычка удваивается
      const ps = `[Console]::OutputEncoding=[Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing;
        $t = [Windows.Forms.Clipboard]::GetText(); if ($t -and $t.TrimStart().StartsWith('<svg') -or ($t -and $t.Contains('<svg'))) { [IO.File]::WriteAllText('${qb}.svg', $t, (New-Object Text.UTF8Encoding $false)); 'svg'; exit }
        $i = [Windows.Forms.Clipboard]::GetImage(); if ($i) { $i.Save('${qb}.png', [Drawing.Imaging.ImageFormat]::Png); 'png'; exit }
        $f = [Windows.Forms.Clipboard]::GetFileDropList(); if ($f.Count) { $f[0]; exit }; 'none'`;
      const kind = await new Promise((res, rej) => execFile('powershell', ['-NoProfile', '-STA', '-Command', ps], { windowsHide: true, timeout: 20000 }, (e, so) => (e ? rej(e) : res(String(so).trim()))));
      if (kind === 'none') return add('msg err', 'В буфере нет картинки или SVG');
      const file = kind === 'svg' ? base + '.svg' : kind === 'png' ? base + '.png' : kind;
      await run('Из буфера', 'paste_file', { file: file.split(path.sep).join('/'), svg: /\.svg$/i.test(file) }, (r) => r.name);
    } catch (e) { add('msg err', esc('Из буфера: ' + e.message)); }
  });

  /* ---------- ↺ в углу карточки: вернуть настройки как было (14.11 ночь его слова: «намудрил… хочешь, чтобы всё вернулось на стандартные настройки… нету кнопочки») ---------- */
  const RESET_SVG = SV('<path d="M3.5 9a5.5 5.5 0 1 0 1.7-4"/><path d="M3.5 3v3.2h3.2"/>');
  for (const cls of ['tl-shake', 'tl-click', 'tl-keys', 'tl-count', 'tl-glass']) {
    const cardEl = tl.querySelector('.' + cls); if (!cardEl) continue;
    const b = document.createElement('button'); b.className = 'rst'; b.innerHTML = RESET_SVG; b.dataset.tip = 'Вернуть как было';
    b.addEventListener('click', () => {
      for (const el of cardEl.querySelectorAll('input')) {
        if (el.type === 'checkbox') el.checked = el.defaultChecked;
        else if (el.type === 'color') { try { localStorage.removeItem('cc.x.clkCol'); } catch (e) {} el.value = accent(); }
        else el.value = el.defaultValue;
        el.dispatchEvent(new Event('input')); if (el.type !== 'color') el.dispatchEvent(new Event('change'));
      }
      if (cls === 'tl-shake' && window.ccShakeReset) window.ccShakeReset();
      if (cls === 'tl-count') { for (const x of $('tCur').children) x.classList.toggle('on', x.dataset.c === $('tCSuf').value); window.ccCntSp({ thou: true, gap: true }); }
    });
    cardEl.appendChild(b);
  }

  // Ctrl+V на вкладке «Инструменты» (не в поле ввода) = кнопка «Вставить»
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.code !== 'KeyV' || !document.body.classList.contains('tools-open')) return;
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    e.preventDefault(); $('tPaste').click();
  });

  /* ---------- «Настроить» вкладку (15.11 его слова: «возможность убирать в инструментах счётчик, ключи, клик-эффекты, жидкое стекло, из буфера…
     чтобы при убирании панель перестраивалась и выглядела круто и пропорционально»). Как с меню: «Настроить» → глаз у каждой карточки,
     «Сбросить» и «Готово». Скрытые уходят, оставшиеся встают рядами по 3 и делят ширину поровну (сетка из 6 долей) ---------- */
  const TH = 'cc.x.tlHidden';
  const thid = () => { try { return JSON.parse(localStorage.getItem(TH) || '[]'); } catch (e) { return []; } };
  const tset = (v) => { try { localStorage.setItem(TH, JSON.stringify(v)); } catch (e) {} };
  const keyOfCard = (c) => [...c.classList].find((x) => /^tl-(?!card)/.test(x));
  const cardsAll = () => [...tl.querySelectorAll('.tl-card')];
  const EYE = (off) => off
    ? '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 9s2.4-4.5 6.5-4.5S15.5 9 15.5 9 13.1 13.5 9 13.5 2.5 9 2.5 9z" opacity=".5"/><path d="M3.5 14.5 14.5 3.5"/></svg>'
    : '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 9s2.4-4.5 6.5-4.5S15.5 9 15.5 9 13.1 13.5 9 13.5 2.5 9 2.5 9z"/><circle cx="9" cy="9" r="2"/></svg>';
  const bar = document.querySelector('.status');
  const tEdit = document.createElement('button'); tEdit.id = 'tlEdit'; tEdit.className = 'tl-edit'; tEdit.textContent = 'Настроить';
  const tReset = document.createElement('button'); tReset.id = 'tlReset'; tReset.className = 'tl-edit tl-reset'; tReset.textContent = 'Сбросить';
  if (bar) { bar.appendChild(tReset); bar.appendChild(tEdit); }
  for (const c of cardsAll()) {
    const e = document.createElement('button'); e.className = 'tl-eye';
    e.addEventListener('click', (ev) => { ev.stopPropagation(); const h = thid(), k = keyOfCard(c), i = h.indexOf(k); if (i < 0) h.push(k); else h.splice(i, 1); tset(h); tlPaint(); });
    c.appendChild(e);
  }
  // ряды гибкие: у каждой ячейки свой вес, как в исходной сетке (широкая «Плавность» и «Ключи» остаются шире), ряд всегда на всю ширину
  // 23.11: левый столбец шире (шейк снова 5 + 5 с отступами, стекло и буфер без .tight), средний был с запасом
  const W = { 'tl-pre': 1.05, 'tl-ease': 1.25, 'tl-anch': .9, 'tl-click': 1.05, 'tl-keys': 1.25, 'tl-count': .9 };   // «Ключам» нужно ~450: «Слои лесенкой | Слой» в одну строку
  const ORDER = [...tl.children];                       // исходный порядок блоков
  for (const cell of ORDER) cell.dataset.block = keyOfCard(cell.classList.contains('tl-card') ? cell : cell.querySelector('.tl-card'));
  const childKey = (el) => el.classList.contains('tl-duo') ? 'duo' : keyOfCard(el);
  const TO = 'cc.x.tlOrder', TS = 'cc.x.tlStack';
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const jset = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const blocks = () => { const o = jget(TO, []); return ORDER.slice().sort((a, b) => { const x = o.indexOf(a.dataset.block), y = o.indexOf(b.dataset.block); return (x < 0 ? 100 + ORDER.indexOf(a) : x) - (y < 0 ? 100 + ORDER.indexOf(b) : y); }); };
  // 15.11 его выбор «вариант 1»: блоки тянутся целиком, внутри стопки карточки вверх-вниз. Раскладка всегда рядами по 3 с весами (ширина по блоку)
  // 15.11 его слова: «что должно быть сразу видно: якорь и центр, плавность ключей, прекомпозиции, вставить из буфера, это база…
  // сверху». В колонке «Прекомпозиции» и «Из буфера» вторым рядом вдвоём; карточки уходят из своих стопок и возвращаются туда же
  const BASE2 = ['tl-pre', 'tl-paste'].map((k) => tl.querySelector('section.tl-card.' + k)).filter(Boolean);
  const baseHome = () => { for (const c of BASE2) if (c.__home) { c.__home.p.insertBefore(c, c.__home.n); c.__home = null; c.style.removeProperty('flex'); } };   // 23.11: без снятия flex «Прекомпозиции» сплющивались после узкой панели
  // 24.11 отчёт Codex (Mac, 687 × 665 при 116 и 130 %): в одну колонку «Якорь | Плавность» и «Прекомпозиции | Из буфера» собираются
  // первыми всегда, поэтому перенос блока ничего не двигал: якорь поднимался и вставал обратно. В одну колонку свой порядок видимых
  // карточек (TN): раскладка строится как обычно, потом карточки встают по местам в этом порядке. Широкая раскладка его не трогает
  const TN = 'cc.x.tlNarrowOrder';
  let slots = [];
  const slotsBack = () => { for (const { m, c } of slots) m.replaceWith(c); slots = []; };
  const narrowCards = () => [...tl.querySelectorAll('.tl-row .tl-card')].filter((c) => c.getClientRects().length);
  function narrowApply() {
    const o = jget(TN, []); if (!o.length || tl.__per !== 1) return;
    const vis = narrowCards(), by = new Map(vis.map((c) => [keyOfCard(c), c]));
    const want = [...new Set([...o, ...by.keys()])].map((k) => by.get(k)).filter(Boolean);
    slots = vis.map((c) => { const m = document.createComment('cc-slot'); c.replaceWith(m); return { m, c }; });
    slots.forEach(({ m }, i) => m.after(want[i]));
  }
  // карточку на место другой (как в широкой раскладке: тянешь вперёд — встаёт за неё, назад — перед ней); скрытые остаются на своих местах в списке
  function narrowMove(card, to) {
    const cur = narrowCards(), a = cur.indexOf(card), b = cur.indexOf(to); if (a < 0 || b < 0 || a === b) return false;
    cur.splice(b, 0, cur.splice(a, 1)[0]);
    const vis = cur.map(keyOfCard); let n = 0;
    jset(TN, [...new Set([...jget(TN, []).map((k) => vis.includes(k) ? vis[n++] : k), ...vis])]);
    return true;
  }
  function tlLayout() {
    slotsBack();
    baseHome();
    const h = thid(), editing = tl.classList.contains('tl-editing');
    for (const c of cardsAll()) c.classList.toggle('tl-hid', h.includes(keyOfCard(c)));
    for (const r of [...tl.querySelectorAll(':scope > .tl-row')]) r.remove();
    for (const cell of ORDER) { cell.hidden = false; cell.style.removeProperty('flex'); tl.appendChild(cell); }
    const st = jget(TS, {});   // порядок внутри стопок (после того, как блоки вернулись в сетку)
    for (const col of tl.querySelectorAll('.tl-col')) {
      const o = st[col.dataset.block];
      if (o) [...col.children].sort((x, y) => o.indexOf(childKey(x)) - o.indexOf(childKey(y))).forEach((el) => col.appendChild(el));
    }
    for (const d of tl.querySelectorAll('.tl-duo')) { d.hidden = false; d.classList.remove('tl-one'); }
    for (const x of tl.querySelectorAll('.tl-grow')) x.classList.remove('tl-grow');
    const vis = (el) => editing || (el.classList.contains('tl-card') ? !el.classList.contains('tl-hid') : [...el.querySelectorAll('.tl-card')].some((c) => !c.classList.contains('tl-hid')));
    for (const d of tl.querySelectorAll('.tl-duo')) { d.hidden = !vis(d); d.classList.toggle('tl-one', !editing && [...d.children].filter((c) => !c.classList.contains('tl-hid')).length === 1); }
    for (const col of tl.querySelectorAll('.tl-col')) { const last = [...col.children].filter((x) => !x.hidden && (editing || x.classList.contains('tl-duo') || !x.classList.contains('tl-hid'))).pop(); if (last) last.classList.add('tl-grow'); }
    const shown = blocks().filter((c) => { const v = vis(c); c.hidden = !v; return v; });
    tl.classList.add('tl-flow');
    // 15.11 его слова: «а если панель меньше, ноутбук 13–14″?». Узкая панель: по 2 блока в ряд, совсем узкая: по 1
    // 15.11 его слова: «может так масштаб… так больше инфы в инструментах». Вписать по ширине: три столбца как на мониторе (1060 точек),
    // уменьшенные ровно под панель, только во «Инструментах». Меньше 60 % текст нечитаем: тогда 2 столбца (от 720) или 1. 15.11: было 70 %, и на ноутбуке при «Экран 24–27″» выпадали старые 2 столбца
    const z = parseFloat(document.body.style.zoom) || 1, pw = tl.parentElement ? tl.parentElement.clientWidth : 0;   // 16.11 Mac: в новом Chromium getBoundingClientRect уже умножен на zoom панели, clientWidth всегда в точках вёрстки
    let per = tl.__per || 3, tz = tl.__tz || 1;
    if (pw > 0) {                                        // вкладка спрятана: ширину не знаем, оставляем как было
      const avail = pw, FULL = 1060, fit = avail / FULL;   // getBoundingClientRect здесь уже в точках вёрстки (масштаб панели учтён)
      tz = 1;
      // ширина «как на мониторе» для 6, 3, 2 столбцов; берём самый широкий ряд, который влезает не мельче 60 % (низкая полоса пробует 6 в ряд)
      const FW = { 6: 2100, 3: FULL, 2: 720, 1: 0 }, cand = document.documentElement.classList.contains('lay-strip') ? [6, 3, 2, 1] : [3, 2, 1];
      per = cand.find((n) => n === 1 || avail / FW[n] >= (n === 2 ? 1 : 0.6));
      tl.__per = per; tl.__tz = tz;
    }
    tl.__per3 = per >= 3; tl.__full = per === 6 ? 2100 : 1060;
    tl.classList.toggle('tl-narrow', per < 3);
    // 15.11 его слова (панель вертикально, колонкой): «слева якорь, справа плавность ключей, и всё остальное снизу».
    // По одному блоку в ряд: эти два первым рядом вдвоём, остальные ниже в его порядке
    // 15.11 его слова: «сразу видно: якорь и центр, плавность ключей, прекомпозиции, вставить из буфера — база, сверху».
    // По одному блоку в ряд база идёт первой. Есть ширина: «Якорь | Плавность», ниже «Прекомпозиции | Из буфера».
    // Узко (колонка, крупный масштаб, «Плавность» рядом не влезла бы): «Якорь | Прекомпозиции над Из буфера», ниже «Плавность» во всю ширину
    if (per === 1) {
      const a = shown.find((c) => c.dataset.block === 'tl-anch'), e = shown.find((c) => c.dataset.block === 'tl-ease');
      const base2 = !editing && BASE2.length === 2 && BASE2.every((c) => !c.classList.contains('tl-hid'));
      const take = (c) => { c.__home = { p: c.parentElement, n: c.nextSibling }; return c; };
      const mkRow = (cls) => { const r = document.createElement('div'); r.className = 'tl-row ' + cls; tl.appendChild(r); return r; };
      if (a && e) {
        shown.splice(shown.indexOf(a), 1); shown.splice(shown.indexOf(e), 1);
        const narrow = pw > 0 && pw - 150 - 8 < 215;   // ширина «Плавности» рядом с якорем (якорь ~150 точек)
        if (narrow && base2) {
          const r1 = mkRow('tl-pair tl-pair-n');
          a.style.flex = '0 1 auto'; r1.appendChild(a);
          const col = document.createElement('div'); col.className = 'tl-col tl-basecol'; col.style.flex = '1 1 0';
          for (const c of BASE2) col.appendChild(take(c));
          r1.appendChild(col);
          const r2 = mkRow('tl-ease-row'); e.style.flex = '1 1 0'; r2.appendChild(e);
        } else {
          const r1 = mkRow('tl-pair'); a.style.flex = '0 1 auto'; e.style.flex = '1 1 0'; r1.appendChild(a); r1.appendChild(e);
          if (base2) { const r2 = mkRow('tl-pair2'); for (const c of BASE2) { take(c).style.flex = '1 1 0'; r2.appendChild(c); } }
        }
        if (base2) for (const d of tl.querySelectorAll('.tl-duo')) { const left = [...d.children].filter((c) => !c.classList.contains('tl-hid')); d.classList.toggle('tl-one', left.length === 1); d.hidden = !left.length; }
        // кривые не влезают рядом с графиком: 3 столбца, совсем узко — график над кривыми (не впритык к краю, его правило)
        if (!e.__ro && window.ResizeObserver) { e.__ro = new ResizeObserver(() => { const w = e.clientWidth; e.classList.toggle('ez-n3', w < 290); e.classList.toggle('ez-stack', w < 165); if (e.parentElement) e.parentElement.classList.toggle('pair-n3', w < 290); }); e.__ro.observe(e); }
      }
    }
    for (let k = 0; k < shown.length; k += per) {
      const row = document.createElement('div'); row.className = 'tl-row';
      const part = shown.slice(k, k + per);   // 15.11 его слова: «не заполняется карточкой пространство»: один блок в ряду на всю ширину (вес .9 оставлял пустоту)
      // 23.11 проверка: края столбцов в рядах расходились на 8–17 px. flex-basis 0 у карточки с отступами = её отступы + доля, у стопки без отступов
      // только доля. Теперь ширина = доля ряда без зазоров, одинаковая у карточки и стопки, края на одной линии (правило 14.11)
      const wsum = part.reduce((a, c) => a + (W[c.dataset.block] || 1), 0);
      for (const c of part) { c.style.flex = part.length === 1 ? '1 1 0' : `0 0 calc((100% - ${part.length - 1} * var(--rg, 10px)) * ${((W[c.dataset.block] || 1) / wsum).toFixed(5)})`; row.appendChild(c); }
      tl.appendChild(row);
    }
    for (const c of ORDER) if (c.hidden) tl.appendChild(c);
    narrowApply();
    tlFit();
  }
  // 15.11 его слова: «на маленьких экранах уместить сразу всё… без движения вниз, как на стандартном мониторе».
  // Три столбца вписываются и по ширине, и по высоте (до поля чата); не мельче 60 %, иначе прокрутка. transform, а не zoom: координаты точные
  function tlFit() {
    const reset = () => { tl.style.removeProperty('width'); tl.style.removeProperty('transform'); tl.style.removeProperty('margin-right'); tl.style.removeProperty('margin-bottom'); };
    const pane = tl.parentElement, act = document.querySelector('.actions');
    const pw = pane ? pane.clientWidth : 0;
    if (!pw) return;   // вкладка спрятана: масштаб не сбрасывать, иначе при возврате блоки кадр видны крупно и потом сжимаются (15.11 «как будто они раскрываются»)
    reset();
    if (!tl.__per3) return;
    const ar = act.getBoundingClientRect(), k = (ar.height / act.offsetHeight) || 1;   // k = zoom, если он попал в rect (новый Chromium), иначе 1
    const top = (tl.getBoundingClientRect().top - ar.top) / k + act.scrollTop;
    const availH = act.clientHeight - top - 12;
    const measure = (w) => { tl.style.width = w + 'px'; shFit(true); return tl.offsetHeight; };
    // 16.11 его слова (MacBook 16″): «почему драгоценное место снизу просто не используется». Ширина «как на мониторе» не жёсткая:
    // есть запас по высоте, три столбца сужаются до MINW, а всё вместе крупнее; высоты не хватает, остаётся как было
    const FULL = tl.__full || 1060, MINW = FULL > 1060 ? FULL : 960;   // уже 960 обрезаются подписи («Туда-обра…», «Базовы»)
    // наибольший масштаб, при котором вкладка влезает до поля чата: чем крупнее, тем уже вёрстка и выше блоки (монотонно), поэтому деление пополам
    const fits = (t) => measure(pw / t) * t <= availH;
    let hi = Math.min(1, pw / MINW), lo = 0.6, tz = hi;
    if (!fits(hi)) { for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } tz = lo; }
    tz = Math.max(0.6, Math.floor(tz * 100) / 100);
    if (tz >= 1) { reset(); shFit(true); return; }
    const w = pw / tz, h = measure(w);
    tl.style.transformOrigin = '0 0'; tl.style.transform = 'scale(' + tz + ')';
    tl.style.marginRight = (-(w - pw)) + 'px'; tl.style.marginBottom = (-(h * (1 - tz))) + 'px';
  }
  // плавная перестановка: запомнить места, переложить, довести каждую карточку от старого места к новому
  function flip(fn) {
    const before = new Map(cardsAll().map((c) => [c, c.getBoundingClientRect()]));
    fn();
    for (const c of cardsAll()) {
      const a = before.get(c), b = c.getBoundingClientRect();
      if (a && (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 1)) c.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.25,.1,.25,1)' });
    }
  }
  let dg = null, eat = false;
  tl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.tl-eye, .rst')) return;
    const card = e.target.closest('.tl-card'); if (!card) return;
    // 23.11 его слова: «да, без «Настроить»». Вне «Настроить» тянем только за заголовок или пустое место карточки:
    // ползунки, поля, кривые и кнопки внутри работают как раньше. В «Настроить» — за любое место, как было
    if (!tl.classList.contains('tl-editing') && !(e.target === card || e.target.closest('.tl-card > h4'))) return;
    const block = card.closest('.tl-row > *'); if (!block) return;
    const stackChild = block.classList.contains('tl-col') ? (card.closest('.tl-col > *')) : null;
    // 23.11 «на Mac плитки не перетаскиваются»: на Mac удержание уходило в выделение текста карточки или родной перенос (pointercancel).
    // Гасим их, захватываем указатель, причину обрыва пишем в window.ccDragLog / консоль «[drag]», чтобы на Маке одна попытка её показала
    if (!e.target.closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); try { tl.setPointerCapture(e.pointerId); } catch (er) {} }   // у полей свой захват (тянуть число)
    dg = { card, block, stackChild, x: e.clientX, y: e.clientY, on: false, t0: Date.now() };
    card.classList.add('tl-press');
    dg.t = setTimeout(() => { if (!dg) return; dg.on = true; card.classList.remove('tl-press'); card.classList.add('tl-lift'); tl.classList.add('tl-dragging'); dgLog('lift'); }, 400);
  });
  // 23.11: журнал попытки ещё и в файл (в сборке для людей нет отладчика): Mac ~/Library/Logs/ClodexCut/drag.log, Windows %TEMP%\ClodexCut-drag.log
  const dragFile=(r)=>{try{const os=require('os'),fs=require('fs'),path=require('path');const f=process.platform==='darwin'?path.join(os.homedir(),'Library/Logs/ClodexCut/drag.log'):path.join(os.tmpdir(),'ClodexCut-drag.log');fs.mkdirSync(path.dirname(f),{recursive:true});if(!dragFile.env){dragFile.env=1;fs.appendFileSync(f,JSON.stringify({env:navigator.userAgent,os:process.platform,t:new Date().toISOString()})+'\n');}fs.appendFileSync(f,JSON.stringify(r)+'\n');}catch(e){}};
  const dgLog = (why, extra) => { const r = Object.assign({ t: Date.now(), panel: 'ae', why, on: !!(dg && dg.on), ms: dg ? Date.now() - dg.t0 : 0 }, extra || {}); (window.ccDragLog = window.ccDragLog || []).push(r); if (window.ccDragLog.length > 30) window.ccDragLog.shift(); try { console.info('[drag]', JSON.stringify(r)); } catch (er) {} dragFile(r); };
  for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture', 'dragstart', 'mousedown']) tl.addEventListener(t, (e) => { if (tl.classList.contains('tl-editing') || e.target.closest('.tl-card h4')) dgLog('ev ' + t, { pt: e.pointerType, b: e.button, tg: String(e.target.className || e.target.tagName).slice(0, 40) }); }, true);
  for (const t of ['dragstart', 'selectstart']) tl.addEventListener(t, (e) => { if (dg && !e.target.closest('input, textarea')) e.preventDefault(); });
  document.addEventListener('pointermove', (e) => {
    if (!dg) return;
    if (!dg.on) { const m = Math.hypot(e.clientX - dg.x, e.clientY - dg.y); if (m > 12) { dgLog('moved ' + Math.round(m) + 'px'); clearTimeout(dg.t); dg.card.classList.remove('tl-press'); dg = null; } return; }   // 12: палец на тачпаде Mac при нажатии чуть сдвигает курсор
    // 15.11 его слова: «тянешь большую карточку в центр, начинает лагать и дёргаться». Защита от качелей: пока идёт перестановка, ждём;
    // тот же блок второй раз подряд не трогаем, пока курсор не уйдёт на 24 px; место по порядку блоков, а не по половине карточки
    if (performance.now() < (dg.lock || 0)) return;
    const under = document.elementFromPoint(e.clientX, e.clientY); if (!under) return;
    const tb = under.closest('.tl-row > *');
    const same = (el) => dg.last === el && Math.hypot(e.clientX - dg.lx, e.clientY - dg.ly) < 24;
    if (tl.__per === 1) {                              // одна колонка: карточка на место карточки, сразу видно
      const tc = under.closest('.tl-card');
      if (tc && tc !== dg.card && tl.contains(tc) && !same(tc) && narrowMove(dg.card, tc)) { flip(tlLayout); dg.lock = performance.now() + 260; dg.last = tc; dg.lx = e.clientX; dg.ly = e.clientY; }
      return;
    }
    if (tb && tb !== dg.block && !same(tb)) {          // блок на новое место среди блоков
      const cur = blocks().filter((c) => !c.hidden).map((c) => c.dataset.block);
      const after = cur.indexOf(tb.dataset.block) > cur.indexOf(dg.block.dataset.block);
      const list = cur.filter((k) => k !== dg.block.dataset.block);
      const at = list.indexOf(tb.dataset.block) + (after ? 1 : 0);
      list.splice(at, 0, dg.block.dataset.block);
      const all = list.concat(ORDER.map((c) => c.dataset.block).filter((k) => !list.includes(k)));
      if (JSON.stringify(all) === JSON.stringify(blocks().map((c) => c.dataset.block))) return;
      jset(TO, all); flip(tlLayout); dg.lock = performance.now() + 260; dg.last = tb; dg.lx = e.clientX; dg.ly = e.clientY; return;
    }
    if (tb === dg.block && dg.stackChild) {            // внутри стопки вверх-вниз
      const tc = under.closest('.tl-col > *');
      if (!tc || tc === dg.stackChild || tc.parentElement !== dg.stackChild.parentElement || same(tc)) return;
      const col = tc.parentElement, below = [...col.children].indexOf(tc) > [...col.children].indexOf(dg.stackChild);
      const keys = [...col.children].map(childKey).filter((k) => k !== childKey(dg.stackChild));
      keys.splice(keys.indexOf(childKey(tc)) + (below ? 1 : 0), 0, childKey(dg.stackChild));
      if (JSON.stringify(keys) === JSON.stringify([...col.children].map(childKey))) return;
      const st = jget(TS, {}); st[col.dataset.block] = keys; jset(TS, st); flip(tlLayout); dg.lock = performance.now() + 260; dg.last = tc; dg.lx = e.clientX; dg.ly = e.clientY;
    }
  });
  const dgUp = () => {
    if (!dg) return; clearTimeout(dg.t);
    dg.card.classList.remove('tl-press', 'tl-lift'); tl.classList.remove('tl-dragging');
    if (dg.on) { eat = true; setTimeout(() => { eat = false; }, 250); }
    dg = null;
  };
  document.addEventListener('pointerup', () => { if (dg) dgLog('up'); dgUp(); }); document.addEventListener('pointercancel', () => { if (dg) dgLog('pointercancel'); dgUp(); });
  tl.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  function tlPaint() {
    const h = thid(), editing = tl.classList.contains('tl-editing');
    for (const c of cardsAll()) { const off = h.includes(keyOfCard(c)), e = c.querySelector('.tl-eye'); e.innerHTML = EYE(off); e.dataset.tip = off ? 'Показать' : 'Скрыть'; }
    tEdit.textContent = editing ? 'Готово' : 'Настроить';
    tEdit.classList.toggle('on', editing); tReset.hidden = !editing;
    tlLayout();
  }
  tEdit.addEventListener('click', () => { tl.classList.toggle('tl-editing'); tlPaint(); });
  tReset.addEventListener('click', () => { tset([]); jset(TO, null); jset(TS, null); jset(TN, null); flip(tlPaint); });   // скрытые, порядок блоков и стопок по умолчанию
  tlPaint();
  addEventListener('cc-layout', () => { if (!dg) tlLayout(); });
  let rw = 0; new ResizeObserver(() => { const w = tl.parentElement.clientWidth; if (w > 0 && Math.abs(w - rw) > 2 && !dg) { rw = w; tlLayout(); } }).observe(tl.parentElement);
  let rh = 0; new ResizeObserver(() => { const h = Math.round(document.querySelector('.actions').clientHeight); if (h > 0 && Math.abs(h - rh) > 2 && !dg) { rh = h; tlFit(); } }).observe(document.querySelector('.actions'));

  /* плитки стилей субтитров: целое число в ряд на любой ширине (раньше справа торчала обрезанная «+ Новый стиль») */
  const ps = document.getElementById('psets');
  if (ps) {
    const fitTiles = () => {
      const w = ps.clientWidth; if (!w) return;
      const gap = parseFloat(getComputedStyle(ps).columnGap) || 8, n = Math.max(1, Math.round((w + gap) / (172 + gap)));
      ps.style.setProperty('--psw', Math.floor((w - gap * (n - 1)) / n) + 'px');
    };
    new ResizeObserver(fitTiles).observe(ps); fitTiles();
  }
})();

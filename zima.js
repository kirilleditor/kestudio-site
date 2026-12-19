/* Зимнее оформление (17.12, его слова: «зимнее оформление новогоднее… и для моего сайта kirilleditor.pro»): лёгкий снег и тихий иней сверху.
   Выключить после праздников: убрать атрибут data-zima у <html> (или строку <script src="zima.js">). Файл общий для kestudio.pro и kirilleditor.pro.
   data-zima="k" = kirilleditor: снег ждёт data-intro-done; иначе ждёт, пока уйдёт заставка #intro.
   Без перерисовок: снег = два слоя с готовой картинкой, едут только transform (видеокарта), страница не перерисовывается.
   «Меньше движения» в системе: снег стоит. На светлой теме (html[data-light]) снежинки тёмно-голубые. */
(function () {
  var root = document.documentElement, mode = root.getAttribute('data-zima');
  if (mode === null || mode === 'off') return;
  // сторона плитки, px; слой едет ровно на T, поэтому петля без шва. На телефоне плитка меньше: слой ниже и легче для видеокарты
  var T = Math.min(screen.width, screen.height) < 700 ? 420 : 600, T2 = Math.round(T * 1.37);

  // плитка снега из CSS-градиентов (17.12 его «снег не сразу появляется»; раньше картинка canvas → toBlob, ждала кодирования), без картинки: ничего не кодируется, снег в тот же кадр
  function gradTile(n, r0, r1, a0, a1, rgb, seed, S) {   // S = сторона плитки
    var s = seed, rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, out = [];
    n = Math.max(2, Math.round(n * S * S / 360000));
    for (var i = 0; i < n; i++) {
      var x = rnd() * S, y = rnd() * S, r = r0 + rnd() * (r1 - r0), a = a0 + rnd() * (a1 - a0), R2 = r * 2.2;
      for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
        var cx = x + ox * S, cy = y + oy * S; if (cx < -R2 || cx > S + R2 || cy < -R2 || cy > S + R2) continue;
        out.push('radial-gradient(circle at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px,rgba(' + rgb + ',' + a.toFixed(2) + ') 0,rgba(' + rgb + ',' + (a * .8).toFixed(2) + ') ' + (r * .99).toFixed(2) + 'px,rgba(' + rgb + ',0) ' + R2.toFixed(2) + 'px)');
      }
    }
    return out.join(',');
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 60); };

  // сугроб на кромке портрета (kirilleditor .portrait-stage). 17.12 круг 3 его слова: «слишком плоско, мне не нравится» →
  // SVG под точную ширину карточки (без растяжки): бугры разной высоты, свет и тень фильтром освещения, снег свисает с углов,
  // под ним мягкая тень на фото. Варианты: a мягкий, b пышный, c пышный с сосульками (root data-cap; его выбор 17.12: c)
  var TOP = 46, H = 84;   // кромка карточки на высоте TOP внутри картинки; картинка выше и ниже кромки
  function capSVG(W, v, light) {
    var s = 7 + W % 89, rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    var X = 8, w = W, f = function (n) { return n.toFixed(1); };
    var base = v === 'a' ? 9 : 12, amp = v === 'a' ? 7 : 11, B = TOP + 3;   // B = низ сугроба (чуть ниже кромки)
    // бугры: 3–5 мягких горбов случайной ширины и высоты поверх общего купола (толще к середине)
    var bumps = []; for (var q = 0; q < (v === 'a' ? 4 : 8); q++) bumps.push([X + w * (.06 + rnd() * .88), (v === 'a' ? 22 : 13) + rnd() * (v === 'a' ? 22 : 18), (v === 'a' ? 3 : 4) + rnd() * (v === 'a' ? 3 : 7)]);
    var th = function (x) { var t = (x - X) / w, h = base + amp * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), .55);
      bumps.forEach(function (b) { h += b[2] * Math.exp(-Math.pow((x - b[0]) / b[1], 2)); }); return h; };
    var pts = []; for (var x = X + 6; x <= X + w - 6; x += 7) pts.push([x, B - th(x)]);
    // силуэт: левый свес за углом → верх по точкам (сглаживание через середины) → правый свес → низ с каплями
    var d = 'M' + f(X - 3) + ' ' + f(B + 9) + 'Q' + f(X - 5) + ' ' + f(pts[0][1] + 2) + ' ' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var k = 1; k < pts.length - 1; k++) d += 'Q' + f(pts[k][0]) + ' ' + f(pts[k][1]) + ' ' + f((pts[k][0] + pts[k + 1][0]) / 2) + ' ' + f((pts[k][1] + pts[k + 1][1]) / 2);
    var L = pts[pts.length - 1];
    d += 'L' + f(L[0]) + ' ' + f(L[1]) + 'Q' + f(X + w + 5) + ' ' + f(L[1] + 2) + ' ' + f(X + w + 3) + ' ' + f(B + 9);
    d += 'Q' + f(X + w + 1) + ' ' + f(B + 15) + ' ' + f(X + w - 5) + ' ' + f(B + 10) + 'Q' + f(X + w - 12) + ' ' + f(B + 1) + ' ' + f(X + w - 24) + ' ' + B;
    var drops = []; for (var q2 = 0; q2 < (v === 'a' ? 2 : 3); q2++) drops.push(X + 40 + rnd() * (w * .55)); drops.sort(function (a, b) { return b - a; });
    drops.forEach(function (dx) { var dl = 3 + rnd() * (v === 'a' ? 2 : 4), dw = 8 + rnd() * 5;
      d += 'L' + f(dx + dw) + ' ' + B + 'C' + f(dx + dw * .6) + ' ' + f(B + dl * 1.3) + ' ' + f(dx - dw * .6) + ' ' + f(B + dl * 1.3) + ' ' + f(dx - dw) + ' ' + B; });
    d += 'L' + f(X + 24) + ' ' + B + 'Q' + f(X + 12) + ' ' + f(B + 1) + ' ' + f(X + 5) + ' ' + f(B + 10) + 'Q' + f(X - 1) + ' ' + f(B + 15) + ' ' + f(X - 3) + ' ' + f(B + 9) + 'Z';
    var top = Math.min.apply(null, pts.map(function (p) { return p[1]; }));
    var sh = light ? 'rgba(40,70,120,.28)' : 'rgba(0,0,0,.55)', edge = light ? 'rgba(110,140,185,.55)' : 'rgba(170,190,220,.35)';
    var o = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (W + 16) + '" height="' + H + '" viewBox="0 0 ' + (W + 16) + ' ' + H + '"><defs>' +
      '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="' + f(top) + '" x2="0" y2="' + (B + 12) + '">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="#f6f9fd"/><stop offset=".72" stop-color="#dce6f2"/><stop offset="1" stop-color="#b8c7db"/></linearGradient>' +
      '<clipPath id="c"><path d="' + d + '"/></clipPath>' +
      // 17.12 замер: фильтры размытия и шума в этой картинке давали паузы кадров по ~120 мс во время заставки. Только градиенты, без фильтров
      '<linearGradient id="sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sh + '"/><stop offset="1" stop-color="' + sh + '" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa5c2" stop-opacity="0"/><stop offset="1" stop-color="#8fa5c2" stop-opacity=".6"/></linearGradient>' +
      '<radialGradient id="hl"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f9ff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe2ff" stop-opacity=".2"/></linearGradient>' +
      '</defs>' +
      // тень сугроба на карточке
      '<rect x="' + (X + 10) + '" y="' + (B - 1) + '" width="' + (w - 20) + '" height="' + (v === 'a' ? 8 : 11) + '" rx="5" fill="url(#sd)"/>';
    var ic = '';
    if (v === 'c') for (var n = 0; n < 4; n++) {   // сосульки: тонкие, полупрозрачные, левее кнопки «Обо мне»
      var cx = X + 34 + n * (w * .55 / 4) + rnd() * 14, ln = 8 + rnd() * 12, wd = 2.2 + rnd() * 1.6;
      ic += '<path d="M' + f(cx - wd) + ' ' + (B - 1) + 'Q' + f(cx - wd * .3) + ' ' + f(B + ln * .6) + ' ' + f(cx) + ' ' + f(B + ln) + 'Q' + f(cx + wd * .3) + ' ' + f(B + ln * .6) + ' ' + f(cx + wd) + ' ' + (B - 1) + 'Z" fill="url(#ic)"/>';
    }
    var g = '<path d="' + d + '" fill="url(#g)"/>' +
      '<g clip-path="url(#c)">' +
        // затенение снизу (свет сверху, низ уходит в тень) и блик по гребню каждого горба
        '<rect x="0" y="' + (B - 8) + '" width="' + (W + 16) + '" height="12" fill="url(#ao)"/>' +
        bumps.map(function (b) { return '<ellipse cx="' + f(b[0] - 4) + '" cy="' + f(B - th(b[0]) + 3.5) + '" rx="' + f(b[1] * .7) + '" ry="3.4" fill="url(#hl)" opacity=".95"/>'; }).join('') +
      '</g>' +
      '<path d="' + d + '" fill="none" stroke="' + edge + '" stroke-width=".8"/>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(o + ic + g + '</svg>') + '")';
  }
  var capW = 0, capV = '';
  function cap() {
    var st = document.querySelector('.portrait-stage'), el = document.getElementById('zima-cap');
    if (!st || !el) return;
    var W = st.offsetWidth, v = root.getAttribute('data-cap') || 'c';   // 17.12 его выбор: C (пышный с сосульками)
    if (!W || (W === capW && v === capV)) return; capW = W; capV = v;
    el.textContent = '.portrait-stage::before{background-image:' + capSVG(W, v, false) + '}' +
      'html[data-light] .portrait-stage::before{background-image:' + capSVG(W, v, true) + '}';
  }
  var css =
    '.zima{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;opacity:0;transition:opacity 1.6s ease;contain:strict}' +
    '.zima.on{opacity:1}.zima.top{z-index:400}.zima{transition:none}' + (mode !== 'k' ? '' +
      // 17.12 его «не нравится, что ты сделал полностью прозрачной подложку»: снег поверх «полос» (.band) читался как прозрачное стекло.
      // Подложка снова сплошная, снег за ней (виден между блоками)
      '' : '') +
    '.zima i{position:absolute;left:-16px;right:-16px;top:-' + T + 'px;bottom:0;background-size:' + T + 'px ' + T + 'px;will-change:transform;animation:zima-f 38s linear infinite}' +
    '.zima i.n{top:-' + T2 + 'px;background-size:' + T2 + 'px ' + T2 + 'px;animation:zima-f2 22s linear infinite}' +
    '@keyframes zima-f2{to{transform:translate3d(0,' + T2 + 'px,0)}}' +
    // светлая тема: заставка ярко-синяя, на ней тёмно-голубой снег пропадал: пока она на экране, снег белый
    'html[data-light] .zima.top i.f{background-image:var(--zf)}html[data-light] .zima.top i.n{background-image:var(--zn)}' +
    '.zima b{position:absolute;inset:0;animation:zima-s 9s ease-in-out infinite alternate;will-change:transform}' +
    '.zima b.n{animation-duration:6.5s;animation-delay:-3s}' +
    '.zima .fr{position:absolute;left:0;right:0;top:0;height:22vh;background:linear-gradient(to bottom,rgba(176,206,255,.09),rgba(176,206,255,0))}' +
    'html[data-light] .zima .fr{background:linear-gradient(to bottom,rgba(64,118,188,.08),rgba(64,118,188,0))}' +
    '.zima i.f{background-image:var(--zf)}.zima i.n{background-image:var(--zn)}' +
    'html[data-light] .zima i.f{background-image:var(--zfl)}html[data-light] .zima i.n{background-image:var(--znl)}' +
    '@keyframes zima-f{to{transform:translate3d(0,' + T + 'px,0)}}' +
    '@keyframes zima-s{from{transform:translate3d(-14px,0,0)}to{transform:translate3d(14px,0,0)}}' +
    '@media (max-width:600px){.zima i.n{opacity:.75}}' +
    '@media (prefers-reduced-motion:reduce){.zima i,.zima i.n,.zima b,.zima b.n{animation:none}.zima{transition:none}}' +
    '@media print{.zima{display:none}}' +
    '';
  // 17.12 его скрин с обводкой верха портрета: «Добавь снега тут» → сугроб на верхней кромке карточки (kirilleditor .portrait-stage).
  // Псевдоэлемент, в узлы React не лезем; на kestudio такой карточки нет, правило просто не срабатывает.
  // Его слова: «надо чтобы сразу было видно, а не появлялось через опасити»: без проявления, стоит с первой отрисовки портрета (едет вместе с ним)
  var capCss = '.portrait-stage::before{content:"";position:absolute;left:-8px;right:-8px;top:-' + TOP + 'px;height:' + H + 'px;z-index:3;pointer-events:none;background:0 0/100% 100% no-repeat}' +
    '@media print{.portrait-stage::before{display:none}}';

  // 17.12 его слова: «добавь интерактив с сантой… по нажатии на него выдавалась бы скидка на первый пакет, как у нас уже это реализовано»,
  // потом: «сделай так, чтобы Санта летал просто и, когда нажимаешь на него, вылетал промокод». Санта на санях пролетает по первому экрану
  // справа налево (только transform, на видеокарте), покачивается; нажатие: останавливается, из саней вылетает ярлык. Скидка та же, что у
  // пасхалки «Kirilleditor» в подвале (React footerPromo): 10% на первый пакет по коду ke10. Цвета через style: light.js перекрашивает атрибуты fill
  var T2 = function (ru, en) { return root.lang === 'en' ? en : ru; };
  // 17.12 его слова: «надо сделать, чтобы он был незаметный… и когда на него нажимаешь… что-нибудь придумай»: силуэт одним цветом,
  // маленький, полупрозрачный, пролетает редко; под курсором проявляется. Нажатие: из саней падает подарок и раскрывается в промокод
  var SANTA = '<svg viewBox="0 0 220 80" aria-hidden="true" style="fill:currentColor">' +
    // олень: тело, ноги в беге, шея, голова, рога
    '<ellipse cx="38" cy="44" rx="17" ry="8"/><path d="M26 48l-8 14M31 49l-3 15M45 49l6 13M50 47l11 10" style="stroke:currentColor;stroke-width:3;stroke-linecap:round;fill:none"/>' +
    '<path d="M24 41Q16 34 15 26" style="stroke:currentColor;stroke-width:6;stroke-linecap:round;fill:none"/><ellipse cx="11" cy="24" rx="7" ry="4.5"/>' +
    '<path d="M15 20l-2-9M13 14l-5-3M15 16l5-5M17 21l4-8" style="stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none"/>' +
    '<path d="M54 42Q80 36 100 46" style="stroke:currentColor;stroke-width:1.6;fill:none"/>' +
    // сани с Сантой и мешком
    '<path d="M104 44H200V54Q200 64 188 64H112Q100 64 98 54Q97 46 104 44Z"/>' +
    '<path d="M206 72H94Q84 72 85 63Q86 57 93 58" style="stroke:currentColor;stroke-width:3;stroke-linecap:round;fill:none"/>' +
    '<path d="M118 64v8M184 64v8" style="stroke:currentColor;stroke-width:2.6"/>' +
    '<ellipse cx="183" cy="36" rx="14" ry="15"/><ellipse cx="158" cy="38" rx="14" ry="13"/>' +
    '<circle cx="157" cy="20" r="9"/><path d="M149 16Q152 2 166 6Q172 9 173 18Q168 15 164 16Z"/><circle cx="174" cy="19" r="3.4"/>' +
    '<path d="M147 31Q138 24 136 14" style="stroke:currentColor;stroke-width:6;stroke-linecap:round;fill:none"/>' +
    '</svg>';
  var GIFT = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="15" width="32" height="22" rx="3" style="fill:#e2474c"/>' +
    '<rect x="2" y="10" width="36" height="8" rx="2.5" style="fill:#c9333a"/><rect x="17" y="10" width="6" height="27" style="fill:#f4d27a"/>' +
    '<path d="M20 10C14 2 6 4 9 9C11 12 17 11 20 10ZM20 10C26 2 34 4 31 9C29 12 23 11 20 10Z" style="fill:#f4d27a"/></svg>';
  var santaCss =
    '.zsf{position:absolute;left:0;width:100vw;top:92px;height:0;z-index:6;pointer-events:none}' +
    '.zsf .fl{position:absolute;left:0;top:0;will-change:transform;animation:zsf-x 46s linear 4s infinite both}' +
    '.zsf .bb{animation:zsf-y 3.2s ease-in-out infinite alternate;will-change:transform}' +
    // силуэт: едва видно на фоне, под курсором проявляется (подсказка, что он нажимается)
    '.zsb{all:unset;display:block;pointer-events:auto;cursor:pointer;width:92px;padding:8px;color:rgba(255,255,255,.22);transition:color .35s ease;-webkit-tap-highlight-color:transparent}' +
    '.zsb:hover,.zsb:focus-visible{color:rgba(255,255,255,.8)}' +
    'html[data-light] .zsb{color:rgba(40,80,140,.2)}html[data-light] .zsb:hover,html[data-light] .zsb:focus-visible{color:rgba(40,80,140,.7)}' +
    '.zsb svg{display:block;width:100%;height:auto}.zsb:focus-visible{outline:1px solid currentColor;outline-offset:2px;border-radius:10px}' +
    // круг 46 с: пролёт 16 с (35 %), дальше за краем
    '@keyframes zsf-x{0%{transform:translate3d(100vw,0,0)}35%,100%{transform:translate3d(-130px,0,0)}}' +
    '@keyframes zsf-y{from{transform:translate3d(0,-6px,0) rotate(-2deg)}to{transform:translate3d(0,6px,0) rotate(1.5deg)}}' +
    '.zsf.p .fl,.zsf.p .bb,.zsf.off .fl,.zsf.off .bb{animation-play-state:paused}' +
    '.zs-gift{position:fixed;left:0;top:0;width:30px;height:30px;z-index:250;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3))}' +
    '.zs-gift svg{display:block;width:100%;height:100%}' +
    '.zs-tag{position:fixed;left:0;top:0;z-index:250;width:max-content;max-width:240px;padding:11px 14px;border-radius:16px;' +
      'background:rgba(24,24,30,.94);border:1px solid rgba(255,255,255,.1);color:#f4f4f5;font:500 13.5px/1.35 Manrope,sans-serif;' +
      'box-shadow:0 14px 34px rgba(0,0,0,.38);opacity:0;pointer-events:none;transition:opacity .2s ease,transform .5s cubic-bezier(.34,1.5,.64,1)}' +
    '.zs-tag.on{opacity:1;transform:none!important;pointer-events:auto}' +
    '.zs-tag b{display:block;margin-bottom:3px;font-weight:700}' +
    '.zs-tag button{all:unset;cursor:pointer;display:inline-block;margin-top:7px;padding:5px 11px;border-radius:10px;background:#e2474c;color:#fff;font:700 15px/1 "DM Mono",monospace;letter-spacing:.04em}' +
    '.zs-tag small{display:inline-block;margin-left:8px;opacity:.55;font-size:12px}' +
    'html[data-light] .zs-tag{background:rgba(255,255,255,.97);border-color:rgba(40,70,120,.14);color:#0b1520;box-shadow:0 14px 34px rgba(40,70,120,.2)}' +
    '@media (max-width:640px){.zsf{top:64px}.zsb{width:74px}.zsf .fl{animation-duration:34s}}' +
    // «меньше движения»: не летает, едва видно у правого края первого экрана, нажатие работает
    '@media (prefers-reduced-motion:reduce){.zsf .fl{animation:none;transform:translate3d(calc(100vw - 130px),0,0)}.zsf .bb{animation:none}.zs-tag{transition:none}}' +
    '@media print{.zsf,.zs-tag,.zs-gift{display:none}}';

  // 17.12 его слова про kestudio.pro: «добавь каких-нибудь интерактивов с сугробами по всему сайту. Ну, не прям, чтобы загружено было…
  // подумай что-нибудь интересное» (идеи сверены с Codex на gpt-6.3-astra). Четыре места, всё по действию человека, без вечных анимаций:
  // 1) сугроб на главном окне карусели: переключил окно, снег осыпается и ложится на новое; 2) сугробы на ценах с сосульками: навёл или
  // коснулся карточки, одна сосулька отламывается (раз за визит); 3) сугроб над подвалом: долистал до конца, сверху падает снежок;
  // 4) нажатие на любой сугроб: он вздрагивает и осыпается. «Меньше движения»: сугробы стоят, ничего не падает
  var driftCss =
    '.zd{position:absolute;left:-8px;top:-' + TOP + 'px;height:' + H + 'px;z-index:3;pointer-events:none;background:0 0/100% 100% no-repeat;transform-origin:50% 60%}' +
    '.zd-hit{position:absolute;left:8px;right:8px;top:6px;height:' + (TOP - 4) + 'px;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.zd-host{position:relative}' +
    '.plans{padding-top:26px}' +   // место сугробам на ценах (поверх своего отступа 36 px): без него снег ложился на низ заголовка «Бесплатно или Pro»
    '.zd-hb{position:absolute;pointer-events:none;z-index:3;transition:opacity .25s ease}.zd-hb.gone{opacity:0}' +
    '.zi{position:absolute;top:' + (TOP + 1) + 'px;width:7px;height:17px;background:linear-gradient(#f2f7ff,rgba(207,226,255,.25));clip-path:polygon(0 0,100% 0,55% 100%);pointer-events:none}' +
    '.zp{position:fixed;left:0;top:0;border-radius:50%;background:#fff;pointer-events:none;z-index:200}' +
    '.zb{position:fixed;left:0;top:0;width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#d9e3f0);z-index:200;pointer-events:none;box-shadow:0 2px 4px rgba(0,0,0,.3)}' +
    '@media print{.zd,.zd-hb,.zp,.zb{display:none}}';
  function drifts() {
    if (mode === 'k' || drifts.on) return; drifts.on = 1;
    var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, R = Math.random;
    var css2 = document.createElement('style'); css2.textContent = driftCss; document.head.appendChild(css2);
    function puff(x, y, n, spread) {   // комочки снега: подлетают и падают, потом удаляются
      if (RM) return;
      for (var i = 0; i < n; i++) {
        var d = document.createElement('i'), sz = 2 + R() * 3.5, dx = (R() - .5) * 70, up = 8 + R() * 22, fall = 70 + R() * 90;
        d.className = 'zp'; d.style.width = d.style.height = sz.toFixed(1) + 'px';
        d.style.left = (x + (R() - .5) * (spread || 30)).toFixed(0) + 'px'; d.style.top = y.toFixed(0) + 'px'; document.body.appendChild(d);
        d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + (dx * .4).toFixed(0) + 'px,' + (-up).toFixed(0) + 'px)', opacity: 1, offset: .28 },
          { transform: 'translate(' + dx.toFixed(0) + 'px,' + fall.toFixed(0) + 'px)', opacity: 0 }], { duration: 850 + R() * 550, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = function () { this.effect.target.remove(); };
      }
    }
    function shake(el) { if (!RM) el.animate([{ transform: 'none' }, { transform: 'translateY(-3px) rotate(-.6deg)' }, { transform: 'translateY(1px) rotate(.4deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
    function capEl(W, v) {
      var c = document.createElement('div'); c.className = 'zd'; c._w = W; c.style.width = (W + 16) + 'px'; c.style.backgroundImage = capSVG(W, v, false);
      var h = document.createElement('div'); h.className = 'zd-hit'; h.setAttribute('aria-hidden', 'true'); c.appendChild(h);
      h.addEventListener('click', function (e) { var r = c.getBoundingClientRect(); shake(c); puff(e.clientX, r.top + TOP - 14, 16, 40); });
      return c;
    }
    // 2) цены: сугроб и три сосульки, одна отламывается при первом наведении или касании карточки
    [].forEach.call(document.querySelectorAll('.plan'), function (p) {
      var pv = function () { return innerWidth <= 640 ? 'a' : 'b'; };   // телефон: карточки тесно под заголовком, сугроб ниже
      p.classList.add('zd-host'); var c = capEl(p.offsetWidth, pv()); c._v = pv(); p.insertBefore(c, p.firstChild);
      [.22, .5, .76].forEach(function (k, i) { var z = document.createElement('i'); z.className = 'zi'; z.style.left = (8 + p.offsetWidth * k).toFixed(0) + 'px'; z.style.height = (13 + i * 3) + 'px'; c.appendChild(z); });
      var once = function () {
        p.removeEventListener('pointerenter', once); var list = c.querySelectorAll('.zi'); if (!list.length || RM) return;
        var z = list[Math.floor(R() * list.length)];
        z.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(4px,2px) rotate(8deg)', opacity: 1, offset: .15 }, { transform: 'translate(10px,140px) rotate(28deg)', opacity: 0 }],
          { duration: 900, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).onfinish = function () { z.remove(); };
      };
      p.addEventListener('pointerenter', once);
      addEventListener('resize', function () { var W = p.offsetWidth, v = pv(); if (W !== c._w || v !== c._v) { c._w = W; c._v = v; c.style.width = (W + 16) + 'px'; c.style.backgroundImage = capSVG(W, v, false); } });
    });
    // 1) главное окно карусели: сугроб повторяет его положение и наклон; при переключении осыпается и ложится на новое окно
    var stg = document.querySelector('.stage');
    if (stg) {
      var box = document.createElement('div'); box.className = 'zd-hb'; stg.appendChild(box); var hc = null, cur = stg.querySelector('.card.on');
      var place = function () {
        var on = stg.querySelector('.card.on'); if (!on) return; var cs = getComputedStyle(on);
        box.style.cssText = 'left:' + on.offsetLeft + 'px;top:' + on.offsetTop + 'px;width:' + on.offsetWidth + 'px;height:' + on.offsetHeight + 'px;transform:' + (on.style.transform || cs.transform) + ';transform-origin:' + cs.transformOrigin;
        if (!hc || hc._w !== on.offsetWidth) { if (hc) hc.remove(); hc = capEl(on.offsetWidth, 'b'); box.appendChild(hc); }
      };
      place(); addEventListener('resize', place);
      // 19.12 его слова: «сугроб… на шапочке появляется не сразу… анимация проходит… и снега еще нет». Сугроб ставится сразу (ещё под заставкой),
      // а пока веер раскрывается (окно каждый кадр меняет наклон и подъём), он каждый кадр берёт тот же transform, что у окна: едут вместе.
      // Читаю только style.transform (без пересчёта раскладки); цикл гаснет, когда окно 45 кадров стоит и заставки нет
      (function follow() { var last = '', still = 0;
        (function f() { var on = stg.querySelector('.card.on'); if (on) { var tr = on.style.transform; if (tr && tr !== last) { last = tr; box.style.transform = tr; still = 0; } else still++; }
          if (root.classList.contains('intro') || root.classList.contains('intro-out') || still < 45) requestAnimationFrame(f); })(); })();
      new MutationObserver(function () {
        var on = stg.querySelector('.card.on'); if (!on || on === cur) return; cur = on;
        if (!hc) return place();
        var r = hc.getBoundingClientRect(); puff(r.left + r.width / 2, r.top + TOP - 10, 22, r.width * .6);
        box.classList.add('gone');
        setTimeout(function () { place(); box.classList.remove('gone'); if (!RM) hc.animate([{ transform: 'scaleY(.15)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' }); }, 950);
      }).observe(stg, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }
    // 3) подвал: сугроб над ним; долистал до конца, сверху падает снежок (раз за визит)
    var ft = document.querySelector('footer');
    if (ft) {
      ft.classList.add('zd-host'); var fc = capEl(ft.offsetWidth, 'a'); ft.insertBefore(fc, ft.firstChild);
      addEventListener('resize', function () { var W = ft.offsetWidth; if (W !== fc._w) { fc._w = W; fc.style.width = (W + 16) + 'px'; fc.style.backgroundImage = capSVG(W, 'a', false); } });
      if (!RM && window.IntersectionObserver) {
        var io = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) return; io.disconnect();
          var r = fc.getBoundingClientRect(), x = r.left + r.width * (.3 + R() * .4), y1 = r.top + TOP - 24, b = document.createElement('i'); b.className = 'zb'; document.body.appendChild(b);
          b.animate([{ transform: 'translate(' + x.toFixed(0) + 'px,-20px)' }, { transform: 'translate(' + x.toFixed(0) + 'px,' + y1.toFixed(0) + 'px)' }],
            { duration: Math.min(1400, 500 + y1), easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' }).onfinish = function () { b.remove(); shake(fc); puff(x + 6, y1 + 8, 14, 20); };
        }, { threshold: .9 });
        io.observe(ft);
      }
    }
  }
  var tag = null;
  function santa() {
    // только kirilleditor: скидка на первый пакет есть только там (17.12 проверка: общий код запускал Санту и на kestudio.pro)
    if (mode !== 'k') return;
    var hero = document.querySelector('.hero'); if (!hero || hero.querySelector(':scope > .zsf')) return;
    var z = document.createElement('div'); z.className = 'zsf';
    z.innerHTML = '<div class="fl"><div class="bb"><button type="button" class="zsb">' + SANTA + '</button></div></div>';
    hero.appendChild(z);
    // полёт от края до края окна, а не первого экрана (он на широком мониторе по центру)
    var edge = function () { z.style.left = (-hero.getBoundingClientRect().left).toFixed(0) + 'px'; }; edge(); addEventListener('resize', edge);
    var b = z.querySelector('.zsb');
    b.setAttribute('aria-label', T2('Санта: подарок, скидка на первый пакет', 'Santa: a gift, a discount on your first package'));
    // за экраном Санта стоит (perf: вечные анимации не крутятся вне видимости)
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { z.classList.toggle('off', !es[0].isIntersecting); }).observe(hero);
    if (!tag) {
      tag = document.createElement('div'); tag.className = 'zs-tag'; tag.setAttribute('role', 'status'); document.body.appendChild(tag);
      document.addEventListener('pointerdown', function (e) { if (tag.classList.contains('on') && !tag.contains(e.target) && !e.target.closest('.zsb')) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      addEventListener('scroll', function () { if (tag.classList.contains('on')) close(); }, { passive: true });
    }
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (tag.classList.contains('on')) return close();
      b.setAttribute('aria-label', T2('Санта: подарок, скидка на первый пакет', 'Santa: a gift, a discount on your first package'));
      z.classList.add('p');   // Санта зависает, пока ярлык открыт
      tag.innerHTML = '<b>' + T2('Хо-хо-хо!', 'Ho-ho-ho!') + '</b>' + T2('Скидка 10% на первый пакет по коду', '10% off your first package with code') +
        '<br><button type="button" title="' + T2('Скопировать', 'Copy') + '">ke10</button><small>' + T2('нажми, чтобы скопировать', 'tap to copy') + '</small>';
      tag.querySelector('button').addEventListener('click', function (ev) {
        ev.stopPropagation(); var sm = tag.querySelector('small');
        (navigator.clipboard ? navigator.clipboard.writeText('ke10') : Promise.reject()).then(function () { sm.textContent = T2('скопировано', 'copied'); }, function () { sm.textContent = T2('код: ke10', 'code: ke10'); });
      });
      // подарок выпадает из саней, падает с ускорением и на месте раскрывается в ярлык (в пределах экрана, ниже шапки сайта)
      var r = b.getBoundingClientRect(), hd = document.querySelector('header'), hb = hd ? hd.getBoundingClientRect().bottom : 0;
      var gx = r.left + r.width * .78, gy = r.top + r.height * .45, fall = Math.min(150, innerHeight * .2);
      var g = document.createElement('div'); g.className = 'zs-gift'; g.innerHTML = GIFT; document.body.appendChild(g);
      g.style.transform = 'translate(' + (gx - 15) + 'px,' + (gy - 15) + 'px) scale(.4)';
      var land = function () {
        g.remove(); tag.classList.remove('on'); tag.style.transition = 'none';
        var w = tag.offsetWidth, h = tag.offsetHeight, cx = gx, cy = gy + fall;
        var x = Math.min(Math.max(12, cx - w / 2), innerWidth - w - 12), y = Math.min(Math.max(hb + 8, cy - h / 2), innerHeight - h - 12);
        // на портрет не садится (лицо не закрываем): сбоку от карточки, где есть место, иначе над ней
        var fr = document.querySelector('.portrait-frame'), q = fr && fr.getBoundingClientRect();
        if (q && x < q.right && x + w > q.left && y < q.bottom && y + h > q.top) {
          if (q.left - w - 16 >= 12) x = q.left - w - 16; else if (q.right + 16 + w <= innerWidth - 12) x = q.right + 16;
          else y = Math.max(hb + 8, q.top - h - 40);
        }
        tag.style.left = x + 'px'; tag.style.top = y + 'px'; tag.style.transformOrigin = '50% 50%';
        tag.style.transform = 'translate(' + (cx - x - w / 2).toFixed(0) + 'px,' + (cy - y - h / 2).toFixed(0) + 'px) scale(.12)';
        void tag.offsetWidth; tag.style.transition = ''; tag.classList.add('on');
      };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
      var an = g.animate([{ transform: g.style.transform }, { transform: 'translate(' + (gx - 15) + 'px,' + (gy - 15 + fall) + 'px) scale(1) rotate(-12deg)' }],
        { duration: 620, easing: 'cubic-bezier(.45,0,.85,.4)', fill: 'forwards' });
      an.onfinish = land;
    });
    function close() { document.querySelectorAll('.zs-gift').forEach(function (n) { n.remove(); }); tag.classList.remove('on'); document.querySelectorAll('.zsf.p').forEach(function (n) { n.classList.remove('p'); }); }
  }

  function start() {
    if (start.done) return; start.done = 1;
    // 17.12 живой kestudio.pro на медленной сети включал снег на 8,9 с (zima.js в общей очереди): снег теперь статичным CSS и слоем прямо
    // в странице (<style> в head, <div class="zima"> в начале body), рисуется с первым кадром. Есть он — скрипт его не создаёт
    var z = document.querySelector('.zima');
    if (!z) {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    z = document.createElement('div'); z.className = 'zima'; z.setAttribute('aria-hidden', 'true');
    // дальний слой: много мелких и тусклых; ближний: мало, крупнее. Светлая тема: тёмно-голубые (белых на светлом не видно)
    // плитки по одной в свободное время, сначала для нынешней темы; снег проявляется, когда готовы обе её плитки
    var L = root.hasAttribute('data-light'), jobs = [
      ['--zf', 26, .7, 1.4, .30, .62, '255,255,255', 7], ['--zn', 7, 1.4, 2.3, .45, .85, '255,255,255', 91],
      ['--zfl', 26, .7, 1.4, .32, .60, '52,96,158', 7], ['--znl', 7, 1.4, 2.3, .45, .78, '52,96,158', 91]];
    if (L) jobs = jobs.slice(2).concat(jobs.slice(0, 2));
    // 17.12 его «снег не сразу появляется» (оба сайта): плитки из CSS-градиентов сразу, без картинок и без проявления
    jobs.forEach(function (j) { z.style.setProperty(j[0], gradTile(j[1], j[2], j[3], j[4], j[5], j[6], j[7], /n$|nl$/.test(j[0]) ? T2 : T)); });
    z.classList.add('on'); try { performance.mark('zima-on'); } catch (e) {}
    z.innerHTML = '<div class="fr"></div><b><i class="f"></i></b><b class="n"><i class="n"></i></b>';
    document.body.appendChild(z);
    }
    // пока заставка на экране, снег над ней (kestudio #intro, kirilleditor #ks-intro); ушла — снег за содержимым, как раньше
    z.classList.add('top');
    var gone = mode === 'k' ? function () { return root.hasAttribute('data-intro-gone') || !document.getElementById('ks-intro') && root.hasAttribute('data-intro-done'); }
      : function () { return !document.getElementById('intro') && !root.classList.contains('intro'); };
    // 19.12: kestudio, сугроб на главном окне ставится сразу, как есть окно (раньше после заставки и простоя: окно уже выезжало без снега)
    if (mode !== 'k') (function e() { if (document.querySelector('.stage .card.on')) drifts(); else if (!drifts.on) setTimeout(e, 60); })();
    (function w() { if (gone()) { z.classList.remove('top'); root.classList.add('zima-low'); idle(drifts); } else setTimeout(w, 150); })();   // zima-low: статичный CSS kestudio опускает снег за содержимое
    setInterval(function () { cap(); santa(); }, 1500);   // после заставки: смена языка и раскладки React, ширина карточки сверяется раз в 1,5 с (без перерисовки, если не изменилась)
  }
  // сугроб: стиль сразу, картинка как только React поставил карточку (ищем узел, раскладку меряем один раз)
  // 17.12 замер: <style>, вставленные сразу при загрузке, отодвигали первую отрисовку страницы на ~0,8 с (CPU ×4). Ставим их вместе с сугробом
  var cs = null;
  function styles() { if (cs) return; var cb = document.createElement('style'); cb.textContent = capCss + santaCss; document.head.appendChild(cb);
    cs = document.createElement('style'); cs.id = 'zima-cap'; document.head.appendChild(cs); }
  addEventListener('resize', cap);
  // 17.12 замер intro_probe: вставка при появлении React сдвигала старт букв заставки на ~0,2 с. Портрет проявляется под шторкой заставки,
  // поэтому ставим, когда буквы долетели (data-ks-fly), до ухода шторки ~1 с; без заставки (вход с середины) по data-intro-done
  var t1 = Date.now();
  if (mode === 'k') (function find() {
    var go = mode !== 'k' || root.hasAttribute('data-ks-fly') || root.hasAttribute('data-intro-done') || Date.now() - t1 > 7000;
    if (go && document.querySelector('.portrait-stage')) { styles(); cap(); santa(); }
    if (!capW && Date.now() - t1 < 15000) setTimeout(find, 50);
  })();
  try { performance.mark('zima-run'); } catch (e) {}   // замер: когда скрипт снега запустился и когда снег включён
  (function poll() {
    // 17.12 его «снег не сразу появляется»: оба сайта стартуют сразу после первого кадра (до него нельзя: вставка стиля до первой
    // отрисовки отодвигала её), а во вкладке в фоне, где кадров нет, не позже 0,12 с
    if (!document.body) return setTimeout(poll, 30);
    var go = 0, f = function () { if (!go++) setTimeout(start, 0); };
    requestAnimationFrame(f); setTimeout(f, 120);
  })();
})();

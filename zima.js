/* Зимнее оформление (17.12, его слова: «зимнее оформление новогоднее… и для моего сайта kirilleditor.pro»): лёгкий снег и тихий иней сверху.
   Выключить после праздников: убрать атрибут data-zima у <html> (или строку <script src="zima.js">). Файл общий для kestudio.pro и kirilleditor.pro.
   data-zima="k" = kirilleditor: снег ждёт data-intro-done; иначе ждёт, пока уйдёт заставка #intro.
   Без перерисовок: снег = два слоя с готовой картинкой, едут только transform (видеокарта), страница не перерисовывается.
   «Меньше движения» в системе: снег стоит. На светлой теме (html[data-light]) снежинки тёмно-голубые. */
(function () {
  var root = document.documentElement, mode = root.getAttribute('data-zima');
  if (mode === null || mode === 'off') return;
  // сторона плитки, px; слой едет ровно на T, поэтому петля без шва. На телефоне плитка меньше: слой ниже и легче для видеокарты
  var T = Math.min(screen.width, screen.height) < 700 ? 420 : 600, TN = Math.round(T * 1.37);   // ближний слой; не путать с T2 (язык) ниже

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
  function capSVG(W, v, light, k) { W = Math.max(W, 40);
    var s = 7 + (W + (k || 0)) % 89, rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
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
  // 18.12 его слова: «вот у нас есть на моей аватарке… снег… добавить еще снег где-нибудь… не так, чтобы раздражал… просто был где-то, уместно»:
  // тот же сугроб (мягкий A, без сосулек) лежит на двух больших кнопках «Контакты» (вдоль подвала пробовал 18.12: длинная ровная полоса, не к месту). Псевдоэлементы, в узлы React не лезем;
  // у кнопки «Почта» ::before занят (React пишет туда «Email»), поэтому на кнопках ::after. Стоят с первой отрисовки, ничего не проявляется
  // 18.12 круг 2 его слова: «добавить каких-нибудь сосулек… на моей аватарке, где-то снизу… еще какие-то такие элементы заснежия»:
  // сосульки под нижней кромкой портрета (свой слой .zic: оба псевдоэлемента портрета заняты) и сугроб на верхнем крае карточки KE Studio
  // (.ks-in::before; .ks-in стал position:relative, внутри него никто не позиционируется от #ks, проверено)
  var HOSTS = [['.portrait-stage', '::before'], ['#contact .v4-tgbig', '::after', 'a'], ['#contact .email-button', '::after', 'a'], ['.ks-in', '::before', 'b']];
  function iciSVG(W, light) {
    var s = 11 + W % 97, rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, f = function (n) { return n.toFixed(1); };
    // 19.12 его скрин: «на уголке не хватает обводки… на углах у карточки». Обводка карточки = градиент по кругу, в нижних углах почти прозрачный,
    // а лёд был прямой полосой только между скруглениями: яркая полоса обрывалась, углы казались голыми. Теперь кромка льда идёт по скруглениям
    // (радиус 24, как у карточки) и тает вверх, в обводку. Слой выше на 24 px, сосульки сдвинуты на столько же (Y0)
    var Y0 = 24, hc = light ? '#7fa6d8' : '#cfe2ff', top = light ? '#ffffff' : '#f4f9ff';
    var n = Math.max(5, Math.round(W / 46)), o = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="64" viewBox="0 0 ' + W + ' 64"><defs>' +
      '<linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '" stop-opacity=".97"/><stop offset="1" stop-color="' + hc + '" stop-opacity="' + (light ? '.55' : '.18') + '"/></linearGradient>' +
      '<linearGradient id="r" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="' + (Y0 + 1) + '"><stop offset="0" stop-color="' + top + '" stop-opacity="0"/><stop offset=".55" stop-color="' + top + '" stop-opacity=".55"/><stop offset="1" stop-color="' + top + '" stop-opacity=".97"/></linearGradient></defs>' +
      '<g transform="translate(0 ' + Y0 + ')">' +
      '<rect x="24" y="0" width="' + (W - 48) + '" height="2.6" rx="1.3" fill="url(#i)"/>';   // кромка льда по низу карточки, между скруглениями
    for (var k = 0; k < n; k++) {
      var x = 30 + (W - 60) * (k + .15 + rnd() * .7) / n, ln = (k % 3 === 1 ? 18 : 7) + rnd() * (k % 3 === 1 ? 18 : 12), wd = 2.2 + rnd() * 2.6;
      o += '<path d="M' + f(x - wd) + ' 1Q' + f(x - wd * .35) + ' ' + f(ln * .55) + ' ' + f(x) + ' ' + f(ln) + 'Q' + f(x + wd * .35) + ' ' + f(ln * .55) + ' ' + f(x + wd) + ' 1Z" fill="url(#i)"' +
        (light ? ' stroke="rgba(90,130,190,.45)" stroke-width=".6"' : '') + '/>' +
        '<path d="M' + f(x - wd * .35) + ' 2Q' + f(x - wd * .2) + ' ' + f(ln * .45) + ' ' + f(x - .3) + ' ' + f(ln * .8) + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>';
    }
    // кромка по скруглениям: от верха угла (тает) до низа, где начинается прямая полоса; толщина как у полосы
    o += '</g><path d="M1.2 ' + (Y0 - 20) + 'A' + (Y0 - 1) + ' ' + (Y0 - 1) + ' 0 0 0 24.5 ' + (Y0 + 1.3) + 'M' + (W - 24.5) + ' ' + (Y0 + 1.3) + 'A' + (Y0 - 1) + ' ' + (Y0 - 1) + ' 0 0 0 ' + (W - 1.2) + ' ' + (Y0 - 20) + '" fill="none" stroke="url(#r)" stroke-width="2.4" stroke-linecap="round"/>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(o + '</svg>') + '")';
  }
  var capW = 0, capKey = '';
  function cap() {
    var el = document.getElementById('zima-cap'); if (!el) return;
    var ps = document.querySelector('.portrait-stage');
    if (ps && !ps.querySelector(':scope > .zic')) { var ic = document.createElement('i'); ic.className = 'zic'; ic.setAttribute('aria-hidden', 'true'); ps.appendChild(ic); }
    var vP = root.getAttribute('data-cap') || 'c';   // 17.12 его выбор для портрета: C (пышный с сосульками)
    var ws = HOSTS.map(function (h) { var n = document.querySelector(h[0]); return n ? n.offsetWidth : 0; });
    if (!ws[0]) return; var key = ws.join(',') + vP; if (key === capKey) return; capKey = key; capW = ws[0];
    var out = ''; HOSTS.forEach(function (h, i) {
      if (!ws[i]) return; var v = h[2] || vP, s = h[0] + h[1];
      out += s + '{background-image:' + capSVG(ws[i], v, false) + '}html[data-light] ' + s + '{background-image:' + capSVG(ws[i], v, true) + '}';
    });
    out += '.zic{background-image:' + iciSVG(ws[0], false) + '}html[data-light] .zic{background-image:' + iciSVG(ws[0], true) + '}';
    el.textContent = out;
  }
  // 19.12 его слова: «когда происходит… раскрытие карточки, то сосульки… просто телепортируются, становятся частью самой карточки».
  // Причина: React раскрывает «Обо мне» обрезкой снизу (clip-path inset 850 мс), а раскладка блока уже полной высоты, и .zic за один кадр
  // встаёт в итоговый низ; закрытие наоборот (высота 780 мс), сосульки стоят внизу и прыгают в конце. Теперь .zic повторяет ту же анимацию
  // края (только transform, та же кривая и длительность) и гаснет синхронно с анимацией React (её cancel(), а не событие: оно на кадр позже)
  (function () {
    var prev = Element.prototype.animate;
    function px(v) { var m = /([\d.]+)px/.exec(v || ''); return m ? +m[1] : 0; }
    Element.prototype.animate = function (kf, opt) {
      var a = prev.apply(this, arguments);
      try {
        if (!this.classList || !this.classList.contains('portrait-frame') || !Array.isArray(kf) || kf.length !== 2) return a;
        var z = this.parentNode && this.parentNode.querySelector(':scope > .zic'); if (!z) return a;
        var from = 0, to = 0;
        if (kf[0].clipPath) { var m = /inset\(\s*0(?:px)?\s+0(?:px)?\s+([\d.]+)px/.exec(kf[0].clipPath), n = /inset\(\s*0(?:px)?\s+0(?:px)?\s+([\d.]+)px/.exec(kf[1].clipPath || ''); from = -(m ? +m[1] : 0); to = -(n ? +n[1] : 0); }
        else if (kf[0].height && kf[1].height) { from = 0; to = px(kf[1].height) - px(kf[0].height); }
        else return a;
        if (from === to) return a;
        var o = typeof opt === 'number' ? { duration: opt } : Object.assign({}, opt);
        var b = prev.call(z, [{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }], o);
        var c = a.cancel; a.cancel = function () { try { b.cancel(); } catch (e) {} return c.apply(this, arguments); };
        // perf.js п. 4 (Mac) держит анимации React на первом кадре 2 кадра: сосульки ждут вместе с ними
        if (a.playState === 'paused') { b.pause(); (function sync(k) { requestAnimationFrame(function () {
          if (a.playState === 'running') { b.currentTime = a.currentTime; b.play(); } else if (a.playState === 'paused' && k < 8) sync(k + 1); }); })(0); }
      } catch (e) {}
      return a;
    };
  })();
  var css =
    '.zima{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;opacity:0;transition:opacity 1.6s ease;contain:strict}' +
    '.zima.on{opacity:1}.zima.top{z-index:400}.zima{transition:none}' + (mode !== 'k' ? '' +
      // 17.12 его «не нравится, что ты сделал полностью прозрачной подложку»: снег поверх «полос» (.band) читался как прозрачное стекло.
      // Подложка снова сплошная, снег за ней (виден между блоками)
      '' : '') +
    '.zima i{position:absolute;left:-16px;right:-16px;top:-' + T + 'px;bottom:0;background-size:' + T + 'px ' + T + 'px;will-change:transform;animation:zima-f 38s linear infinite}' +
    '.zima i.n{top:-' + TN + 'px;background-size:' + TN + 'px ' + TN + 'px;animation:zima-f2 22s linear infinite}' +
    '@keyframes zima-f2{to{transform:translate3d(0,' + TN + 'px,0)}}' +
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
  var CAPS = '.portrait-stage::before,#contact .v4-tgbig::after,#contact .email-button::after,.ks-in::before';
  var capCss = CAPS + '{content:"";position:absolute;left:-8px;right:-8px;top:-' + TOP + 'px;height:' + H + 'px;z-index:3;pointer-events:none;background:0 0/100% 100% no-repeat}' +
    // телефон: кнопки столбиком, второй сугроб тесно лез между ними: снег только на верхней
    '@media (max-width:700px){#contact .email-button::after{display:none}}' +
    '.ks-in{position:relative}.zic{position:absolute;left:0;right:0;bottom:-38px;height:64px;z-index:3;pointer-events:none;background:0 0/100% 100% no-repeat}' +
    '@media print{.zic{display:none}}' +
    '@media print{' + CAPS + '{display:none}}';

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
    // 18.12 его слова про ярлык: «выглядит супер как-то нейрослопно… чтобы выглядела красиво, лампово, уютненько… по-новогоднему».
    // Вместо тёмной стеклянной плашки бирка с подарка: висит на бечёвке и раскачивается, пока не успокоится. Три вида на выбор (html data-gift):
    // a бумажная бирка (кремовая, красно-белая бечёвка, веточка ели), b тёмная открытка с тёплой гирляндой, c крафт-бумага с наклейкой.
    // Без SVG-фильтров и шума (замер 17.12), цвета своих SVG через style, шрифты только сайта (Manrope, IBM Plex Mono)
    '.zs-tag{position:fixed;left:0;top:0;z-index:250;width:216px;padding-top:34px;opacity:0;pointer-events:none;transition:opacity .2s ease,transform .5s cubic-bezier(.34,1.5,.64,1);font:500 14px/1.35 Manrope,sans-serif;text-align:center}' +
    '.zs-tag.on{opacity:1;transform:none!important}.zs-tag.on .zt-c{pointer-events:auto}' +
    '.zt{position:relative;transform-origin:50% -34px;transform:rotate(-1.5deg);filter:drop-shadow(0 14px 18px rgba(0,0,0,.32))}' +
    '.zs-tag.on .zt{animation:zt-sw 1.7s cubic-bezier(.3,.55,.35,1) both}' +
    '@keyframes zt-sw{0%{transform:rotate(-13deg)}30%{transform:rotate(7deg)}55%{transform:rotate(-4.5deg)}76%{transform:rotate(1.8deg)}100%{transform:rotate(-1.5deg)}}' +
    // бечёвка от отверстия вверх
    '.zt-s{position:absolute;left:50%;top:-34px;width:2px;height:48px;margin-left:-1px;border-radius:1px;background:repeating-linear-gradient(170deg,#c8463a 0 4px,#f6efe2 4px 8px)}' +
    '.zt-c{position:relative;padding:38px 18px 16px;color:#3a2a1c;background:radial-gradient(120% 60% at 20% 0,rgba(255,255,255,.55),rgba(255,255,255,0) 60%),linear-gradient(172deg,#fbf6ea,#f0e4ca);' +
      'clip-path:polygon(20px 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%,0 20px);border-radius:0 0 8px 8px}' +
    // отверстие с картонным колечком
    '.zt-h{position:absolute;left:50%;top:9px;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;background:#15120f;box-shadow:0 0 0 3px #e4d3b0}' +
    'html[data-light] .zt-h{background:#e8edf3}' +
    '.zt-e{position:absolute;right:14px;top:6px;width:36px;height:auto;pointer-events:none}' +
    '.zt-k{display:block;font:600 12px/1.2 Manrope,sans-serif;color:#b2432f;margin-bottom:4px}' +
    '.zt-t{display:block;font:800 25px/1.1 Manrope,sans-serif;letter-spacing:-.01em;color:#2c1f14;margin-bottom:6px}' +
    '.zt-p{display:block;color:#5c4834;font-size:14px}' +
    '.zt-code{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:13px;padding:9px 10px 8px;border:1.5px dashed rgba(178,67,47,.5);border-radius:10px;background:rgba(255,255,255,.5);transition:background .2s ease;-webkit-tap-highlight-color:transparent}' +
    '.zt-code:hover{background:rgba(255,255,255,.85)}.zt-code:focus-visible{outline:2px solid #b2432f;outline-offset:2px}' +
    '.zt-code span{display:block;font:600 21px/1.1 "IBM Plex Mono",monospace;letter-spacing:.14em;color:#b2432f}' +
    '.zt-code small{display:block;margin-top:3px;font:500 11.5px/1.2 Manrope,sans-serif;color:#8a735a}' +
    '.zt-g{display:none}' +
    // b: тёмная открытка, сверху гирлянда тёплых лампочек (мигают только прозрачностью ореола и только пока открыта)
    'html[data-gift=b] .zs-tag{padding-top:0}html[data-gift=b] .zt{transform-origin:50% 0}html[data-gift=b] .zt-s,html[data-gift=b] .zt-h,html[data-gift=b] .zt-e{display:none}' +
    'html[data-gift=b] .zt-c{clip-path:none;border-radius:18px;padding:38px 18px 16px;color:#f3ead8;background:radial-gradient(90% 70% at 50% 0,rgba(240,170,80,.16),rgba(240,170,80,0) 70%),linear-gradient(180deg,#241e18,#16120e);box-shadow:inset 0 0 0 1px rgba(240,199,102,.16)}' +
    'html[data-gift=b] .zt-g{display:block;position:absolute;left:0;top:2px;width:100%;height:auto;pointer-events:none}' +
    'html[data-gift=b] .zt-k{color:#e9b872}html[data-gift=b] .zt-t{color:#f0c766}html[data-gift=b] .zt-p{color:rgba(243,234,216,.78)}' +
    'html[data-gift=b] .zt-code{border:0;background:#f0c766}html[data-gift=b] .zt-code:hover{background:#f5d585}html[data-gift=b] .zt-code span{color:#241b0f}html[data-gift=b] .zt-code small{color:rgba(36,27,15,.62)}' +
    'html[data-gift=b] .zs-tag.on .zt-g .gl{animation:zt-tw 2.4s ease-in-out infinite alternate}' +
    '@keyframes zt-tw{from{opacity:.25}to{opacity:.85}}' +
    // c: крафт-бумага, светлая бечёвка, код на кремовой наклейке
    'html[data-gift=c] .zt-s{background:repeating-linear-gradient(170deg,#efe2c4 0 4px,#cdb88f 4px 8px)}' +
    'html[data-gift=c] .zt-c{color:#2f1f10;background:radial-gradient(120% 60% at 20% 0,rgba(255,240,210,.35),rgba(255,240,210,0) 60%),linear-gradient(172deg,#cfa472,#b98953)}' +
    'html[data-gift=c] .zt-h{box-shadow:0 0 0 3px #ead9b8}html[data-gift=c] .zt-k{color:#7a2418}html[data-gift=c] .zt-t{color:#2a1a0c}html[data-gift=c] .zt-p{color:#3d2814}' +
    'html[data-gift=c] .zt-code{border:0;background:#f8f0df;box-shadow:0 2px 0 rgba(90,55,20,.25)}html[data-gift=c] .zt-code:hover{background:#fffaf0}html[data-gift=c] .zt-code span{color:#a8362a}' +
    // переключатель вида только на localhost (выбор Кирилла), на живом сайте его нет
    '.zt-pick{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:400;display:flex;gap:6px;align-items:center;padding:6px 8px 6px 12px;border-radius:14px;background:rgba(20,20,24,.9);color:#fff;font:600 13px Manrope,sans-serif}' +
    '.zt-pick button{all:unset;cursor:pointer;width:30px;height:28px;border-radius:9px;text-align:center;line-height:28px;background:rgba(255,255,255,.1)}.zt-pick button.on{background:#f0c766;color:#1a140c}' +
    '.zt-pick i{width:1px;height:18px;margin:0 6px;background:rgba(255,255,255,.18)}.zt-pick span{margin-left:2px}' +
    // 18.12 его слова: «чтобы этот Санта… не только в самом верху был… летал… в разных местах появлялся», пока человек листает сайт:
    // при входе в новый раздел один пролёт поперёк окна (раз на раздел за визит, не чаще раза в 8 с), направление чередуется
    '.zsx{position:fixed;left:0;top:0;width:0;height:0;z-index:15;pointer-events:none}' +
    '.zsx .fl{position:absolute;left:0;top:0;will-change:transform}.zsx .bb{animation:zsf-y 3.2s ease-in-out infinite alternate;will-change:transform}' +
    '.zsx.p .bb{animation-play-state:paused}.zsb.r svg{transform:scaleX(-1)}.zs-fly .zsf{display:none}' +
    '@media (max-width:640px){.zsf{top:64px}.zsb{width:74px}.zsf .fl{animation-duration:34s}}' +
    // «меньше движения»: не летает, едва видно у правого края первого экрана, нажатие работает; бирка не качается
    '@media (prefers-reduced-motion:reduce){.zsf .fl{animation:none;transform:translate3d(calc(100vw - 130px),0,0)}.zsf .bb{animation:none}.zs-tag{transition:none}.zs-tag.on .zt,.zs-tag.on .zt-g .gl{animation:none}}' +
    '@media print{.zsf,.zsx,.zs-tag,.zs-gift,.zt-pick{display:none}}';
  // веточка ели с ягодами в углу бирки
  var SPRIG = '<svg class="zt-e" viewBox="0 0 40 30" aria-hidden="true">' +
    '<path d="M4 24Q18 16 36 6" style="stroke:#6b4a2e;stroke-width:1.6;fill:none;stroke-linecap:round"/>' +
    [[8, 22], [13, 19], [18, 16.5], [23, 13.5], [28, 10.5], [33, 7.5]].map(function (p, i) {
      return '<path d="M' + p[0] + ' ' + p[1] + 'l' + (-3 - i * .2) + ' -6M' + p[0] + ' ' + p[1] + 'l' + (4 + i * .2) + ' 3.5" style="stroke:#3f6b4f;stroke-width:2;stroke-linecap:round;fill:none"/>'; }).join('') +
    '<circle cx="9" cy="26" r="2.6" style="fill:#c8463a"/><circle cx="13.5" cy="27" r="2.2" style="fill:#b2432f"/><circle cx="11" cy="23" r="1.9" style="fill:#d8584a"/></svg>';
  // гирлянда для вида b: провод двумя провисами и семь тёплых лампочек с ореолами
  var GARL = (function () {
    var cols = ['#f0c766', '#ff9f5e', '#f6e7c1', '#e8705a', '#f0c766', '#ff9f5e', '#f6e7c1'], o = '<svg class="zt-g" viewBox="0 0 216 34" aria-hidden="true">' +
      '<path d="M-2 5Q54 26 108 9Q162 26 218 5" style="stroke:#4a3d2f;stroke-width:1.3;fill:none"/>';
    // высота провода над точкой x (кривая Безье провиса; x по t почти линеен)
    var y = function (x) { var a = x < 108, t = a ? (x + 2) / 110 : (x - 108) / 110, p = a ? 5 : 9, q = a ? 9 : 5; return p * (1 - t) * (1 - t) + 52 * t * (1 - t) + q * t * t; };
    [18, 46, 76, 108, 140, 170, 198].forEach(function (x, i) {
      var yy = y(x), c = cols[i];
      o += '<circle class="gl" cx="' + x + '" cy="' + (yy + 7) + '" r="8" style="fill:' + c + ';opacity:.5;animation-delay:' + (-i * .9).toFixed(1) + 's"/>' +
        '<rect x="' + (x - 2) + '" y="' + (yy - 1) + '" width="4" height="4" rx="1" style="fill:#3a3026"/>' +
        '<ellipse cx="' + x + '" cy="' + (yy + 7) + '" rx="3.4" ry="4.6" style="fill:' + c + '"/>';
    });
    return o + '</svg>';
  })();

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
    '.stage .card .zd{transition:filter .6s ease}@media(max-width:640px){.stage .card .zd{margin-top:-9px}}.stage .card:not(.on) .zd{filter:brightness(.42)}.stage .card:not(.on) .zd-hit{pointer-events:none}' +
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
    function capEl(W, v, k) {
      var c = document.createElement('div'); c.className = 'zd'; c._w = W; c.style.width = (W + 16) + 'px'; c.style.backgroundImage = capSVG(W, v, false, k);
      var h = document.createElement('div'); h.className = 'zd-hit'; h.setAttribute('aria-hidden', 'true'); c.appendChild(h);
      h.addEventListener('click', function (e) { e.stopPropagation(); var r = c.getBoundingClientRect(); shake(c); puff(e.clientX, r.top + TOP - 14, 16, 40); });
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
    // 1) окна карусели: у каждого свой сугроб, внутри окна (24.12). Чем дальше окно, тем темнее, как и само окно
    [].forEach.call(document.querySelectorAll('.stage .card'), function (cd, n) {
      var c = null, put = function () { var W = cd.offsetWidth; if (W < 40) { requestAnimationFrame(put); return; } if (c && c._w === W) return; if (c) c.remove(); c = capEl(W, innerWidth <= 640 ? 'a' : 'b', n * 17 + 1); cd.appendChild(c); };
      put(); addEventListener('resize', put);
    });
    // 3) подвал: сугроб над ним; долистал до конца, сверху падает снежок (раз за визит)
    var ft = document.querySelector('footer');
    if (ft) {
      ft.classList.add('zd-host'); var fc = capEl(ft.offsetWidth, 'a'); ft.insertBefore(fc, ft.firstChild);
      addEventListener('resize', function () { var W = ft.offsetWidth; if (W !== fc._w) { fc._w = W; fc.style.width = (W + 16) + 'px'; fc.style.backgroundImage = capSVG(W, 'a', false); } });
      // снеговик: собирается из падающих комов, следит глазами за мышью, на нажатие бросает снежок прямо в экран; на третий раз входит в раж и рассыпается сам. 24.12 «чтобы нажимаешь на него, что-то происходило интересное»
      var sm = document.createElement('div'); sm.className = 'zm'; sm.setAttribute('role', 'button'); sm.tabIndex = 0; sm.setAttribute('aria-label', T2('Снеговик: бросит в тебя снежок', 'Snowman: throws a snowball at you'));
      sm.innerHTML = '<svg class="ar" viewBox="0 0 76 104"><g class="al"><path d="M22 47 5 33M10 37l-1-8M12 39l-8 1"/></g></svg><i></i><i></i><i></i><svg class="fc" viewBox="0 0 44 48"><g><g class="ey"><circle cx="17" cy="32" r="2.100"/><circle cx="27" cy="32" r="2.100"/></g><rect x="16" y="37" width="12" height="2.600" rx="1.300" fill="#e8b65a"/></g><g><path d="M9 21C11 10 20 4 30 7c4 1.200 7 5 8 9l-4 1.500c-1-1.500-2-2-3.200-1.800L35 21z" fill="#c8373f"/><rect x="6" y="18.500" width="32" height="6.500" rx="3.200" fill="#f4f7fc"/><circle cx="37" cy="17.500" r="3.800" fill="#fff"/></g></svg><svg class="ar" viewBox="0 0 76 104"><g class="rt"><path d="M54 47 71 33M66 37l1-8M64 39l8 1"/></g></svg>';
      ft.appendChild(sm); var P = [].slice.call(sm.querySelectorAll('i')).concat([sm.querySelector('.fc > g:nth-child(1)'), sm.querySelector('.fc > g:nth-child(2)')]), AL = sm.querySelector('.al'), AR = sm.querySelector('.rt'), EY = sm.querySelector('.ey'), bz = false, hits = 0;
      var land = function (k) { var r = sm.getBoundingClientRect(), y = [r.bottom - 4, r.bottom - 48 * r.width / 76, r.bottom - 76 * r.width / 76][k]; puff(r.left + r.width / 2, y, [16, 10, 7][k], [60, 40, 28][k]); if (!k) shake(fc); for (var q = 0; q < k; q++) P[q].animate([{ transform: 'none' }, { transform: 'scale(1.09,.9)' }, { transform: 'scale(.98,1.03)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); };
      var side = function (d, kx) { setTimeout(function () { var r = fc.getBoundingClientRect(), x = r.left + r.width * kx, y1 = r.top + TOP - 20, b = document.createElement('i'); b.className = 'zb'; document.body.appendChild(b); b.animate([{ transform: 'translate(' + x.toFixed(0) + 'px,' + (y1 - 420).toFixed(0) + 'px)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translate(' + x.toFixed(0) + 'px,' + y1.toFixed(0) + 'px)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }).onfinish = function () { b.remove(); puff(x + 6, y1 + 6, 12, 18); }; }, d); };
      var wavy = function () { AR.animate([{ transform: 'none' }, { transform: 'rotate(-26deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-26deg)' }, { transform: 'none' }], { duration: 1000, easing: 'ease-in-out' }); };
      var build = function (first) { bz = true; hits = 0; if (first) { side(120, .14); side(760, .52); side(1240, .33); } AL.style.opacity = AR.style.opacity = 0;
        [0, 1, 2].forEach(function (k) { P[k].style.opacity = 0; var a = P[k].animate([{ transform: 'translateY(-440px)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: 260 + k * 470, easing: 'cubic-bezier(.5,0,.9,.55)', fill: 'backwards' }); a.onfinish = function () { P[k].style.opacity = 1; P[k].animate([{ transform: 'none' }, { transform: 'scale(1.14,.82)', transformOrigin: '50% 100%' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); land(k); if (k === 2) [AL, AR].forEach(function (g) { g.style.opacity = 1; g.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); }); }; });
        [3, 4].forEach(function (k) { P[k].style.opacity = 0; var a = P[k].animate(k === 3 ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-300px) rotate(-14deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], { duration: k === 3 ? 160 : 560, delay: k === 3 ? 1980 : 2060, easing: k === 3 ? 'linear' : 'cubic-bezier(.5,0,.75,.9)', fill: 'backwards' }); a.onfinish = function () { P[k].style.opacity = 1; if (k === 4) { bz = false; wavy(); sm.animate([{ transform: 'none' }, { transform: 'scale(1.03,.96)', transformOrigin: '50% 100%' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); } }; }); };
      var crumble = function () {   // 24.12 «исчезновение поплавнее»: голова клонится, комья по одному оседают в сугроб и тают, шапка ложится последней
        bz = true; var ez = 'cubic-bezier(.45,0,.4,1)', go = function (e, k, d, w) { e.animate(k, { duration: d, delay: w, easing: ez, fill: 'forwards' }).onfinish = function () { e.style.opacity = 0; this.cancel(); }; }, r = sm.getBoundingClientRect(), q = r.width / 76;
        go(P[3], [{ opacity: 1 }, { opacity: 0 }], 260, 120); [AL, AR].forEach(function (e, n) { go(e, [{ transform: 'none', opacity: 1 }, { transform: 'rotate(' + (n ? 70 : -70) + 'deg)', opacity: 1, offset: .6 }, { transform: 'translateY(26px) rotate(' + (n ? 96 : -96) + 'deg)', opacity: 0 }], 780, 60); });
        go(P[2], [{ transform: 'none', opacity: 1 }, { transform: 'translate(-7px,2px) rotate(-14deg)', opacity: 1, offset: .3 }, { transform: 'translate(-26px,60px) scale(1.02,.8)', opacity: 1, offset: .72 }, { transform: 'translate(-34px,80px) scale(1.25,.1)', opacity: 0 }], 1150, 100);
        go(P[1], [{ transform: 'none', opacity: 1 }, { transform: 'translate(4px,18px) scale(1.12,.78)', opacity: 1, offset: .5 }, { transform: 'translate(8px,46px) scale(1.4,.1)', opacity: 0 }], 1050, 420);
        go(P[0], [{ transform: 'none', opacity: 1 }, { transform: 'translateY(8px) scale(1.16,.66)', opacity: 1, offset: .55 }, { transform: 'translateY(24px) scale(1.42,.06)', opacity: 0 }], 1100, 760);
        go(P[4], [{ transform: 'none', opacity: 1 }, { transform: 'translate(-9px,4px) rotate(-16deg)', opacity: 1, offset: .22 }, { transform: 'translate(-16px,64px) rotate(-8deg)', opacity: 1, offset: .62 }, { transform: 'translate(-16px,66px) rotate(-8deg)', opacity: 1, offset: .82 }, { transform: 'translate(-16px,72px) rotate(-8deg)', opacity: 0 }], 1750, 120);
        [[620, .72, 8], [1180, .5, 8], [1700, .5, 10]].forEach(function (k) { setTimeout(function () { puff(r.left + r.width * k[1], r.bottom - 6 * q, k[2], 54); }, k[0]); }); setTimeout(build, 2500); };
      // снежок летит в стекло экрана: растёт, шлёпается, сползает и тает. Рисуется одним холстом, живёт только пока есть снег
      var cv = null, sc, SN = [], rf = 0, blob = function (rad) { var c = document.createElement('canvas'), s = Math.ceil(rad * 4), q, i; c.width = c.height = s; q = c.getContext('2d'); q.translate(s / 2, s / 2);
        // рыхлый ком: плотная середина, рваный край из мелких комочков, крупинки и мягкая тень снизу справа
        var L = [[0, 0, rad * .8]]; for (i = 0; i < 46; i++) { var a = i / 46 * 6.283 + R() * .2, d = rad * (.66 + R() * .36 + .12 * Math.sin(a * 5 + 1)); L.push([Math.cos(a) * d, Math.sin(a) * d, rad * (.07 + R() * .15)]); } for (i = 0; i < 34; i++) { var b = R() * 6.283, e = rad * (1.08 + R() * R() * .8); L.push([Math.cos(b) * e, Math.sin(b) * e, rad * (.012 + R() * .05)]); }
        var put = function (k, dx) { q.beginPath(); L.forEach(function (p) { q.moveTo(p[0] + dx + p[2] * k, p[1] + dx); q.arc(p[0] + dx, p[1] + dx, p[2] * k, 0, 7); }); q.fill(); };
        q.shadowColor = 'rgba(6,10,24,.55)'; q.shadowBlur = rad * .22; q.shadowOffsetY = rad * .07; q.fillStyle = '#c3d0e8'; put(1, 0); q.shadowColor = 'transparent';
        var g = q.createRadialGradient(-rad * .35, -rad * .4, rad * .1, 0, 0, rad * 1.25); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f3f7fd'); g.addColorStop(1, '#d3def0'); q.fillStyle = g; put(.94, -rad * .022);
        for (i = 0; i < 260; i++) { var h = R() * 6.283, m = Math.sqrt(R()) * rad * .98; q.fillStyle = R() < .55 ? 'rgba(160,180,215,.28)' : 'rgba(255,255,255,.9)'; q.beginPath(); q.arc(Math.cos(h) * m, Math.sin(h) * m, rad * (.008 + R() * .03), 0, 7); q.fill(); } return c; };
      var frame = function (t) { rf = 0; sc.setTransform(cv._d, 0, 0, cv._d, 0, 0); sc.clearRect(0, 0, cv._w, cv._h); SN = SN.filter(function (s) { var e = (t - s.t0) / 1000; if (e < 0) return true;
          if (e < s.f) { var k = e / s.f, z = k * k * (1.6 - .6 * k), x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * s.h, r = 7 + (s.r * .8 - 7) * z, g = sc.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#e6eefb'); g.addColorStop(1, '#a9bcdf'); sc.fillStyle = g; sc.beginPath(); sc.arc(x, y, r, 0, 7); sc.fill(); return true; }
          if (!s.im) { s.im = blob(s.r); s.p = []; for (var i = 0; i < 18; i++) { var a = R() * 6.283, v = 160 + R() * 420; s.p.push([s.x1, s.y1, Math.cos(a) * v, Math.sin(a) * v - 120, 2 + R() * 5]); } }
          var u = e - s.f, w = Math.min(1, u / .09), sl = Math.max(0, u - .5), al = Math.max(0, 1 - Math.max(0, u - .9) / .9), S = s.r * 4 * (.55 + .45 * w); sc.globalAlpha = al; sc.save(); sc.translate(s.x1, s.y1 + sl * sl * 95); sc.scale(1 - sl * .06, 1 + sl * .3); sc.drawImage(s.im, -S / 2, -S / 2, S, S); sc.restore();
          sc.fillStyle = '#eef3fc'; s.p.forEach(function (p) { sc.globalAlpha = Math.max(0, 1 - u / .8); sc.beginPath(); sc.arc(p[0] + p[2] * u, p[1] + p[3] * u + 500 * u * u, p[4], 0, 7); sc.fill(); }); sc.globalAlpha = 1; return u < 1.8; });
        if (SN.length) rf = requestAnimationFrame(frame); else { cv.remove(); cv = null; } };
      var toss = function (d, left) { setTimeout(function () { (left ? AL : AR).animate([{ transform: 'none' }, { transform: 'rotate(' + (left ? -46 : 46) + 'deg)', offset: .42, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'rotate(' + (left ? 62 : -62) + 'deg)', offset: .62 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' }); sm.animate([{ transform: 'none' }, { transform: 'rotate(' + (left ? -5 : 5) + 'deg)', offset: .42 }, { transform: 'rotate(' + (left ? 6 : -6) + 'deg)', offset: .62 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
          setTimeout(function () { var r = sm.getBoundingClientRect(), W = innerWidth, H = innerHeight, m = Math.min(W, H); if (!cv) { cv = document.createElement('canvas'); cv.className = 'zsn'; cv._w = W; cv._h = H; cv._d = Math.min(2, devicePixelRatio || 1); cv.width = W * cv._d; cv.height = H * cv._d; sc = cv.getContext('2d'); document.body.appendChild(cv); } SN.push({ t0: performance.now(), f: .46, x0: r.left + r.width * (left ? .06 : .94), y0: r.top + r.height * .3, x1: W * (.16 + R() * .6), y1: H * (.2 + R() * .42), h: H * .1, r: m * (.09 + R() * .04) }); if (!rf) rf = requestAnimationFrame(frame); }, 330); }, d); };
      var poke = function () { if (bz) return; if (RM) return; hits++; if (hits < 3) toss(0, hits === 2); else { bz = true; [0, 260, 520, 780, 1040].forEach(function (d, i) { toss(d, i % 2 === 0); }); setTimeout(crumble, 1750); } };
      sm.addEventListener('click', poke); sm.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } });
      sm.addEventListener('pointerenter', function (e) { if (!bz && !RM && e.pointerType === 'mouse') sm.animate([{ transform: 'none' }, { transform: 'scale(1.06,.93)' }, { transform: 'scale(.98,1.04)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); });
      document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || !seenS) return; var r = sm.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * .3, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 90); EY.style.transform = 'translate(' + (dx / l * 2.4 * k).toFixed(1) + 'px,' + (dy / l * 1.6 * k).toFixed(1) + 'px)'; }, { passive: true });
      var seenS = false; if (window.IntersectionObserver) { if (!RM) P.concat([AL, AR]).forEach(function (e) { e.style.opacity = 0; }); var done1 = false; new IntersectionObserver(function (es) { seenS = es[0].isIntersecting; if (seenS && !RM && !done1) { done1 = true; build(true); } }, { threshold: .6 }).observe(ft); }
    }
  }
  var tag = null, RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  var aria = function () { return T2('Санта: подарок, скидка на первый пакет видео', 'Santa: a gift, a discount on your first video package'); };
  function close() {
    if (!tag) return;
    document.querySelectorAll('.zs-gift').forEach(function (n) { n.remove(); }); tag.classList.remove('on');
    document.querySelectorAll('.zsf.p,.zsx.p').forEach(function (n) { n.classList.remove('p'); if (n._an) n._an.play(); });
  }
  function ensureTag() {
    if (tag) return;
    tag = document.createElement('div'); tag.className = 'zs-tag'; tag.setAttribute('role', 'status'); document.body.appendChild(tag);
    document.addEventListener('pointerdown', function (e) { if (tag.classList.contains('on') && !tag.contains(e.target) && !e.target.closest('.zsb,.zt-pick')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    addEventListener('scroll', function () { if (tag.classList.contains('on')) close(); }, { passive: true });
  }
  // нажали на сани (b), holder = слой полёта: Санта зависает, из саней падает подарок и раскрывается в бирку на бечёвке
  function gift(b, holder) {
    ensureTag();
    if (tag.classList.contains('on')) return close();
    b.setAttribute('aria-label', aria());   // язык мог смениться после создания саней
    holder.classList.add('p'); if (holder._an) holder._an.pause();
    tag.innerHTML = '<div class="zt"><i class="zt-s"></i><div class="zt-c">' + GARL + '<i class="zt-h"></i>' + SPRIG +
      '<span class="zt-k">' + T2('Подарок от Санты', 'A gift from Santa') + '</span>' +
      '<b class="zt-t">' + T2('Хо-хо-хо!', 'Ho-ho-ho!') + '</b>' +
      '<span class="zt-p">' + T2('Скидка 10% на первый<br>пакет видео', '10% off your first<br>video package') + '</span>' +
      '<button type="button" class="zt-code" title="' + T2('Скопировать', 'Copy') + '"><span>ke10</span><small>' + T2('нажми, чтобы скопировать', 'tap to copy') + '</small></button>' +
      '</div></div>';
    tag.querySelector('.zt-code').addEventListener('click', function (ev) {
      ev.stopPropagation(); var sm = tag.querySelector('.zt-code small');
      (navigator.clipboard ? navigator.clipboard.writeText('ke10') : Promise.reject()).then(function () { sm.textContent = T2('скопировано', 'copied'); }, function () { sm.textContent = T2('код: ke10', 'code: ke10'); });
    });
    // подарок выпадает из саней, падает с ускорением и на месте раскрывается в бирку (в пределах экрана, ниже шапки сайта)
    var r = b.getBoundingClientRect(), hd = document.querySelector('header'), hb = hd ? hd.getBoundingClientRect().bottom : 0;
    var gx = r.left + r.width * (b.classList.contains('r') ? .22 : .78), gy = r.top + r.height * .45, fall = Math.min(150, innerHeight * .2);
    var g = document.createElement('div'); g.className = 'zs-gift'; g.innerHTML = GIFT; document.body.appendChild(g);
    g.style.transform = 'translate(' + (gx - 15) + 'px,' + (gy - 15) + 'px) scale(.4)';
    var land = function () {
      g.remove(); tag.classList.remove('on'); tag.style.transition = 'none';
      var w = tag.offsetWidth, h = tag.offsetHeight, cx = gx, cy = gy + fall;
      var x = Math.min(Math.max(12, cx - w / 2), innerWidth - w - 12), y = Math.min(Math.max(hb + 8, cy - h / 2), innerHeight - h - 12);
      // на портрет не садится (лицо не закрываем): сбоку от карточки, где есть место, иначе над ней
      var fr = document.querySelector('.portrait-frame'), q = fr && fr.getBoundingClientRect();
      if (q && q.bottom > 0 && q.top < innerHeight && x < q.right && x + w > q.left && y < q.bottom && y + h > q.top) {
        if (q.left - w - 16 >= 12) x = q.left - w - 16; else if (q.right + 16 + w <= innerWidth - 12) x = q.right + 16;
        else y = Math.max(hb + 8, q.top - h - 40);
      }
      tag.style.left = x + 'px'; tag.style.top = y + 'px'; tag.style.transformOrigin = '50% 50%';
      tag.style.transform = 'translate(' + (cx - x - w / 2).toFixed(0) + 'px,' + (cy - y - h / 2).toFixed(0) + 'px) scale(.12)';
      void tag.offsetWidth; tag.style.transition = ''; tag.classList.add('on');
    };
    if (RMQ.matches) return land();
    var an = g.animate([{ transform: g.style.transform }, { transform: 'translate(' + (gx - 15) + 'px,' + (gy - 15 + fall) + 'px) scale(1) rotate(-12deg)' }],
      { duration: 620, easing: 'cubic-bezier(.45,0,.85,.4)', fill: 'forwards' });
    an.onfinish = land;
  }
  function santa() {
    // только kirilleditor: скидка на первый пакет есть только там (17.12 проверка: общий код запускал Санту и на kestudio.pro)
    if (mode !== 'k') return;
    var hero = document.querySelector('.hero'); if (!hero || hero.querySelector(':scope > .zsf')) return;
    var z = document.createElement('div'); z.className = 'zsf';
    z.innerHTML = '<div class="fl"><div class="bb"><button type="button" class="zsb">' + SANTA + '</button></div></div>';
    hero.appendChild(z);
    // полёт от края до края окна, а не первого экрана (он на широком мониторе по центру)
    var edge = function () { z.style.left = (-hero.getBoundingClientRect().left).toFixed(0) + 'px'; }; edge(); addEventListener('resize', edge);
    var b = z.querySelector('.zsb'); b.setAttribute('aria-label', aria());
    // за экраном Санта стоит (perf: вечные анимации не крутятся вне видимости)
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { z.classList.toggle('off', !es[0].isIntersecting); }).observe(hero);
    b.addEventListener('click', function (e) { e.stopPropagation(); gift(b, z); });
    picker();
  }
  // пролёты над разделами: слой в body (React его не перерисует, предки с overflow:hidden не обрежут), едет только transform
  function flights() {
    if (mode !== 'k' || flights.on || RMQ.matches || !window.IntersectionObserver) return; flights.on = 1;
    // 18.12 круг 2: и на первом экране Санта больше не ездит по прямой (CSS-петля .zsf прячется), а летает теми же путями;
    // первый пролёт через ~2 с после заставки, наверху раз в 30 с, ниже раз в 22 с, вкладка в фоне не считается
    var busy = 0, last = Date.now() - 28000, dir = 1; root.classList.add('zs-fly');
    // 18.12 круг 2 его слова: «по-прежнему только в самом верху… не просто по прямой… идеально ровно, а как-то мог вниз… по самым разным
    // траекториям»: путь каждый раз новый (волна, нырок вниз и обратно, наискосок вниз или вверх, ровно на случайной высоте), высота
    // от шапки до ~3/4 окна, сани наклоняются по ходу движения. Ключи пути считаются один раз, дальше едет только transform
    function path(W, H, top, dir, cap) {
      var R = Math.random, lo = top + 10, hi = Math.max(lo + 60, Math.min(H * .72, cap || H)), mid = lo + (hi - lo) * (.2 + R() * .6), y, kind = Math.floor(R() * 5);
      var a0 = lo + R() * (hi - lo) * .35, a1 = hi - R() * (hi - lo) * .3, amp = 30 + R() * 50, waves = 1 + R() * 1.5;
      y = [function (t) { return mid + amp * Math.sin(t * Math.PI * 2 * waves); },                     // волна
        function (t) { return lo + 20 + (hi - lo - 20) * Math.sin(t * Math.PI) * .9; },              // нырок вниз и обратно вверх
        function (t) { return a0 + (a1 - a0) * t; },                                                 // наискосок вниз
        function (t) { return a1 + (a0 - a1) * t; },                                                 // наискосок вверх
        function (t) { return mid + 14 * Math.sin(t * Math.PI * 3); }][kind];                        // почти ровно, на случайной высоте
      var x0 = dir > 0 ? -130 : W + 10, x1 = dir > 0 ? W + 10 : -130, N = 24, k = [];
      for (var n = 0; n <= N; n++) {
        var t = n / N, x = x0 + (x1 - x0) * t, yy = Math.min(hi, Math.max(lo, y(t))), d = (Math.min(hi, Math.max(lo, y(Math.min(1, t + .02)))) - Math.min(hi, Math.max(lo, y(Math.max(0, t - .02))))) / (Math.abs(x1 - x0) * .04);
        var rot = Math.max(-16, Math.min(16, dir * Math.atan(d) * 57.3));
        k.push({ transform: 'translate3d(' + x.toFixed(0) + 'px,' + yy.toFixed(0) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)' });
      }
      k.kind = kind; k.lo = lo; k.hi = hi; return k;
    }
    (function selfCheck() {   // путь не выходит из полосы окна и не уходит под шапку
      for (var q = 0; q < 40; q++) { var k = path(1200, 800, 70, q % 2 ? 1 : -1);
        k.forEach(function (f) { var yy = +/,(-?[\d.]+)px,0/.exec(f.transform)[1]; console.assert(yy >= k.lo && yy <= k.hi, 'zima path y', yy, k.kind); }); }
    })();
    function pass() {
      busy = 1; dir = -dir;
      var hd = document.querySelector('header'), hb = hd ? hd.getBoundingClientRect().bottom : 60;
      var f = document.createElement('div'); f.className = 'zsx';
      f.innerHTML = '<div class="fl"><div class="bb"><button type="button" class="zsb' + (dir > 0 ? ' r' : '') + '">' + SANTA + '</button></div></div>';
      document.body.appendChild(f);
      var b = f.querySelector('.zsb'); b.setAttribute('aria-label', aria());
      b.addEventListener('click', function (e) { e.stopPropagation(); gift(b, f); });
      var W = innerWidth;
      // лицо не закрываем: пока портрет в кадре, сани не ниже его верхнего края (+30 px, там сугроб)
      var fr = document.querySelector('.portrait-frame'), q = fr && fr.getBoundingClientRect(), cap = q && q.bottom > 0 && q.top < innerHeight ? Math.max(hb + 90, q.top + 30) : 0;
      f._an = f.querySelector('.fl').animate(path(W, innerHeight, hb, dir, cap), { duration: W < 640 ? 9000 : 14000, easing: 'linear' });
      f._an.onfinish = function () { f.remove(); busy = 0; last = Date.now(); };
    }
    // раздел вошёл в верхние 55 % окна: один пролёт, раз на раздел за визит, не чаще раза в 8 с после прошлого;
    // и пока человек листает дальше, ещё один пролёт не чаще раза в 22 с (Санта встречается по всему сайту, а не только у разделов)
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || e.target._zf || busy || Date.now() - last < 8000) return;
        e.target._zf = 1; pass();
      });
    }, { rootMargin: '0px 0px -45% 0px' });
    ['#ks', '#works', '#process', '.b-faq', '#contact'].forEach(function (s) { var el = document.querySelector(s); if (el) io.observe(el); });
    setInterval(function () {
      if (busy || document.hidden || (tag && tag.classList.contains('on'))) return;
      if (Date.now() - last > (scrollY < innerHeight * .8 ? 30000 : 22000)) pass();
    }, 1000);
    flights.pass = function () { if (!busy) pass(); };
  }
  // выбор вида бирки буквой, только на localhost (на живом сайте не появляется): нажатие показывает бирку от верхнего Санты
  function picker() {
    if (picker.on || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; picker.on = 1;
    // 18.12 круг 2: кроме бирки ещё подписи разделов (data-eb, vid.css) и кнопки контактов (data-kb, vid.css); их вид от зимы не зависит
    // 19.12: бирка, подписи и кнопки выбраны (A, B, A), в переключателе теперь заставка (data-iv, с перезагрузкой: она идёт при входе) и блок KE Studio (data-ksv)
    var ROWS = [['data-iv', 'Заставка', '0ab'], ['data-ksv', 'KE Studio', '0ab']];
    var p = document.createElement('div'); p.className = 'zt-pick';
    p.innerHTML = ROWS.map(function (r) { return '<span>' + r[1] + ':</span>' + r[2].split('').map(function (c) { return '<button data-a="' + r[0] + '" data-v="' + c + '"' + (c === '0' ? ' style="width:46px"' : '') + '>' + (c === '0' ? 'Было' : c.toUpperCase()) + '</button>'; }).join(''); }).join('<i></i>');
    document.body.appendChild(p);
    var mark = function () { [].forEach.call(p.querySelectorAll('button'), function (x) { x.classList.toggle('on', (root.getAttribute(x.dataset.a) || 'a') === x.dataset.v); }); };
    mark();
    p.addEventListener('click', function (e) {
      var x = e.target.closest('button'); if (!x) return; e.stopPropagation();
      if (x.dataset.a === 'data-iv') { try { localStorage.setItem('ke-iv', x.dataset.v); } catch (er) {} scrollTo(0, 0); location.reload(); return; }
      if (x.dataset.a === 'data-ksv') { try { localStorage.setItem('ke-ksv', x.dataset.v); } catch (er) {} }
      root.setAttribute(x.dataset.a, x.dataset.v); mark(); close();
      if (x.dataset.a === 'data-ksv') { var k = document.querySelector('.ks-dark'); if (k) k.scrollIntoView({ block: 'start' }); }
      if (x.dataset.a === 'data-gift') {   // подарок от летящего Санты; нет его в небе — запускаю пролёт и жму на сани через 2 с
        var fly = function () { var b = document.querySelector('.zsx .zsb') || document.querySelector('.zsf .zsb'); if (b) gift(b, b.closest('.zsx,.zsf')); };
        if (document.querySelector('.zsx') || !flights.pass) setTimeout(fly, 60); else { flights.pass(); setTimeout(fly, 2000); }
      }
      if (x.dataset.a === 'data-kb') { var c = document.querySelector('#contact .v4-tgbig'); if (c) c.scrollIntoView({ block: 'center' }); }
    });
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
    jobs.forEach(function (j) { z.style.setProperty(j[0], gradTile(j[1], j[2], j[3], j[4], j[5], j[6], j[7], /n$|nl$/.test(j[0]) ? TN : T)); });
    z.classList.add('on'); try { performance.mark('zima-on'); } catch (e) {}
    z.innerHTML = '<div class="fr"></div><b><i class="f"></i></b><b class="n"><i class="n"></i></b>';
    document.body.appendChild(z);
    }
    // пока заставка на экране, снег над ней (kestudio #intro, kirilleditor #ks-intro); ушла — снег за содержимым, как раньше
    // 19.12: в вариантах заставки a и b (ks.css, data-iv) снег с самого начала за содержимым: переключения слоя (и рывка под шапкой) нет
    if (mode !== 'k' || (root.getAttribute('data-iv') || '0') === '0') z.classList.add('top');
    var gone = mode === 'k' ? function () { return root.hasAttribute('data-intro-gone') || !document.getElementById('ks-intro') && root.hasAttribute('data-intro-done'); }
      : function () { return !document.getElementById('intro') && !root.classList.contains('intro'); };
    // 19.12: kestudio, сугроб на главном окне ставится сразу, как есть окно (раньше после заставки и простоя: окно уже выезжало без снега)
    if (mode !== 'k') (function e() { if (document.querySelector('.stage .card.on')) drifts(); else if (!drifts.on) setTimeout(e, 60); })();
    (function w() { if (gone()) { z.classList.remove('top'); root.classList.add('zima-low'); idle(drifts); idle(flights); } else setTimeout(w, 150); })();   // zima-low: статичный CSS kestudio опускает снег за содержимое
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
    var go = mode !== 'k' || root.hasAttribute('data-ks-hold') || root.hasAttribute('data-ks-fly') || root.hasAttribute('data-intro-done') || Date.now() - t1 > 7000;   // 19.12: data-ks-hold = буквы стоят (ks.js), раньше перелёта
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

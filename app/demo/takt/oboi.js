'use strict';
// 09.12 его «живые обои, как Wallpaper Engine… с Claude, с кодексом, с антигравити… запрос задал, и они бы активизировались… как фон чата в Телеграме»:
// фон панели «Нейросеть». Спокойный, почти незаметный; пока нейросеть думает, сцена живее (energy 0 → 1 плавно).
// 09.12 вечер его выбор из макетов (_макеты/Обои чата 09.12.html): «все… кроме монтажки спокойной» + «Клод с топором бежит за кодексом… потом наоборот…
// антигравити за ними двоими охотится». Плёнку убрал («отстойный»). Герой сцен = нейросеть, выбранная в чате.
// Потом его «на большом очень большое расстояние, в котором ничего не происходит… звездочек добавить» → у «Догонялок» свой пейзаж, персонажи растут с окном;
// «кодекс телепортируется» в «Монтажной» → её персонажи тоже на холсте; «предпоказ темы» → OBOI.preview для «Настроек».
// Рисуем только когда панель видна и окно не свёрнуто, до 60 кадров в секунду (сцена < 0,2 мс); под сообщениями фон гаснет: текст читается.
(() => {
  // порядок и «Ночное небо» по умолчанию: его слова 09.12 «стандартная тема… ночное небо… тихий свет, без фона, последняя своя картинка»
  const KINDS = [['night', 'Ночное небо'], ['friend', 'Парящий друг'], ['clouds', 'Облака'], ['garden', 'Садик'], ['balloons', 'Шарики'], ['chase', 'Догонялки'],
    ['studio', 'Монтажная'], ['light', 'Тихий свет'], ['', 'Без фона'], ['img', 'Своя картинка']];
  let host = null, box = null, cv = null, g = null, kind = '', energy = 0, want = 0, brain = 'claude', brainOf = null, raf = 0, last = 0, T = 0, W = 0, H = 0, D = 1;
  let st = null, holes = [], dirty = true;
  // 09.12 его «в проекте… то же самое, что и в окне нейросети… звездочки, кометы»: в панели «Проект» пейзаж той же сцены, без персонажей
  const bin = { el: null, box: null, cv: null, g: null, W: 0, H: 0, st: null, holes: [], dirty: true };

  function init(o) {
    brainOf = o.brain || null; host = document.getElementById('p-chat'); if (!host || box) return;
    host.insertAdjacentHTML('afterbegin', '<div class="oboi" id="oboi" aria-hidden="true"><canvas></canvas></div>');
    box = host.querySelector('.oboi'); cv = box.querySelector('canvas'); g = cv.getContext('2d');
    new ResizeObserver(size).observe(host); document.addEventListener('visibilitychange', wake);
    // сообщения пришли, чат прокрутили, подсказки сменились: пересчитать, где текст
    new MutationObserver((ms) => { if (ms.some((m) => !box.contains(m.target))) dirty = true; }).observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    host.addEventListener('scroll', () => { dirty = true; }, true);
    bin.el = document.getElementById('bin'); if (!bin.el) return;
    bin.box = document.createElement('div'); bin.box.className = 'oboi obin'; bin.box.setAttribute('aria-hidden', 'true'); bin.box.innerHTML = '<canvas></canvas>';
    bin.cv = bin.box.firstChild; bin.g = bin.cv.getContext('2d'); bin.el.prepend(bin.box);
    new ResizeObserver(() => { bin.W = bin.el.clientWidth; bin.H = bin.el.clientHeight; bin.cv.width = Math.max(1, Math.round(bin.W * D)); bin.cv.height = Math.max(1, Math.round(bin.H * D)); bin.st = null; bin.dirty = true; wake(); }).observe(bin.el);
    new MutationObserver((ms) => { if (ms.some((m) => !bin.box.contains(m.target))) bin.dirty = true; }).observe(bin.el, { childList: true, subtree: true });
    bin.el.addEventListener('scroll', () => { bin.dirty = true; }, true);
  }
  function size() { if (!cv) return; D = devicePixelRatio || 1; W = host.clientWidth; H = host.clientHeight; cv.width = Math.max(1, Math.round(W * D)); cv.height = Math.max(1, Math.round(H * D)); st = null; dirty = true; wake(); }
  const chatShown = () => box && kind && kind !== 'img' && !document.hidden && host.offsetParent !== null && W > 0;
  const binShown = () => bin.box && SC[kind] && !document.hidden && bin.el.offsetParent !== null && bin.W > 0;
  const shown = () => chatShown() || binShown() || doneShown();
  function wake() { if (!raf && shown()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; if (!shown()) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    if (dt >= 1 / 62) { last = now; frame(dt); }
    raf = requestAnimationFrame(loop);
  }
  function frame(dt) {
    if (doneShown()) doneFrame(dt);
    T += dt; energy += (want - energy) * Math.min(1, dt * 1.6); if (brainOf) brain = brainOf() || brain;
    if (chatShown()) {
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
      if (SC[kind]) { if (!st) st = SC[kind].init(W, H); SC[kind].draw(g, st, T, dt, energy, W, H, brain); }
      if (dirty) { dirty = false; holes = holesOf(host, '#chat .msg, #chat .chat0, #chips > *, .refbar:not([hidden]), #askf', document.getElementById('chat')); }
      fade(g, holes);
    }
    if (binShown()) {   // панель «Проект» перерисовывается целиком (innerHTML): слой возвращаем на место
      if (!bin.box.isConnected) { bin.el.prepend(bin.box); bin.dirty = true; }
      const bg = bin.g; bg.setTransform(D, 0, 0, D, 0, 0); bg.clearRect(0, 0, bin.W, bin.H); bg.imageSmoothingEnabled = false;
      if (!bin.st) bin.st = SC[kind].init(bin.W, bin.H); SC[kind].draw(bg, bin.st, T, dt, energy, bin.W, bin.H, brain, true);
      if (bin.dirty) { bin.dirty = false; bin.holes = holesOf(bin.el, '.bp, .bhd h2, .bhd button, .bnote, .blist > p', bin.el.querySelector('.blist')); }
      fade(bg, bin.holes);
    }
  }
  // где текст: прямоугольники элементов относительно панели (сообщения обрезаны видимой частью чата)
  function holesOf(root, sel, clip) {
    const r0 = root.getBoundingClientRect(), cr = clip ? clip.getBoundingClientRect() : null;
    return [...root.querySelectorAll(sel)].filter((e) => e.offsetParent).map((e) => {
      const b = e.getBoundingClientRect(), inC = cr && clip.contains(e), t = inC ? Math.max(b.top, cr.top) : b.top, bt = inC ? Math.min(b.bottom, cr.bottom) : b.bottom;
      return [b.left - r0.left, t - r0.top, b.width, bt - t];
    }).filter((h) => h[3] > 0);
  }
  // под сообщениями, подсказками и полем ввода фон гаснет на 60 %
  function fade(gg, hs) {
    if (!hs.length) return;
    gg.globalCompositeOperation = 'destination-out'; gg.fillStyle = 'rgba(0,0,0,.6)';
    for (const [x, y, w, h] of hs) { gg.beginPath(); gg.roundRect ? gg.roundRect(x, y, w, h, 14) : gg.rect(x, y, w, h); gg.fill(); }
    gg.globalCompositeOperation = 'source-over';
  }

  // ---------- пиксельные персонажи (те же, что в чате: studio.js MASC), рисуются в кэш по виду, потом кладутся с прозрачностью ----------
  const isLt = () => document.documentElement.classList.contains('lt');
  const P = () => isLt() ? { d: (a) => `rgba(23,23,27,${a})`, ca: 0.72, codex: '#2b2f36', scr: '#0d0f12', eye: '#eceef1' } : { d: (a) => `rgba(255,255,255,${a})`, ca: 0.55, codex: '#eceef1', scr: '#1b1d21', eye: '#eceef1' };
  const CL = '#d97757', CLE = '#1b1410', U = 2, cache = new Map();
  function body(c, s, who, v) {
    const R = (rs, cc) => { c.fillStyle = cc; for (const [x, y, w = 1, h = 1] of rs) c.fillRect((x + U) * s, (y + U) * s, w * s, h * s); }, p = P(), wk = v.walk;
    if (who === 'codex') {
      R([[5, 0, 2, 1]], v.lamp ? '#7fd19b' : '#9aa3ad'); R([[2, 1, 8, 6]], p.codex); R([[3, 2, 6, 4]], p.scr);
      if (v.code != null) { for (let i = 0; i < 4; i++) { const yy = 2.2 + ((i + v.code) % 4); if (yy < 5.6) R([[3.5, yy, 1.5 + ((i * 7) % 4), 0.5]], i % 2 ? '#7fd19b' : p.eye); } }
      else if (v.blink) R([[4, 4, 1, 0.5], [7, 4, 1, 0.5]], p.eye); else R([[4 + (v.look || 0) * 0.5, 3, 1, 2], [7 + (v.look || 0) * 0.5, 3, 1, 2]], p.eye);
      R([[3, 7 - (wk === 1 ? 0.5 : 0), 2, 1], [7, 7 - (wk === 0 ? 0.5 : 0), 2, 1]], p.codex);
      if (v.flame != null) R([[3.5, 8, 1, 0.6 + v.flame], [7.5, 8, 1, 1.6 - v.flame]], '#f0a35a');
    } else if (who === 'agy') {
      const gr = c.createLinearGradient(U * s, U * s, (U + 12) * s, (U + 10) * s); gr.addColorStop(0, '#5b8cff'); gr.addColorStop(1, '#a66bff');
      R([[5, 0, 2, 3], [5, 7, 2, 3], [0, 4, 3, 2], [9, 4, 3, 2], [3, 3, 6, 4], [4, 2, 4, 1], [4, 7, 4, 1]], gr);
      if (v.blink) R([[4, 4.5, 1, 0.5], [7, 4.5, 1, 0.5]], '#141a33'); else R([[4 + (v.look || 0), 4], [7 + (v.look || 0), 4]], '#141a33');
    } else {
      R([[2, 1, 8, 5], [1, 3, 1, 2]], CL);
      if (v.armsUp) R([[1, 0, 1, 3], [10, 0, 1, 3]], CL); else if (v.wave >= 0) R([[10 + v.wave, 0, 1, 3]], CL); else R([[10, 3, 1, 2]], CL);
      R([[2, 6, 1, wk === 1 ? 1.5 : 2], [7, 6, 1, wk === 1 ? 1.5 : 2], [4, 6, 1, wk === 0 ? 1.5 : 2], [9, 6, 1, wk === 0 ? 1.5 : 2]], CL);
      const lx = v.look || 0; if (v.blink) R([[4 + lx, 3.5, 1, 0.5], [7 + lx, 3.5, 1, 0.5]], CLE); else R([[4 + lx, 3], [7 + lx, 3]], CLE);
    }
  }
  function sprite(who, v, s) {
    const key = who + s + isLt() + JSON.stringify(v); let c = cache.get(key);
    if (!c) { if (cache.size > 400) cache.clear(); c = document.createElement('canvas'); c.width = 16 * s; c.height = 14 * s; body(c.getContext('2d'), s, who, v); cache.set(key, c); }
    return c;
  }
  const snap = (v) => Math.round(v * D) / D;   // к пикселю экрана: медленный дрейф без ступенек
  // спрайт с центром в (x, y); ноги на y + 3*s
  function spr(gg, x, y, s, a, who, v = {}, rot = 0, flip = 1) {
    const c = sprite(who, v, s); gg.save(); gg.globalAlpha = a; gg.translate(snap(x), snap(y)); if (rot) gg.rotate(rot); if (flip !== 1) gg.scale(flip, 1);
    gg.imageSmoothingEnabled = !!rot; gg.drawImage(c, -8 * s, -7 * s); gg.restore();
  }
  const blinkAt = (t, ph = 0, per = 3.7) => ((t + ph) % per) < 0.13;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const big = (w, h) => Math.min(1.6, Math.max(1, Math.min(w, h * 1.3) / 400));   // большое окно = персонажи крупнее
  function px(gg, x, y, s, c) { gg.fillStyle = c; gg.fillRect(snap(x), snap(y), s, s); }
  function cloud(gg, x, y, w, c) {   // ступенчатое пиксельное облако
    const u = Math.max(3, Math.round(w / 14)); gg.fillStyle = c; x = snap(x); y = snap(y);
    gg.fillRect(x, y + 2 * u, w, 2 * u); gg.fillRect(x + 2 * u, y + u, w - 5 * u, u); gg.fillRect(x + 4 * u, y, Math.max(u, w - 9 * u), u); gg.fillRect(x + u, y + 4 * u, w - 2 * u, u);
  }
  // общий тихий фон: мерцающие звёздочки и облака
  const starsOf = (w, h, n, top = 1) => Array.from({ length: n }, () => ({ x: rnd(0, w), y: rnd(0, h * top), p: rnd(0, 6), s: Math.random() < 0.25 ? 3 : 2 }));
  const twinkle = (gg, arr, t, p, k = 1) => arr.forEach((q) => px(gg, q.x, q.y, q.s, p.d(k * (0.04 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.7 + q.p))))));
  const cloudsOf = (w, h, n, y0, y1) => Array.from({ length: n }, (_, i) => ({ x: rnd(-40, w), y: h * (y0 + (y1 - y0) * i / Math.max(1, n - 1)), w: rnd(50, 110), v: rnd(4, 9) }));
  const drift = (gg, arr, dt, w, c) => arr.forEach((q) => { q.x += q.v * dt; if (q.x > w + 10) q.x = -q.w - rnd(0, 60); cloud(gg, q.x, q.y, q.w, c); });
  function axe(gg, x, y, ang, dir, a, k) {   // мультяшный топорик в руке: ручка и серое лезвие
    gg.save(); gg.globalAlpha = a; gg.translate(snap(x), snap(y)); gg.scale(dir * k, k); gg.rotate(ang);
    gg.fillStyle = '#9c6b45'; gg.fillRect(-1, -16, 3, 17); gg.fillStyle = '#c9ced6'; gg.fillRect(2, -17, 6, 7); gg.fillRect(8, -16, 2, 5); gg.restore();
  }

  // ---------- сцены: init(W,H) → состояние; draw(g, состояние, t, dt, energy, W, H, герой) ----------
  const SC = {
    // «Парящий друг»: летает выбранная нейросеть. Claude машет, Codex на моторчике (думает = строчки кода), Antigravity кружится, рядом камешки
    friend: {
      init: (w, h) => ({ stars: starsOf(w, h, 26), dust: Array.from({ length: 12 }, () => ({ x: rnd(0, w), y: rnd(0, h), v: rnd(3, 8), s: Math.random() < 0.3 ? 3 : 2 })),
        rocks: [0, 1, 2].map((i) => ({ x: rnd(w * 0.15, w * 0.85), y: rnd(h * 0.3, h * 0.8), vx: rnd(-6, 6), vy: rnd(-5, 5), r: 4 + i * 2, a: rnd(0, 6), va: rnd(-0.4, 0.4), o: i * 2.1 })), ph: 0, rot: 0 }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(4 * k);
        s.ph += dt * (0.1 + 0.12 * e); s.rot += dt * (0.35 + 2.2 * e);
        const x = w * (0.5 + 0.3 * Math.sin(s.ph)), y = h * (0.56 + 0.08 * Math.sin(s.ph * 1.7)) + 6 * k * Math.sin(t * 1.1);
        twinkle(gg, s.stars, t, p);
        if (who === 'codex') for (let a = 14; a < w; a += 22) for (let b = 14; b < h; b += 22) px(gg, a, b, 2, p.d(0.025));
        else s.dust.forEach((d) => { d.y -= d.v * dt * (1 + e); if (d.y < -4) { d.y = h + 4; d.x = rnd(0, w); } px(gg, d.x, d.y, d.s, p.d(0.07)); });
        if (bg) return;
        if (who === 'agy') {
          s.rocks.forEach((r) => {
            if (e > 0.05) { const tx = x + Math.cos(t * 0.9 + r.o) * (46 + r.r * 4) * k, ty = y + Math.sin(t * 0.9 + r.o) * (28 + r.r * 2) * k; r.x += (tx - r.x) * Math.min(1, dt * 1.5 * e); r.y += (ty - r.y) * Math.min(1, dt * 1.5 * e); }
            else { r.x += r.vx * dt; r.y += r.vy * dt; if (r.x < 20 || r.x > w - 20) r.vx *= -1; if (r.y < 60 || r.y > h - 40) r.vy *= -1; }
            r.a += r.va * dt; gg.save(); gg.translate(r.x, r.y); gg.rotate(r.a); gg.fillStyle = p.d(0.12); const q = r.r * k; gg.fillRect(-q, -q * 0.7, 2 * q, 1.4 * q); gg.fillRect(-q * 0.6, -q, 1.2 * q, 2 * q); gg.restore();
          });
          spr(gg, x, y, S, p.ca, 'agy', { blink: blinkAt(t, 0.6, 4.1) }, 0, Math.cos(s.rot) || 0.01);   // кружится как монетка: пиксели чёткие
        } else if (who === 'codex') {
          spr(gg, x, y, S, p.ca, 'codex', { blink: blinkAt(t, 1.2, 4.3), lamp: (t % 2.4) < 0.5, flame: Math.round((Math.sin(t * 18) + 1) / 2), code: e > 0.4 ? Math.floor(t * 4) % 4 : null }, 0.06 * Math.sin(t * 1.4));
        } else {
          spr(gg, x, y, S, p.ca, 'claude', { blink: blinkAt(t), wave: (t % 11) > 9.3 ? Math.floor(t * 5) % 2 : -1 }, 0, Math.cos(s.ph) >= 0 ? 1 : -1);
          if (e > 0.05) for (let i = 0; i < 3; i++) px(gg, x - 2.2 * S + i * 2 * S, y - 10 * S - 3 * Math.max(0, Math.sin(t * 5 - i * 0.8)), S, p.d(0.35 * e));
        }
      } },
    // «Облака»: облака плывут, герой спит на облаке, поднимаются «z»; думает = просыпается и смотрит по сторонам
    clouds: {
      init: (w, h) => ({ stars: starsOf(w, h, 16, 0.5), cl: cloudsOf(w, h, 5, 0.18, 0.78), bx: w * 0.3, z: [], zt: 0 }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), CW = 130 * k;
        twinkle(gg, s.stars, t, p, 0.7); drift(gg, s.cl, dt, w, p.d(0.06)); if (bg) return;
        s.bx += 6 * dt; if (s.bx > w + 80) s.bx = -CW - 10;
        const by = h * 0.6 + 4 * Math.sin(t * 0.6); cloud(gg, s.bx, by, CW, p.d(0.11));
        const cx = s.bx + CW * 0.48, cy = by + Math.max(3, Math.round(CW / 14)) - 3 * S, awake = e > 0.3;
        spr(gg, cx, cy + (awake ? -2 * Math.abs(Math.sin(t * 3)) : 0), S, p.ca, who, { blink: !awake || blinkAt(t), look: awake ? Math.round(Math.sin(t * 1.3)) : 0 });
        if (!awake && (s.zt += dt) > 1.8) { s.zt = 0; s.z.push({ x: cx + 5 * S, y: cy - 5 * S, a: 1 }); }
        s.z = s.z.filter((z) => (z.a -= dt * 0.35) > 0);
        s.z.forEach((z) => { z.y -= 9 * dt; z.x += 3 * dt; const q = Math.round(2 * k); gg.fillStyle = p.d(0.3 * z.a); gg.fillRect(z.x, z.y, 3 * q, q); gg.fillRect(z.x + q, z.y + q, q, q); gg.fillRect(z.x, z.y + 2 * q, 3 * q, q); });
      } },
    // «Ночное небо»: звёзды мерцают, герой на месяце с удочкой; думает = клюёт, вытаскивает звёздочку
    night: {
      init: (w, h) => ({ st: starsOf(w, h, 34), catchT: -1, shoot: null, moon: null, mk: null }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k);
        twinkle(gg, s.st, t, p, 1.2);
        if (!s.shoot && Math.random() < dt / 14) s.shoot = { x: rnd(w * 0.3, w), y: rnd(10, h * 0.3), a: 1 };
        if (s.shoot) { const q = s.shoot; q.x -= 70 * dt; q.y += 30 * dt; q.a -= dt * 0.6; gg.strokeStyle = p.d(0.15 * Math.max(0, q.a)); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(q.x, q.y); gg.lineTo(q.x + 26, q.y - 11); gg.stroke(); if (q.a <= 0) s.shoot = null; }
        if (bg) return;   // в «Проекте» только звёзды и кометы
        const R0 = Math.round(42 * k), mx = w * 0.34, my = h * 0.6;
        if (!s.moon || s.mk !== isLt() + '' + R0) {   // месяц: круг минус сдвинутый круг, рисуется один раз на тему и размер
          s.mk = isLt() + '' + R0; const m = s.moon = document.createElement('canvas'), mg = m.getContext('2d'); m.width = m.height = R0 * 2 + 4;
          mg.fillStyle = p.d(0.13); mg.beginPath(); mg.arc(R0 + 2, R0 + 2, R0, 0, 7); mg.fill();
          mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = '#000'; mg.beginPath(); mg.arc(R0 + 2 + R0 * 0.55, R0 + 2 - R0 * 0.35, R0 * 0.9, 0, 7); mg.fill();
        }
        gg.drawImage(s.moon, mx - R0 - 2, my - R0 - 2);
        const cx = mx + R0 * 0.2, cy = my + R0 * 0.48 - 3 * S;   // в выемке месяца, на нижнем роге
        spr(gg, cx, cy, S, p.ca, who, { blink: blinkAt(t) });
        const rx = cx + 5 * S, ry = cy, tipx = cx + 21 * S, tipy = cy - 11 * S;
        if (e > 0.3 && s.catchT < 0 && Math.random() < dt * 0.6) s.catchT = 0;
        let bobY = my + 70 * k + 3 * Math.sin(t * 1.6), dip = 0, lift = 0;
        if (s.catchT >= 0) { s.catchT += dt; dip = s.catchT < 0.8 ? 8 * Math.abs(Math.sin(s.catchT * 9)) : 0; lift = s.catchT > 0.8 ? Math.min(1, (s.catchT - 0.8) / 1.4) : 0; if (s.catchT > 3.2) s.catchT = -1; }
        bobY = bobY + dip - lift * (bobY - tipy - 10);
        gg.strokeStyle = p.d(0.22); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(rx, ry); gg.lineTo(tipx, tipy); gg.stroke();
        gg.lineWidth = 1; gg.strokeStyle = p.d(0.14); gg.beginPath(); gg.moveTo(tipx, tipy); gg.lineTo(tipx, bobY); gg.stroke();
        if (lift > 0) { gg.fillStyle = 'rgba(240,200,110,' + 0.55 * p.ca + ')'; gg.fillRect(tipx - 1.5, bobY - 4.5, 3, 9); gg.fillRect(tipx - 4.5, bobY - 1.5, 9, 3); }
        else px(gg, tipx - 3, bobY, 6, 'rgba(217,119,87,' + 0.6 * p.ca + ')');
      } },
    // «Садик»: ростки качаются, герой ходит с лейкой и поливает; думает = на ростках раскрываются цветы
    garden: {
      init: (w, h, n = Math.max(6, Math.round(w / 70))) => ({ cl: cloudsOf(w, h, 3, 0.12, 0.38), pl: Array.from({ length: n }, (_, i) => ({ x: w * (0.1 + 0.8 * i / (n - 1)), h: rnd(18, 40), ph: rnd(0, 6), bloom: 0 })), x: w * 0.2, tgt: 0, mode: 'walk', t: 0, dir: 1, drops: [] }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), gy = Math.max(h * 0.62, h - 92);
        drift(gg, s.cl, dt, w, p.d(0.05));
        const sr = 16 * k; gg.fillStyle = 'rgba(240,200,110,' + 0.12 * p.ca + ')'; gg.beginPath(); gg.arc(w * 0.84, h * 0.16, sr, 0, 7); gg.fill();   // тихое солнышко
        if (bg) return;
        gg.fillStyle = p.d(0.06); gg.fillRect(0, gy, w, 3); gg.fillStyle = p.d(0.025); gg.fillRect(0, gy + 3, w, h - gy);
        s.pl.forEach((q) => {
          const sw = 3 * Math.sin(t * 0.8 + q.ph), qh = q.h * k; q.bloom += ((e > 0.3 ? 1 : 0) - q.bloom) * Math.min(1, dt * 0.8); q.h = Math.max(16, q.h - dt * 0.4);
          gg.strokeStyle = p.d(0.14); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(q.x, gy); gg.quadraticCurveTo(q.x, gy - qh * 0.6, q.x + sw, gy - qh); gg.stroke();
          const lx = q.x + sw * 0.5, ly = gy - qh * 0.5; gg.fillStyle = 'rgba(120,200,140,' + 0.35 * p.ca + ')'; gg.fillRect(lx, ly, 6, 3); gg.fillRect(lx - 7, ly + 6, 6, 3);
          const fx = q.x + sw, fy = gy - qh, b = q.bloom;
          if (b > 0.05) { gg.fillStyle = 'rgba(240,170,190,' + 0.6 * p.ca * b + ')'; const r = 2 + 2 * b; [[-r, 0], [r, 0], [0, -r], [0, r]].forEach(([a, c]) => gg.fillRect(fx + a - 2, fy + c - 2, 4, 4)); }
          gg.fillStyle = 'rgba(240,200,110,' + 0.5 * p.ca + ')'; gg.fillRect(fx - 2, fy - 2, 4, 4);
        });
        const q = s.pl[s.tgt % s.pl.length], goal = q.x - 7 * S * s.dir;
        if (s.mode === 'walk') { s.dir = Math.sign(q.x - s.x) || s.dir; const d = goal - s.x, v = 16 * k * dt; if (Math.abs(d) < v) { s.x = goal; s.mode = 'water'; s.t = 0; } else s.x += Math.sign(d) * v; }
        else { s.t += dt; if (Math.random() < dt * 10) s.drops.push({ x: s.x + 7 * S * s.dir, y: gy - 10 * S, v: 0 }); if (s.t > 2.6) { q.h = Math.min(56, q.h + 4); s.mode = 'walk'; s.tgt = (s.tgt + 1 + Math.floor(Math.random() * 3)) % s.pl.length; } }
        s.drops = s.drops.filter((d) => { d.v += 120 * dt; d.y += d.v * dt; px(gg, d.x + rnd(-2, 2), d.y, 2, 'rgba(110,190,230,' + 0.6 * p.ca + ')'); return d.y < gy; });
        const walking = s.mode === 'walk', cy = gy - 3 * S - (who === 'agy' ? 2 * S + 2 * Math.sin(t * 2) : walking ? Math.abs(Math.sin(t * 7)) * 1.5 : 0);
        spr(gg, s.x, cy, S, p.ca, who, { blink: blinkAt(t), walk: walking && who !== 'agy' ? Math.floor(t * 5) % 2 : -1 }, 0, s.dir);
        gg.save(); gg.translate(s.x + 5 * S * s.dir, cy - S); gg.scale(s.dir * k, k); gg.rotate(walking ? 0 : 0.5);
        gg.fillStyle = p.d(0.3); gg.fillRect(-3, -4, 9, 7); gg.fillRect(6, -3, 6, 2); gg.fillRect(-1, -7, 5, 2); gg.restore();
      } },
    // «Шарики»: трое медленно поднимаются на воздушных шариках; думает = летят быстрее
    balloons: {
      init: (w, h) => ({ stars: starsOf(w, h, 20), cl: cloudsOf(w, h, 3, 0.2, 0.7), b: ['claude', 'codex', 'agy'].map((k, i) => ({ k, x: w * (0.22 + i * 0.28), y: h * (0.45 + i * 0.22), v: rnd(9, 13), ph: rnd(0, 6) })) }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), BC = { claude: '217,119,87', codex: isLt() ? '80,90,105' : '200,205,215', agy: '130,120,255' };
        twinkle(gg, s.stars, t, p, 0.8); drift(gg, s.cl, dt, w, p.d(0.045)); if (bg) return;
        s.b.forEach((q) => {
          q.y -= q.v * k * dt * (1 + 1.6 * e); if (q.y < -90 * k) { q.y = h + 70 * k; q.x = rnd(w * 0.15, w * 0.85); }
          const x = q.x + 12 * Math.sin(t * 0.5 + q.ph), bx = x + 4 * Math.sin(t * 0.7 + q.ph), by = q.y - 46 * k;
          gg.strokeStyle = p.d(0.16); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(x, q.y - 4 * S); gg.quadraticCurveTo(x + 3, q.y - 28 * k, bx, by + 17 * k); gg.stroke();
          gg.fillStyle = `rgba(${BC[q.k]},${0.32 * p.ca})`; gg.beginPath(); gg.ellipse(bx, by, 14 * k, 17 * k, 0, 0, 7); gg.fill();
          gg.fillStyle = p.d(0.12); gg.fillRect(bx - 7 * k, by - 9 * k, 3 * k, 5 * k);
          spr(gg, x, q.y, S, p.ca, q.k, { armsUp: q.k === 'claude', blink: blinkAt(t, q.ph) }, 0.05 * Math.sin(t * 0.5 + q.ph));
        });
      } },
    // «Догонялки» (его идея 09.12): Клод с топором бежит за Codex, потом наоборот, потом Antigravity охотится за обоими. Пейзаж: звёзды, облака, холмы, деревья, трава
    chase: {
      init(w, h) {
        const hills = [], ph1 = rnd(0, 6), ph2 = rnd(0, 6);
        for (let x = 0; x < w + 8; x += 8) hills.push(Math.round((0.07 + 0.045 * Math.sin(x / 110 + ph1) + 0.025 * Math.sin(x / 41 + ph2)) * h / 4) * 4);
        const nt = Math.max(2, Math.round(w / 260)), trees = Array.from({ length: nt }, (_, i) => ({ x: w * (0.12 + 0.76 * i / (nt - 1)) + rnd(-30, 30), s: rnd(0.8, 1.2) }));
        const tufts = Array.from({ length: Math.round(w / 28) }, () => ({ x: rnd(0, w), d: rnd(4, 40) }));
        return { stars: starsOf(w, h, Math.round(w / 16), 0.55), cl: cloudsOf(w, h, Math.max(3, Math.round(w / 200)), 0.1, 0.42), hills, trees, tufts, run: 0, x: -60, wait: 1.5, sweat: [] };
      },
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), gy = Math.round(h * 0.72), ROUNDS = [['claude', ['codex']], ['codex', ['claude']], ['agy', ['claude', 'codex']]];
        // пейзаж
        twinkle(gg, s.stars, t, p); drift(gg, s.cl, dt, w, p.d(0.05));
        gg.fillStyle = p.d(0.035); s.hills.forEach((hh, i) => gg.fillRect(i * 8, gy - hh, 8, hh));
        s.trees.forEach((q) => { const r = 14 * k * q.s, tx = snap(q.x); gg.fillStyle = p.d(0.06); gg.fillRect(tx - 2 * k, gy - 22 * k * q.s, 4 * k, 22 * k * q.s);
          gg.fillStyle = p.d(0.07); gg.fillRect(tx - r, gy - 22 * k * q.s - r * 1.2, 2 * r, r * 1.4); gg.fillRect(tx - r * 0.6, gy - 22 * k * q.s - r * 1.8, 1.2 * r, r * 0.7); });
        gg.fillStyle = p.d(0.08); gg.fillRect(0, gy, w, 2); gg.fillStyle = p.d(0.025); gg.fillRect(0, gy + 2, w, h - gy);
        gg.fillStyle = p.d(0.09); s.tufts.forEach((q) => { const y = gy + q.d; gg.fillRect(snap(q.x), y, 2, 4); gg.fillRect(snap(q.x) + 3, y + 1, 2, 3); });
        if (bg) return;
        // забег
        const [hunter, prey] = ROUNDS[s.run % 3], dir = s.run % 2 ? -1 : 1, gap = 13 * S, span = (23 + 17 * prey.length) * S;
        if (s.wait > 0) { s.wait -= dt; return; }
        s.x += (w / 12 + 40 * e) * dt;   // по широкому окну тоже пробегают секунд за 12
        const at = (d) => (dir > 0 ? s.x - d : w - s.x + d);   // d = отставание от первого убегающего
        if (s.x - span > w + 40) { s.run++; s.x = -60; s.wait = rnd(2.5, 5); return; }
        const shadow = (x, f = 1) => { gg.fillStyle = p.d(0.06 * f); gg.fillRect(snap(x - 4 * S), gy + 1, 8 * S, Math.max(2, S - 1)); };
        prey.forEach((who, i) => { const x = at(i * gap), hop = Math.abs(Math.sin(t * 9 + i)) * S * 0.8, fly = who === 'agy' ? 3 * S : 0; shadow(x);
          spr(gg, x, gy - 3 * S - hop - fly, S, p.ca, who, { armsUp: who === 'claude', walk: Math.floor(t * 9 + i) % 2, look: -1 }, 0, dir);
          if (Math.random() < dt * 1.2) s.sweat.push({ x: x - 3 * S * dir, y: gy - 9 * S, vx: -20 * dir, vy: -25, a: 1 });   // капельки пота назад
        });
        const hx = at(span), fly = hunter === 'agy', hy = gy - 3 * S - (fly ? 4 * S + S * Math.sin(t * 4) : Math.abs(Math.sin(t * 8)) * S);
        shadow(hx, fly ? 0.5 : 1);
        spr(gg, hx, hy, S, p.ca, hunter, { walk: fly ? -1 : Math.floor(t * 8) % 2, blink: blinkAt(t, 2) }, 0, dir);
        axe(gg, hx + 5 * S * dir, hy - S, -0.5 + 0.7 * Math.max(0, Math.sin(t * 7)), dir, p.ca, k);
        s.sweat = s.sweat.filter((d) => { d.vy += 60 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a -= dt * 1.5; if (d.a > 0) px(gg, d.x, d.y, 2, 'rgba(110,190,230,' + 0.6 * p.ca * d.a + ')'); return d.a > 0; });
      } },
    // «Монтажная»: три дорожки с клипами едут под плейхедом, Claude, Codex и Antigravity ходят по ним; думает = монтаж быстрее,
    // выбранная нейросеть встаёт к плейхеду и работает, клипы на плейхеде режутся (вспышка). С 09.12 персонажи на холсте: Codex больше не «телепортируется»
    studio: {
      init: (w) => ({ lanes: [[], [], []], bots: ['claude', 'codex', 'agy'].map((k, i) => ({ k, x: w * (0.15 + 0.3 * i), tx: w * (0.15 + 0.3 * i), lane: i, next: 1 + Math.random() * 3, dir: 1 })) }),
      draw(gg, s, t, dt, e, w, h, who, bg) { if (bg) return;   // в «Проекте» дорожки мешали бы файлам
        const p = P(), k = big(w, h), S = Math.round(2 * k), LC = ['167,139,250', '120,200,160', '110,190,210'];
        const laneY = (i) => h * 0.38 + i * Math.max(16, h * 0.06), v = (10 + 70 * e) * dt, px0 = w * 0.34, lh = Math.max(9, h * 0.032);
        s.lanes.forEach((L, i) => {
          if (!L.length) { let x = -20; while (x < w + 200) { const cw = 30 + Math.random() * 120; L.push({ x, w: cw }); x += cw + 5; } }
          L.forEach((c) => { c.x -= v * (1 + i * 0.12); });
          while (L.length && L[0].x + L[0].w < -10) L.shift();
          let end = L.length ? L[L.length - 1].x + L[L.length - 1].w : 0; while (end < w + 60) { const cw = 30 + Math.random() * 120; L.push({ x: end + 5, w: cw }); end += cw + 5; }
          const y = laneY(i);
          for (const c of L) {
            const on = px0 > c.x && px0 < c.x + c.w; gg.fillStyle = `rgba(${LC[i]},${(on ? 0.2 : 0.11) + e * 0.08})`; gg.beginPath(); gg.roundRect ? gg.roundRect(c.x, y, c.w, lh, 4) : gg.rect(c.x, y, c.w, lh); gg.fill();
            if (e > 0.3 && on && !c.cut && Math.random() < dt * 2.5 * e) { c.cut = 1; const cut = px0 - c.x; if (cut > 12 && c.w - cut > 12) { L.splice(L.indexOf(c) + 1, 0, { x: px0 + 3, w: c.w - cut - 3, cut: 1, flash: 1 }); c.w = cut - 2; } }
            if (c.flash > 0) { c.flash -= dt * 2.5; gg.fillStyle = `rgba(255,255,255,${0.5 * Math.max(0, c.flash)})`; gg.fillRect(c.x - 3, y - 3, 2, lh + 6); }
          }
        });
        const y0 = laneY(0) - 14, y1 = laneY(2) + lh + 6;   // плейхед
        gg.fillStyle = p.d(0.16 + 0.22 * e * (0.6 + 0.4 * Math.sin(t * 6))); gg.fillRect(px0 - 0.75, y0, 1.5, y1 - y0); gg.fillRect(px0 - 4, y0 - 2, 8, 6);
        for (const b of s.bots) {
          const lead = e > 0.25 && b.k === who;
          b.next -= dt; if (b.next <= 0) { b.tx = w * (0.08 + Math.random() * 0.84); b.next = (lead ? 0.6 : 3 + Math.random() * 5) / (1 + e); }
          if (lead) b.tx = px0 - 7 * S;
          const d = b.tx - b.x, sp = (18 + 120 * e) * dt; b.x += Math.abs(d) < sp ? d : Math.sign(d) * sp; if (Math.abs(d) > 1) b.dir = Math.sign(d);
          const walk = Math.abs(d) > 1, y = laneY(b.lane) - 3 * S - 1 - (lead ? 4 * Math.abs(Math.sin(t * 9)) : walk ? Math.abs(Math.sin(t * 7)) : 0);
          spr(gg, b.x, y, S, lead ? Math.min(1, p.ca + 0.3) : p.ca, b.k, { walk: walk && b.k !== 'agy' ? Math.floor(t * 4) % 2 : -1, blink: blinkAt(t, b.lane) }, 0, b.dir);
        }
      } },
    // «Тихий свет»: три мягких пятна цвета темы медленно плывут; думает = чуть ярче и быстрее
    light: {
      init: () => ({}),
      draw(gg, s, t, dt, e, w, h) {
        gg.fillStyle = '#8c96a5'; gg.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--glass').trim() || '#8c96a5';   // холст сам переводит hsl/rgba в цифры
        const f = String(gg.fillStyle), rgb = f[0] === '#' ? [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)).join(',') : (f.match(/\d+/g) || [140, 150, 165]).slice(0, 3).join(',');
        const q = t * (0.05 + 0.25 * e);
        [[0.3, 0.3, 1.3, 0], [0.72, 0.55, 0.9, 2], [0.45, 0.8, 1.1, 4]].forEach(([x, y, k, ph]) => {
          const cx = w * (x + 0.12 * Math.sin(q * k + ph)), cy = h * (y + 0.1 * Math.cos(q * 0.8 * k + ph)), r = Math.max(w, h) * 0.42;
          const gr = gg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${rgb},${0.22 + 0.16 * e})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          gg.fillStyle = gr; gg.fillRect(0, 0, w, h);
        });
      } },
  };

  // значок для «Настроек»: кадр сцены в маленьком холсте (картинка data:)
  function thumb(k) {
    if (!SC[k]) return '';
    const w = 160, h = 105, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const gg = c.getContext('2d'); gg.scale(2, 2); gg.imageSmoothingEnabled = false;
    const s = SC[k].init(w, h), D0 = D; D = 2; const b = brainOf ? brainOf() || brain : brain;
    if (k === 'chase') { s.wait = 0; s.x = 60; }   // на значке забег уже идёт
    for (let i = 0; i < 90; i++) { gg.clearRect(0, 0, w, h); SC[k].draw(gg, s, 3 + i / 30, 1 / 30, 0, w, h, b); }
    D = D0; return c.toDataURL();
  }
  // 09.12 его «когда выбирал тему… сразу предпоказ… как она бы выглядела»: живой показ сцены в «Настройках» (свой холст и свой цикл).
  // Каждые 10 с на 4 с показывает «нейросеть думает» (класс busy у рамки). Сам останавливается, когда холст убрали со страницы
  let pv = null;
  function preview(c, k, imgUrl) {
    const fr = c.parentElement; fr.style.backgroundImage = k === 'img' && imgUrl ? `url("${imgUrl}")` : ''; fr.classList.toggle('pv-img', k === 'img');
    if (pv && pv.c === c && pv.k === k) return;
    const was = pv; pv = { c, k, st: null, t: 0, e: 0, last: performance.now() }; if (was && was.c === c) { pv.t = was.t; return; }
    const step = (now) => {
      const q = pv; if (!q || q.c !== c || !c.isConnected) { if (q && q.c === c) pv = null; return; }
      const dt = Math.min(0.1, (now - q.last) / 1000); q.last = now;
      if (c.offsetParent) {
        const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); q.st = null; }
        const gg = c.getContext('2d'); gg.setTransform(d, 0, 0, d, 0, 0); gg.clearRect(0, 0, w, h); gg.imageSmoothingEnabled = false;
        q.t += dt; const busyNow = q.t % 10 > 6; fr.classList.toggle('busy', busyNow && !!SC[q.k]); q.e += ((busyNow ? 1 : 0) - q.e) * Math.min(1, dt * 1.6);
        if (SC[q.k]) { if (!q.st) q.st = SC[q.k].init(w, h); const D0 = D; D = d; SC[q.k].draw(gg, q.st, q.t + 3, dt, q.e, w, h, brainOf ? brainOf() || brain : brain); D = D0;
          fade(gg, holesOf(fr, '.pvm')); }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function set(k, imgUrl) {
    kind = KINDS.some(([q]) => q === k) ? k : ''; if (!box) return;
    box.className = 'oboi' + (kind ? ' on o-' + kind : ''); box.style.backgroundImage = kind === 'img' && imgUrl ? `url("${imgUrl}")` : '';
    if (bin.box) { bin.box.className = 'oboi obin' + (SC[kind] ? ' on' : ''); bin.st = null; bin.dirty = true; bin.g.clearRect(0, 0, bin.cv.width, bin.cv.height); }
    st = null; dirty = true; g && g.clearRect(0, 0, cv.width, cv.height); wake();
  }
  // 09.12 его «кнопочка, чтобы фоны чередовались… плавненько… раз в какое-то время, чтобы не отвлекало»: раз в min минут следующий живой фон,
  // старый гаснет 1,2 с, новый проявляется 1,2 с (CSS .oboi.swap). Выбор в «Настройках» не меняется: чередование идёт от него
  const ROT = ['night', 'friend', 'clouds', 'garden', 'balloons', 'chase', 'studio', 'light'];
  let rotT = 0;
  function rotate(min) { clearInterval(rotT); rotT = 0; if (+min > 0) rotT = setInterval(next, +min * 60000); }
  function next() {
    const k = ROT[(ROT.indexOf(kind) + 1) % ROT.length];
    if (!shown()) { set(k); return k; }
    const both = (f) => [box, bin.box].forEach((b) => b && b.classList[f]('swap'));
    both('add');
    setTimeout(() => { set(k); both('add'); requestAnimationFrame(() => requestAnimationFrame(() => both('remove'))); }, 1250);
    return k;
  }

  // ---------- 12.12 экран «Ролик готов»: его «сверху сидели… поразвесив ножки… в зависимости от того, какая нейронка смонтировала…
  // 60–70 % один персонаж… иногда 3 сразу, они бы что-то делали… либо ходили по ролику… фон интересный… темы».
  // Сзади пейзаж выбранной темы обоев и луч света на ролик, спереди (поверх ролика, клики проходят) герои на верхней кромке.
  const dn = { off: null, og: null, puff: [], sec: null, vid: null, bgc: null, fgc: null, bg: null, fg: null, W: 0, H: 0, st: null, who: 'claude', A: [], ufo: null, ph: 'solo', pt: 0, soloT: 11, act: '' };
  const doneShown = () => !!(dn.sec && !dn.sec.hidden && !document.hidden && (dn.A.length || dn.ufo));
  function doneInit() {
    dn.sec = document.getElementById('s-done'); dn.vid = document.getElementById('video'); if (!dn.sec || dn.bgc) return;
    dn.sec.insertAdjacentHTML('afterbegin', '<canvas class="dn-bg" aria-hidden="true"></canvas><canvas class="dn-fg" aria-hidden="true"></canvas>');
    dn.bgc = dn.sec.querySelector('.dn-bg'); dn.fgc = dn.sec.querySelector('.dn-fg'); dn.bg = dn.bgc.getContext('2d'); dn.fg = dn.fgc.getContext('2d');
  }
  function doneFit() {   // размер холстов меряем каждый кадр (ResizeObserver в скрытом окне проверок молчит), меняем только при изменении
    const b = dn.bgc.getBoundingClientRect(), d = devicePixelRatio || 1;
    if (b.width === dn.W && b.height === dn.H && d === D) return; dn.W = b.width; dn.H = b.height; D = d;
    for (const c of [dn.bgc, dn.fgc]) { c.width = Math.max(1, Math.round(dn.W * D)); c.height = Math.max(1, Math.round(dn.H * D)); } dn.st = null;
  }
  // герой на кромке: u = место (0..1 ширины телефона), y = высота над местом (0 = на кромке), sb = насколько сидит (1 сидит, ноги свисают на ролик)
  const actor = (who, u, y = -260) => ({ who, u, tu: u, y, vy: 0, sb: 0, a: 1, dir: Math.random() < 0.5 ? -1 : 1, ph: rnd(0, 6), rot: 0, out: false, next: rnd(2.5, 4.5) });
  // 12.12 его «антигравити… летающая тарелка где-то летает в космосе»: Antigravity не сидит, а летает на тарелке за телефоном; над роликом светит лучом
  const ufo = (x, y) => ({ x, y, tx: x, ty: y, beam: 0, home: false, out: false, next: rnd(1, 2), lean: 0 });
  const OTHERS = ['claude', 'codex', 'agy'];
  function done(who, act) {   // act: сценка праздника для проверок (five, ola, cheer, chat)
    doneInit(); if (!dn.sec) return;
    dn.puff = []; if (!who) { dn.A = []; dn.ufo = null; return; }
    dn.who = OTHERS.includes(who) ? who : 'claude'; dn.force = act || ''; dn.ph = 'solo'; dn.pt = 0; dn.soloT = 9; dn.st = null; dn.joy = 4.2; dn.fw = []; dn.fwq = [1.1, 1.9, 2.8]; dn.lastAct = '';   // экспорт готов = ура: первые секунды радуется и запускает салют
    dn.A = dn.who === 'agy' ? [] : [actor(dn.who, rnd(0.38, 0.62))];
    dn.ufo = dn.who === 'agy' ? Object.assign(ufo(-140, 0), { home: true, next: 5 }) : null; wake();
  }
  // праздник: на кромке сидят двое (Claude и Codex), тарелка зависает над телефоном. «Пять» (его «Claude и Codex дают пять друг другу») чаще остальных
  const party = () => {
    const sit = ['claude', 'codex'], slots = [0.3, 0.7];
    let m = dn.A[0]; const mi = m ? (m.u > 0.5 ? 1 : 0) : -1; if (m) { m.tu = slots[mi]; m.out = false; }
    sit.filter((k) => k !== dn.who).forEach((k) => { const i = mi < 0 ? sit.indexOf(k) : 1 - mi; dn.A.push(actor(k, slots[i], -260)); });
    if (dn.ufo && dn.who === 'agy') dn.A.forEach((a) => { a.y = -9999; a.drop = 0.9 + dn.A.indexOf(a) * 0.5; });   // гости спускаются из тарелки, когда она над телефоном
    if (!dn.ufo) dn.ufo = ufo(Math.random() < 0.5 ? -140 : dn.W + 140, dn.H * 0.15);
    dn.ufo.home = true; dn.ufo.out = false;
    dn.ph = 'party'; dn.pt = 0; dn.fk = -1; dn.skyOn = false;
    const acts = ['five', 'five', 'ola', 'cheer', 'chat', 'fire', 'dance', 'sky'].filter((x) => x !== dn.lastAct);   // одна и та же сценка подряд не повторяется
    dn.act = dn.force || acts[Math.floor(Math.random() * acts.length)]; dn.lastAct = dn.act;
  };
  // искры при «пять» и пыль при приземлении: одни пиксели
  const burst = (x, y, n, col, sp) => { for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + rnd(-0.2, 0.2), v = rnd(sp * 0.5, sp); dn.puff.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, l: 1, c: col }); } };
  // салют: пиксельная ракета с хвостом летит вверх (больше влево: справа текст) и раскрывается искрами одного цвета
  const FW = ['#ffd76a', '#ff8a7a', '#7fd19b', '#8fb8ff'];
  const fire = (x, y, n = 1) => { for (let i = 0; i < n; i++) dn.fw.push({ x, y, vx: rnd(-95, 25), vy: -rnd(430, 540) - i * 40, c: FW[Math.floor(Math.random() * FW.length)] }); };
  // тарелка: стеклянный купол со звездой Antigravity внутри, металлический диск, бегущие огоньки
  function saucer(gg, x, y, s, t, lean, a = 1) {
    gg.save(); gg.globalAlpha = a; gg.translate(snap(x), snap(y)); if (lean) gg.rotate(lean); gg.imageSmoothingEnabled = !!lean;
    const R = (rs, c) => { gg.fillStyle = c; for (const [ux, uy, w = 1, h = 1] of rs) gg.fillRect((ux - 8) * s, (uy - 5) * s, w * s, h * s); };
    const st = sprite('agy', { blink: blinkAt(t, 0.6, 4.1) }, Math.max(1, s * 0.42)); gg.drawImage(st, -st.width / 2, -3.2 * s - st.height / 2);
    R([[5, 0, 6, 1], [4, 1, 8, 1], [4, 2, 8, 2]], 'rgba(170,205,255,.26)'); R([[5, 1], [5, 2]], 'rgba(255,255,255,.55)');
    R([[2, 4, 12, 1]], '#c9ced6'); R([[0, 5, 16, 1]], '#9aa3ad'); R([[1, 6, 14, 1]], '#6e7682'); R([[5, 7, 6, 1]], '#4f5661');
    const L = ['#7fd19b', '#f0a35a', '#5b8cff'], k = Math.floor(t * 4); [2, 5, 8, 11, 14].forEach((ux, i) => R([[ux - 0.5, 5.1, 1, 0.8]], L[(i + k) % 3]));
    gg.restore();
  }
  // космос всегда (его «в экспорте никогда не должно быть ничего… либо космос, либо облачка»): в тёмной теме планета с кольцом и луна, в светлой облака
  function sky(gg, s, t, dt, W, H, k) {
    const p = P();
    if (isLt()) { if (!s.cl) s.cl = cloudsOf(W, H, 7, 0.08, 0.92); drift(gg, s.cl, dt, W, p.d(0.06)); return; }
    const b = Math.max(3, Math.round(3 * k)), disc = (cx, cy, r, c, c2) => {
      for (let y = -r; y < r; y += b) { const h = Math.sqrt(Math.max(0, r * r - (y + b / 2) ** 2)), x0 = Math.round((cx - h) / b) * b, x1 = Math.round((cx + h) / b) * b;
        gg.fillStyle = c; gg.fillRect(x0, Math.round((cy + y) / b) * b, x1 - x0, b);
        if (c2) { gg.fillStyle = c2; const xs = Math.round((cx + h * 0.35 - y * 0.25) / b) * b; if (x1 > xs) gg.fillRect(xs, Math.round((cy + y) / b) * b, x1 - xs, b); } } };
    const ring = (cx, cy, rx, ry, front) => { gg.fillStyle = 'rgba(205,190,160,.22)'; for (let a = 0; a < Math.PI * 2; a += 0.045) { const sn = Math.sin(a); if ((sn > 0) !== front) continue; gg.fillRect(Math.round((cx + Math.cos(a) * rx) / b) * b, Math.round((cy + sn * ry) / b) * b, b, b); } };
    const px0 = W * 0.84 + 10 * Math.sin(t * 0.05), py0 = H * 0.2 + 6 * Math.sin(t * 0.07), r = 34 * k;
    ring(px0, py0, r * 1.9, r * 0.42, false); disc(px0, py0, r, '#3d4256', 'rgba(15,17,24,.45)'); ring(px0, py0, r * 1.9, r * 0.42, true);
    disc(W * 0.1 + 8 * Math.sin(t * 0.06 + 2), H * 0.78, 13 * k, '#4a4740', 'rgba(15,17,24,.45)');
  }
  function doneFrame(dt) {
    doneFit(); if (!dn.W) return;
    // кромка: рамка телефона у вертикали, сам ролик у 16:9
    const box = dn.vid.closest('.phone') || dn.vid;   // кромка = верх корпуса телефона или крышки ноутбука
    const vr = box.getBoundingClientRect(), cr = dn.bgc.getBoundingClientRect(), W = dn.W, H = dn.H;
    const x0 = vr.left - cr.left, ew = vr.width, ey = vr.top - cr.top, S = Math.max(5, Math.min(10, Math.round(ew / 48))), p = P(), t = T, kk = big(W, H) * (H > 900 ? H / 900 : 1);
    // фон: космос или облака, пейзаж темы обоев (без героя, втрое заметнее, чем в чате), звёзды, луч света на ролик
    const bg = dn.bg; bg.setTransform(D, 0, 0, D, 0, 0); bg.clearRect(0, 0, W, H); bg.imageSmoothingEnabled = false;
    const k = SC[kind] && kind !== 'light' ? kind : 'night'; if (!dn.st || dn.st.k !== k) dn.st = { k, s: SC[k].init(W, H), sky: starsOf(W, H, Math.round(W * H / 9000)), own: {} };
    if (!dn.off || dn.off.width !== dn.bgc.width || dn.off.height !== dn.bgc.height) { dn.off = document.createElement('canvas'); dn.off.width = dn.bgc.width; dn.off.height = dn.bgc.height; dn.og = dn.off.getContext('2d'); }
    dn.og.setTransform(D, 0, 0, D, 0, 0); dn.og.clearRect(0, 0, W, H); dn.og.imageSmoothingEnabled = false;
    SC[k].draw(dn.og, dn.st.s, t, dt, 0, W, H, dn.who, true);
    sky(bg, dn.st.own, t, dt, W, H, kk);
    bg.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 3; i++) bg.drawImage(dn.off, 0, 0); bg.setTransform(D, 0, 0, D, 0, 0);
    twinkle(bg, dn.st.sky, t, p, 1.6);
    const cx = x0 + ew / 2, U = dn.ufo, lg = bg.createLinearGradient(0, 0, 0, ey + vr.height * 0.6), spot = (isLt() ? 0.05 : 0.07) * (1 - (U ? U.beam : 0));
    lg.addColorStop(0, p.d(0)); lg.addColorStop(0.5, p.d(spot)); lg.addColorStop(1, p.d(0));
    bg.fillStyle = lg; bg.beginPath(); bg.moveTo(cx - ew * 0.16, 0); bg.lineTo(cx + ew * 0.16, 0); bg.lineTo(cx + ew * 0.62, ey + vr.height * 0.6); bg.lineTo(cx - ew * 0.62, ey + vr.height * 0.6); bg.fill();
    // тарелка: летает по космосу мимо текста и телефона, иногда зависает над телефоном и светит лучом; на празднике над телефоном
    if (U) {
      const us = Math.max(4, Math.round(S * 0.8)), hx = cx, hy = Math.max(us * 6, ey - 11 * S - 16 * kk);
      if (U.out) { U.tx = W + 260; U.ty = -260; }
      else if (U.home) { U.tx = hx; U.ty = Math.max(us * 6, hy - (dn.act === 'five' && dn.ph === 'party' ? 5 * S : 0)); }   // над «пять» выше: искры не в тарелку
      if (!U.out && dn.ph === 'solo' && (U.next -= dt) < 0) {
        U.next = rnd(6, 10); U.home = Math.random() < 0.4; if (U.home && Math.random() < 0.6) U.fire = 1; else if (Math.random() < 0.25) dn.sky = { t: 5, n: 0.3 };   // над телефоном иногда салют
        if (!U.home) { const sd = dn.sec.querySelector('.side'), sr = sd ? sd.getBoundingClientRect() : null, no = [vr, sr].filter(Boolean).map((q) => [q.left - cr.left - 90, q.top - cr.top - 60, q.right - cr.left + 90, q.bottom - cr.top + 60]);
          for (let i = 0; i < 30; i++) { const x = rnd(W * 0.06, W * 0.94), y = rnd(H * 0.08, H * 0.9); if (!no.some(([a, b2, c, d]) => x > a && x < c && y > b2 && y < d)) { U.tx = x; U.ty = y; break; } } }
      }
      // пружина с затуханием: разгон с места мягкий, без рывка (его «улетает очень резко… левитировать»); уходя, медленно всплывает и уплывает
      const ox = U.x, kx = U.out ? 0.35 : 1.4, damp = Math.exp(-(U.out ? 0.9 : 2.4) * dt), vm = U.out ? 170 : 300;
      U.vx = ((U.vx || 0) + (U.tx - U.x) * kx * dt) * damp; U.vy = ((U.vy || 0) + (U.ty - U.y) * kx * dt) * damp;
      const sp = Math.hypot(U.vx, U.vy); if (sp > vm) { U.vx *= vm / sp; U.vy *= vm / sp; } U.x += U.vx * dt; U.y += U.vy * dt;
      U.lean += (Math.max(-0.22, Math.min(0.22, (U.x - ox) / Math.max(dt, 1e-3) * 0.0016)) - U.lean) * Math.min(1, dt * 4);
      const near = U.home && Math.hypot(U.tx - U.x, U.ty - U.y) < 30; U.beam += ((near ? 1 : 0) - U.beam) * Math.min(1, dt * 2.5);
      const by = U.y + 2.5 * us + 3 * Math.sin(t * 1.6);
      if (U.beam > 0.02) { const bl = bg.createLinearGradient(0, by, 0, ey); bl.addColorStop(0, `rgba(170,205,255,${0.22 * U.beam})`); bl.addColorStop(1, `rgba(170,205,255,${0.05 * U.beam})`);
        bg.fillStyle = bl; bg.beginPath(); bg.moveTo(U.x - 3 * us, by); bg.lineTo(U.x + 3 * us, by); bg.lineTo(cx + ew * 0.42, ey); bg.lineTo(cx - ew * 0.42, ey); bg.fill(); }
      saucer(bg, U.x, U.y + 3 * Math.sin(t * 1.6), us, t, U.lean);
      if (U.fire && U.beam > 0.85) { U.fire = 0; fire(U.x, U.y, 2); }
      if (U.leaveT != null && (U.leaveT -= dt) < 0) { U.leaveT = null; U.out = true; }
      if (U.out && (U.x > W + 120 || U.y < -100)) dn.ufo = null;
    }
    // герои
    const g = dn.fg; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    dn.pt += dt;
    if (dn.ph === 'solo' && dn.pt > dn.soloT) party();
    if (dn.ph === 'party' && dn.pt > 9.5) {
      // уходят по очереди (его «не одновременно… с разным интервалом»): Codex то на ракете вверх, то спрыгивает с края; Claude спрыгивает
      let d = rnd(0, 0.6); dn.A.forEach((a) => { if (a.who !== dn.who) { a.leave = { t: d, mode: a.who === 'codex' && (a.u > 0.5 || Math.random() < 0.5) ? 'rocket' : 'fall', side: -1 /* спрыгивают только влево: справа текст */ }; a.next = 99; d += rnd(0.9, 2.2); } });
      if (dn.ufo) { if (dn.who === 'agy') { dn.ufo.home = false; dn.ufo.next = 0; } else dn.ufo.leaveT = d + rnd(-0.6, 0.8); }
      dn.ph = 'bye'; dn.pt = 0;
    }
    if (dn.ph === 'bye' && dn.A.length === (dn.who === 'agy' ? 0 : 1) && (dn.who === 'agy' || !dn.ufo)) { dn.ph = 'solo'; dn.pt = 0; dn.soloT = rnd(13, 19); if (dn.A[0]) dn.A[0].next = rnd(3, 5); }   // после праздника передышка
    const mx = 0.12, edgeL = x0 + ew * mx, span = ew * (1 - 2 * mx), pa0 = dn.ph === 'party' ? dn.pt - 1.8 : -1;
    // «пять»: Claude и Codex идут навстречу, вместе подпрыгивают и хлопают в верхней точке, искры
    const five = pa0 >= 0 && dn.act === 'five' && dn.A.length === 2 ? dn.A : null;
    if (five) { const gap = 4.6 * S / span, L = five[0].u < five[1].u ? five[0] : five[1], Rr = L === five[0] ? five[1] : five[0]; L.tu = 0.5 - gap; Rr.tu = 0.5 + gap; }
    dn.A.forEach((a, i) => {
      if (a.drop != null) { if (dn.ufo && dn.ufo.beam > 0.8 && (a.drop -= dt) < 0) { a.drop = null; a.y = (dn.ufo.y + 30) - ey; a.vy = 0; } else if (a.drop != null) return; }
      // в одиночку: пройтись, порадоваться с салютом, потанцевать или просто постоять; подряд одно и то же не выбирает
      if (dn.ph === 'solo' && a.y === 0 && dn.joy <= 0 && (a.next -= dt) < 0) { a.next = rnd(4, 8); let m; do m = ['walk', 'walk', 'fire', 'dance', 'sky', 'rest'][Math.floor(Math.random() * 6)]; while (m === a.last && m !== 'walk'); a.last = m;
        if (m === 'walk') { let u; do u = rnd(0.08, 0.92); while (Math.abs(u - a.u) < 0.25); a.tu = u; }
        if (m === 'fire') { a.cheer = 1.6; fire(edgeL + span * a.u, ey - 4 * S, 1 + Math.floor(Math.random() * 2)); }
        if (m === 'dance') a.dance = 2.4;
        if (m === 'sky') { a.cheer = 2.4; dn.sky = { t: 5, n: 0.3 }; a.next = rnd(7, 9); } }
      if (a.leave && !a.leave.go && (a.leave.t -= dt) < 0) { a.leave.go = true; if (a.leave.mode === 'rocket') { a.out = true; a.vy = -40; } else a.tu = 0; }   // к левому краю ровной кромки (дальше скругление угла)
      if (a.leave && a.leave.go && a.leave.mode === 'fall' && !a.fall && a.y === 0 && Math.abs(a.tu - a.u) <= 0.004) { a.fall = true; a.vy = -360; a.dir = a.leave.side; }   // прыжок с края корпуса в сторону
      if (a.fall) { a.vy = Math.min(a.vy + 1500 * dt, 1100); a.y += a.vy * dt; a.u += a.leave.side * 170 * dt / span; a.rot += a.leave.side * dt * 4; if (ey + a.y > H + 80) a.a = 0; }   // летит мимо борта телефона вниз за край окна, кувыркаясь
      else if (a.out) { a.vy -= 600 * dt; a.y += a.vy * dt; if (a.y < -ey - 80) a.a = 0; }   // улетают вверх за край окна
      else if (a.y < 0 || a.vy) { a.vy += 1500 * dt; a.y += a.vy * dt; if (a.y >= 0) { a.y = 0; if (a.vy > 500) burst(edgeL + span * a.u, ey, 8, null, 90); a.vy = a.vy > 260 ? -a.vy * 0.28 : 0; } }   // приземление: пыль
      const walking = !a.fall && a.y === 0 && Math.abs(a.tu - a.u) > 0.004;
      if (walking) { const v = (ew > 400 ? 46 : 34) * (a.leave && a.leave.go ? 2.2 : 1) / span * dt;   // к краю уходит бодрее
        a.dir = a.tu > a.u ? 1 : -1; a.u += Math.sign(a.tu - a.u) * Math.min(v, Math.abs(a.tu - a.u)); }
      let hop = 0, v = { blink: blinkAt(t, a.ph, 3.9) }, arm = false;
      if (dn.joy > 0 && a.who === dn.who && a.y === 0 && !walking) { hop = Math.sin((t % 0.75) / 0.75 * Math.PI) * 0.8; v.armsUp = a.who === 'claude'; v.check = a.who === 'codex'; }   // ура, ролик готов
      if (a.cheer > 0) { a.cheer -= dt; v.armsUp = a.who === 'claude'; v.check = a.who === 'codex'; hop = Math.max(hop, Math.max(0, Math.sin(t * 9)) * 0.4); }
      if (a.dance > 0 && !walking) { a.dance -= dt; hop = Math.max(hop, Math.sin((t % 0.5) / 0.5 * Math.PI) * 0.5); a.dir = Math.floor(t * 2) % 2 ? 1 : -1; v.walk = Math.floor(t * 4) % 2; }
      const pa = pa0 >= 0 && a.y === 0 && !walking ? pa0 : -1;
      if (five && pa >= 0 && !five.some((b) => Math.abs(b.tu - b.u) > 0.004)) {
        const other = five[1 - i], q = (dn.pt % 1.5); a.dir = other.u > a.u ? 1 : -1; v.look = a.dir;
        if (q < 0.6) { hop = Math.sin(q / 0.6 * Math.PI) * 1.3; arm = q > 0.18 && q < 0.42; }
        if (i === 0 && q > 0.3 && (a.q || 0) <= 0.3) { burst(edgeL + span * 0.5, ey - 11 * S, 14, '#ffd76a', 150); burst(edgeL + span * 0.5, ey - 11 * S, 6, null, 90); }
        a.q = q;
      }
      if (!five && pa >= 0 && dn.act === 'ola') { const q = (pa - i * 0.28) % 1.6; if (q > 0 && q < 0.42) hop = Math.sin(q / 0.42 * Math.PI); }
      if (!five && pa >= 0 && dn.act === 'cheer') { hop = Math.max(0, Math.sin(pa * 5)) * 0.6; v.armsUp = a.who === 'claude'; if (a.who === 'codex') v.code = Math.floor(t * 4) % 4; }
      if (!five && pa >= 0 && dn.act === 'sky') { v.armsUp = a.who === 'claude'; v.check = a.who === 'codex'; v.look = i ? -1 : 1; }
      if (!five && pa >= 0 && dn.act === 'fire') { v.armsUp = a.who === 'claude'; v.check = a.who === 'codex'; hop = Math.max(0, Math.sin(pa * 6 + i)) * 0.4; }
      if (!five && pa >= 0 && dn.act === 'dance') { const q = (pa + i * 0.25) % 0.5; hop = Math.sin(q / 0.5 * Math.PI) * 0.6; a.dir = Math.floor(pa * 2 + i) % 2 ? 1 : -1; v.walk = Math.floor(t * 4) % 2; }
      if (!five && pa >= 0 && dn.act === 'chat') { const mid = dn.A.reduce((s2, b) => s2 + b.u, 0) / dn.A.length; v.look = Math.sign(mid - a.u) || (i ? -1 : 1); if (a.who === 'claude') v.wave = Math.floor(t * 4) % 2; }
      if (dn.ph === 'solo' && !walking) { if (a.who === 'claude' && (t + a.ph) % 12 > 10.6) v.wave = Math.floor(t * 5) % 2; else v.look = Math.round(Math.sin(t * 0.45 + a.ph)); if (a.who === 'codex' && (t + a.ph) % 14 > 11) v.code = Math.floor(t * 4) % 4; if (a.who === 'codex') v.lamp = (t % 2.4) < 0.5; }
      if (arm && a.who === 'claude') v.armsUp = true;
      a.hd = (a.hd || 0) + (hop - (a.hd || 0)) * Math.min(1, dt * 12); hop = a.hd;   // любая сценка кончается мягкой посадкой, а не рывком вниз
      a.hp = hop; const sitting = false;   // 12.12 круг 3: «ноги свесил» выглядело как «заходит в экран», стоят на корпусе
      a.sb += ((sitting ? 1 : 0) - a.sb) * Math.min(1, dt * 9);
      if (walking) v.walk = Math.floor(t * 7) % 2;
      if (a.who === 'codex' && a.y < 0) v.flame = Math.round((Math.sin(t * 18) + 1) / 2);
      // где центр спрайта: стоя ноги на кромке, сидя низ тела на кромке и ноги на ролике
      const sit = a.who === 'claude' ? 1 : 2, yy = ey - (3 + (sit - 3) * a.sb) * S + a.y - hop * 3 * S, xx = edgeL + span * a.u;
      if (a.fall) v.walk = Math.floor(t * 9) % 2;   // в падении перебирает ногами
      spr(g, xx, yy, S, a.a, a.who, v, a.fall ? a.rot : 0, a.dir);
      if (v.check && !a.fall) { g.fillStyle = p.scr; g.fillRect(snap(xx - 3 * S), snap(yy - 3 * S), 6 * S, 4 * S); [[-2, -1.5], [-1, -0.5], [0, -1.5], [1, -2.5]].forEach(([cx2, cy2]) => px(g, xx + cx2 * S, yy + cy2 * S, S, '#7fd19b')); }   // у Codex на экране галочка
      if (arm && a.who === 'codex') { g.fillStyle = p.codex; g.fillRect(snap(xx + (a.dir > 0 ? 4 : -5) * S), snap(yy - 6 * S), S, 3 * S); }   // у Codex рука только для «пять»
    });
    dn.A = dn.A.filter((a) => a.a > 0);
    // салют: старт по расписанию радости и сценки «салют» на празднике
    if (dn.joy > 0) { dn.joy -= dt; const el = 4.2 - dn.joy, m = dn.A.find((a) => a.who === dn.who);
      while (dn.fwq.length && el > dn.fwq[0]) { dn.fwq.shift(); if (m && m.y === 0) fire(edgeL + span * m.u, ey - 4 * S); else if (dn.ufo) fire(dn.ufo.x, dn.ufo.y); } }
    if (dn.ph === 'party' && dn.act === 'fire' && pa0 >= 0) { const kk2 = Math.floor(pa0 / 0.9); if (kk2 < 5 && kk2 !== dn.fk) { dn.fk = kk2; const a = dn.A[kk2 % Math.max(1, dn.A.length)]; if (kk2 === 4 && dn.ufo) fire(dn.ufo.x, dn.ufo.y, 2); else if (a) fire(edgeL + span * a.u, ey - 4 * S); } }
    // «салют по всему небу» (его 12.12): ракеты снизу окна по всей ширине, раскрываются за текстом и телефоном (на заднем холсте)
    if (dn.ph === 'party' && dn.act === 'sky' && pa0 >= 0 && !dn.skyOn) { dn.skyOn = true; dn.sky = { t: 6.5, n: 0 }; }
    if (dn.sky) { dn.sky.t -= dt; if (dn.sky.t > 0 && (dn.sky.n -= dt) <= 0) { dn.sky.n = rnd(0.28, 0.65); const sd2 = dn.sec.querySelector('.side'), sr2 = sd2 && sd2.getBoundingClientRect(); let fx; for (let i = 0; i < 12; i++) { fx = rnd(W * 0.04, W * 0.96); if (!sr2 || fx < sr2.left - cr.left - 50 || fx > sr2.right - cr.left + 50) break; }   /* не за текстом */
      dn.fw.push({ x: fx, y: H + 10, vx: rnd(-25, 25), vy: -Math.sqrt(600 * H * rnd(0.45, 0.85)), c: FW[Math.floor(Math.random() * FW.length)], bg: true }); } if (dn.sky.t < -3) dn.sky = null; }
    dn.fw = dn.fw.filter((f) => { f.vy += 300 * dt; f.x += f.vx * dt; f.y += f.vy * dt; const fc = f.bg ? bg : g; px(fc, f.x - f.vx * 0.04, f.y - f.vy * 0.04, S * 0.5, p.d(0.3)); px(fc, f.x, f.y, S * 0.6, f.c);
      if (f.vy > -110 || f.y < 30) { const nb = f.bg ? 40 : 30; for (let j = 0; j < nb; j++) { const an = j / nb * Math.PI * 2, sp2 = rnd(80, 190) * (f.bg ? 1.5 : 1); /* в небе салют крупнее */ dn.puff.push({ x: f.x, y: f.y, vx: Math.cos(an) * sp2, vy: Math.sin(an) * sp2, l: 1, c: f.c, k: 0.75, bg: f.bg }); } return false; } return true; });
    dn.puff = dn.puff.filter((q) => (q.l -= dt * (q.k || 1.6)) > 0); const dr = Math.exp(-1.6 * dt); dn.puff.forEach((q) => { const c2 = q.bg ? bg : g; if (q.c) { q.vx *= dr; q.vy *= dr; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.c ? 70 : 160) * dt; c2.globalAlpha = q.c ? q.l * q.l * (3 - 2 * q.l) : 1; px(c2, q.x, q.y, S * 0.75, q.c || p.d(0.5 * q.l)); c2.globalAlpha = 1; });   // искры тормозят в воздухе и гаснут плавно
  }
  function busy(on, k) { want = on ? 1 : 0; if (k) brain = k; wake(); }
  // проверки в скрытом окне (там requestAnimationFrame стоит): n шагов по 1/30 с сразу
  function tick(n, e) { if (e != null) energy = want = e; for (let i = 0; i < n; i++) frame(1 / 30); }
  window.OBOI = { KINDS, init, set, done, doneState: () => ({ W: dn.W, H: dn.H, ufo: dn.ufo && { x: Math.round(dn.ufo.x), y: Math.round(dn.ufo.y), beam: +dn.ufo.beam.toFixed(2), home: dn.ufo.home }, ph: dn.ph, act: dn.act, who: dn.who, pt: +dn.pt.toFixed(2), A: dn.A.map((a) => ({ who: a.who, lv: a.leave ? a.leave.mode + (a.leave.go ? "+" : "") : "", al: +a.a.toFixed(2), hp: +(a.hp || 0).toFixed(2), tu: +a.tu.toFixed(3), u: +a.u.toFixed(3), y: Math.round(a.y), sb: +a.sb.toFixed(2) })) }), busy, wake, tick, thumb, preview, rotate, next, state: () => ({ kind, energy, brain, W, H, D, holes: holes.length, st, bin: { W: bin.W, H: bin.H, holes: bin.holes.length, on: !!(bin.box && bin.box.isConnected && binShown()) } }) };
})();

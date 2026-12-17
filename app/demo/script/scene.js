'use strict';
// 16.12 живой фон KE Script: сцены и персонажи из Такта (apps/Takt/ui/oboi.js, те же рисунки), его слова: «пиксельные облачка, персонажи, которые гуляют, что-то делают на фоне,
// разбавляют картину». Макет `макеты/живой фон и переход 16.12`. Два холста: сцена за окном (под текстом гаснет) и персонажи, которые ходят по верхнему краю карточки.
// 16.12 круг 25 «постоянно мелькает между глаз… персонаж должен дополнять интерфейс, а не мельтешить»: персонажи живут только на «Новой идее», на остальных экранах один тихий пейзаж.
// Их можно нажать, взять мышкой и бросить («взять и кинуть куда-то… выкинуть за пределы окна, а потом прилетел»).
// Выключено, пока человек сам не включит. Окно свёрнуто = ничего не рисуем; «меньше движения» в системе = одна неподвижная картинка
(() => {
  const KINDS = [['', 'Без фона'], ['clouds', 'Облака'], ['chase', 'Догонялки'], ['night', 'Ночное небо'], ['balloons', 'Шарики'], ['garden', 'Садик']];
  let D = 1, W = 0, H = 0, T = 0, last = 0, raf = 0, kind = '', crew = [], energy = 0, want = 0, cast = [], st = null, back = null, mid = null, front = null, bg = null, cg = null, fg = null, home = false, leftAt = -9, F = 0, TH = false, dirty = true, holes = [], A = [], Z = null, main = 'claude';
  let LTF; const isLt = () => LTF !== undefined ? LTF : document.documentElement.classList.contains('lt');
  const P = () => isLt() ? { d: (a) => `rgba(23,23,27,${Math.min(1, a * 1.8)})`, ca: 0.9, codex: '#2b2f36', scr: '#0d0f12', eye: '#eceef1' } : { d: (a) => `rgba(255,255,255,${Math.min(1, a * 1.8)})`, ca: 0.82, codex: '#eceef1', scr: '#1b1d21', eye: '#eceef1' };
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
  // 16.12 «такие моменты везде учесть»: предметы сцен отзываются на щелчок. OBJ = что под мышкой в этом кадре, FX = капли, листья, лепестки, клочки шарика
  let OBJ = [], FX = []; const tap = (x, y, w, h, act) => { if (!TH) OBJ.push([x, y, x + w, y + h, act]); }, ease1 = (v, to, dt, k) => v + (to - v) * Math.min(1, dt * k);
  const burst = (x, y, n, c, o = {}) => { for (let i = 0; i < n; i++) { const a = o.down ? rnd(0.6, 2.5) : (i / n) * 6.283 + rnd(-0.2, 0.2), v = rnd(0.6, 1) * (o.v || 120); FX.push({ x: x + (o.w ? rnd(-o.w, o.w) : 0), y, vx: Math.cos(a) * v * (o.sx || 1), vy: Math.sin(a) * v, g: o.g == null ? 260 : o.g, a: 1, l: o.l || 0.7, c, s: o.s || 4, low: !!o.low }); } };
  function fxDraw(gg, dt, low) { FX = FX.filter((q) => { if (!!q.low !== low) return true; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.exp(-1.5 * dt); q.a -= dt / q.l; if (q.a <= 0) return false; gg.globalAlpha = Math.min(1, q.a * 1.6); px(gg, q.x, q.y, q.s, q.c); return true; }); gg.globalAlpha = 1; }
  const drift = (gg, arr, dt, w, c) => arr.forEach((q) => {
    q.x += q.v * dt; if (q.x > w + 10) q.x = -q.w - rnd(0, 60); const h = 5 * Math.max(3, Math.round(q.w / 14)); tap(q.x, q.y, q.w, h, () => { q.sq = 1; q.rain = 1.5; });
    if (q.rain > 0) { q.rain -= dt; if (!TH && Math.random() < dt * 26) FX.push({ x: q.x + rnd(q.w * 0.12, q.w * 0.85), y: q.y + h, vx: 0, vy: 60, g: 420, a: 1, l: 0.8, c: 'rgba(110,180,230,.75)', s: 3, low: true }); }
    if (!(q.sq > 0.01)) { cloud(gg, q.x, q.y, q.w, c); return; } q.sq *= Math.exp(-2.6 * dt); const z = 0.16 * q.sq * Math.sin(q.sq * 9); gg.save(); gg.translate(q.x + q.w / 2, q.y + h / 2); gg.scale(1 + z, 1 - z); cloud(gg, -q.w / 2, -h / 2, q.w, c); gg.restore();
  });
  function axe(gg, x, y, ang, dir, a, k) {   // мультяшный топорик в руке: ручка и серое лезвие
    gg.save(); gg.globalAlpha = a; gg.translate(snap(x), snap(y)); gg.scale(dir * k, k); gg.rotate(ang);
    gg.fillStyle = '#9c6b45'; gg.fillRect(-1, -16, 3, 17); gg.fillStyle = '#c9ced6'; gg.fillRect(2, -17, 6, 7); gg.fillRect(8, -16, 2, 5); gg.restore();
  }

  function saucer(gg, x, y, s, t, lean, a = 1, open = false) {   // open: только корпус, Antigravity сидит в нём сам, в свой рост
    gg.save(); gg.globalAlpha = a; gg.translate(snap(x), snap(y)); if (lean) gg.rotate(lean); gg.imageSmoothingEnabled = !!lean;
    const R = (rs, c) => { gg.fillStyle = c; for (const [ux, uy, w = 1, h = 1] of rs) gg.fillRect((ux - 8) * s, (uy - 5) * s, w * s, h * s); };
    if (!open) { const st = sprite('agy', { blink: blinkAt(t, 0.6, 4.1) }, Math.max(1, s * 0.42)); gg.drawImage(st, -st.width / 2, -3.2 * s - st.height / 2);
    R([[5, 0, 6, 1], [4, 1, 8, 1], [4, 2, 8, 2]], 'rgba(170,205,255,.26)'); R([[5, 1], [5, 2]], 'rgba(255,255,255,.55)'); }
    R([[2, 4, 12, 1]], '#c9ced6'); R([[0, 5, 16, 1]], '#9aa3ad'); R([[1, 6, 14, 1]], '#6e7682'); R([[5, 7, 6, 1]], '#4f5661');
    const L = ['#7fd19b', '#f0a35a', '#5b8cff'], k = Math.floor(t * 4); [2, 5, 8, 11, 14].forEach((ux, i) => R([[ux - 0.5, 5.1, 1, 0.8]], L[(i + k) % 3]));
    gg.restore();
  }

  const SC = {
    clouds: {
      init: (w, h) => ({ stars: starsOf(w, h, 16, 0.5), cl: cloudsOf(w, h, 5, 0.18, 0.78), bx: w * 0.3, z: [], zt: 0 }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), CW = 130 * k;
        twinkle(gg, s.stars, t, p, 0.7); drift(gg, s.cl, dt, w, p.d(0.06)); if (!(gg = live2(gg, bg))) return;
        s.bx += 6 * dt; if (s.bx > w + 80) s.bx = -CW - 10;
        s.wt = s.wt == null ? 1 : s.wt; s.wv = (s.wv || 0) + ((gone(who) ? 0 : 1) - s.wt) * 70 * dt; s.wv *= Math.exp(-5 * dt); s.wt += s.wv * dt;   // сняли = облако всплыло налегке, вернулся = просело и качнулось
        const by = h * 0.8 + 4 * Math.sin(t * 0.6) - 16 * k * (1 - s.wt); tap(s.bx, by, CW, 46 * k, () => { s.wv += 4; if (!gone(who)) wakeUp(who); }); cloud(gg, s.bx, by, CW, p.d(0.11));
        const cx = s.bx + CW * 0.48, cy = by + Math.max(3, Math.round(CW / 14)) - 3 * S, awake = e > 0.3 || awakeNow(who) || dizzy(who); if (dizzy(who)) s.z = []; s.aw = (s.aw || 0) + ((awake ? 1 : 0) - (s.aw || 0)) * Math.min(1, dt * 3);
        s.hx = cx; s.hy = cy; actor(gg, cx, cy + -2 * s.aw * Math.abs(Math.sin(t * 3)), S, p.ca, who, { blink: !awake || blinkAt(t), look: awake ? Math.round(Math.sin(t * 1.3)) : 0 });
        if (!awake && !gone(who) && (s.zt += dt) > 1.8) { s.zt = 0; s.z.push({ x: cx + 5 * S, y: cy - 5 * S, a: 1 }); }
        s.z = s.z.filter((z) => (z.a -= dt * 0.35) > 0);
        s.z.forEach((z) => { z.y -= 9 * dt; z.x += 3 * dt; const q = Math.round(2 * k); gg.fillStyle = p.d(0.3 * z.a); gg.fillRect(z.x, z.y, 3 * q, q); gg.fillRect(z.x + q, z.y + q, q, q); gg.fillRect(z.x, z.y + 2 * q, 3 * q, q); });
      } },
    night: {
      init: (w, h) => ({ star: 0, mx: null, st: starsOf(w, h, 34), catchT: -1, shoot: null, moon: null, mk: null }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k);
        twinkle(gg, s.st, t, p, 1.2);
        if (!s.shoot && Math.random() < dt / 14) s.shoot = { x: rnd(w * 0.3, w), y: rnd(10, h * 0.3), a: 1 };
        if (s.shoot) { const q = s.shoot; q.x -= 70 * dt; q.y += 30 * dt; q.a -= dt * 0.6; gg.strokeStyle = p.d(0.15 * Math.max(0, q.a)); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(q.x, q.y); gg.lineTo(q.x + 26, q.y - 11); gg.stroke(); if (q.a <= 0) s.shoot = null; }
        const R0 = Math.round(42 * k), mx = s.mx = w * 0.8, my = Math.max(R0 + 64, h * 0.19);   // одно место на всех экранах: «влево скачет, вправо переезжает… странно»
        if (!s.moon || s.mk !== isLt() + '' + R0) {   // месяц: круг минус сдвинутый круг, рисуется один раз на тему и размер
          s.mk = isLt() + '' + R0; const m = s.moon = document.createElement('canvas'), mg = m.getContext('2d'); m.width = m.height = R0 * 2 + 4;
          mg.fillStyle = p.d(0.13); mg.beginPath(); mg.arc(R0 + 2, R0 + 2, R0, 0, 7); mg.fill();
          mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = '#000'; mg.beginPath(); mg.arc(R0 + 2 + R0 * 0.55, R0 + 2 - R0 * 0.35, R0 * 0.9, 0, 7); mg.fill();
        }
        tap(mx - R0, my - R0, R0 * 1.5, R0 * 2, () => { s.sw = 1; s.shoot = { x: rnd(w * 0.45, w * 0.9), y: rnd(20, h * 0.16), a: 1.3 }; }); s.sw = (s.sw || 0) * Math.exp(-1.6 * dt); if (s.sw > 0.01) { gg.save(); gg.translate(mx, my); gg.rotate(0.09 * s.sw * Math.sin(t * 7)); gg.drawImage(s.moon, -R0 - 2, -R0 - 2); gg.restore(); } else gg.drawImage(s.moon, snap(mx - R0 - 2), snap(my - R0 - 2)); if (!(gg = live2(gg, bg))) return;
        const cx = mx + R0 * 0.2, cy = my + R0 * 0.48 - 3 * S;   // в выемке месяца, на нижнем роге
        s.hx = cx; s.hy = cy; actor(gg, cx, cy, S, p.ca, who, { blink: blinkAt(t) }); s.hl = ease1(s.hl == null ? 1 : s.hl, gone(who) ? 0 : 1, dt, 4);   // унесли рыбака: удочка осталась лежать на месяце, поплавок провис; вернулся = подхватил
        const rx = cx + 5 * S, ry = cy + 2 * S * (1 - s.hl), tipx = cx + 21 * S, hk = hooked(), tipy = cy - 11 * S + 13 * S * (1 - s.hl) + 3.5 * S * (s.load || 0); s.load = ease1(s.load || 0, hk ? 1 : 0, dt, 5);   // под весом удочка гнётся
       
        if (e > 0.3 && !gone(who) && s.catchT < 0 && Math.random() < dt * 0.6) s.catchT = 0;
        // 16.12 «удочка поднимается, а потом резко становится снизу»: поклёвка, подъём, пауза, плавно обратно; звезда улетает в небо, наживка проявляется
        const ez = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, low = my + 70 * k + 3 * Math.sin(t * 1.6) + 14 * S * (1 - s.hl); let dip = 0, lift = 0, star = 0;
        if (s.catchT >= 0) { s.catchT += dt; const c = s.catchT; dip = 8 * Math.abs(Math.sin(c * 9)) * ez(c / 0.2) * (1 - ez((c - 0.6) / 0.4)); lift = ez((c - 0.9) / 1.5) * (1 - ez((c - 4) / 1.8)); star = ez((c - 0.9) / 0.3) * (1 - ez((c - 3) / 0.9)); if (c > 6) s.catchT = -1; }
        if (!hk) tap(tipx - 14, low - 16, 28, 32, () => { s.om = (s.om || 0) + 1.2; if (s.catchT < 0 && !gone(who)) s.catchT = 0; });   // нажал на поплавок: клюёт
        const pull = hk && !gone(who) ? Math.max(0, Math.sin((t % 8) * 2.2)) * ((t % 8) < 1.43 ? 1 : 0) : 0; s.tug = ease1(s.tug || 0, pull, dt, 6); if (hk) star = 0;   // рыбак время от времени подёргивает добычу
        const bobY = s.bob = low + dip - lift * (low - tipy - 10) - s.tug * 5 * S, L = Math.max(40, bobY - tipy); s.om = ((s.om || 0) + (-(900 / L) * Math.sin(s.th || 0) + 0.12 * Math.sin(t * 0.9)) * dt) * Math.exp(-(hk ? 0.55 : 1.4) * dt); s.th = Math.max(-1.35, Math.min(1.35, (s.th || 0) + s.om * dt));   // леска качается маятником, с добычей дольше
        const bx = tipx + Math.sin(s.th) * L, by = tipy + Math.cos(s.th) * L, hot = hk ? 0 : nearHook(); HOOK = { x: bx, y: by, L, f: F };
        if (hk) { const o = LO[hk], d = hangOf(o); o.rx = (o.rx || 0) * Math.exp(-10 * dt); o.ry = (o.ry || 0) * Math.exp(-10 * dt); o.x = bx + Math.sin(s.th) * d + o.rx; o.y = by + Math.cos(s.th) * d + o.ry; upright(o, -s.th, dt * 3); if (!gone(who) && o.t < 1.2) say(gg, cx, cy, S, '!'); }
        const fly = s.catchT > 3 ? 46 * ez((s.catchT - 3) / 0.9) * k : 0;
        gg.strokeStyle = p.d(0.22); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(rx, ry); gg.lineTo(tipx, tipy); gg.stroke();
        gg.lineWidth = 1; gg.strokeStyle = p.d(0.14); gg.beginPath(); gg.moveTo(tipx, tipy); gg.lineTo(bx, by); gg.stroke(); if (hk) return;
        if (star > 0.01) { gg.fillStyle = 'rgba(240,200,110,' + 0.75 * p.ca * star + ')'; gg.fillRect(bx - 1.5, by - 4.5 - fly, 3, 9); gg.fillRect(bx - 4.5, by - 1.5 - fly, 9, 3); }
        const bait = 1 - star * (fly ? 0 : 1); if (bait > 0.01) px(gg, bx - 3 - 3 * hot, by - 3 * hot, 6 + 6 * hot, 'rgba(217,119,87,' + (0.6 + 0.4 * hot) * p.ca * (s.catchT > 0.9 && s.catchT < 4 ? 1 - ez((s.catchT - 0.9) / 0.3) * (1 - ez((s.catchT - 3.4) / 0.6)) : 1) + ')');
      } },
    garden: {
      init: (w, h, n = Math.max(6, Math.round(w / 70))) => ({ cl: cloudsOf(w, h, 3, 0.12, 0.38), pl: Array.from({ length: n }, (_, i) => ({ x: w * (0.1 + 0.8 * i / (n - 1)), h: rnd(18, 40), ph: rnd(0, 6), bloom: 0 })), x: w * 0.42, tgt: Math.floor(n / 2), mode: 'walk', t: 0, dir: 1, drops: [] }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), gy = Math.max(h * 0.62, h - 92);
        drift(gg, s.cl, dt, w, p.d(0.05));
        const sr = 16 * k; gg.fillStyle = 'rgba(240,200,110,' + 0.12 * p.ca + ')'; s.sun = (s.sun || 0) * Math.exp(-0.9 * dt); gg.beginPath(); gg.arc(w * 0.84, h * 0.16, sr * (1 + 0.25 * s.sun), 0, 7); gg.fill(); if (s.sun > 0.02) for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 0.6, d = sr * (1.5 + 0.35 * s.sun); gg.globalAlpha = s.sun; px(gg, w * 0.84 + Math.cos(a) * d - 3, h * 0.16 + Math.sin(a) * d - 3, 6, 'rgba(240,200,110,.5)'); gg.globalAlpha = 1; } tap(w * 0.84 - sr, h * 0.16 - sr, 2 * sr, 2 * sr, () => { s.sun = 1; s.pl.forEach((q) => { q.up = 1; }); });   // тихое солнышко; нажал = засияло, цветы тянутся
        if (!(gg = live2(gg, bg))) return;
        gg.fillStyle = p.d(0.06); gg.fillRect(0, gy, w, 3); gg.fillStyle = p.d(0.025); gg.fillRect(0, gy + 3, w, h - gy);
        s.pl.forEach((q) => {
          q.wb = (q.wb || 0) * Math.exp(-2 * dt); const sw = 3 * Math.sin(t * 0.8 + q.ph) + 9 * q.wb * Math.sin(t * 13), qh = q.h * k; q.bloom += ((e > 0.3 ? 1 : 0) - q.bloom) * Math.min(1, dt * 0.8); q.h = q.up > 0 ? Math.min(56, q.h + 3 * dt) : Math.max(16, q.h - dt * 0.4); q.up = Math.max(0, (q.up || 0) - dt);   // подрастает плавно, не скачком
         
          gg.strokeStyle = p.d(0.14); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(q.x, gy); gg.quadraticCurveTo(q.x, gy - qh * 0.6, q.x + sw, gy - qh); gg.stroke();
          const lx = q.x + sw * 0.5, ly = gy - qh * 0.5; gg.fillStyle = 'rgba(120,200,140,' + 0.35 * p.ca + ')'; gg.fillRect(lx, ly, 6, 3); gg.fillRect(lx - 7, ly + 6, 6, 3);
          const fx = q.x + sw, fy = gy - qh, b = q.bloom;
          if (b > 0.05) { gg.fillStyle = 'rgba(240,170,190,' + 0.6 * p.ca * b + ')'; const r = 2 + 2 * b; [[-r, 0], [r, 0], [0, -r], [0, r]].forEach(([a, c]) => gg.fillRect(fx + a - 2, fy + c - 2, 4, 4)); }
          gg.fillStyle = 'rgba(240,200,110,' + 0.5 * p.ca + ')'; gg.fillRect(fx - 2, fy - 2, 4, 4); tap(fx - 11, fy - 11, 22, qh * 0.6 + 11, () => { q.wb = 1; q.bloom = 1; burst(fx, fy, 7, 'rgba(240,150,180,.85)', { v: 70, g: 90, l: 1.1, low: true }); });   // нажал: распустился и стряхнул лепестки
        });
        const can = (x, y, rot) => { gg.save(); gg.translate(x, y); gg.scale(s.dir * k, k); gg.rotate(rot); gg.fillStyle = p.d(0.3); gg.fillRect(-3, -4, 9, 7); gg.fillRect(6, -3, 6, 2); gg.fillRect(-1, -7, 5, 2); gg.restore(); }, ground = gy - 4 * k;
        s.drops = s.drops.filter((d) => { d.v += 120 * dt; d.y += d.v * dt; px(gg, d.x + rnd(-2, 2), d.y, 2, 'rgba(110,190,230,' + 0.6 * p.ca + ')'); return d.y < gy; });
        if (gone(who)) {   // унесли садовника: лейка упала, легла на бок и вылила остаток
          POS[who] = { x: s.x, y: gy - 3 * S, S, f: F }; if (!s.lie) s.lie = { x: s.x + 5 * S * s.dir, y: gy - 4 * S, v: 0, r: s.tip || 0, n: 9 }; const c = s.lie; c.v += 900 * dt; c.y += c.v * dt; if (c.y > ground) { c.y = ground; c.v *= -0.3; } c.r = ease1(c.r, 1.25, dt, 6);
          if (c.y > ground - 2 && c.n > 0 && Math.random() < dt * 8) { c.n--; s.drops.push({ x: c.x + 9 * k * s.dir, y: gy - 6, v: 0 }); } s.pick = 1; can(c.x, c.y, c.r); return;
        }
        const q = s.pl[s.tgt % s.pl.length], goal = q.x - 7 * S * s.dir;
        if (s.mode === 'walk') { s.dir = Math.sign(q.x - s.x) || s.dir; const d = goal - s.x, v = 16 * k * dt; if (Math.abs(d) < v) { s.x = goal; s.mode = 'water'; s.t = 0; } else s.x += Math.sign(d) * v; }
        else { s.t += dt; if (s.t > 0.35 && s.t < 2.4 && Math.random() < dt * 10) s.drops.push({ x: s.x + 7 * S * s.dir, y: gy - 10 * S, v: 0 }); if (s.t > 2.6) { q.up = 1.6; s.mode = 'walk'; s.tgt = (s.tgt + 1 + Math.floor(Math.random() * 3)) % s.pl.length; } }
        const walking = s.mode === 'walk', cy = gy - 3 * S - (who === 'agy' ? 2 * S + 2 * Math.sin(t * 2) : walking ? Math.abs(Math.sin(t * 7)) * 1.5 : 0);
        actor(gg, s.x, cy, S, p.ca, who, { blink: blinkAt(t), walk: walking && who !== 'agy' ? Math.floor(t * 5) % 2 : -1 }, 0, s.dir);
        s.tip = ease1(s.tip || 0, walking ? 0 : 0.5, dt, 6); let hx1 = s.x + 5 * S * s.dir, hy1 = cy - S, hr = s.tip; if (s.lie) { s.pick = Math.max(0, s.pick - dt * 2.5); const m = s.pick * s.pick * (3 - 2 * s.pick); hx1 += (s.lie.x - hx1) * m; hy1 += (s.lie.y - hy1) * m; hr += (s.lie.r - hr) * m; if (!s.pick) s.lie = null; } can(hx1, hy1, hr);
      } },
    balloons: {
      init: (w, h) => ({ stars: starsOf(w, h, 20), cl: cloudsOf(w, h, 3, 0.2, 0.7), b: ['claude', 'codex', 'agy'].map((k, i) => ({ k, x: w * (0.22 + i * 0.28), y: h * (0.45 + i * 0.22), v: rnd(9, 13), ph: rnd(0, 6) })) }),
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), BC = { claude: '217,119,87', codex: isLt() ? '80,90,105' : '200,205,215', agy: '130,120,255' };
        twinkle(gg, s.stars, t, p, 0.8); drift(gg, s.cl, dt, w, p.d(0.045)); if (!(gg = live2(gg, bg))) return;
        s.b.filter((q) => who.includes(q.k)).forEach((q) => {
          const c = `rgba(${BC[q.k]},${0.32 * p.ca})`, ball = (x, y, z) => { gg.fillStyle = c; gg.beginPath(); gg.ellipse(x, y, 14 * k * z, 17 * k * z, 0, 0, 7); gg.fill(); gg.fillStyle = p.d(0.12); gg.fillRect(x - 7 * k * z, y - 9 * k * z, 3 * k * z, 5 * k * z); }, pop = (x, y) => burst(x, y, 12, `rgba(${BC[q.k]},.85)`, { v: 190, g: 420, l: 0.6, s: 5 });
          if (gone(q.k)) {   // сняли с шарика: пустой шарик уносит вверх; лопнули: ничего не осталось
            if (!q.lost) { q.lost = true; q.fb = q.popped ? null : { x: q.x + 12 * Math.sin(t * 0.5 + q.ph), y: q.y - 46 * k, v: 20 }; q.popped = false; } const f = q.fb; POS[q.k] = { x: q.x, y: q.y, S, f: F, q };
            if (f) { f.v += 60 * dt; f.y -= f.v * dt; f.x += 14 * Math.sin(t * 2.2) * dt; gg.strokeStyle = p.d(0.16); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(f.x, f.y + 17 * k); gg.quadraticCurveTo(f.x + 5 * Math.sin(t * 5), f.y + 28 * k, f.x - 2, f.y + 40 * k); gg.stroke(); ball(f.x, f.y, 1); tap(f.x - 15 * k, f.y - 18 * k, 30 * k, 36 * k, () => { pop(f.x, f.y); q.fb = null; }); if (f.y < -40 * k) q.fb = null; } return;
          }
          if (q.lost) { q.lost = false; q.fb = null; q.inf = 0; } q.inf = Math.min(1, (q.inf == null ? 1 : q.inf) + dt * 1.1); const z = q.inf * q.inf * (3 - 2 * q.inf);   // вернулся: надувает новый и только потом взлетает
          q.y -= q.v * k * dt * (1 + 1.6 * e) * z; if (q.y < -90 * k) { q.y = h + 70 * k; q.x = rnd(w * 0.15, w * 0.85); }
          const x = q.x + 12 * Math.sin(t * 0.5 + q.ph), bx = x + 4 * Math.sin(t * 0.7 + q.ph), by = q.y - (20 + 26 * z) * k;
          gg.strokeStyle = p.d(0.16); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(x, q.y - 4 * S); gg.quadraticCurveTo(x + 3, q.y - 28 * k * z, bx, by + 17 * k * z); gg.stroke(); ball(bx, by, z);
          tap(bx - 15 * k, by - 18 * k, 30 * k, 36 * k, () => { if (q.inf < 0.5) return; pop(bx, by); q.popped = true; loose(q.k, rnd(-30, 30), q.k === 'agy' ? 170 : 40, rnd(-3, 3)); });   // лопнул: полетел вниз
          actor(gg, x, q.y, S, p.ca, q.k, { armsUp: q.k === 'claude', blink: blinkAt(t, q.ph) }, 0.05 * Math.sin(t * 0.5 + q.ph));
        });
      } },
    chase: {
      init(w, h) {
        const hills = [], ph1 = rnd(0, 6), ph2 = rnd(0, 6);
        for (let x = 0; x < Math.max(w, screen.width) + 8; x += 8) hills.push(Math.round((0.07 + 0.045 * Math.sin(x / 110 + ph1) + 0.025 * Math.sin(x / 41 + ph2)) * h / 4) * 4);
        const nt = Math.max(2, Math.round(w / 260)), trees = Array.from({ length: nt }, (_, i) => ({ x: w * (0.12 + 0.76 * i / (nt - 1)) + rnd(-30, 30), s: rnd(0.8, 1.2) }));
        const tufts = Array.from({ length: Math.round(w / 28) }, () => ({ x: rnd(0, w), d: rnd(4, 40) }));
        return { stars: starsOf(w, h, Math.round(w / 16), 0.55), cl: cloudsOf(w, h, Math.max(3, Math.round(w / 200)), 0.1, 0.42), hills, trees, tufts, run: 0, x: -60, wait: 1.5, sweat: [] };
      },
      draw(gg, s, t, dt, e, w, h, who, bg) { const p = P(), k = big(w, h), S = Math.round(3 * k), gy = Math.round(h * 0.84), ROUNDS = [[who[0], [who[1]]], [who[1], [who[0]]]];
        // пейзаж
        twinkle(gg, s.stars, t, p); drift(gg, s.cl, dt, w, p.d(0.05));
        gg.fillStyle = p.d(0.035); s.hills.forEach((hh, i) => gg.fillRect(i * 8, gy - hh, 8, hh));
        s.trees.forEach((q) => { const r = 14 * k * q.s; q.sh = (q.sh || 0) * Math.exp(-2.2 * dt); const tx = snap(q.x + 5 * q.sh * Math.sin(t * 16)), ty = gy - 22 * k * q.s; tap(q.x - r, ty - 1.8 * r, 2 * r, 2.2 * r, () => { q.sh = 1; burst(q.x, ty - r * 0.4, 8, 'rgba(120,170,110,.8)', { down: true, v: 34, g: 60, l: 1.5, w: r * 0.8, low: true }); }); gg.fillStyle = p.d(0.06); gg.fillRect(tx - 2 * k, gy - 22 * k * q.s, 4 * k, 22 * k * q.s);
          gg.fillStyle = p.d(0.07); gg.fillRect(tx - r, gy - 22 * k * q.s - r * 1.2, 2 * r, r * 1.4); gg.fillRect(tx - r * 0.6, gy - 22 * k * q.s - r * 1.8, 1.2 * r, r * 0.7); });
        gg.fillStyle = p.d(0.08); gg.fillRect(0, gy, w, 2); gg.fillStyle = p.d(0.025); gg.fillRect(0, gy + 2, w, h - gy);
        gg.fillStyle = p.d(0.09); s.tufts.forEach((q) => { const y = gy + q.d; gg.fillRect(snap(q.x), y, 2, 4); gg.fillRect(snap(q.x) + 3, y + 1, 2, 3); });
        if (!(gg = live2(gg, bg))) return;
        // забег
        const [hunter, [prey]] = ROUNDS[s.run % 2], dir = s.run % 2 ? -1 : 1, span = 40 * S, lost = gone(hunter) ? hunter : gone(prey) ? prey : '';
        if (s.wait > 0) { if (!lost) s.wait -= dt; return; }
        // 16.12 «тень есть, а самого нет… чтобы реагировали: встали, в недоумении»: забрали одного, второй тормозит и озирается; вернулся на своё место, секунда «!» и погоня дальше
        if (lost) { s.lostT = (s.lostT || 0) + dt; s.back = 0.8; } else { s.lostT = 0; s.back = Math.max(0, (s.back || 0) - dt); } const stop = lost || s.back > 0; s.go = ease1(s.go == null ? 1 : s.go, stop ? 0 : 1, dt, stop ? 7 : 3); const run = s.go > 0.3;
        s.x += Math.min(170, w / 12 + 40 * e) * dt * s.go;   // по широкому окну тоже пробегают секунд за 12
        const at = (d) => (dir > 0 ? s.x - d : w - s.x + d);   // d = отставание от убегающего
        if (s.x - span > w + 40) { s.run++; s.x = -60; s.wait = rnd(2.5, 5); return; }
        const shadow = (x, f = 1) => { gg.fillStyle = p.d(0.06 * f); gg.fillRect(snap(x - 4 * S), gy + 1, 8 * S, Math.max(2, S - 1)); };
        const x1 = at(0), x2 = at(span), joy = lost === hunter && s.lostT > 1.4;   // догонявшего забрали: сначала не понял, потом обрадовался
        { const fly = prey === 'agy' ? 3 * S : 0, hop = run ? Math.abs(Math.sin(t * 9)) * S * 0.8 * s.go : joy ? Math.abs(Math.sin(t * 6)) * S * 1.6 : 0, y = gy - 3 * S - hop - fly - (fly ? 2 * Math.sin(t * 2) : 0); if (!gone(prey)) shadow(x1, fly ? 0.5 : 1);
          actor(gg, x1, y, S, p.ca, prey, { armsUp: (prey === 'claude' && run) || joy, walk: run ? Math.floor(t * 9) % 2 : -1, look: run ? -1 : 0, blink: !run && blinkAt(t, 1) }, 0, run ? dir : -dir); if (!gone(prey)) say(gg, x1, y, S, joy ? '' : lost ? '?' : s.back > 0 ? '!' : '');
          if (run && !gone(prey) && Math.random() < dt * 1.2) s.sweat.push({ x: x1 - 3 * S * dir, y: gy - 9 * S, vx: -20 * dir, vy: -25, a: 1 }); }   // капельки пота назад
        { const fly = hunter === 'agy', y = gy - 3 * S - (fly ? 4 * S + S * Math.sin(t * (2 + 2 * s.go)) : Math.abs(Math.sin(t * 8)) * S * s.go); if (!gone(hunter)) shadow(x2, fly ? 0.5 : 1);
          actor(gg, x2, y, S, p.ca, hunter, { walk: fly || !run ? -1 : Math.floor(t * 8) % 2, blink: blinkAt(t, 2) }, 0, dir); if (!gone(hunter)) { say(gg, x2, y, S, lost ? '?' : s.back > 0 ? '!' : ''); axe(gg, x2 + 5 * S * dir, y - S + S * (1 - s.go), (-0.5 + 0.7 * Math.max(0, Math.sin(t * 7))) * s.go + 1.3 * (1 - s.go), dir, p.ca, k); } }   // встал = топор опустил
        s.sweat = s.sweat.filter((d) => { d.vy += 60 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a -= dt * 1.5; if (d.a > 0) px(gg, d.x, d.y, 2, 'rgba(110,190,230,' + 0.6 * p.ca * d.a + ')'); return d.a > 0; });
      } },
  };
  const HOLES = '.composer, .gl, .card, .row, .rb, .rvh, .w-top, .head, .rdy-h, .side, .steps, .b-home h1, .b-foot, .toc button, .w-meta, .ask-bar';
  function holesOf() { const m = document.querySelector('#main'), q = m && m.getBoundingClientRect(); return [...document.querySelectorAll(HOLES)].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(), t = m && m.contains(e) ? Math.max(r.top, q.top) : r.top; return [r.left, t, r.width, r.bottom - t]; }).filter((h) => h[3] > 0 && h[1] < H); }
  // под текстом и карточками рисунок гаснет мягко, без жёсткого края; маска рисуется один раз на раскладку
  let mask = null, maskK = '';
  function fade(gg) {
    if (!holes.length) return; const k = W + 'x' + H + holes.map((h) => h.map(Math.round)).join(';');
    if (k !== maskK) { maskK = k; mask = mask || document.createElement('canvas'); mask.width = W; mask.height = H; const m = mask.getContext('2d'); m.shadowColor = '#000'; m.shadowBlur = 22; m.fillStyle = '#000'; for (const [x, y, w, h] of holes) { m.beginPath(); m.roundRect(x, y, w, h, 14); m.fill(); } }
    gg.save(); gg.globalCompositeOperation = 'destination-out'; gg.globalAlpha = 0.84; gg.imageSmoothingEnabled = true; gg.drawImage(mask, 0, 0); gg.restore();
  }

  // ---- живое: где кто стоит (POS), кого нажали (ACT), кого взяли в руки или кинули (LO) ----
  const POS = {}, ACT = {}, LO = {}, gone = (who) => !TH && !!LO[who], awakeNow = (who) => !TH && !!ACT[who] && T < ACT[who].wake;
  const live2 = (gg, off) => (TH ? gg : off ? null : cg);
  // остальные смотрят вслед тому, кого взяли или бросили; значок над головой: «?» не понял, «!» заметил
  const watch = (who) => { for (const k of Object.keys(LO)) if (k !== who && (LO[k].mode === 'held' || LO[k].mode === 'fly')) return LO[k]; return null; };
  const GL = { '?': ['111', '001', '011', '000', '010'], '!': ['010', '010', '010', '000', '010'] };
  function say(gg, x, y, S, c) { if (TH || !c) return; const u = Math.max(2, Math.round(S * 0.62)), y0 = y - 6 * S - 5 * u - Math.abs(Math.sin(T * 3)) * u; gg.fillStyle = P().d(0.5); GL[c].forEach((l, j) => [...l].forEach((z, i) => { if (z === '1') gg.fillRect(snap(x + (i - 1.5) * u), snap(y0 + j * u), u, u); })); }
  const act0 = (who) => ACT[who] || (ACT[who] = { y: 0, vy: 0, n: 0, sp: 0, wake: 0 }), DRAW = {};
  // 16.12 «перетекали естественно, без рывков»: вернулся = не подмена картинки, а остаток смещения дотекает за четверть секунды
  function settle(who, o, p) { const a = act0(who); a.off = { x: o.x - p.x, y: o.y - p.y, r: o.rot, z: (o.sc * o.S) / p.S, al: o.al }; a.wake = T + 3; a.y = a.vy = 0; delete LO[who]; }
  const offOf = (who) => { const a = ACT[who]; return (a && a.off) || null; };
  // 16.12 «взять Клода, прицепить к удочке, и он там болтается»: крючок ночной сцены. Рыбака на его же крючок не повесить, второй не влезет
  let HOOK = null; const hooked = () => Object.keys(LO).find((k) => LO[k].mode === 'hook') || '', hangOf = (o) => 4.6 * o.S * o.sc;
  function nearHook(reach = 70) { const o = M.who && LO[M.who]; if (kind !== 'night' || !HOOK || F - HOOK.f > 3 || !o || o.mode !== 'held' || M.who === cast[0] || hooked()) return 0; const d = Math.hypot(o.x - HOOK.x, o.y - hangOf(o) - HOOK.y); return Math.max(0, Math.min(1, 1.5 - d / reach)); }
  const wakeUp = (who) => { act0(who).wake = T + 6; };
  function actor(gg, x, y, S, a, who, v = {}, rot = 0, flip = 1) {
    if (TH) { spr(gg, x, y, S, a, who, v, rot, flip); return; } POS[who] = { x, y, S, f: F, a, rot }; if (LO[who]) return;
    const o = ACT[who]; if (o && o.y < 0) { v = { ...v, armsUp: true, blink: false }; } const y1 = y + (o ? o.y : 0), wa = v.blink === true && !blinkAt(T) ? null : watch(who); if (wa) v = { ...v, look: Math.abs(wa.x - x) < 20 ? 0 : Math.sign(wa.x - x) * flip, walk: v.walk }; if (dizzy(who)) v = { ...v, look: Math.round(Math.sin(T * 6)), blink: false }; const q = offOf(who); if (q) { x += q.x; rot += q.r; if (q.al != null) a = q.al; }
    const y2 = y1 + (q ? q.y : 0), z = q ? q.z : 1; DRAW[who] = [x, y2, rot, S * z, a]; if (o && o.y < 0 && o.n > 1) count(gg, x, y2, S, o.n, o.rec); halo(gg, false, x, y2, S, who, false, rot, a);
    if (Math.abs(z - 1) > 0.01) { gg.save(); gg.translate(x, y2); gg.scale(z, z); spr(gg, 0, 0, S, a, who, v, rot, flip); gg.restore(); } else spr(gg, x, y2, S, a, who, v, rot, flip); halo(gg, true, x, y2, S, who, false, rot, a);
  }
  // ---- персонажи на карточке «Новой идеи»: просто ходят по верхнему краю, без падений и без мельканий при переходах ----
  function edgeOf() { const e = document.querySelector('#view .composer'); if (!e || !e.offsetParent) return null; const b = e.getBoundingClientRect(); return b.top < 60 || b.width < 200 ? null : { x: b.left + 26, w: b.width - 52, y: b.top }; }
  function walkers(dt) {
    if (!home) return; const land = landOf(), E = edgeOf(), s = 3; A = A.filter((a) => land.includes(a.who));
    for (const k of land) if (!A.some((a) => a.who === k)) { const u = rnd(0.12, 0.88); A.push({ who: k, u, tu: u, t: rnd(1, 4), dir: 1, ph: rnd(0, 5), sp: 0 }); }
    if (!E) return;
    for (const a of A) {
      a.q = E; if (!LO[a.who]) {
        if ((a.t -= dt) < 0) { a.t = rnd(5, 12) - 3 * energy; const o = A.find((b) => b !== a), far = 60 / E.w; for (let i = 0; i < 12; i++) { a.tu = Math.min(0.97, Math.max(0.03, a.u + rnd(-0.3, 0.3))); if (!o || Math.abs(a.tu - o.tu) > far) break; } }
        const d = (a.tu - a.u) * E.w, v = d ? Math.sign(d) * Math.min(Math.abs(d) * 2.2, 24 + 22 * energy) : 0; a.sp += (v - a.sp) * Math.min(1, dt * 4); if (Math.abs(d) < 0.6 && Math.abs(a.sp) < 2) { a.sp = 0; a.u = a.tu; } else a.u += a.sp * dt / E.w;   // трогается и встаёт мягко
      } else a.sp = 0;
      const wa = watch(a.who); if (wa) { a.tu = a.u; a.t = Math.max(a.t, 1); if (wa.mode === 'fly' && wa.t < 0.8 && !LO[a.who]) say(fg, E.x + E.w * a.u, E.y - 3 * s, s, '!'); }   // встал и смотрит
      const go = Math.abs(a.sp) > 5, v = { blink: blinkAt(T, a.ph, 3.9) }; if (go) { a.dir = a.sp > 0 ? 1 : -1; v.walk = Math.floor(T * (4 + 3 * energy)) % 2; } else v.look = Math.round(Math.sin(T * 0.4 + a.ph));
      if (!go && energy > 0.4) { if (a.who === 'codex') v.code = Math.floor(T * 4) % 4; } if (a.who === 'codex') v.lamp = (T % 2.4) < 0.5;
      actor(fg, E.x + E.w * a.u, E.y - 3 * s, s, 0.96, a.who, v, 0, a.dir);   // ноги у всех на 3 клетки ниже середины: стоят на кромке
    }
  }
  // ---- Antigravity на тарелке: плавает по свободным местам за карточками ----
  function ship(dt) {
    if (!home) return;
    const on = crew.includes('agy') && !cast.includes('agy'); if (!Z) { if (!on) return; Z = { x: W + 120, y: H * 0.3, spin: 0, vx: 0, vy: 0, tx: W * 0.8, ty: H * 0.5, next: 5, lean: 0, a: 0 }; }
    Z.a += ((on ? 1 : 0) - Z.a) * Math.min(1, dt * 2); if (!on && Z.a < 0.02) { Z = null; return; }
    if (LO.agy) { POS.agy = { x: Z.x, y: Z.y, S: 4, f: F, ship: true }; return; }
    if ((Z.next -= dt) < 0) { Z.next = rnd(6, 12) - 3 * energy; const m = document.querySelector('#main'), x0 = (m ? m.getBoundingClientRect().left : 0) + 60; for (let i = 0; i < 24; i++) { Z.tx = rnd(Math.min(x0, W * 0.5), W - 60); Z.ty = rnd(90, H * 0.86); if (!(st && st.hx != null && Math.hypot(Z.tx - st.hx, Z.ty - st.hy) < 260) && !holes.some(([x, y, w, h]) => Z.tx > x - 50 && Z.tx < x + w + 50 && Z.ty > y - 34 && Z.ty < y + h + 34)) break; } }
    if (st && st.hx != null) { const dx = Z.x - st.hx, dy = Z.y - st.hy, d = Math.hypot(dx, dy) || 1, r = 190; if (d < r) { const f = 2600 * (1 - d / r) * dt; Z.vx += dx / d * f; Z.vy += dy / d * f; } }   // облетает того, кто занят в сцене
    const damp = Math.exp(-2.2 * dt), vm = 120 + 90 * energy; Z.vx = (Z.vx + (Z.tx - Z.x) * 0.8 * dt) * damp; Z.vy = (Z.vy + (Z.ty - Z.y) * 0.8 * dt) * damp; const sp = Math.hypot(Z.vx, Z.vy); if (sp > vm) { Z.vx *= vm / sp; Z.vy *= vm / sp; } Z.x += Z.vx * dt; Z.y += Z.vy * dt; if (st && st.hx != null) { const dx = Z.x - st.hx, dy = Z.y - st.hy, d = Math.hypot(dx, dy) || 1; if (d < 110) { const m = (110 - d) * Math.min(1, dt * 12); Z.x += dx / d * m; Z.y += dy / d * m; } }
    Z.lean += (Math.max(-0.2, Math.min(0.2, Z.vx * 0.0016)) - Z.lean) * Math.min(1, dt * 4); const o = ACT.agy, y = Z.y + 3 * Math.sin(T * 1.6); POS.agy = { x: Z.x, y, S: 4, f: F, ship: true }; if (LO.agy) return;
    const q = offOf('agy'), sx = Z.x + (q ? q.x : 0), sy = y + (o ? o.y : 0) + (q ? q.y : 0), sl = Z.lean + (q ? q.r : 0); DRAW.agy = [sx, sy, sl, 4, 0.92]; halo(cg, false, sx, sy, 4, 'agy', true, sl, Z.a); saucer(cg, sx, sy, 4, T, sl, 0.92 * Z.a); halo(cg, true, sx, sy, 4, 'agy', true, sl, Z.a);
  }

  // 16.12 «зажать и выкинуть… ударить… он спит, я нажал, он проснулся»: нажал = подпрыгнул, три раза подряд = улетел кубарем; зажал = висит в руке; бросил = летит, падает, отряхнётся и вернётся на шарике.
  // Antigravity и сам летает: у него вместо падения скольжение, возвращается своим ходом
  const BALL = { claude: '217,119,87', codex: '120,130,150', agy: '130,120,255' };
  // голова кругом (BUMP): четыре крепких удара об края за 8 с (сам отскочил или его бьют рукой), проходит через секунду после того, как упал или его отпустили
  const BUMP = {};
  function knock(who, v) { if (v < 280) return; const b = BUMP[who] || (BUMP[who] = { h: [], at: 0, t: 0, s: 0 }); b.h = b.h.filter((x) => T - x < 8); b.h.push(T); b.at = T; if (b.h.length >= 4) b.t = 1; }
  function slam(who, o) { const r = 5 * o.S, hx = o.x < r || o.x > W - r, hy = o.y < r || o.y > H - r; if ((hx && !o.hx) || (hy && !o.hy)) knock(who, hx && !o.hx ? Math.abs(o.vx) : Math.abs(o.vy)); o.hx = hx; o.hy = hy; o.x = Math.min(W - r, Math.max(r, o.x)); o.y = Math.min(H - r, Math.max(r, o.y)); }
  function bumps(dt) { for (const w of Object.keys(BUMP)) { const b = BUMP[w], o = LO[w]; if (o && (o.mode === 'fly' || o.mode === 'held')) b.at = T; if (b.t && T - b.at > 1) { b.t = 0; b.h = []; } b.s += (b.t - b.s) * Math.min(1, dt * (b.t ? 9 : 5));   // 16.12 «слишком долго»: упал, секунду покружились и растаяли, домой возвращается уже без них
      if (!b.t && b.s < 0.04 && T - b.at > 8) delete BUMP[w]; } }
  // 16.12 «чтобы они звёздочки ловили, когда вокруг головы кругом»: три пиксельные звезды по кольцу; дальняя половина рисуется до персонажа, ближняя после
  const dizzy = (who) => !TH && !!BUMP[who] && BUMP[who].s > 0.04;
  function halo(gg, near, x, y, S, who, ship, rot, a) {
    if (!dizzy(who)) return; const k = Math.min(1, BUMP[who].s), cy = (ship ? -5.4 : -4.8) * S, rx = (ship ? 5.4 : who === 'agy' ? 4.4 : 5.6) * S * (0.5 + 0.5 * k);
    gg.save(); gg.translate(x, y); if (rot) gg.rotate(rot); gg.imageSmoothingEnabled = false;
    for (let i = 0; i < 3; i++) { const g = T * 4.2 + i * 2.094, d = Math.sin(g); if ((d > 0) !== near) continue; const u = Math.max(1, S * (0.5 + 0.13 * d) * k), px0 = Math.cos(g) * rx, py = cy + d * 1.5 * S; gg.globalAlpha = a * k * (0.78 + 0.22 * d); gg.fillStyle = isLt() ? '#e39a0c' : '#ffce4d'; gg.fillRect(px0 - 1.5 * u, py - 0.5 * u, 3 * u, u); gg.fillRect(px0 - 0.5 * u, py - 1.5 * u, u, 3 * u); gg.fillStyle = '#fff2bd'; gg.fillRect(px0 - 0.5 * u, py - 0.5 * u, u, u); }
    gg.restore();
  }
  // 16.12 «как с кокосом, жонглирование»: первый щелчок = подпрыгнул, попал в воздухе = взлетел снова, и так пока попадаешь; попал сбоку = уводит в сторону. Счёт над головой, рекорд золотом
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
  let best = 0; try { best = +localStorage.getItem('ks-jug') || 0; } catch (e) {}
  function count(gg, x, y, S, n, rec, a = 1) { const d = String(n), u = Math.max(3, Math.round(S * 0.8)), y0 = y - 9 * S - 6 * u < 6 ? y + 9 * S : y - 9 * S - 5 * u; gg.globalAlpha = a; gg.fillStyle = rec ? (isLt() ? '#d08a12' : '#ffce4d') : P().d(0.42); [...d].forEach((c, k) => { const X = x + (k * 4 - (d.length * 4 - 1) / 2) * u; [...DIG[+c]].forEach((z, i) => { if (z === '1') gg.fillRect(snap(X + (i % 3) * u), snap(y0 + Math.floor(i / 3) * u), u, u); }); }); gg.globalAlpha = 1; }
  const inAir = (who) => (LO[who] ? LO[who].mode === 'fly' || LO[who].mode === 'back' || LO[who].mode === 'hook' : !!ACT[who] && ACT[who].y < -2);
  function poke(who, cx) {
    const a = act0(who), o = LO[who], air = inAir(who), p = o || POS[who]; if (!p) return; a.wake = T + 7; a.n = air ? a.n + 1 : 1; if (!air) a.rec = false; if (a.n > best && a.n >= 5) { a.rec = true; best = a.n; try { localStorage.setItem('ks-jug', String(best)); } catch (e) {} }
    const fisher = kind === 'night' && who === cast[0]; if (st && kind === 'night' && (fisher || (o && o.mode === 'hook'))) st.om = (st.om || 0) + (fisher ? 1.6 : 2.4) * (Math.random() < 0.5 ? -1 : 1);   // ударил: леска дёрнулась
    if (!o && !air && !fisher) { a.vy = -330; a.off = null; wake(); return; } const side = Math.max(-200, Math.min(200, (p.x - (cx == null ? p.x : cx)) * 7)) + (fisher && !o ? -170 : 0), q = loose(who, side, air ? -600 : -480, side * 0.02); q.g = 1; q.jug = a.n; burst(cx == null ? p.x : cx, p.y + 3 * p.S, 6, P().d(0.35), { v: 90, g: 200, l: 0.4, s: 3 }); wake();
  }
  function loose(who, vx, vy, vr = 0) { const p = POS[who], o = LO[who] || (LO[who] = { x: p.x, y: p.y + (ACT[who] ? ACT[who].y : 0), S: p.S, rot: p.rot || 0, ship: !!p.ship, sc: 1, al: p.a == null ? 1 : p.a }), a0 = ACT[who]; if (a0) a0.off = null; if (a0) a0.y = a0.vy = 0; return Object.assign(o, { vx, vy, vr, mode: 'fly', t: 0, g: 0, jug: 0 }); }
  // отслужившее: шарик отпускает, и он улетает; тарелка высаживает и уходит вверх вбок
  const upright = (o, to, dt) => { const d = Math.atan2(Math.sin(to - o.rot), Math.cos(to - o.rot)); o.rot = to - d + Math.sign(d) * Math.min(Math.abs(d), Math.min(Math.abs(d) * 6, 4.5) * dt); };   // выпрямляется с обычной скоростью вращения, не щелчком
  let OFF = [];
  function balloon(gg, bx, by, z, i, who, hx, hy, a) { gg.globalAlpha = a; gg.strokeStyle = P().d(0.2); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(hx, hy - 5 * z); gg.quadraticCurveTo(hx + 3, (hy - 5 * z + by + 5.6 * z) / 2, bx, by + 5.6 * z * i); gg.stroke(); gg.fillStyle = `rgba(${BALL[who]},.62)`; gg.beginPath(); gg.ellipse(bx, by, 4.7 * z * i, 5.7 * z * i, 0, 0, 7); gg.fill(); gg.globalAlpha = 1; }
  function offs(dt) { OFF = OFF.filter((q) => { q.v += 90 * dt; q.a -= dt * 0.75; q.y -= q.v * dt; if (q.ufo) { q.x += q.v * 1.5 * dt; q.rot = ease1(q.rot, 0.18, dt, 3); } else q.x += 12 * Math.sin(T * 2) * dt; if (q.a <= 0) return false; if (q.ufo) saucer(fg, q.x, q.y + q.z * 3.4, q.z, T, q.rot, q.a, true); else balloon(fg, q.x + 4 * Math.sin(T * 1.4), q.y - 16 * q.z, q.z, 1, q.who, q.x + 2 * Math.sin(T * 5), q.y + q.z, q.a); return true; }); for (const w of Object.keys(ACT)) { const h = ACT[w].show, d = h && T - h.t; if (!h) continue; const p = LO[w] || POS[w]; if (d > 1.3 || !p) { ACT[w].show = null; continue; } if (h.n > 1) count(fg, p.x, p.y, p.S, h.n, ACT[w].rec, Math.min(1, (1.3 - d) * 2)); } }
  function loosen(dt) {
    bumps(dt);
    for (const w of Object.keys(ACT)) { const o = ACT[w]; if (o.off) { const q = o.off, e = Math.exp(-9 * dt); q.x *= e; q.y *= e; q.r *= e; q.z = 1 + (q.z - 1) * e; q.al = q.al == null || !POS[w] || POS[w].a == null ? null : POS[w].a + (q.al - POS[w].a) * e; if (Math.abs(q.x) + Math.abs(q.y) < 0.2 && Math.abs(q.r) < 0.01 && Math.abs(q.z - 1) < 0.01 && (q.al == null || !POS[w] || POS[w].a == null || Math.abs(q.al - POS[w].a) < 0.02)) o.off = null; } if (o.y < 0 || o.vy < 0) { o.vy += 950 * dt; o.y += o.vy * dt; o.sp += dt * 12; if (o.y >= 0) { o.y = 0; o.vy = 0; o.sp = 0; } } }
    for (const who of Object.keys(LO)) {
      const o = LO[who], air = who === 'agy', p = POS[who], ok = p && p.f >= F - 2; o.t += dt; if (!crew.includes(who) && !cast.includes(who)) { delete LO[who]; continue; }
      if (o.mode === 'held') { o.vx = (M.x - o.x) * 18; o.x += o.vx * Math.min(dt, 1 / 18); const y0 = o.y; o.y += (M.y + 4 * o.S - o.y) * Math.min(1, dt * 18); o.vy = dt ? (o.y - y0) / dt : 0; slam(who, o); o.rot += (Math.max(-0.7, Math.min(0.7, o.vx * 0.0011)) - o.rot) * Math.min(1, dt * 9); }
      else if (o.mode === 'fly') {
        const fl0 = air && !o.g; if (fl0) { const k = Math.exp(-0.9 * dt); o.vx *= k; o.vy *= k; } else o.vy += (o.g ? 1050 : 1500) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
        const fl = H - 3 * o.S, E = edgeOf(), on = E && o.vy > 0 && o.x > E.x - 20 && o.x < E.x + E.w + 20 && o.y + 3 * o.S >= E.y && o.y + 3 * o.S - o.vy * dt <= E.y + 2 ? E.y - 3 * o.S : 0, g = on || (o.y >= fl ? fl : 0);
        if (!fl0 && g) { o.y = g; if (o.jug) { act0(who).show = { n: o.jug, t: T }; o.jug = 0; ACT[who].n = 0; } if (Math.abs(o.vy) < 150) { o.mode = 'sit'; o.t = 0; o.vx = 0; } else { if (o.vy > 900) knock(who, o.vy); o.vy *= -0.45; o.vx *= 0.76; o.vr *= 0.5; } }
        // 16.12 «чтобы не улетали за край окна, а отскакивали от него»: все четыре края держат при любой силе
        const r = 5 * o.S, wall = (k, v, lo, hi, e) => { const at = o[k] < lo ? lo : o[k] > hi ? hi : null; if (at === null) return; o[k] = at; if ((at === lo) === (o[v] < 0)) { knock(who, Math.abs(o[v])); o[v] *= -e; o.vr = -o.vr * 0.8; } }; wall('x', 'vx', r, W - r, 0.74); if (fl0) wall('y', 'vy', r + 8, H - r, 0.74); else if (o.y < r) wall('y', 'vy', r, H, 0.5);
        if (fl0 && Math.hypot(o.vx, o.vy) < 46) { o.mode = 'back'; o.t = 0; }
      } else if (o.mode === 'hook') { if (kind !== 'night') loose(who, 0, 0); }
      else if (o.mode === 'sit') { upright(o, 0, dt); if (o.t > 2) { o.mode = 'back'; o.t = 0; o.vx = o.vy = 0; } }
      else {
        if (!air || o.ship || (p && p.q)) upright(o, 0, dt); if (p && p.q && Math.abs(o.rot) < 0.12) { p.q.x = Math.min(W - 60, Math.max(60, o.x)) - 12 * Math.sin(T * 0.5 + p.q.ph); p.q.y = o.y < -40 ? H + 60 : o.y; settle(who, o, { x: o.x, y: p.q.y, S: p.S }); continue; }   // «Шарики»: полетел дальше на своём
        const far = !ok || p.x < -20 || p.x > W + 20,   // место за краем окна: улетает вверх
           tx = far ? o.x : p.x, ty = far ? -140 : p.y, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(230, 26 + d * 1.5) * Math.min(1, Math.max(0, o.t - (air ? 0.1 : 0.45)) * 1.5);   // сначала надувает шарик, потом отрывается
        o.vx += (dx / d * v - o.vx) * Math.min(1, dt * 4); o.vy += (dy / d * v - o.vy) * Math.min(1, dt * 4); o.x += o.vx * dt; o.y += o.vy * dt; if (ok) o.sc += (p.S / o.S - o.sc) * Math.min(1, dt * 3);
        if (o.y < -110 && far) { delete LO[who]; continue; }
        if (!far && o.t > 0.6 && (d < 3 || d < v * dt * 1.5)) { if (!o.ship) OFF.push({ ufo: air, x: o.x, y: o.y, z: o.sc * o.S, who, rot: o.rot, v: 10, a: 1 }); settle(who, o, p); continue; }
      }
      if (o.ship) { halo(fg, false, o.x, o.y, 4, who, true, o.rot, 1); saucer(fg, o.x, o.y, 4, T, o.rot, 0.95); halo(fg, true, o.x, o.y, 4, who, true, o.rot, 1); continue; }
      o.al = ease1(o.al == null ? 1 : o.al, o.mode === 'back' && ok && p.a != null && Math.hypot(p.x - o.x, p.y - o.y) < 120 ? p.a : 1, dt, 5); DRAW[who] = [o.x, o.y, o.rot, o.S * o.sc, o.al]; if (o.jug > 1) count(fg, o.x, o.y, o.S, o.jug, ACT[who] && ACT[who].rec);
      const back = o.mode === 'back' && !air, z = o.sc * o.S; if (back) { const i0 = Math.min(1, o.t * 2.4), i = i0 * i0 * (3 - 2 * i0), bx = o.x + 4 * Math.sin(T * 1.4), by = o.y - (6 + 10 * i) * z; if (o.t > 0.4) tap(bx - 6 * z, by - 7 * z, 12 * z, 14 * z, () => { burst(bx, by, 12, `rgba(${BALL[who]},.85)`, { v: 190, g: 420, l: 0.6, s: 5 }); loose(who, o.vx, 60, rnd(-3, 3)); }); balloon(fg, bx, by, z, i, who, o.x, o.y, 1); }
      fg.save(); fg.translate(o.x, o.y); fg.scale(o.sc, o.sc); halo(fg, false, 0, 0, o.S, who, false, o.rot, 1); spr(fg, 0, 0, o.S, o.al, who, { blink: o.mode === 'hook' ? blinkAt(T) : o.mode === 'sit' ? o.t < 0.5 || blinkAt(T) : false, walk: o.mode === 'hook' ? Math.floor(T * 3) % 2 : -1, armsUp: !(o.mode === 'hook' && (T % 5) > 2) && o.mode !== 'sit' && !(o.mode === 'back' && ok && Math.hypot(p.x - o.x, p.y - o.y) < 50), look: o.mode === 'sit' || dizzy(who) ? Math.round(Math.sin(T * 5)) : 0 }, o.rot); halo(fg, true, 0, 0, o.S, who, false, o.rot, 1); fg.restore();
      if (air && o.mode === 'back' && !(p && p.q)) { const a = Math.min(1, o.t * 3), lean = Math.max(-0.16, Math.min(0.16, o.vx * 0.0012)); upright(o, lean, dt); saucer(fg, o.x, o.y + z * (3.4 + 3 * (1 - a)), z, T, lean, a, true); }
    }
  }
  // мышь: ловим только самого персонажа и только там, где он не закрыт кнопкой или полем
  const M = { x: -99, y: -99, who: '', down: 0, tr: [] }, cur = (c) => { const L = document.documentElement.classList; L.toggle('sc-grab', c === 1); L.toggle('sc-hold', c === 2); L.toggle('sc-tap', c === 3); };
  function hit(e) {
    if (!home || calm()) return ''; const busy = e.target.closest && e.target.closest('button, a, input, textarea, .menu, .side, .bar, .toast, .ask-wrap'), box = e.target.closest && e.target.closest('.composer'); if (busy && busy.matches('.bar, .menu, .toast') || (e.target.closest && e.target.closest('.bar, .menu, .toast'))) return '';   // летящего ловим и над полем, и над кнопкой: он поверх окна
    for (const who of ALL) { const o = LO[who], p = o ? o : POS[who]; if (!p || (busy && !inAir(who)) || (!o && (p.f < F - 3 || (box && !A.some((a) => a.who === who))))) continue; const up = o ? p.y : p.y + (ACT[who] ? ACT[who].y : 0), ex = inAir(who) ? 12 : 0, rx = (p.ship ? 8 : 6) * p.S + 5 + ex, ry = (p.ship ? 7 : 5) * p.S + 6 + ex;   // в воздухе попасть легче
      if (Math.abs(e.clientX - p.x) < rx && Math.abs(e.clientY - up + (p.ship ? p.S : 0)) < ry) return who; } return '';
  }
  function thing(e) { if (!home || calm() || !e.target.closest || e.target.closest('button, a, input, textarea, .menu, .side, .bar, .toast, .ask-wrap, .composer, .b-foot, h1')) return null; for (let i = OBJ.length - 1; i >= 0; i--) { const [x0, y0, x1, y1, act] = OBJ[i]; if (e.clientX > x0 - 3 && e.clientX < x1 + 3 && e.clientY > y0 - 3 && e.clientY < y1 + 3) return act; } return null; }
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  function mouse() {
    addEventListener('pointermove', (e) => {
      if (!on()) return; M.x = e.clientX; M.y = e.clientY; if (!M.who) { if (!e.buttons) cur(hit(e) ? 1 : thing(e) ? 3 : 0); return; }
      M.tr.push([performance.now(), e.clientX, e.clientY]); if (M.tr.length > 12) M.tr.shift(); if (!M.drag && Math.hypot(e.clientX - M.x0, e.clientY - M.y0) > 5) { M.drag = true; loose(M.who, 0, 0).mode = 'held'; cur(2); } e.preventDefault();
    }, true);
    addEventListener('pointerdown', (e) => { M.ate = 0; if (e.button || !on()) return; M.x = e.clientX; M.y = e.clientY; const who = hit(e); if (!who) { const act = thing(e); if (act) { eat(e); M.ate = 1; act(); wake(); } return; } eat(e); Object.assign(M, { who, x0: e.clientX, y0: e.clientY, drag: false, ate: 1, tr: [], hit: inAir(who) }); if (M.hit) poke(who, e.clientX); try { document.documentElement.setPointerCapture(e.pointerId); } catch (x) {} }, true);
    const up = () => { if (!M.who) return; const who = M.who, o = LO[who], bite = nearHook() > 0.35; M.who = ''; cur(0); if (!M.drag) { if (!M.hit) poke(who, M.x0); return; } if (!o) return; if (bite) { const t = M.tr, a = t[0], b = t[t.length - 1], v = a && b && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0; o.mode = 'hook'; o.t = 0; o.rx = o.x - HOOK.x - Math.sin(st.th) * hangOf(o); o.ry = o.y - HOOK.y - Math.cos(st.th) * hangOf(o); st.om += Math.max(-3, Math.min(3, v / HOOK.L * 0.5)); wake(); return; } const n = performance.now(), last = M.tr[M.tr.length - 1], q = last && n - last[0] < 160 ? M.tr.filter((z) => last[0] - z[0] < 90 || z === M.tr[M.tr.length - 2]) : [], a = q[0], b = q[q.length - 1], d = a && b ? Math.max(16, b[0] - a[0]) / 1000 : 1, f = (v) => Math.max(-2400, Math.min(2400, v)); loose(who, a ? f((b[1] - a[1]) / d) * 0.8 : 0, a ? f((b[2] - a[2]) / d) * 0.8 : 0); o.vr = o.vx * 0.006; wake(); };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); addEventListener('blur', up);
    for (const t of ['mousedown', 'click', 'dblclick', 'dragstart', 'selectstart']) addEventListener(t, (e) => { if (M.ate) eat(e); }, true);
  }
  // 16.12 «нелогично, 2 одинаковых Клода»: каждый персонаж в одном экземпляре. Занят в сцене (бежит, рыбачит, спит на облаке) = на карточке и на тарелке его нет
  const ALL = ['claude', 'codex', 'agy'], SOLO = (k) => k !== 'chase' && k !== 'balloons';
  function castOf(k, c) { if (!k) return []; if (k === 'balloons') return c.length ? c : ALL; if (k === 'chase') return [...c, ...ALL].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => (c.includes(b) - c.includes(a)) || ALL.indexOf(a) - ALL.indexOf(b)).slice(0, 2); return [!c.length || c.includes(main) ? main : c[0]]; }
  const landOf = () => crew.filter((k) => k !== 'agy' && !cast.includes(k));
  const on = () => !!kind || crew.length > 0 || A.length > 0 || !!Z, live = () => on() && !document.hidden && W > 0, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 16.12 «меняешь окно, облачка дёрганые и мелькающие»: раньше сцена на каждый шаг рождалась заново. Теперь всё сдвигается в долях окна и рисуется в том же кадре
  function size() {
    const w0 = W, h0 = H; D = devicePixelRatio || 1; W = innerWidth; H = innerHeight; for (const c of [back, mid, front]) { c.width = Math.round(W * D); c.height = Math.round(H * D); } dirty = true; if (!w0 || !h0) { wake(); return; }
    const x = W / w0, y = H / h0, mv = (o) => { o.x *= x; if (typeof o.y === 'number') o.y *= y; }; if (st) { for (const k of ['cl', 'stars', 'st', 'trees', 'tufts', 'pl', 'b']) if (st[k]) st[k].forEach(mv); for (const k of ['bx', 'x']) if (typeof st[k] === 'number') st[k] *= x; for (const k of ['z', 'drops', 'sweat']) if (st[k]) st[k] = []; st.shoot = null; }
    if (Z) { Z.x *= x; Z.y *= y; Z.tx *= x; Z.ty *= y; } for (const o of Object.values(LO)) mv(o); if (live()) frame(0); wake();
  }
  function wake() { if (back && !raf && live()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) { raf = 0; if (!live()) { if (bg) for (const g of [bg, cg, fg]) g.clearRect(0, 0, W, H); return; } const dt = Math.min(0.05, (now - last) / 1000); if (dt >= 1 / 62) { last = now; frame(dt); } if (!calm()) raf = requestAnimationFrame(loop); }
  let scan = 0;
  function frame(dt) {
    T += dt; F++; energy += (want - energy) * Math.min(1, dt * 1.2); OBJ = []; for (const g of [bg, cg, fg]) { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false; }
    if (dirty || (scan += dt) > 0.5) { dirty = false; scan = 0; holes = holesOf(); }
    const off = !home && T - leftAt > 0.4; if (SC[kind]) { if (!st) st = SC[kind].init(W, H); SC[kind].draw(bg, st, T, dt, energy, W, H, SOLO(kind) ? cast[0] : cast, off); }
    ship(dt); if (home) fxDraw(cg, dt, true); fade(bg); fade(cg);   // капли и лепестки за карточками, под текстом гаснут
     walkers(dt); loosen(dt); if (home) { offs(dt); fxDraw(fg, dt, false); } else { FX = []; OFF = []; }
  }
  function init() {
    if (back) return; const mk = (id) => { const c = document.createElement('canvas'); c.id = id; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c); return c; }; front = mk('scene-front'); mid = mk('scene-mid'); back = mk('scene-back'); mouse(); cg = mid.getContext('2d'); bg = back.getContext('2d'); fg = front.getContext('2d');
    addEventListener('resize', size); document.addEventListener('visibilitychange', wake); document.addEventListener('scroll', () => { dirty = true; }, true); size();
  }
  // o: { kind, crew: ['claude', …], main }
  function set(o) { init(); if (home !== !!o.home) { home = !!o.home; if (!home) { leftAt = T; for (const k of Object.keys(LO)) if (LO[k].mode !== 'hook') delete LO[k]; M.who = ''; cur(0); } for (const c of [mid, front]) c.classList.toggle('in', home); } crew = o.crew || []; main = o.main || main; const c = castOf(SC[o.kind] ? o.kind : '', crew), same = c.join() === cast.join(); cast = c; if (o.kind !== kind || !same) { if (o.kind !== kind) st = null; kind = SC[o.kind] ? o.kind : ''; if (home) mid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease' }); back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease' }); } document.documentElement.classList.toggle('sc-walk', home && landOf().length > 0); dirty = true; wake(); if (calm() && live()) frame(0.03); }
  // маленькая сцена для плитки в «Персонализации»: один кадр, движется под мышкой
  function thumb(c, k, lt) {   // lt: плитка готового стиля рисуется в цветах своей темы
    const s0 = c.clientWidth, h0 = c.clientHeight; if (!s0 || !SC[k]) return; const d = devicePixelRatio || 1; c.width = Math.round(s0 * d); c.height = Math.round(h0 * d); const gg = c.getContext('2d'), z = 0.42, w = s0 / z, h = h0 / z, q = SC[k].init(w, h); let t = 6;
    const one = (dt) => { const D0 = D; D = d * z; TH = true; LTF = lt; t += dt; gg.setTransform(d * z, 0, 0, d * z, 0, 0); gg.clearRect(0, 0, w, h); gg.imageSmoothingEnabled = false; SC[k].draw(gg, q, t, dt, 0.5, w, h, SOLO(k) ? main : castOf(k, [])); D = D0; TH = false; LTF = undefined; };
    for (let i = 0; i < (k === 'chase' ? 130 : 12); i++) one(0.05); let on2 = false, l = 0; const go = (n) => { if (!on2 || !c.isConnected) return; one(Math.min(0.05, (n - l) / 1000)); l = n; requestAnimationFrame(go); }; const b = c.closest('button'); b.onmouseenter = () => { if (calm()) return; on2 = true; l = performance.now(); requestAnimationFrame(go); }; b.onmouseleave = () => { on2 = false; };
  }
  function face(c, who) { const q = sprite(who, {}, 3), g = c.getContext('2d'); c.width = q.width; c.height = q.height; g.drawImage(q, 0, 0); }   // лицо персонажа на кнопке
  window.SCENE = { KINDS, set, toss: (who, x, y) => loose(who, x, y, x * 0.006), poke, draw: () => DRAW, thumb, face, busy: (x) => { want = x ? 1 : 0; wake(); }, dirty: () => { dirty = true; }, tick: (n, e) => { if (e != null) energy = want = e; for (let i = 0; i < n; i++) frame(1 / 30); }, state: () => ({ kind, crew, cast, energy, home, A: home ? A.map((a) => ({ who: a.who, a: 1, u: a.u, sp: a.sp, feet: POS[a.who] ? POS[a.who].y + 9 : null, edge: a.q ? a.q.y : null })) : [], POS: JSON.parse(JSON.stringify(POS, (k, v) => (k === 'q' ? undefined : v))), LO: JSON.parse(JSON.stringify(LO)), ACT: JSON.parse(JSON.stringify(ACT)), BUMP: JSON.parse(JSON.stringify(BUMP)), F, OBJ: OBJ.map((q) => q.slice(0, 4)), FX: FX.length, U: home && Z && { x: Z.x, y: Z.y, a: Z.a }, st }) };
})();

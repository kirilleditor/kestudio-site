'use strict';
/* Предпоказы эффектов KE Glow, KE Shadow, KE Vignette (17.11, его слова: «для всех плагинов чтобы были предпоказы… человек мог попробовать
   и посмотреть… всё должно выглядеть дорого»). Кадр рисуется здесь же на canvas: ручки названы как в After Effects, картинка меняется сразу.
   Это показ принципа, а не сам плагин: в After Effects считает настоящий эффект (точнее и в 16/32 бита), о чём сказано под кадром.
   window.FXDEMO[id] = { title, hint, params: [{ k, name, min, max, val, step, unit, sweep, say }], draw(ctx, W, H, p) }; say и sweep: шаг ручки в «Знакомстве» (live.js fxTour). Окно рисует details.js. */
(function () {
  const FONT = '800 {s}px Manrope, "Segoe UI", system-ui, sans-serif';
  const font = (s) => FONT.replace('{s}', Math.round(s));
  const off = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  function word(ctx, W, H, text, size, fill, dy) {
    ctx.font = font(size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fill;
    ctx.fillText(text, W / 2, H / 2 + (dy || 0));
  }
  // фон кадра: спокойный студийный градиент, без картинок и узоров
  function backdrop(ctx, W, H, a, b) {
    const g = ctx.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .5, Math.hypot(W, H) * .62);
    g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  window.FXDEMO = {
    glow: {
      title: 'Мягкое свечение для текста и графики', hint: 'Покрути ручки: свет растёт и окрашивается, как в After Effects',
      // 19.11: ручки и их шкалы как у настоящего KE Glow (apps/KE-Glow/KEGlow.cpp): Radius 0–2000, Exposure 0–5, группа Tint
      // (Tint Mode Duocolor, Color у букв, Color Outer по краю, Tint Strength 0–200 %). Раньше в показе была ручка «Tint 0–100 %», которой нет
      params: [
        { k: 'radius', name: 'Radius', min: 0, max: 2000, val: 800, step: 1, sweep: [80, 1900], say: 'Как далеко уходит свет: мало, и светятся только края букв, много, и свет заливает всё вокруг' },
        { k: 'exposure', name: 'Exposure', min: 0, max: 5, val: 1, step: .01, sweep: [.15, 3], say: 'Сила света: от лёгкой дымки до яркого сияния' },
        { k: 'tint', name: 'Tint Strength', min: 0, max: 200, val: 70, step: 1, unit: '%', sweep: [0, 200], say: 'Насколько свет окрашен: у букв в Color (тёплый), по краю в Color Outer (оранжевый). 0 %: белый свет. Цвета меняются в группе Tint' },
      ],
      draw(ctx, W, H, p) {
        backdrop(ctx, W, H, '#16171d', '#08080b');
        const [tc, t] = off(W, H); word(t, W, H, 'KE Glow', H * .2, '#fff');
        if (p.on && p.radius > 0 && p.exposure > 0) {
          // 19.11 его слова: «к 20–22 ярко… а потом он как бы расплывается, и ничего не меняется». Широкое размытие тонких букв гаснет
          // примерно как 1/r, поэтому свет терялся с ростом Radius. Теперь ядро у букв есть всегда, слои идут до самого радиуса,
          // и каждый добирает яркость по своей ширине (рисуется несколько раз светом): радиус = как далеко уходит свет
          const f = Math.min(1, p.tint / 100), sat = Math.max(0, p.tint - 100) / 100;   // до 100 % цвет набирается, после 100 % гуще
          const mix = (c) => `rgb(${c.map((v) => Math.round(255 + (v - 255) * f * (1 + sat * .6))).map((v) => Math.max(0, Math.min(255, v))).join(',')})`;
          const COL = [255, 214, 160], OUT = [255, 140, 60];   // Color и Color Outer показа: тёплый у букв, оранжевый по краю
          const layer = (rgb) => { const [gc, g] = off(W, H); g.drawImage(tc, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = mix(rgb); g.fillRect(0, 0, W, H); return gc; };
          const inner = layer(COL), outer = layer(OUT), k = W / 1280, R = Math.max(1, p.radius / 2000 * 420 * k), X = p.exposure / 1.7;
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 7; i++) {
            const r = i === 0 ? 2 + R * .012 : R * Math.pow(2, i - 6);
            let e = X * (i === 0 ? .7 : .2 + i * .045) * Math.min(i >= 4 ? 5 : 2.6, Math.max(1, Math.pow(r / 12, i >= 4 ? .8 : .5)));
            ctx.filter = `blur(${Math.max(.5, r).toFixed(1)}px)`;
            for (; e > 0; e -= 1) { ctx.globalAlpha = Math.min(1, e); ctx.drawImage(i < 4 ? inner : outer, 0, 0); }
          }
          ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        }
        ctx.drawImage(tc, 0, 0);
      },
    },
    shadow: {
      title: 'Длинная мягкая тень', hint: 'Направление, длина и мягкость: тень тянется от каждой буквы',
      // 19.11: ручки и шкалы как у настоящего KE Shadow (apps/KE-Shadow/KEShadow.cpp): Shadow Length 0–1000 (по умолчанию 200),
      // прозрачность тени двумя ручками Opacity Start (у букв) и Opacity End (на конце). Раньше в показе была одна «Opacity»
      params: [
        { k: 'angle', name: 'Light Direction', min: 0, max: 360, val: 135, step: 1, unit: '°', sweep: [60, 300], say: 'Откуда светит свет: тень уходит в обратную сторону' },
        { k: 'length', name: 'Shadow Length', min: 0, max: 1000, val: 200, step: 1, sweep: [40, 900], say: 'Длина тени: от короткой подложки до длинного шлейфа' },
        { k: 'soft', name: 'Light Softness', min: 0, max: 100, val: 20, step: 1, unit: '%', sweep: [0, 100], say: 'Мягкость: резкий край, как от солнца, или мягкий, как от окна' },
        { k: 'op0', name: 'Opacity Start', min: 0, max: 100, val: 70, step: 1, unit: '%', sweep: [15, 100], say: 'Насколько тень плотная у самих букв' },
        { k: 'op1', name: 'Opacity End', min: 0, max: 100, val: 0, step: 1, unit: '%', sweep: [0, 90], say: 'Насколько плотная тень на конце: 0 %, и она тает к краю, больше, и тянется ровной полосой' },
      ],
      draw(ctx, W, H, p) {
        backdrop(ctx, W, H, '#e9413c', '#a8161c');
        const [tc, t] = off(W, H); word(t, W, H, 'KE Shadow', H * .17, '#fff');
        if (p.on && p.length > 0 && (p.op0 > 0 || p.op1 > 0)) {
          const [sc, s] = off(W, H); s.drawImage(tc, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#3a0508'; s.fillRect(0, 0, W, H);
          const k = W / 1280, len = p.length * .4 * k, a = (p.angle - 90) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
          const [lc, l] = off(W, H);
          for (let d = len; d >= 1; d -= 1) { const f = d / len; l.globalAlpha = (p.op0 + (p.op1 - p.op0) * f) / 100; l.drawImage(sc, dx * d, dy * d); }   // от Opacity Start у букв к Opacity End на конце
          ctx.filter = p.soft > 0 ? `blur(${(p.soft * .16 * k).toFixed(1)}px)` : 'none';
          ctx.drawImage(lc, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1;
        }
        ctx.drawImage(tc, 0, 0);
      },
    },
    vignette: {
      title: 'Виньетка: форма, мягкий край, цвет', hint: 'Затемни края и собери взгляд в центре кадра',
      // 19.11: ручки и шкалы как у настоящего KE Vignette (apps/KE-Vignette/KEVignette.cpp): Opacity 0–1, Radius 0–2, Edge Softness 0–2,
      // Squareness 0–1. Раньше в показе была «Amount», которой у эффекта нет (его слова: «крутишь только одно, amount»)
      params: [
        { k: 'opacity', name: 'Opacity', min: 0, max: 1, val: .7, step: .01, sweep: [0, 1], say: 'Сила: насколько темнеют края кадра' },
        { k: 'radius', name: 'Radius', min: 0, max: 2, val: .9, step: .01, sweep: [.35, 1.6], say: 'Размер светлого центра: маленький собирает взгляд в точку, большой темнит только углы' },
        { k: 'soft', name: 'Edge Softness', min: 0, max: 2, val: 1, step: .01, sweep: [.05, 2], say: 'Переход: чёткая граница или плавное затемнение' },
        { k: 'round', name: 'Squareness', min: 0, max: 1, val: 0, step: .01, sweep: [0, 1], say: 'Форма: от овала к прямоугольнику по кадру' },
      ],
      draw(ctx, W, H, p) {
        // 19.11 его слова: «не нравится фон у виньетки… непонятный синий, белый… странное сочетание цветов»; из 4 вариантов выбрал
        // «A · Тёплый песок»: кремовый студийный свет, тёмный текст (было: небо и горизонт #c9d6e6 / #e9dccb / #9aa7ad)
        backdrop(ctx, W, H, '#f3ece2', '#d9cbb8');
        word(ctx, W, H, 'KE Vignette', H * .15, '#1c1712');
        if (p.on && p.opacity > 0) {
          // маска: 0 в центре, 1 у края; форма от эллипса к прямоугольнику (суперэллипс)
          const [mc, m] = off(160, 90), img = m.createImageData(160, 90), n = 2 + p.round * 10;
          const r0 = p.radius * .6, sw = Math.max(.02, p.soft * .45);
          for (let y = 0; y < 90; y++) for (let x = 0; x < 160; x++) {
            const u = Math.abs(x / 159 * 2 - 1), v = Math.abs(y / 89 * 2 - 1);
            const d = Math.pow(Math.pow(u, n) + Math.pow(v, n), 1 / n) / 1.25;
            let a = (d - r0) / sw; a = a < 0 ? 0 : a > 1 ? 1 : a; a = a * a * (3 - 2 * a);
            img.data[(y * 160 + x) * 4 + 3] = Math.round(a * 255 * p.opacity);
          }
          m.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mc, 0, 0, W, H);
        }
      },
    },
  };
})();

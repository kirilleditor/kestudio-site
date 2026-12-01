'use strict';
/* Запуск KE Studio (15.11, его слова: «чтобы не просто резко запускалось… плавно, какая-то анимация, ощущение, что это что-то крутое»).
   Тёмный экран → в центре собирается знак: рисуется K, въезжают три полосы-клипа → появляется имя → знак улетает на своё место в шапке,
   окно проявляется, карточки встают по очереди. Около 1,9 с, один раз при запуске. Без движения: если в системе выключены анимации
   или окно открыто для снимка проверки (?nointro). Подключается в <head>, чтобы интерфейс не мелькнул до заставки. */
(function () {
  // 30.11 его слова: сводка обновлений открывалась посреди заставки, и знак «не успевая дойти… просто пропадает, а не растворяется
  // в кнопку». KE_INTRO = обещание «заставка кончилась, знак сел, карточки встали»: сводка (app.js newsOnce) ждёт его
  let done = () => {}; window.KE_INTRO = new Promise((r) => { done = r; });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]nointro/.test(location.search)) return done();
  const root = document.documentElement; root.classList.add('intro');
  const E = 'cubic-bezier(.2,.8,.2,1)';
  // 17.11 его слова (Mac): «первые 2–3 запуска… не плавно… рывками… как будто кадры некоторые пропускались». Заставка стартовала
  // на DOMContentLoaded, пока страница ещё грузила шрифты и рисовала карточки, и размывала знак (blur считается не видеокартой).
  // Теперь тёмный экран стоит сразу, а движение начинается, когда всё загружено и два кадра уже отрисованы; в движении только
  // прозрачность и сдвиг (их ведёт видеокарта, занятость страницы на них не влияет)
  const quiet = () => new Promise((res) => {
    const go = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(res)));
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  });
  document.addEventListener('DOMContentLoaded', async () => {
    let pro = false, ptxt = 'Pro'; try { pro = (new URLSearchParams(location.search).get('pro') || localStorage.getItem('ke.pro')) === '1'; ptxt = (localStorage.getItem('ke.badgeText') || '').replace(/[<>&"]/g, '').trim().slice(0, 12) || 'Pro'; } catch (e) {}   // 18.11: ключ был активен в прошлый раз — сразу «KE Studio Pro»
    const o = document.createElement('div'); o.id = 'intro';
    o.innerHTML = `<div class="i-wrap"><div class="i-tile"><svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="9">
        <path class="k" pathLength="1" d="M24 30V70" stroke="rgba(14,14,17,.9)"/><path class="k" pathLength="1" d="M44 30L24 50L44 70" stroke="rgba(14,14,17,.9)"/>
        <path class="b" d="M56 30H78" stroke="rgba(14,14,17,.45)"/><path class="b" d="M56 50H68" stroke="rgba(14,14,17,.45)"/><path class="b" d="M56 70H78" stroke="rgba(14,14,17,.45)"/>
      </svg></div><div class="i-name">KE Studio${pro ? '<span class="pro" data-i18n-skip>' + ptxt + '</span>' : ''}</div></div>`;
    document.body.appendChild(o);
    const tile = o.querySelector('.i-tile'), name = o.querySelector('.i-name');
    const A = (el, kf, opt) => el.animate(kf, Object.assign({ fill: 'both', easing: E }, opt)).finished;
    tile.style.opacity = 0;
    await quiet();
    tile.style.opacity = '';
    A(tile, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 520 });
    o.querySelectorAll('.k').forEach((p, i) => A(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, delay: 260 + i * 140 }));
    o.querySelectorAll('.b').forEach((p, i) => A(p, [{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 620 + i * 70 }));
    await A(name, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 760 });
    await new Promise((r) => setTimeout(r, 260));
    // знак улетает в шапку: из центра в рамку настоящего знака
    const to = document.querySelector('.logo-t').getBoundingClientRect(), from = tile.getBoundingClientRect();
    const k = to.width / from.width, dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    root.classList.remove('intro'); root.classList.add('intro-out');
    A(name, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 200 });
    // 19.11 его слова: «на микросекунду появляется какая-то темнота, затухание, моргание, бац». Фон заставки гас от жёсткого почти
    // чёрного rgba(11,11,14), а у тем Светлая, Розовая, Сапфир, Сталь фон свой: в начале ухода экран на кадр становился тёмным.
    // Теперь гаснет свой цвет темы (look.css #intro)
    const bg = (getComputedStyle(o).backgroundColor.match(/[\d.]+/g) || [11, 11, 14]).slice(0, 3).join(',');
    A(o, [{ backgroundColor: 'rgba(' + bg + ',1)' }, { backgroundColor: 'rgba(' + bg + ',0)' }], { duration: 560 });
    await A(tile, [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: 620, easing: 'cubic-bezier(.5,0,.1,1)' });
    o.remove(); setTimeout(() => root.classList.remove('intro-out'), 900);
    setTimeout(done, 500);   // карточки встают ещё около 0,45 с после посадки знака
  });
})();

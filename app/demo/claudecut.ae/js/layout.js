/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Раскладка по форме окна панели (15.11.2026, его слова: «расширение в AE не будет такого идеального размера… встраиваешь куда-то,
 * нужно, чтобы везде суперски выглядело»). Панель смотрит не на экран, а на своё окно и ставит класс на <html>:
 *   lay-col    узкая колонка сбоку (уже 480 точек): компактная шапка и вкладки, всё в один столбец
 *   lay-strip  низкая широкая полоса под таймлайном (ниже 480, шире 900): чат справа колонкой, слева вкладка во всю высоту
 *   lay-short  просто невысокое окно (ниже 480): компактнее по высоте
 *   lay-tiny   совсем маленькое (уже 380 или ниже 420): только главное
 * Точки считаются с учётом масштаба панели. Проверка: node dev/dock-gate.js (10 положений, код 1 = не сдавать). */
'use strict';
(function () {
  const root = document.documentElement;
  let last = null;   // 15.11 аудит: первый проход всегда ставит и снимает классы (index.html мог вернуть lay-* прошлого окна)
  function apply() {
    const z = parseFloat(document.body.style.zoom) || 1, w = innerWidth / z, h = innerHeight / z;
    const cls = { 'lay-col': w < 480, 'lay-strip': h < 480 && w >= 900, 'lay-short': h < 480, 'lay-tiny': w < 380 || (h < 420 && w < 700) };
    const key = Object.keys(cls).filter((k) => cls[k]).join(' ');
    if (key === last) return;
    last = key;
    for (const k in cls) root.classList.toggle(k, cls[k]);
    dispatchEvent(new CustomEvent('cc-layout', { detail: key }));
  }
  // 15.11 его слова: «если места мало, масштаб просто минимально ставить». Масштаб = выбранный им, но в маленьком окне панель сама меньше
  // (до 86 % или 80 %); выбранный масштаб не меняется и не сохраняется, окно стало больше: вернётся
  const userZ = () => { try { return look.zoom || (SIZES[look.size] || SIZES.m)[1]; } catch (e) { return 1; } };
  function fitZoom() {
    const w = innerWidth, h = innerHeight, cap = (w < 420 || h < 460) ? 0.8 : (w < 560 || h < 560) ? 0.86 : 1;
    const z = String(window.ccZoomManual && window.ccZoomManual() ? userZ() : Math.min(userZ(), cap));   // 15.11: выбрал руками — не урезаем
    if (document.body.style.zoom !== z) document.body.style.zoom = z;
  }
  if (typeof applyLook === 'function') { const base = applyLook; applyLook = function () { const r = base.apply(this, arguments); fitZoom(); return r; }; }   // eslint-disable-line no-global-assign
  addEventListener('resize', () => { fitZoom(); apply(); });
  fitZoom();
  new MutationObserver(apply).observe(document.body, { attributes: true, attributeFilter: ['style'] });   // смена масштаба
  apply();
})();

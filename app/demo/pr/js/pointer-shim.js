/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* 23.11 Mac (журнал drag.log, исправление Codex проверено вживую в Premiere и AE на его Маке): CEP 12 шлёт настоящий pointermove при
   наведении, а нажатие и отпускание только mousedown/mouseup. Первая версия выключалась от первого pointermove. Поток выбирается на каждое
   нажатие; отпускание по кнопке, начавшей жест (на Маке у mouseup бывает buttons=6). Проверка: apps/ClodexCut-Installer/test/mac-mouse-drag.js */
/* CEP on macOS can send native pointermove during hover and only mouse events
   for a press. Choose the stream on each press and keep it until release. */
(() => {
  'use strict';
  let nativePointerId = null;
  let nativeHover = false;
  let mouseButton = null;
  let capture = null;
  const mouseId = 1;

  function dispatchMousePointer(type, mouse, target) {
    const event = new PointerEvent(type, {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: mouse.clientX, clientY: mouse.clientY,
      screenX: mouse.screenX, screenY: mouse.screenY,
      button: type === 'pointermove' ? -1 : mouse.button, buttons: mouse.buttons,
      ctrlKey: mouse.ctrlKey, shiftKey: mouse.shiftKey,
      altKey: mouse.altKey, metaKey: mouse.metaKey,
      pointerId: mouseId, pointerType: 'mouse', isPrimary: true,
      width: 1, height: 1, pressure: mouse.buttons ? 0.5 : 0
    });
    if (!target.dispatchEvent(event)) mouse.preventDefault();
  }

  const nativeSetCapture = Element.prototype.setPointerCapture;
  const nativeReleaseCapture = Element.prototype.releasePointerCapture;
  Element.prototype.setPointerCapture = function (id) {
    if (mouseButton !== null && id === mouseId) { capture = this; return; }
    return nativeSetCapture.call(this, id);
  };
  Element.prototype.releasePointerCapture = function (id) {
    if (mouseButton !== null && id === mouseId) {
      if (capture === this) capture = null;
      return;
    }
    return nativeReleaseCapture.call(this, id);
  };

  const targetFor = mouse => capture && capture.isConnected ? capture : mouse.target;
  function endMouse(type, mouse) {
    try { dispatchMousePointer(type, mouse, targetFor(mouse)); }
    finally { mouseButton = null; capture = null; }
  }

  window.addEventListener('pointerdown', event => {
    if (event.isTrusted && event.isPrimary) nativePointerId = event.pointerId;
  }, true);
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (event.isTrusted && event.pointerId === nativePointerId) nativePointerId = null;
    }, true);
  }
  window.addEventListener('pointermove', event => {
    if (!event.isTrusted || event.pointerType !== 'mouse') return;
    nativeHover = true;
    // Mixed CEP input also emits native moves during a mouse-only press.
    // Deliver each move once, to the element that captured the fallback press.
    if (mouseButton !== null) event.stopImmediatePropagation();
  }, true);

  window.addEventListener('mousedown', mouse => {
    if (nativePointerId !== null) return;
    if (mouseButton !== null) {
      if (mouseButton !== mouse.button) return; // another button joined the same press
      endMouse('pointercancel', mouse); // missed a release outside the panel
    }
    mouseButton = mouse.button;
    dispatchMousePointer('pointerdown', mouse, mouse.target);
  }, true);
  window.addEventListener('mousemove', mouse => {
    if (mouseButton !== null && mouse.buttons === 0) { endMouse('pointercancel', mouse); return; }
    if (mouseButton !== null || (!nativeHover && nativePointerId === null)) {
      dispatchMousePointer('pointermove', mouse, targetFor(mouse));
    }
  }, true);
  // CEP can report other button bits on release; match the initiating button.
  window.addEventListener('mouseup', mouse => {
    if (mouseButton === mouse.button) endMouse('pointerup', mouse);
  }, true);
})();

/* 02.12 его слова: «выделяю текст… зайду мышкой за края карточки и уже за краями отожму выделение, то она пропадёт… так вообще
   сделать везде». После такого жеста браузер шлёт click общему предку, и меню закрывались как от щелчка снаружи. Жест, начатый
   внутри меню или окна, снаружи его ничего не закрывает; обычный щелчок снаружи закрывает, как раньше. */
(() => {
  const POP = '.menu, [role="dialog"], [class*="modal"], [class*="popup"], [class*="sheet"]';
  let downIn = null;
  window.addEventListener('mousedown', (e) => { downIn = e.target && e.target.closest ? e.target.closest(POP) : null; }, true);
  window.addEventListener('click', (e) => {
    const d = downIn; downIn = null;
    if (d && e.isTrusted && d.isConnected && !d.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  window.addEventListener('mouseup', () => setTimeout(() => { downIn = null; }, 0), true);   // отпустили за окном панели: click не придёт
})();

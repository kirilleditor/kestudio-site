'use strict';
/* Окна KE Studio и панели ClodexCut на сайте не прокручивают саму страницу (28.11). Подключают app/index.html (sync.py) и index.html сайта. */
(function () {
  // 28.11 его слова: «тебя обратно тянет к предпоказу, если даже ты вниз пролистал». Фокус и scrollIntoView внутри окна прокручивают
  // и саму страницу сайта. Здесь и во всех вложенных окнах (панели ClodexCut) фокус без прокрутки, а scrollIntoView двигает только
  // прокручиваемые блоки внутри своего окна.
  function tame(w) {
    try {
      if (!w || !w.document || w.document.__keTamed) return; w.document.__keTamed = true;
      const P = w.HTMLElement.prototype, f0 = P.focus;
      P.focus = function (o) { return f0.call(this, Object.assign({}, o, { preventScroll: true })); };
      w.Element.prototype.scrollIntoView = function (o) {
        const mid = !o || o === true || o.block === 'center';
        for (let el = this.parentElement; el && el !== w.document.documentElement; el = el.parentElement) {
          const cs = w.getComputedStyle(el); if (!/(auto|scroll)/.test(cs.overflowY) || el.scrollHeight <= el.clientHeight) continue;
          const r = this.getBoundingClientRect(), b = el.getBoundingClientRect();
          if (mid) el.scrollTop += (r.top + r.height / 2) - (b.top + b.height / 2);
          else if (r.top < b.top) el.scrollTop -= b.top - r.top; else if (r.bottom > b.bottom) el.scrollTop += r.bottom - b.bottom;
        }
      };
      const hook = (fr) => { const go = () => { try { tame(fr.contentWindow); } catch (e) {} }; fr.addEventListener('load', go); go(); };
      // 30.11 его решение: значки Claude, OpenAI, Adobe оставляем («не хочу их убирать»), прятать их на сайте больше не надо. Круг 13: окно KE Studio на весь экран телефона (440 px) = карточки во всю ширину. Круг 14: описание продукта там открывается на всё окно (✕ = назад к списку), а не колонкой справа
      const csp = w.document.querySelector('meta[http-equiv="Content-Security-Policy"]'), inl = !csp || /unsafe-inline/.test(csp.content);   // 07.12: окна KE Script и Dictator запрещают встроенные стили, им эти правила и не нужны
      if (inl) { const st = w.document.createElement('style'); st.textContent = '@media (max-width:500px){.sec .grid{grid-template-columns:1fr!important}.bar{grid-template-columns:1fr auto!important;height:auto!important;row-gap:12px;padding-top:16px!important;padding-bottom:10px!important}.bar .seg{grid-area:2/1/3/3;display:grid!important;grid-template-columns:repeat(4,auto)}.bar .seg button{padding-left:4px!important;padding-right:4px!important}}@media (max-width:560px),(max-height:480px){body.has-info .pane[data-pane=apps]{grid-template-columns:minmax(0,1fr)!important}body.has-info #apps{display:none!important}.ver-line{flex-wrap:wrap;row-gap:4px}.ver-line>*{white-space:nowrap}}'; (w.document.head || w.document.documentElement).appendChild(st); }
      w.document.querySelectorAll('iframe').forEach(hook);
      new w.MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.tagName === 'IFRAME') hook(n); else if (n.querySelectorAll) n.querySelectorAll('iframe').forEach(hook); })))
        .observe(w.document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }
  window.KE_TAME = tame;
  // 07.12: окна KE Script и Dictator ставят фокус ещё до load, и страница сайта прыгала к окну: внутри окна сайта приручаемся сразу
  if (window.top !== window) tame(window);

  // круг 14 (его слова: «справа ничего не видно… панель выходит за рамки»): на узком окне KE Studio (телефон) живая панель ClodexCut
  // в описании перестраивается под ширину 440 px, как сама панель на узком экране, а не уменьшается целиком до 0,29.
  // Только на сайте: live.js не меняется, оборачиваются его open и fit
  const NARROW = () => innerWidth <= 560 || innerHeight <= 480, LW = 440, PAD = 16;
  let live, box, id;
  function narrowFit() {
    if (!box || (id !== 'pr' && id !== 'ae') || !NARROW()) return;
    const st = box.querySelector('.stage.live'), fr = st && st.querySelector('.frame'), win = st && st.querySelector('.win'); if (!fr || !win) return;
    const W = st.clientWidth - PAD * 2, H = st.clientHeight - PAD * 2; if (W < 40 || H < 40) return;
    const k = Math.min(1, W / LW), lh = Math.round(H / k);
    fr.style.width = LW + 'px'; fr.style.height = lh + 'px'; fr.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
    win.style.width = Math.round(LW * k + PAD * 2) + 'px'; win.style.height = Math.round(lh * k + PAD * 2) + 'px';
  }
  try {
    Object.defineProperty(window, 'KE_LIVE', { configurable: true, get: () => live, set(v) {
      live = v; if (!v || !v.open) return; const o = v.open, f = v.fit;
      v.open = function (i, b) { id = i; box = b; const r = o.apply(this, arguments); narrowFit(); requestAnimationFrame(narrowFit); return r; };
      v.fit = function () { const r = f.apply(this, arguments); narrowFit(); return r; };
    } });
    addEventListener('resize', () => requestAnimationFrame(narrowFit));
  } catch (e) {}
})();

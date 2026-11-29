'use strict';
/* Окна KE Studio и панели ClodexCut на сайте не прокручивают саму страницу (28.11). Подключают app/index.html (sync.py) и index.html сайта. */
(function () {
  // 28.11 его слова: «тебя обратно тянет к предпоказу, если даже ты вниз пролистал». Фокус и scrollIntoView внутри окна прокручивают
  // и саму страницу сайта. Здесь и во всех вложенных окнах (панели ClodexCut) фокус без прокрутки, а scrollIntoView двигает только
  // прокручиваемые блоки внутри своего окна.
  function tame(w) {
    try {
      if (!w || w.__keTamed) return; w.__keTamed = true;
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
      // логотипов Claude и OpenAI на сайте нет (его правило): в окне KE Studio и в панелях ClodexCut. Круг 13: окно KE Studio на весь экран телефона (440 px) = карточки во всю ширину
      const st = w.document.createElement('style'); st.textContent = '.mk-claude,.mk-codex,.s-brand img,#ccWelcome .wl-marks{display:none!important}@media (max-width:500px){.sec .grid{grid-template-columns:1fr!important}}'; (w.document.head || w.document.documentElement).appendChild(st);
      w.document.querySelectorAll('iframe').forEach(hook);
      new w.MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.tagName === 'IFRAME') hook(n); else if (n.querySelectorAll) n.querySelectorAll('iframe').forEach(hook); })))
        .observe(w.document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }
  window.KE_TAME = tame;
})();

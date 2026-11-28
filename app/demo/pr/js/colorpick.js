/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Свой выбор цвета для Mac (20.11, отчёт с Мака: «+» цвета не открывал палитру ни в Premiere, ни в AE).
   CEP на macOS не показывает системное окно <input type="color">. Перехватываем клик по любому такому полю
   и открываем окошко в самой панели: тон, насыщенность, яркость, HEX. Поле получает те же события input/change,
   поэтому код панелей не меняется. На Windows работает обычная системная палитра. */
(function () {
  const MAC = (typeof process !== 'undefined' && process.platform === 'darwin') || window.__ccPick === true;
  if (!MAC) return;

  const css = document.createElement('style');
  css.textContent = `
  .ccpick { position: fixed; z-index: 99999; box-sizing: border-box; width: 228px; padding: 12px; border-radius: 14px; background: var(--card, #1c1d20);
    color: var(--text, #eee); border: 1px solid var(--line, rgba(255,255,255,.1)); box-shadow: 0 12px 40px rgba(0,0,0,.35);
    font: 12px var(--sans, -apple-system, system-ui, sans-serif); }
  .ccpick .cp-top { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .ccpick .cp-sw { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line, rgba(255,255,255,.12)); flex: none; }
  .ccpick .cp-hex { flex: 1; min-width: 0; height: 30px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--line, rgba(255,255,255,.12));
    background: var(--field, rgba(255,255,255,.05)); color: inherit; font: 12px var(--mono, ui-monospace, monospace); text-transform: lowercase; }
  .ccpick label { display: block; color: var(--muted, #999); font-size: 10.5px; margin: 8px 0 4px; }
  .ccpick input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 10px; border-radius: 5px; margin: 0; outline: none; }
  .ccpick input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%;
    background: #fff; border: 1px solid rgba(0,0,0,.25); box-shadow: 0 1px 4px rgba(0,0,0,.35); cursor: pointer; }
  .ccpick .cp-btns { display: flex; gap: 8px; margin-top: 12px; }
  .ccpick .cp-btns button { flex: 1; height: 30px; border-radius: 8px; border: 1px solid var(--line, rgba(255,255,255,.12));
    background: transparent; color: inherit; font: inherit; cursor: pointer; }
  .ccpick .cp-btns .cp-ok { background: var(--accent, #7aa7ff); border-color: transparent; color: var(--accent-ink, #000); }`;
  document.head.appendChild(css);

  const hex2hsv = (h) => {
    const n = parseInt(h.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    let hu = 0;
    if (d) hu = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round((hu * 60 + 360) % 360), mx ? Math.round(d / mx * 100) : 0, Math.round(mx * 100)];
  };
  const hsv2hex = (h, s, v) => {
    s /= 100; v /= 100;
    const f = (k) => { const x = (k + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(x, 4 - x, 1))) * 255); };
    return '#' + [f(5), f(3), f(1)].map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  const fire = (inp, type) => inp.dispatchEvent(new Event(type, { bubbles: true }));

  let open = null;
  function close(ok) {
    if (!open) return;
    const { el, inp, start } = open;
    open = null; el.remove();
    if (ok) fire(inp, 'change');
    else if (inp.value !== start) { inp.value = start; fire(inp, 'input'); }
  }

  function show(inp) {
    close(false);
    const start = (inp.value || '#ffffffff').slice(0, 7).toLowerCase();
    let [h, s, v] = hex2hsv(start);
    const el = document.createElement('div');
    el.className = 'ccpick';
    el.innerHTML = `<div class="cp-top"><div class="cp-sw"></div><input class="cp-hex" maxlength="7" spellcheck="false"></div>
      <label>Тон</label><input type="range" class="cp-h" min="0" max="359">
      <label>Насыщенность</label><input type="range" class="cp-s" min="0" max="100">
      <label>Яркость</label><input type="range" class="cp-v" min="0" max="100">
      <div class="cp-btns"><button class="cp-no">Отмена</button><button class="cp-ok">Готово</button></div>`;
    const q = (c) => el.querySelector(c), H = q('.cp-h'), S = q('.cp-s'), V = q('.cp-v'), X = q('.cp-hex'), SW = q('.cp-sw');
    function paint(fromHex) {   // fromHex: введённый HEX берём как есть (через HSV #ff2a2a округлялся в #ff2929)
      const hex = fromHex || hsv2hex(h, s, v);
      H.value = h; S.value = s; V.value = v;
      if (!fromHex) X.value = hex;
      SW.style.background = hex;
      H.style.background = 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)';
      S.style.background = `linear-gradient(90deg,${hsv2hex(h, 0, v)},${hsv2hex(h, 100, v)})`;
      V.style.background = `linear-gradient(90deg,#000,${hsv2hex(h, s, 100)})`;
      if (inp.value !== hex) { inp.value = hex; fire(inp, 'input'); }   // цвет виден сразу, как с системной палитрой
    }
    H.oninput = () => { h = +H.value; paint(); };
    S.oninput = () => { s = +S.value; paint(); };
    V.oninput = () => { v = +V.value; paint(); };
    X.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(X.value)) { [h, s, v] = hex2hsv(X.value.toLowerCase()); paint(X.value.toLowerCase()); } };
    X.onkeydown = (e) => { if (e.key === 'Enter') close(true); if (e.key === 'Escape') close(false); };
    q('.cp-ok').onclick = () => close(true);
    q('.cp-no').onclick = () => close(false);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(el);
    const r = inp.getBoundingClientRect(), W = 228, Ht = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(r.left, innerWidth - W - 8)) + 'px';
    el.style.top = (r.bottom + 6 + Ht > innerHeight ? Math.max(8, r.top - Ht - 6) : r.bottom + 6) + 'px';
    open = { el, inp, start };
    paint();
  }

  document.addEventListener('click', (e) => {
    const inp = e.target.closest && e.target.closest('input[type=color]');
    if (!inp || inp.disabled) return;
    e.preventDefault();
    show(inp);
  }, true);
  document.addEventListener('pointerdown', () => close(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false); });
})();

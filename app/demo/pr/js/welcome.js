/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Приветствие при первом открытии ClodexCut в Premiere Pro (17.11.2026). Его слова: «как у нас в After Effects приветственное… хотелось
 * бы, чтобы это было ещё и для премьера: приветственное и краткое объяснение, что за что отвечает». Тот же вид и те же правила, что в
 * After Effects (ae-panel/js/welcome.js): два знака вверху, подпись «от kirilleditor», четыре строки только текстом, одна кнопка.
 * Показывается один раз (chk.x.welcome), повторно: меню ≡ → «Как пользоваться». Стили: assets/welcome.css. Грузится перед license.js. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  const ROWS = [
    ['Шаги', 'Отметь, что сделать с роликом'],
    ['Запустить', 'Одна кнопка, дальше всё само'],
    ['Чат', 'Скажи или напиши, что поправить'],
    ['Меню', 'Настрой под себя темы, язык, мозг и порядок'],
  ];
  function open() {
    if ($('ccWelcome')) return;
    const w = document.createElement('div');
    w.id = 'ccWelcome';
    w.innerHTML = `<div class="wl-card" role="dialog" aria-modal="true" aria-labelledby="wlTitle">
      <div class="wl-marks" aria-hidden="true"><span><svg><use href="#mk-claude"/></svg></span><span class="wl-mid"><svg><use href="#mk-agy"/></svg></span><span><svg><use href="#mk-codex"/></svg></span></div>
      <h2 id="wlTitle">Привет! Это ClodexCut</h2>
      <p class="wl-sub">от kirilleditor</p>
      <div class="wl-rows">${ROWS.map(([t, d], i) => `<div class="wl-row" style="--i:${i}"><b>${t}</b><small>${d}</small></div>`).join('')}</div>
      <button class="wl-go" id="wlGo">Начать</button>
    </div>`;
    document.body.appendChild(w);
    requestAnimationFrame(() => w.classList.add('on'));
    const close = () => { store('chk.x.welcome', '1'); w.classList.remove('on'); setTimeout(() => w.remove(), 350); };
    $('wlGo').addEventListener('click', close);
    w.addEventListener('click', (e) => { if (e.target === w) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && $('ccWelcome')) { close(); document.removeEventListener('keydown', esc); } });
    setTimeout(() => { try { $('wlGo').focus(); } catch (e) {} }, 300);
  }
  window.ccWelcome = open;
  const main = $('menuMain');
  if (main) {
    const help = document.createElement('button');
    help.className = 'menu-item'; help.id = 'helpItem'; help.textContent = 'Как пользоваться';
    help.addEventListener('click', () => { const m = $('menu'); if (m) m.hidden = true; open(); });
    main.appendChild(help);
  }
  if (!store('chk.x.welcome')) setTimeout(open, 600);
})();

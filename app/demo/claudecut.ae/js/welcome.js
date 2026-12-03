/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Приветствие при первом открытии и переключатель анимации в подсказках (15.11.2026).
 * Его слова: «первое открытие… приветствие в стиле Apple: привет, это расширение от меня, монтажёра Эдитора… краткое руководство, что за что
 * отвечает, максимально кратко, чтобы не задерживать… смена мозга в меню настроек, и там же можно отключить подсказки».
 * Показывается один раз (cc.x.welcome), повторно: меню ≡ → «Как пользоваться». Грузится последним. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };

  /* ---------- переключатель «Анимация в подсказках» (только у ключей; шейк, клики и обычные подсказки всегда) ---------- */
  const pvOn = () => store('cc.x.keyPv') !== '0';
  document.documentElement.classList.toggle('kpv-off', !pvOn());
  const main = $('menuMain');
  if (main) {
    const row = document.createElement('button');
    row.className = 'menu-item eng-item'; row.id = 'kpvItem';
    row.dataset.tip = 'Мини-анимация в подсказках ключей. У шейка и кликов остаётся';
    const show = () => { row.innerHTML = '<span class="nm">Анимация в подсказках</span><span class="pr">' + (pvOn() ? 'Вкл' : 'Выкл') + '</span>'; document.documentElement.classList.toggle('kpv-off', !pvOn()); };
    row.addEventListener('click', (e) => { e.stopPropagation(); store('cc.x.keyPv', pvOn() ? '0' : '1'); show(); });
    show();
    const help = document.createElement('button');
    help.className = 'menu-item'; help.id = 'helpItem'; help.textContent = 'Как пользоваться';
    help.addEventListener('click', () => { const m = $('menu'); if (m) m.hidden = true; open(); });
    main.appendChild(row); main.appendChild(help);
  }
  // ключи с выключенной анимацией: подсказка обычная (с обычной задержкой), без мини-таймлайна
  const basePv = window.ccPreviewHTML;
  if (basePv) window.ccPreviewHTML = (k) => (/^k-/.test(k) && !pvOn() ? '' : basePv(k));

  /* ---------- приветствие ---------- */
  // 15.11 его правки: «иконка только Claude, а у нас и Codex», «не только After Effects, будет и Premiere», «двоеточие не нравится»,
  // «иконки шаблонные, видно что нейросеть», «самое важное текст, сократить». Оба знака вверху, подпись «от kirilleditor», строки только текстом
  const ROWS = [
    ['Субтитры', 'Выбери стиль, текст возьмётся со звука'],
    ['Референс', 'Брось картинку или ролик, повторю графику'],
    ['Инструменты', 'Наведи на кнопку и увидишь результат'],
    ['Меню', 'Настрой под себя темы, язык, мозг и порядок'],
  ];
  // значок как у кнопки меню в шапке, чтобы было понятно, где её искать (15.11 его слова: «меню обозначить… и оно неровное»)
  const MENU_IC = '<span class="wl-mi" aria-hidden="true"><i></i><i></i><i></i></span>';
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
    const close = () => { store('cc.x.welcome', '1'); w.classList.remove('on'); setTimeout(() => w.remove(), 350); };
    $('wlGo').addEventListener('click', close);
    w.addEventListener('click', (e) => { if (e.target === w) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && $('ccWelcome')) { close(); document.removeEventListener('keydown', esc); } });
    setTimeout(() => { try { $('wlGo').focus(); } catch (e) {} }, 300);
  }
  window.ccWelcome = open;
  if (!store('cc.x.welcome')) setTimeout(open, 600);
})();

/* 15.11 его слова: «чтобы основное было видно даже на маленьком экране… красиво и дорого». Узкое поле чата: короткая подсказка без переноса */
(function () {
  const inp = document.getElementById('input'); if (!inp) return;
  const fit = () => {
    const brain = /Codex/.test(inp.placeholder) ? 'Codex' : 'Claude';
    // 15.11 его слова: «не спроси Claude, а дай задачу… тут мы делаем»
    const want = inp.clientWidth < 440 ? 'Дай задачу ' + brain + '…' : 'Дай задачу ' + brain + ', голосом или текстом…';
    if (inp.placeholder !== want && (window.I18N ? window.I18N.tr(inp.placeholder) : '') !== want) inp.placeholder = want;
  };
  new ResizeObserver(fit).observe(inp); fit();
})();

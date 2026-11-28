/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* ClodexCut для After Effects — доработки 14.11.2026 (его список): таймер работы и вотермарка в шапке, как в Premiere-панели.
 * Отдельным файлом поверх main.js и extras.js (берёт их $, add, esc, showMenu, ccTool, WORKDIR, execFile, path). */
'use strict';
(function () {
  /* ---------- таймер работы: ▶/⏸, ↺ сброс, глаз прячет время. Копия Premiere-панели, своё хранилище cc.timer ---------- */
  const box = $('timer'), out = $('tTime'), play = $('tPlay');
  const PLAY = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.2v9.6l8-4.8z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3.5" width="2.8" height="9" rx=".7"/><rect x="9.2" y="3.5" width="2.8" height="9" rx=".7"/></svg>';
  let st = { acc: 0, since: 0, quiet: false };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem('cc.timer') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('cc.timer', JSON.stringify(st)); } catch (e) {} };
  const ms = () => st.acc + (st.since ? Date.now() - st.since : 0);
  const fmt = (t) => {
    const s = Math.floor(t / 1000);
    return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  function draw() {
    out.textContent = fmt(ms());
    box.classList.toggle('ticking', !!st.since);
    box.classList.toggle('hush', !!st.quiet);
    play.innerHTML = st.since ? PAUSE : PLAY;
    play.title = (st.since ? 'Пауза' : 'Старт') + ' · ' + out.textContent;
  }
  play.addEventListener('click', () => {
    if (st.since) { st.acc += Date.now() - st.since; st.since = 0; } else st.since = Date.now();
    save(); draw();
  });
  $('tReset').addEventListener('click', () => { st.acc = 0; st.since = 0; save(); draw(); });
  $('tQuiet').addEventListener('click', () => { st.quiet = !st.quiet; save(); draw(); });
  for (const b of box.querySelectorAll('button')) b.addEventListener('mousedown', (e) => e.preventDefault());
  draw();
  setInterval(() => { if (st.since) { out.textContent = fmt(ms()); play.title = 'Пауза · ' + out.textContent; } }, 1000);

  /* ---------- вотермарка: та же картинка, что в Premiere (premiere-panel/assets, рисует watermark.py под размер композиции) ---------- */
  // в мозге — premiere-panel/assets, в установке у других — соседнее расширение Premiere-панели (15.11)
  const WM_DIR = [path.join(WORKDIR, '.claude', 'premiere-panel', 'assets'), path.join(EXT_DIR, '..', 'com.kirill.chernovik', 'assets'), path.join(EXT_DIR, 'pp', 'assets')].find((d) => fs.existsSync(d)) || path.join(WORKDIR, '.claude', 'premiere-panel', 'assets');
  const menu = $('wmMenu'), btn = $('wmBtn'), status = $('wmStatus');
  let on = null, busy = false;
  const say = (t, err) => { status.textContent = t || ''; status.classList.toggle('err', !!err); };
  const hide = () => { menu.hidden = true; btn.classList.remove('open'); };
  const paint = () => {
    btn.classList.toggle('on', !!on);
    for (const b of menu.querySelectorAll('[data-wm]')) b.classList.toggle('on', b.dataset.wm === on);
    $('wmOff').hidden = !on;
  };
  const wm = (kind) => window.ccTool('watermark', { kind, dir: WM_DIR.split(path.sep).join('/') });
  const drawPng = (w, h, kind, file) => new Promise((resolve, reject) => execFile(PLAT.PYTHON,
    [path.join(WM_DIR, 'watermark.py'), String(w), String(h), kind, file],
    { env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }), windowsHide: true, timeout: 120000 },
    (err, so, se) => (err ? reject(new Error('watermark.py: ' + String(se || err.message).trim().split('\n').pop())) : resolve())));

  async function pick(kind) {
    if (busy) return;
    busy = true; btn.classList.add('busy'); say(kind === 'off' ? 'Убираю…' : 'Ставлю…');
    for (const b of menu.querySelectorAll('button')) b.disabled = true;
    try {
      let r = await wm(kind);
      if (r.need) {
        say('Рисую под кадр ' + r.w + '×' + r.h + '…');
        await drawPng(r.w, r.h, kind, r.need);
        r = await wm(kind);
        if (r.need) throw new Error('Не нарисовалась картинка ' + r.need);
      }
      on = r.on || null; paint();
      say(on ? 'Стоит сверху на всю композицию. Для финала убери.' : 'Убрал.');
    } catch (e) { say(String(e.message || e), true); }
    finally { busy = false; btn.classList.remove('busy'); for (const b of menu.querySelectorAll('button')) b.disabled = false; }
  }
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!menu.hidden) { hide(); return; }
    showMenu(false);
    for (const m of document.querySelectorAll('.menu')) if (m !== menu) m.hidden = true;
    let r;
    try { r = await wm('state'); } catch (err) { add('msg err', esc('Вотермарка: ' + (err.message || err))); return; }
    on = r.on || null;
    $('wmSeq').textContent = r.comp + ' · ' + r.w + '×' + r.h;
    say(''); paint();
    btn.classList.add('open'); menu.hidden = false;
  });
  menu.addEventListener('click', (e) => e.stopPropagation());
  $('menuBtn').addEventListener('click', hide, true);              // главное меню и вотермарка не висят вдвоём
  document.addEventListener('click', hide);
  for (const b of menu.querySelectorAll('[data-wm]')) {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => pick(b.dataset.wm));
  }

})();

/* 14.11 его слова: «верхнюю панель, инструменты, референс, субтитры… чтобы они вообще никак не двигались». Вкладки выносим из прокрутки */
(function () {
  const m = document.getElementById('mode'), act = document.querySelector('body > .actions');
  if (!m || !act) return;
  const bar = document.createElement('div');
  bar.className = 'tabs-bar';
  act.before(bar);
  bar.appendChild(m);
})();

/* 14.11 его слова: «при выборе стиля After Effects автоматически подложка стилей выбиралась в тёмный графит».
   Обе темы программы: серая «After Effects» и «Как After Effects» */
(function () {
  const t = document.getElementById('themes');
  if (!t) return;
  t.addEventListener('click', (e) => {
    const b = e.target.closest('.swatch');
    if (!b || !['ios', 'native'].includes(b.dataset.theme)) return;
    setTimeout(() => { look.pv = ''; delete look.pv; applyLook(); }, 0);   // после обработчика темы из main.js
  });
})();

/* 14.11 его слова: «мне важны пропорции… чат в инструментах не нужен». Класс body.tools-open ставит setMode в main.js (в том же кадре) */

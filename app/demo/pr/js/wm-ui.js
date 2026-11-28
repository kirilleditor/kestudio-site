/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Вотермарка» (05.11.2026): превью клиенту, который ещё не заплатил. Два вида на выбор в моменте:
   A3 стекло + монограмма K, A4 стекло + слова kirilleditor. Клип на всю секвенцию сверху (chk_watermark).
   PNG под размер кадра рисует assets/watermark.py, один раз на размер; потом берётся готовый.
   Повторный выбор ставит заново на всю длину (если ролик удлинился), «Убрать» снимает. */
(() => {
  'use strict';
  const menu = $('wmMenu'), btn = $('wmBtn'), status = $('wmStatus');
  let on = null, busy = false;

  const say = (t, err) => { status.textContent = t || ''; status.classList.toggle('err', !!err); };
  const hide = () => { menu.hidden = true; btn.classList.remove('open'); };
  const paint = () => {
    btn.classList.toggle('on', !!on);
    for (const b of menu.querySelectorAll('[data-wm]')) b.classList.toggle('on', b.dataset.wm === on);
    $('wmOff').hidden = !on;
  };
  window.wmSync = (r) => { if (!busy) { on = r.watermark || null; paint(); } };   // опрос шапки (pollActive)

  const draw = (w, h, kind, out) => new Promise((resolve, reject) => execFile(PLAT.PYTHON,
    [path.join(EXT_DIR, 'assets', 'watermark.py'), String(w), String(h), kind, out],
    { env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }), windowsHide: true, timeout: 120000 },
    (err, so, se) => err ? reject(new Error('watermark.py: ' + String(se || err.message).trim().split('\n').pop())) : resolve()));

  async function pick(kind) {
    if (busy) return;
    busy = true; btn.classList.add('busy'); say(kind === 'off' ? 'Убираю…' : 'Ставлю…');
    for (const b of menu.querySelectorAll('button')) b.disabled = true;
    try {
      let r = await host('watermark', { kind });
      if (r.need) {
        say('Рисую под кадр ' + r.width + '×' + r.height + '…');
        await draw(r.width, r.height, kind, r.need);
        r = await host('watermark', { kind, fresh: true });   // только что нарисовали: Premiere должен перечитать файл
        if (r.need) throw new Error('Не нарисовалась картинка ' + r.need);
      }
      on = r.on || null; paint();
      if (on) { focusPanel(); say('Стоит на ' + r.track + ' на всю секвенцию. Для финала убери.'); }   // importFiles выводит вперёд вкладку Project
      else say('Убрал.');
    } catch (e) { say(String(e.message || e), true); }
    finally { busy = false; btn.classList.remove('busy'); for (const b of menu.querySelectorAll('button')) b.disabled = false; }
  }

  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!menu.hidden) { hide(); return; }
    showMenu(false); hideCheckMenu();
    for (const m of document.querySelectorAll('.menu')) if (m !== menu) m.hidden = true;   // «Графика» и «₽» тоже закрыть
    for (const b of document.querySelectorAll('.icon-btn.open')) b.classList.remove('open');
    let r;
    try { r = await host('active'); } catch (err) { add('msg err', esc('Вотермарка: ' + (err.message || err))); return; }
    if (!r.sequence) { add('msg err', 'Вотермарка: открой секвенцию на таймлайне.'); return; }
    on = r.watermark || null;
    $('wmSeq').textContent = r.sequence;
    say(''); paint();
    btn.classList.add('open'); menu.hidden = false;
  });
  for (const b of menu.querySelectorAll('[data-wm]')) {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => pick(b.dataset.wm));
  }
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => { if (!busy) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) hide(); });
  for (const b of [$('menuBtn'), $('priceBtn'), $('gfxBtn'), ...document.querySelectorAll('#checksBar .hbtn')]) b.addEventListener('click', hide);
  paint();
})();

/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Вотермарка» (05.11.2026): превью клиенту, который ещё не заплатил. Два вида на выбор в моменте:
   A3 стекло + монограмма K, A4 стекло + слова kirilleditor. Клип на всю секвенцию сверху (chk_watermark).
   PNG под размер кадра рисует assets/watermark.py, один раз на размер; потом берётся готовый.
   02.12 его слова: «при повторном нажатии… оно убирается, так интуитивно понятней»: нажатие на стоящий вид снимает его.
   Ник (02.12): человек пишет свой, он идёт в картинку вместо kirilleditor; свой ник = свой файл PNG. */
(() => {
  'use strict';
  const menu = $('wmMenu'), btn = $('wmBtn'), status = $('wmStatus');
  let on = null, onTag = null, busy = false;   // onTag: ник стоящей (метка), другой ник = заменить, а не снять
  const nickEl = $('wmNick');
  try { nickEl.value = localStorage.getItem('chk.wmNick') || ''; } catch (e) {}
  nickEl.addEventListener('input', () => { try { localStorage.setItem('chk.wmNick', nickEl.value.trim()); } catch (e) {} });
  nickEl.addEventListener('click', (e) => e.stopPropagation());
  const nick = () => nickEl.value.split(/\s+/).filter(Boolean).join(' ').slice(0, 24);
  const tagOf = (n) => n.toLowerCase() === 'kirilleditor' ? '' : '-' + require('crypto').createHash('sha1').update(n).digest('hex').slice(0, 8);

  const say = (t, err) => { const h = err && window.KE_ERR ? window.KE_ERR.human(t) : null; status.textContent = h ? h.text + (h.code ? ' · ' + h.code : '') : (t || ''); status.title = h && h.code ? h.raw : ''; status.classList.toggle('err', !!err); };   // 03.12 понятные ошибки (js/oshibki.js)
  const hide = () => { menu.hidden = true; btn.classList.remove('open'); };
  const paint = () => {
    btn.classList.toggle('on', !!on);
    for (const b of menu.querySelectorAll('[data-wm]')) b.classList.toggle('on', b.dataset.wm === on);
    $('wmOff').hidden = !on;
  };
  window.wmSync = (r) => { if (!busy) { on = r.watermark || null; onTag = r.watermark_tag; paint(); } };   // опрос шапки (pollActive)

  const draw = (w, h, kind, out, nk) => new Promise((resolve, reject) => execFile(PLAT.PYTHON,
    [path.join(EXT_DIR, 'assets', 'watermark.py'), String(w), String(h), kind, out, nk],
    { env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }), windowsHide: true, timeout: 120000 },
    (err, so, se) => err ? reject(new Error('watermark.py: ' + String(se || err.message).trim().split('\n').pop())) : resolve()));

  async function pick(kind) {
    if (busy) return;
    const nk = nick();
    if (kind !== 'off' && !nk) { say('Впиши свой ник сверху: он будет на вотермарке.', true); nickEl.focus(); return; }
    busy = true; btn.classList.add('busy'); say(kind === 'off' ? 'Убираю…' : 'Ставлю…');
    for (const b of menu.querySelectorAll('button')) b.disabled = true;
    try {
      const tag = tagOf(nk);
      let r = await host('watermark', { kind, tag });
      if (r.need) {
        say('Рисую под кадр ' + r.width + '×' + r.height + '…');
        await draw(r.width, r.height, kind, r.need, nk);
        r = await host('watermark', { kind, tag, fresh: true });   // только что нарисовали: Premiere должен перечитать файл
        if (r.need) throw new Error('Не нарисовалась картинка ' + r.need);
      }
      on = r.on || null; onTag = on ? tag : null; paint();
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
    on = r.watermark || null; onTag = r.watermark_tag;
    $('wmSeq').textContent = r.sequence;
    say(''); paint();
    btn.classList.add('open'); menu.hidden = false;
  });
  for (const b of menu.querySelectorAll('[data-wm]')) {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    // тот же вид с тем же ником = снять; другой ник = поставить заново с новым
    b.addEventListener('click', () => pick(b.dataset.wm !== 'off' && b.dataset.wm === on && onTag === tagOf(nick()) ? 'off' : b.dataset.wm));
  }
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => { if (!busy) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) hide(); });
  for (const b of [$('menuBtn'), $('priceBtn'), $('gfxBtn'), ...document.querySelectorAll('#checksBar .hbtn')]) b.addEventListener('click', hide);
  paint();
})();

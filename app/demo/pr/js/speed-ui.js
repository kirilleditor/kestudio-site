/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Ускорить голос» (09.11.2026): ×1.1 / ×1.15 / ×2 без робота. Звук исходной секвенции выгружается WAV, ускоряется
   ffmpeg atempo (монтажёр выбрал на слух; Pitch Shifter и Rubber Band звучат плохо) и ложится на A2 внешней секвенции
   «<исходная> · ×1,1», где исходная вложена с той же скоростью. Монтаж правится в исходной, потом нажать ещё раз:
   внешняя обновится на месте. Файл звука лежит рядом с проектом в «ClodexCut ускорение». */
(() => {
  'use strict';
  const menu = $('spMenu'), btn = $('spBtn'), status = $('spStatus');
  let busy = false;

  const say = (t, err) => { const h = err && window.KE_ERR ? window.KE_ERR.human(t) : null; status.textContent = h ? h.text + (h.code ? ' · ' + h.code : '') : (t || ''); status.title = h && h.code ? h.raw : ''; status.classList.toggle('err', !!err); };   // 03.12 понятные ошибки (js/oshibki.js)
  const hide = () => { menu.hidden = true; btn.classList.remove('open'); };
  const label = (k) => String(k).replace('.', ',');
  const clean = (s) => String(s).replace(/[\\/:*?"<>|]/g, '_').trim();

  const atempo = (inp, out, k) => new Promise((resolve, reject) => PLAT.ffExecFile('ffmpeg',   // 20.11: через cmd, панель не замирает
    ['-hide_banner', '-v', 'error', '-y', '-i', inp, '-af', 'atempo=' + k, out],
    { windowsHide: true, timeout: 600000 },
    (err, so, se) => err ? reject(new Error('ffmpeg: ' + String(se || err.message).trim().split('\n').pop())) : resolve()));

  async function pick(k) {
    if (busy) return;
    busy = true; btn.classList.add('busy');
    for (const b of menu.querySelectorAll('button')) b.disabled = true;
    const tmp = path.join(os.tmpdir(), 'clodexcut-speed'); fs.mkdirSync(tmp, { recursive: true });
    const raw = path.join(tmp, 'raw.wav'), fast = path.join(tmp, 'fast.wav');
    try {
      say('Выгружаю звук секвенции…');
      const src = await host('speed_export', { out: raw });
      say('Ускоряю видео ×' + label(k) + '…');
      const v = await host('speed_video', { id: src.id, k, label: label(k) });
      say('Ускоряю голос (atempo)…');
      await atempo(raw, fast, v.speed);   // скорость, которую Premiere реально поставил (округляет под кадры), иначе голос уедет
      const dir = src.project_dir ? path.join(src.project_dir, 'ClodexCut ускорение')
                                  : path.join(process.env.LOCALAPPDATA || tmp, 'chernovik', 'speed');
      fs.mkdirSync(dir, { recursive: true });
      const wav = path.join(dir, clean(src.name) + ' ×' + label(k) + '.wav');
      fs.copyFileSync(fast, wav);
      await host('speed_audio', { outer: v.outer, wav, at: v.start_s, end: v.video_end });
      focusPanel();   // importFiles выводит вперёд вкладку Project
      say((v.made ? 'Готово: ' : 'Обновил: ') + '«' + v.sequence + '», ' + v.video_end + ' с. Голос на A2, без робота. '
        + 'Правки делай в «' + v.source + '», потом нажми ещё раз.');
    } catch (e) { say(String(e.message || e), true); }
    finally {
      busy = false; btn.classList.remove('busy');
      for (const b of menu.querySelectorAll('button')) b.disabled = false;
      for (const f of [raw, fast]) try { fs.unlinkSync(f); } catch (e) {}
    }
  }

  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!menu.hidden) { hide(); return; }
    showMenu(false); hideCheckMenu();
    for (const m of document.querySelectorAll('.menu')) if (m !== menu) m.hidden = true;
    for (const b of document.querySelectorAll('.icon-btn.open')) b.classList.remove('open');
    let r;
    try { r = await host('active'); } catch (err) { add('msg err', esc('Ускорение: ' + (err.message || err))); return; }
    if (!r.sequence) { add('msg err', 'Ускорение: открой секвенцию на таймлайне.'); return; }
    $('spSeq').textContent = r.sequence;
    if (!busy) say('');
    btn.classList.add('open'); menu.hidden = false;
  });
  for (const b of menu.querySelectorAll('[data-sp]')) {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => pick(Number(b.dataset.sp)));
  }
  // своё значение: «1,07» и «1.07» одинаково; 0.5–10 (atempo не ниже 0.5; меньше 1 = замедлить); запоминается
  const own = $('spOwn');
  try { own.value = localStorage.getItem('chk.speedOwn') || ''; } catch (e) {}
  const goOwn = () => {
    const k = Math.round(Number(String(own.value).replace(',', '.').trim()) * 1000) / 1000;
    if (!(k >= 0.5 && k <= 10) || k === 1) { say('Впиши число от 0.5 до 10, например 1.07 или 1.3.', true); own.focus(); return; }
    try { localStorage.setItem('chk.speedOwn', String(k)); } catch (e) {}
    pick(k);
  };
  $('spGo').addEventListener('click', goOwn);
  own.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goOwn(); } e.stopPropagation(); });
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => { if (!busy) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) hide(); });
  for (const b of [$('menuBtn'), $('priceBtn'), $('gfxBtn'), $('wmBtn'), ...document.querySelectorAll('#checksBar .hbtn')]) b.addEventListener('click', hide);
})();

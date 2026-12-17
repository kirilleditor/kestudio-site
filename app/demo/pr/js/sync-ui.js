/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Синхрон» и «Голос» (19.11.2026, его слова: «чтобы я мог именно там что-то нажать, синхронизировать»).
   Синхрон: выделил в окне Project видео и записи голоса → scripts/sync/sync.py сам находит, какой голос к какому видео
   и сдвиг по звуку → на каждое видео новая секвенция «<видео> синхрон <голос>»: V1 видео, A1 звук камеры заглушён, A2 голос.
   Голос: выделил аудиоклип на таймлайне → наша цепочка skills/kirill/scripts/golos.py (DeepFilterNet снимает шум, дальше
   эквалайзер, компрессор, де-эссер, −16 LUFS; выбрана им на слух 16.11) → «<имя> студийно.wav» рядом с исходником,
   кладётся на свободную дорожку ниже с теми же in/out, исходный клип выключен (не удалён, для сравнения).
   Без выделения на таймлайне берёт выделение в окне Project: только делает и импортирует файлы. */
(() => {
  'use strict';
  const SYNC = path.join(EXT_DIR, 'scripts', 'sync', 'sync.py');
  const GOLOS = path.join(WORKDIR, '.claude', 'skills', 'kirill', 'scripts', 'golos.py');
  const ENV = Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' });
  const py = (args, timeout) => new Promise((resolve, reject) => execFile(PLAT.PYTHON, args,
    { env: ENV, windowsHide: true, timeout, maxBuffer: 1 << 24, encoding: 'utf8' },
    (err, so, se) => err ? reject(new Error(path.basename(args[0]) + ': ' + String(se || err.message).trim().split('\n').pop())) : resolve(so)));
  const say = (t) => add('msg ai', md(t));
  const fail = (what, e) => add('msg err', esc(what + ': ' + (e.message || e)));
  const base = (p) => path.basename(p).replace(/\.[^.]+$/, '');
  const busy = {};

  async function run(btn, key, fn) {
    if (busy[key]) return;
    busy[key] = true; btn.classList.add('busy'); btn.disabled = true;
    const t0 = Date.now();
    try { await fn(); if (Date.now() - t0 > 15000) chime(); }
    finally { busy[key] = false; btn.classList.remove('busy'); btn.disabled = false; }
  }

  async function sync() {
    let sel;
    try { sel = await host('proj_sel'); } catch (e) { fail('Синхрон', e); return; }
    if (sel.items.length < 2) { add('msg err', 'Синхрон: выдели в окне Project видео и записи голоса (Ctrl+клик), потом нажми ещё раз.'); return; }
    const m = add('msg ai', md('Синхрон: сравниваю звук ' + sel.items.length + ' файлов…'));
    let r;
    try { r = JSON.parse(await py([SYNC, ...sel.items.map((x) => x.path)], 1800000)); } catch (e) { m.remove(); fail('Синхрон', e); return; }
    m.remove();
    if (!r.audios.length) { add('msg err', 'Синхрон: среди выделенного нет отдельной записи голоса (файла без видео).'); return; }
    let b = { made: [], had: [] };
    if (r.pairs.length) try { b = await host('sync_build', { pairs: r.pairs }); } catch (e) { fail('Синхрон', e); return; }
    focusPanel();   // createNewSequenceFromClips выводит вперёд таймлайн
    const lines = r.pairs.map((p) => {
      const nm = base(p.video) + ' синхрон ' + base(p.audio);
      const t = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
      const shift = p.offset >= 0 ? 'голос с ' + t(p.offset) : 'голос позже видео на ' + t(-p.offset);
      return '- **' + nm + '**: ' + shift + ', совпадение ' + p.score.toFixed(2) + (b.had.includes(nm) ? ' (уже была, не трогал)' : '');
    });
    for (const l of r.lost) lines.push('- ' + base(l.video) + ': ни с одним голосом не совпало (' + (l.score == null ? 'нет голоса' : l.score.toFixed(2)) + '), поставь вручную');
    say((b.made.length ? 'Синхрон готов. Новые секвенции: V1 видео, A2 голос, A1 звук камеры заглушён.\n'
      : 'Новых секвенций нет: такие уже есть в проекте.\n') + lines.join('\n'));
  }

  // golos.py: «<имя> студийно.wav» рядом с исходником; уже есть и новее исходника — берём готовый
  async function clean(src) {
    if (/ студийно\.wav$/i.test(src)) return src;
    const out = path.join(path.dirname(src), base(src) + ' студийно.wav');
    try { if (fs.statSync(out).mtimeMs > fs.statSync(src).mtimeMs) return out; } catch (e) {}
    if (!fs.existsSync(GOLOS)) throw new Error('нет ' + GOLOS);
    await py([GOLOS, src, out], 3600000);
    const lag = JSON.parse(await py([SYNC, '--lag', src, out], 600000)).lag;   // цепочка не должна сдвигать звук
    if (Math.abs(lag) > 0.002) throw new Error('обработка сдвинула звук на ' + (lag * 1000).toFixed(1) + ' мс, файл не ставлю: ' + out);
    return out;
  }

  async function voice() {
    let sel;
    try { sel = await host('voice_sel'); } catch (e) { fail('Голос', e); return; }
    let files = [...new Set(sel.clips.map((c) => c.path))], fromProj = false;
    if (!files.length) {
      try { files = (await host('proj_sel')).items.map((x) => x.path); fromProj = true; } catch (e) { fail('Голос', e); return; }
    }
    if (!files.length) { add('msg err', 'Голос: выдели аудиоклип на таймлайне (или файл в окне Project) и нажми ещё раз.'); return; }
    const m = add('msg ai', md('Голос: чищу и довожу ' + files.map((f) => '«' + path.basename(f) + '»').join(', ') + '. Минута-две на файл…'));
    const done = {};
    try { for (const f of files) done[f] = await clean(f); } catch (e) { m.remove(); fail('Голос', e); return; }
    m.remove();
    if (fromProj) {
      say('Голос готов, файлы рядом с исходниками:\n' + files.map((f) => '- ' + path.basename(done[f])).join('\n')
        + '\nЧтобы сразу встал на место, выдели клип голоса на таймлайне и нажми ещё раз.');
      return;
    }
    let r;
    try { r = await host('voice_place', { id: sel.id, clips: sel.clips.map((c) => Object.assign({}, c, { wav: done[c.path] })) }); }
    catch (e) { fail('Голос', e); return; }
    focusPanel();
    say('Голос готов в «' + r.sequence + '»:\n' + r.done.map((d) => '- ' + d.from + ' → ' + d.to + ': ' + d.name + ', исходный клип выключен (Shift+E вернёт)').join('\n'));
  }

  const sb = $('syncBtn'), vb = $('voiceBtn');
  if (!fs.existsSync(GOLOS)) vb.remove();   // 09.12: сборка KE Studio кладёт golos.py в brain/ (dev/build-test.js), без DeepFilterNet он сам в режиме «без нейросети»; нет файла = старая сборка
  sb.addEventListener('click', () => run(sb, 'sync', sync));
  vb.addEventListener('click', () => run(vb, 'voice', voice));
})();

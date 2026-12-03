/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Состояние» (02.12.2026, его слова: «не пугающий и не отвлекающий показатель… что мозг полностью работает и все функции доступны…
   чтобы в ней можно было просмотреть, что работает корректно, а что некорректно»). ≡ → «Состояние»: строка на каждую вещь, от которой
   зависят функции, что она даёт и есть ли она. Проверки только по файлам (быстро, без запросов); связь с мозгом проверяется
   только кнопкой (запрос 15–55 с, тратит лимит). Точка на ≡ появляется, только если чего-то не хватает; всё есть = ничего не видно.
   shortcut: вход в Claude/Codex/agy проверяется здесь своей копией логики engine.js logged(); переносить в platform.js при следующей правке входа. */
(() => {
  'use strict';
  const { execFile } = require('child_process');
  const H = os.homedir(), WIN = process.platform === 'win32';
  const rowsEl = $('stateRows'), pingBtn = $('statePing');
  let pkgMiss = null, agyIn = null, ping = null;   // ping: { ok, at } после кнопки

  const PKGS = { numpy: 'numpy', PIL: 'pillow', cv2: 'opencv-python', mediapipe: 'mediapipe', faster_whisper: 'faster-whisper' };
  function probePkgs() {
    const py = PLAT.findPython && PLAT.findPython();
    if (!py) { pkgMiss = Object.values(PKGS); return Promise.resolve(); }
    return new Promise((res) => execFile(py, ['-c', 'import importlib.util as u;print(",".join(m for m in ' + JSON.stringify(Object.keys(PKGS)) + ' if u.find_spec(m) is None))'],
      { windowsHide: true, timeout: 20000 }, (err, out) => { pkgMiss = err ? Object.values(PKGS) : String(out).trim().split(',').filter(Boolean).map((m) => PKGS[m] || m); res(); }));
  }
  function probeAgyLogin() {   // вход agy лежит в диспетчере учётных данных Windows, файла нет (как engine.js agyLogged)
    if (!WIN) { agyIn = !!PLAT.findAgy(); return Promise.resolve(); }
    return new Promise((res) => execFile('cmdkey', ['/list'], { windowsHide: true, timeout: 5000 }, (err, out) => { agyIn = !err && /target=gemini:antigravity\b/i.test(String(out)); res(); }));
  }
  function logged(e) {
    try {
      if (e === 'agy') return agyIn;
      if (e === 'codex') return fs.existsSync(path.join(process.env.CODEX_HOME || path.join(H, '.codex'), 'auth.json'));
      if (fs.existsSync(path.join(H, '.claude', '.credentials.json'))) return true;
      return /"oauthAccount"\s*:\s*\{/.test(fs.readFileSync(path.join(H, '.claude.json'), 'utf8'));
    } catch (err) { return false; }
  }
  function fontOk() {
    const dirs = [path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts'), path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts'), path.join(H, 'Library', 'Fonts'), '/Library/Fonts'];
    return ['Bld', 'Med', 'Lgt'].every((w) => dirs.some((d) => ['ttf', 'otf'].some((x) => fs.existsSync(path.join(d, 'TacticSansExd-' + w + '.' + x)))));
  }
  const expOn = (k) => { try { return JSON.parse(localStorage.getItem('chk.exp') || '[]').includes(k); } catch (e) { return false; } };

  // [название, для чего, ok (true / false / null = не знаю), статус, подсказка при «нет»]
  function rows() {
    const exe = engineExe(), lg = exe ? logged(engine) : false, setup = 'Поставить: KE Studio → «Настройка»';
    const py = PLAT.findPython && PLAT.findPython();
    const out = [
      ['Ключ Pro', 'все функции панели', licOk(), licOk() ? 'есть' : 'нет', 'KE Studio → «Получить Pro»'],
      [ENG_NAME[engine], 'чат, дубли, субтитры, B-roll', !!exe && lg !== false, !exe ? 'не стоит' : lg === null ? 'стоит' : lg ? 'стоит, вошёл' : 'нужен вход', setup],
      ['Связь с мозгом', 'ответ на запрос', ping ? ping.ok : null, !ping ? 'не проверял' : ping.ok ? 'отвечает' : 'не отвечает', 'Проверь VPN и вход'],
      ['Python', 'паузы, дубли, субтитры, зумы', !py ? false : pkgMiss === null ? null : !pkgMiss.length, !py ? 'не стоит' : pkgMiss === null ? 'проверяю…' : pkgMiss.length ? 'нет пакетов: ' + pkgMiss.join(', ') : 'есть', setup],
      ['Распознавание речи', 'паузы, дубли, субтитры', !whisperMissing(), whisperMissing() ? 'нет модели' : 'есть', setup],
      ['ffmpeg', 'звук, ускорение, B-roll', !!PLAT.which('ffmpeg'), PLAT.which('ffmpeg') ? 'есть' : 'нет', setup],
      ['Node.js', 'инструменты мозга', !!findNode(), findNode() ? 'есть' : 'нет', setup],
      ['Шрифты', 'вотермарка, субтитры', fontOk(), fontOk() ? 'есть' : 'нет', setup],
    ];
    // B-roll рисует ChatGPT через Codex, какой бы мозг ни был выбран (broll-ui.js: findCodex)
    if (expOn('broll')) { const cx = findCodex(), cl = cx && logged('codex'); out.push(['B-roll: ChatGPT', 'картинки перебивок через Codex', !!cl, !cx ? 'нет Codex' : cl ? 'стоит, вошёл' : 'нужен вход', setup]); }
    return out;
  }

  // 02.12 его слова про первый вид: «очень грязно выглядит, много текста, немного пугает… чтобы почище… сразу, чтобы всё понятно».
  // Сверху одна строка итога; в списке только имя и точка, для чего нужна вещь в подсказке строки; текст только у того, чего нет
  function paint() {
    const list = rows().filter((x) => !(x[0] === 'Связь с мозгом' && !ping));   // связь видна после проверки
    const bad = list.filter((x) => x[2] === false);
    rowsEl.textContent = '';
    const sum = document.createElement('div'); sum.className = 'st-sum' + (bad.length ? ' bad' : '');
    const sd = document.createElement('i'); sd.className = 'st-dot';
    const st = document.createElement('span'); st.textContent = bad.length ? 'Не хватает: ' + bad.length : 'Всё работает';
    sum.append(sd, st); rowsEl.appendChild(sum);
    for (const [nm, use, ok, stx, fix] of list) {
      const r = document.createElement('div'); r.className = 'st-row' + (ok === false ? ' bad' : ok ? ' ok' : ''); r.title = use;
      const top = document.createElement('div'); top.className = 'st-top';
      const dot = document.createElement('i'); dot.className = 'st-dot';
      const a = document.createElement('span'); a.className = 'nm'; a.textContent = nm;
      top.append(dot, a);
      if (ok !== true) { const b = document.createElement('span'); b.className = 'pr'; b.textContent = stx; top.appendChild(b); }
      r.appendChild(top);
      if (ok === false) { const u = document.createElement('small'); u.textContent = fix; r.appendChild(u); }
      rowsEl.appendChild(r);
    }
    // точка на ≡: только когда чего-то нет
    $('menuBtn').classList.toggle('st-warn', bad.length > 0);
  }
  window.statePaint = paint;   // смена мозга (setEngine) перерисовывает

  async function refresh() { await Promise.all([probePkgs(), engine === 'agy' ? probeAgyLogin() : null]); paint(); }

  $('openState').addEventListener('click', () => { $('menuMain').hidden = true; $('menuState').hidden = false; paint(); refresh(); });
  $('stateBack').addEventListener('click', () => { $('menuMain').hidden = false; $('menuState').hidden = true; });
  pingBtn.addEventListener('click', async () => {
    if (running || pingBtn.disabled) return;
    pingBtn.disabled = true; const was = pingBtn.textContent; pingBtn.textContent = 'Спрашиваю мозг… до минуты';
    try { const t = await askQuiet('Ответь одним словом: ок'); ping = { ok: /\S/.test(String(t)) }; }
    catch (e) { ping = { ok: false }; add('msg err', esc(String(e.message || e))); }
    pingBtn.disabled = false; pingBtn.textContent = was; paint();
  });
  setTimeout(refresh, 4000);   // после загрузки: точка на ≡, если чего-то нет
})();

// 02.12: меню без полосы прокрутки; где есть что листать ниже, низ гаснет (.menu.more в стилях)
(() => {
  const fade = (m) => m.classList.toggle('more', m.scrollHeight - m.scrollTop - m.clientHeight > 2);
  document.addEventListener('scroll', (e) => { const m = e.target; if (m.classList && m.classList.contains('menu')) fade(m); }, true);
  new MutationObserver((l) => { for (const r of l) { const m = r.target.closest && r.target.closest('.menu'); if (m && !m.hidden) fade(m); } })
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', () => { for (const m of document.querySelectorAll('.menu:not([hidden])')) fade(m); });
})();

/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Состояние» в AE (03.12.2026, его слова «Сделай всё тоже самое и для ae тоже»): как premiere-panel/js/state-ui.js, но строки
   под то, от чего зависят функции AE-панели. Проверки только по файлам; связь с мозгом только кнопкой (запрос до минуты, тратит лимит).
   Точка на ≡ появляется, только если чего-то не хватает.
   shortcut: вход в Claude/Codex/agy проверяется своей копией логики (как в Premiere state-ui.js); переносить в platform.js при следующей правке входа. */
(() => {
  'use strict';
  const { execFile } = require('child_process');
  const H = os.homedir(), WIN = process.platform === 'win32';
  const rowsEl = $('stateRows'), pingBtn = $('statePing');
  let pkgMiss = null, agyIn = null, ping = null;

  const PKGS = { PIL: 'pillow', faster_whisper: 'faster-whisper' };   // вотермарка, субтитры по голосу и голосовой ввод
  function probePkgs() {
    const py = PLAT.findPython && PLAT.findPython();
    if (!py) { pkgMiss = Object.values(PKGS); return Promise.resolve(); }
    return new Promise((res) => execFile(py, ['-c', 'import importlib.util as u;print(",".join(m for m in ' + JSON.stringify(Object.keys(PKGS)) + ' if u.find_spec(m) is None))'],
      { windowsHide: true, timeout: 20000 }, (err, out) => { pkgMiss = err ? Object.values(PKGS) : String(out).trim().split(',').filter(Boolean).map((m) => PKGS[m] || m); res(); }));
  }
  function probeAgyLogin() {   // вход agy лежит в диспетчере учётных данных Windows, файла нет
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
  const exeOf = (e) => (e === 'codex' ? findCodex() : e === 'agy' ? PLAT.findAgy() : findClaude());

  // [название, для чего, ok (true / false / null = не знаю), статус, подсказка при «нет»]
  function rows() {
    const exe = exeOf(engine), lg = exe ? logged(engine) : false, setup = 'Поставить: KE Studio → «Настройка»';
    const py = PLAT.findPython && PLAT.findPython(), deaf = !!AE.whisperMissing(), ff = !!PLAT.which('ffmpeg');
    return [
      ['Ключ Pro', 'все функции панели', licOk(), licOk() ? 'есть' : 'нет', 'KE Studio → «Получить Pro»'],
      [ENG_NAME[engine], 'чат, референс', !!exe && lg !== false, !exe ? 'не стоит' : lg === null ? 'стоит' : lg ? 'стоит, вошёл' : 'нужен вход', setup],
      ['Связь с мозгом', 'ответ на запрос', ping ? ping.ok : null, !ping ? 'не проверял' : ping.ok ? 'отвечает' : 'не отвечает', 'Проверь VPN и вход'],
      ['Python', 'субтитры по голосу, голос, вотермарка', !py ? false : pkgMiss === null ? null : !pkgMiss.length, !py ? 'не стоит' : pkgMiss === null ? 'проверяю…' : pkgMiss.length ? 'нет пакетов: ' + pkgMiss.join(', ') : 'есть', setup],
      ['Распознавание речи', 'субтитры по голосу, голосовой ввод', !deaf, deaf ? 'нет модели' : 'есть', setup],
      ['ffmpeg', 'превью стилей, голос, референс', ff, ff ? 'есть' : 'нет', setup],
      ['Node.js', 'связь мозга с After Effects', !!findNode(), findNode() ? 'есть' : 'нет', setup],
      ['Шрифты', 'вотермарка', fontOk(), fontOk() ? 'есть' : 'нет', setup],
    ];
  }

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
    $('menuBtn').classList.toggle('st-warn', bad.length > 0);
  }
  window.statePaint = paint;

  async function refresh() { await Promise.all([probePkgs(), engine === 'agy' ? probeAgyLogin() : null]); paint(); }

  $('openState').addEventListener('click', () => { $('menuMain').hidden = true; $('menuState').hidden = false; paint(); refresh(); });
  $('stateBack').addEventListener('click', () => { $('menuMain').hidden = false; $('menuState').hidden = true; });
  // shortcut: в AE нет тихого запроса (askQuiet Premiere): проверка идёт обычным запуском мозга с чистого листа, его ответ
  // из чата убирается (ошибки остаются), прошлый разговор возвращается. Сделать тихий запрос, если проверка станет частой.
  pingBtn.addEventListener('click', async () => {
    if (running || pingBtn.disabled) return;
    pingBtn.disabled = true; const was = pingBtn.textContent; pingBtn.textContent = 'Спрашиваю мозг… до минуты';
    const keep = sessionId, n0 = log.children.length;
    let meter = null; try { meter = localStorage.getItem(sKey('cc.meter')); } catch (e) {}   // счётчик контекста разговора не трогаем
    let code = -1;
    try { code = await runClaude('Ответь одним словом: ок. Инструменты не вызывай.', true); } catch (e) { add('msg err', esc(String(e.message || e))); }
    const fresh = Array.from(log.children).slice(n0);
    // -1 = не запустился (нет моста, ключа, Node или мозга): причина уже в чате, «Проверь VPN» тут не к месту
    ping = code === -1 ? null : { ok: code === 0 && fresh.some((el) => el.classList.contains('ai')) };
    for (const el of fresh) if (!el.classList.contains('err')) el.remove();
    sessionId = keep;
    try {
      if (keep) localStorage.setItem(sKey('cc.session'), keep); else localStorage.removeItem(sKey('cc.session'));
      if (meter !== null) localStorage.setItem(sKey('cc.meter'), meter); else localStorage.removeItem(sKey('cc.meter'));
    } catch (e) {}
    loadMeter();
    pingBtn.disabled = false; pingBtn.textContent = was; paint();
  });
  setTimeout(refresh, 4000);   // после загрузки: точка на ≡, если чего-то нет
})();

'use strict';
/* Заглушка для живого предпоказа панелей ClodexCut внутри KE Studio (17.11). Грузится первой в ui/demo/<pr|claudecut.ae>/index.html
   (вписывает build.js) и подменяет всё, чем панель достаёт до внешнего мира: Node (require), Adobe (__adobe_cep__), запуск программ.
   Сама панель не меняется ни одной строкой: тот же код, что в Premiere и After Effects, поэтому всё нажимается как настоящее.
   Модули панели (mcp/*.js) исполняются здесь же поверх этих заглушек: пресеты, подсказки и списки настоящие.
   🔴 Гарантии показа: ничего не запускается, не пишет на диск и не ходит в сеть (страница ещё и закрыта правилом connect-src 'none').
   Что видит человек: проект «Kirill Editor», на задачу нейросети приходит короткий ответ «это предпоказ».
   window.KE_DEMO_LOG — журнал обращений к «хосту» и «процессам» (читает проверка test/demo-gate.js). */
(function () {
  const ID = window.KE_DEMO === 'ae' ? 'ae' : 'pr';
  const MAC = /Mac/i.test(navigator.platform);
  const LOG = window.KE_DEMO_LOG = [];
  const note = (kind, what) => { LOG.push({ kind, what: String(what).slice(0, 140), at: Date.now() }); if (LOG.length > 600) LOG.shift(); };
  const PROJECT = 'Kirilleditor', SEQ = 'Reels 01';

  // ---- путь ----
  const pathMod = (() => {
    const norm = (p) => { p = String(p).replace(/\\/g, '/'); const drive = (p.match(/^[A-Za-z]:/) || [''])[0], rest = p.slice(drive.length), abs = rest.startsWith('/'), out = [];
      for (const s of rest.split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); } return drive + (abs ? '/' : '') + out.join('/'); };
    const isAbs = (p) => /^([\\/]|[A-Za-z]:)/.test(String(p));
    const m = {
      sep: '/', delimiter: MAC ? ':' : ';',
      join: (...a) => norm(a.filter((x) => x != null && x !== '').map(String).join('/')),
      resolve: (...a) => { let r = ''; for (const x of a) { const v = String(x == null ? '' : x); if (!v) continue; r = isAbs(v) ? v : r + '/' + v; } return norm(r || '/'); },
      normalize: (p) => norm(p),
      basename: (p, ext) => { const b = String(p).split(/[\\/]/).filter(Boolean).pop() || ''; return ext && b.endsWith(ext) ? b.slice(0, -ext.length) : b; },
      dirname: (p) => { const a = String(p).replace(/[\\/]+$/, '').split(/[\\/]/); a.pop(); return a.join('/') || '/'; },
      extname: (p) => { const b = String(p).split(/[\\/]/).pop() || '', i = b.lastIndexOf('.'); return i > 0 ? b.slice(i) : ''; },
      isAbsolute: isAbs,
      relative: (a, b) => { a = norm(a); b = norm(b); return b.startsWith(a + '/') ? b.slice(a.length + 1) : b; },
      parse: (p) => ({ base: m.basename(p), name: m.basename(p, m.extname(p)), ext: m.extname(p), dir: m.dirname(p), root: '/' }),
    };
    m.posix = m; m.win32 = m; return m;
  })();
  // ---- «диск» показа: только файлы самого показа (demo-files.js пишет build.js) ----
  const FILES = window.KE_DEMO_FILES || {};
  const HERE = pathMod.normalize(decodeURI(location.pathname).replace(/^\/(\w:)/, '$1').replace(/\/[^/]*$/, ''));
  const enoent = (p) => { const e = new Error("ENOENT: no such file or directory, open '" + p + "'"); e.code = 'ENOENT'; return e; };
  const relOf = (p) => { const s = pathMod.normalize(p).replace(/\/+$/, ''); if (s === HERE) return ''; return s.startsWith(HERE + '/') ? s.slice(HERE.length + 1) : null; };
  const entry = (p) => { const r = relOf(p); return r === null ? null : r === '' ? { d: 1 } : FILES[r] || null; };
  const T0 = 1794873600000;
  // превью стилей «свежее» самих стилей: панель не пытается их пересобирать через ffmpeg
  const stat = (p) => { const e = entry(p); if (!e) throw enoent(p); const t = T0 + (/(^|\/)thumbs\//.test(relOf(p) || '') ? 60000 : 0);
    return { size: e.s || 0, mtimeMs: t, mtime: new Date(t), isDirectory: () => !!e.d, isFile: () => !e.d, isSymbolicLink: () => false }; };
  function emitter(o) {
    const L = {}; o = o || {};
    o.on = o.addListener = (ev, fn) => { (L[ev] = L[ev] || []).push(fn); return o; };
    o.once = (ev, fn) => o.on(ev, function f(...a) { o.off(ev, f); fn(...a); });
    o.off = o.removeListener = (ev, fn) => { L[ev] = (L[ev] || []).filter((x) => x !== fn); return o; };
    o.removeAllListeners = () => { for (const k of Object.keys(L)) delete L[k]; return o; };
    o.emit = (ev, ...a) => { for (const fn of (L[ev] || []).slice()) { try { fn(...a); } catch (e) { console.error(e); } } return true; };
    return o;
  }
  const stream = () => emitter({ setEncoding() { return this; }, write() { return true; }, end() {}, pipe(x) { return x; }, destroy() {}, resume() { return this; }, pause() { return this; } });
  const fsMod = {
    constants: { X_OK: 1, W_OK: 2, R_OK: 4, F_OK: 0 },
    existsSync: (p) => !!entry(p),
    // правила и заметки мозга (*.md), которых в показе нет, читаются пустыми: по ним панель только собирает задание нейросети
    readFileSync: (p) => { const e = entry(p); if (e && !e.d && e.t !== undefined) return e.t; if (/\.md$/i.test(String(p))) return ''; throw enoent(p); },
    readdirSync: (p, o) => { const r = relOf(p); if (r === null || (r !== '' && !(FILES[r] && FILES[r].d))) { if (r === null) return []; throw enoent(p); } const pre = r ? r + '/' : '';
      const names = Object.keys(FILES).filter((k) => k.startsWith(pre) && k.length > pre.length && !k.slice(pre.length).includes('/')).map((k) => k.slice(pre.length));
      return o && o.withFileTypes ? names.map((n) => ({ name: n, isDirectory: () => !!FILES[pre + n].d, isFile: () => !FILES[pre + n].d })) : names; },
    statSync: stat, lstatSync: stat,
    realpathSync: (p) => pathMod.normalize(p), accessSync: (p) => { if (!entry(p)) throw enoent(p); },
    writeFileSync() {}, appendFileSync() {}, mkdirSync() {}, rmSync() {}, unlinkSync() {}, copyFileSync() {}, renameSync() {}, utimesSync() {}, cpSync() {},
    mkdtempSync: (p) => String(p) + 'demo', createWriteStream: () => stream(), createReadStream: () => stream(),
    watch: () => ({ close() {} }), watchFile() {}, unwatchFile() {},
    readFile: (p, a, cb) => setTimeout(() => (cb || a)(enoent(p)), 0), writeFile: (p, d, a, cb) => setTimeout(() => (cb || a)(null), 0),
    stat: (p, cb) => setTimeout(() => cb(enoent(p)), 0), unlink: (p, cb) => setTimeout(() => cb && cb(null), 0), mkdir: (p, a, cb) => setTimeout(() => (cb || a)(null), 0),
    promises: { readFile: (p) => Promise.reject(enoent(p)), writeFile: () => Promise.resolve(), mkdir: () => Promise.resolve(), stat: (p) => Promise.reject(enoent(p)), readdir: () => Promise.resolve([]), rm: () => Promise.resolve(), unlink: () => Promise.resolve(), access: (p) => Promise.reject(enoent(p)) },
  };
  const osMod = { homedir: () => '/demo/home', tmpdir: () => '/demo/tmp', platform: () => (MAC ? 'darwin' : 'win32'), release: () => 'demo', arch: () => 'x64', hostname: () => 'demo', cpus: () => [{}, {}, {}, {}], totalmem: () => 16e9, freemem: () => 8e9, EOL: '\n', userInfo: () => ({ username: 'demo' }), type: () => 'demo' };
  const hex = (n) => { let s = ''; for (let i = 0; i < n; i++) s += ((Math.random() * 256) | 0).toString(16).padStart(2, '0'); return s; };
  const cryptoMod = {
    randomBytes: (n) => ({ toString: () => hex(n) }), randomUUID: () => hex(4) + '-' + hex(2) + '-' + hex(2) + '-' + hex(2) + '-' + hex(6),
    createHash: () => { let s = ''; const h = { update: (d) => { s += String(d); return h; }, digest: () => { let a = 0, b = 0, out = ''; for (let i = 0; i < 16; i++) { for (const c of s) { a = (a * 31 + c.charCodeAt(0) + i) >>> 0; b = (b ^ a) >>> 0; } out += (b & 255).toString(16).padStart(2, '0'); } return out; } }; return h; },   // 02.12: одинаковые данные = одинаковый хэш (метка ника в вотермарке)
    createPublicKey: () => ({}), verify: () => true, sign: () => ({ toString: () => '' }),
  };
  const server = () => emitter({ listen(...a) { const cb = a.find((x) => typeof x === 'function'); if (cb) setTimeout(cb, 0); return this; }, close(cb) { if (cb) setTimeout(cb, 0); }, address: () => ({ port: 0, address: '127.0.0.1' }), unref() { return this; }, setTimeout() { return this; } });
  const request = () => { const r = emitter({ write() {}, end() { setTimeout(() => r.emit('error', Object.assign(new Error('предпоказ: сети нет'), { code: 'ENOTFOUND' })), 0); }, destroy() {}, setTimeout() { return r; }, abort() {} }); return r; };
  const netMod = { createServer: server, request, get: request, connect: request, Agent: function () {}, globalAgent: {} };

  // ---- «нейросеть» и прочие программы: ничего не запускается ----
  // 19.11: показ на английском, если KE Studio на английском (live.js кладёт clodex.lang = en до загрузки панели)
  let EN = false; try { EN = localStorage.getItem('clodex.lang') === 'en'; } catch (e) {}
  const APP = ID === 'ae' ? 'After Effects' : 'Premiere Pro';
  const ANSWER = EN ? 'This is a panel preview in KE Studio: your task went nowhere. In ' + APP + ' your AI answers here: ' + (ID === 'ae' ? 'adds subtitles, recreates a reference, builds graphics.' : 'removes pauses and takes, adds subtitles, zooms and music.')
    : ID === 'ae'
    ? 'Это предпоказ панели в KE Studio: задача никуда не ушла. В After Effects здесь ответит твоя нейросеть: поставит субтитры, повторит референс, соберёт графику.'
    : 'Это предпоказ панели в KE Studio: задача никуда не ушла. В Premiere Pro здесь ответит твоя нейросеть: уберёт паузы и дубли, поставит субтитры, зумы и музыку.';
  // 17.11 его слова: «пишешь „привет“, он бы тебе отвечал „привет“. Если „пока“ — „пока“… в остальных случаях шаблонной фразой, что это
  // просто предпоказ». Смотрим только последнюю строку того, что панель передала нейросети (выше в задании идут её служебные правила)
  const REPLIES = EN ? [
    [/^(привет|hello|hi|hey|hiya)[\s!.,)]*$/i, "Hi! I'm the panel's AI. This is a preview, so I'll answer for real in " + APP + '.'],
    [/^(пока|bye|goodbye|see you)[\s!.,)]*$/i, 'Bye! See you in ' + APP + '.'],
    [/^(спасибо|thanks|thank you|thx)[\s!.,)]*$/i, "You're welcome!"],
    [/^(how are you|what's up|whats up)[\s?!.,)]*$/i, "Great, waiting for real tasks. This is a preview, I'll start editing in the app."],
    [/^(who are you|what can you do)[\s?!.,)]*$/i, ANSWER.replace('This is a panel preview in KE Studio: your task went nowhere. ', "I'm the ClodexCut panel's AI. ")],
  ] : [
    [/^(привет|приветик|здравствуй(те)?|хай|здарова|салют|hello|hi|hey)[\s!.,)]*$/i, 'Привет! Я нейросеть панели. Здесь предпоказ, поэтому по-настоящему отвечу уже в ' + (ID === 'ae' ? 'After Effects' : 'Premiere Pro') + '.'],
    [/^(пока|до свидания|до встречи|бай|bye|goodbye)[\s!.,)]*$/i, 'Пока! Увидимся в ' + (ID === 'ae' ? 'After Effects' : 'Premiere Pro') + '.'],
    [/^(спасибо|благодарю|спс|thanks|thank you)[\s!.,)]*$/i, 'Пожалуйста!'],
    [/^(как дела|как ты|что нового)[\s?!.,)]*$/i, 'Отлично, жду настоящих задач. Это предпоказ, монтировать начну в программе.'],
    [/^(кто ты|ты кто|что ты умеешь|что умеешь)[\s?!.,)]*$/i, ANSWER.replace('Это предпоказ панели в KE Studio: задача никуда не ушла. ', 'Я нейросеть панели ClodexCut. ')],
  ];
  const replyTo = (text) => { const last = String(text || '').trim().split('\n').filter((l) => l.trim()).pop() || ''; const hit = REPLIES.find(([re]) => re.test(last.trim())); return hit ? hit[1] : ANSWER; };
  const DEMO_ERR = () => Object.assign(new Error(EN ? 'This is a preview: the button works in the real app' : 'Это предпоказ: в самой программе кнопка сработает'), { code: 'DEMO' });
  function fakeChild(cmd, args) {
    note('spawn', pathMod.basename(String(cmd)) + ' ' + (args || []).slice(0, 2).join(' '));
    const child = emitter({ pid: 4242, killed: false, stdin: stream(), stdout: stream(), stderr: stream(), kill() { child.killed = true; }, unref() {}, ref() {} });
    let asked = ''; child.stdin.end = (data) => { asked = String(data || ''); }; child.stdin.write = (data) => { asked += String(data || ''); return true; };
    const a = (args || []).map(String), codex = a[0] === 'exec', agy = a.includes('--input-format'), one = a.includes('json') && !a.includes('stream-json') && !codex;
    const say = () => {
      // без session_id и thread.started: показ не «продолжает прошлый разговор» при следующем открытии
      const text = replyTo(asked);
      for (const id of Object.keys(CUT)) if ((asked + ' ' + a.join(' ')).includes(id)) CUT[id] = true;
      if (codex) child.stdout.emit('data', JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text } }) + '\n');
      else if (agy) child.stdout.emit('data', JSON.stringify({ event: 'result', result: { status: 'SUCCESS', response: text } }) + '\n');   // 02.12 Antigravity (agy)
      else if (one) child.stdout.emit('data', JSON.stringify({ is_error: false, result: '[]' }) + '\n');
      else child.stdout.emit('data', JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }) + '\n');
      child.stdout.emit('end'); child.emit('exit', 0, null); child.emit('close', 0, null);
    };
    const agent = /claude|codex|agy/i.test(String(cmd));
    setTimeout(agent ? say : () => { child.emit('error', DEMO_ERR()); child.emit('close', 1, null); }, agent ? 700 : 60);
    return child;
  }
  const fakeExec = (cmd, args, opts, cb) => { note('exec', pathMod.basename(String(cmd))); const done = [args, opts, cb].find((x) => typeof x === 'function'); const c = emitter({ pid: 4243, kill() {}, stdin: stream(), stdout: stream(), stderr: stream() }); if (done) setTimeout(() => done(DEMO_ERR(), '', ''), 60); return c; };
  const cpMod = { spawn: fakeChild, execFile: fakeExec, exec: (cmd, o, cb) => fakeExec(cmd, [], o, cb), execFileSync: (c) => { note('execSync', c); throw DEMO_ERR(); }, execSync: (c) => { note('execSync', c); throw DEMO_ERR(); }, spawnSync: (c) => { note('spawnSync', c); return { status: 1, stdout: '', stderr: '', error: DEMO_ERR() }; }, fork: fakeChild };

  // ---- «хост» Adobe: ответы на chk_* (Premiere), cc_* и cct_* (After Effects). Чего нет в таблице, отвечает пустым объектом ----
  const st = { safezone: false, watermark: null };
  // 03.12 его слова: «если что-то поменять немножечко… выдаст там паузы, секвенции не порезанные… ничего не было красненького».
  // Пачка «Все открытые»: после ответа нейросети панель сверяет таймлайн (batch_list). Reels 01 уже порезан (есть что делать субтитрам и зумам),
  // Reels 02 исходник: «порезан» только для первой сверки после ответа, дальше снова исходник, и показ можно запускать ещё раз
  const CUT = { 'seq-002': false }, seqName = (id) => (id === 'seq-002' ? 'Reels 02' : SEQ);
  const cutOnce = (id) => { if (!(id in CUT)) return true; if (CUT[id] === true) CUT[id] = Date.now(); return CUT[id] !== false && Date.now() - CUT[id] < 300; };   // 300 мс: опрос шапки мог съесть отметку раньше сверки
  const seqItem = (id, sequence, media, dur) => (cutOnce(id) ? { project: PROJECT + '.prproj', sequence, id, media, duration_s: Math.round(dur * 0.72 * 10) / 10, pieces: 14, drafts: 0, zooms: 0 }
    : { project: PROJECT + '.prproj', sequence, id, media, duration_s: dur, pieces: 1, drafts: 0, zooms: 0 });
  const HOST = window.KE_DEMO_HOST = ID === 'pr' ? {
    active: () => ({ project: PROJECT + '.prproj', sequence: SEQ, id: 'seq-001', safezone: st.safezone, watermark: st.watermark, is_draft: false }),
    status: { open_projects: [{ name: PROJECT + '.prproj', path: '/demo/' + PROJECT + '.prproj', active: true }] },
    batch_list: () => ({ items: [seqItem('seq-001', SEQ, '/demo/C0001.MP4', 58), seqItem('seq-002', 'Reels 02', '/demo/C0002.MP4', 58)] }),
    caption_targets: { projects: [{ project: PROJECT + '.prproj', path: '/demo/' + PROJECT + '.prproj', sequences: [{ id: 'seq-001', name: SEQ, dur: 42.5, pieces: 1, timebase: 30 }] }] },
    safezone: () => ({ on: (st.safezone = !st.safezone) }),
    proj_sel: { items: [] },   // 19.11 «Синхрон»: в показе в окне Project ничего не выделено, панель сама просит выделить
    watermark: (a) => (a && a.kind && a.kind !== 'state' ? { on: (st.watermark = a.kind === 'off' ? null : a.kind), track: 'V3' } : { on: st.watermark, track: 'V3' }),
    gfx_where: { sequence: SEQ, id: 'seq-001', at: 0, project_dir: '/demo', selected: null }, gfx_insert: { track: 'V4', at: 0 }, gfx_replace: { track: 'V4', at: 0 }, gfx_mogrt: { track: 'V4', at: 0 },
    raw_media: { media: [], groups: [], length: 0, multicam: false }, music_lock: {}, label: {}, trim_playhead: {}, add_edit: {}, seek: {},
    speed_export: { id: 'seq-001', name: SEQ, project_dir: '/demo' }, import_style: { imported: true, style: '' }, pieces: { pieces: [] },
    collect: { out: '', ok: true, sequences: -1, errors: [], masks: 0, dropped: [] },
  } : {
    active: () => ({ project: PROJECT + '.aep', comp: SEQ, id: 1, w: 1080, h: 1920, fps: 30, duration: 42.5, layers: 12, time: 0, safezone: st.safezone }),
    safezone: () => ({ on: (st.safezone = !st.safezone) }),
    fonts: { fonts: [] }, captions: { made: 12, preset: '', removed: 0, controls: true, comp: SEQ }, style_from_selected: {}, preview: {},
    // инструменты (cct_*): действие «выполнено», панель показывает то же, что в After Effects
    watermark: (a) => (a && a.kind && a.kind !== 'state' ? { on: (st.watermark = a.kind === 'off' ? null : a.kind), onTag: (st.wmTag = a.tag || '') } : { on: st.watermark, onTag: st.wmTag, comp: SEQ, w: 1080, h: 1920 }),   // 03.12: метка ника, как у AE
    ease_read: { bez: [0.25, 0.1, 0.25, 1] }, glass: { w: 1080, h: 1920 }, active_proj: { dir: '/demo' },
  };
  function hostAnswer(code) {
    const c = String(code), m = c.match(/\b(chk|cct|cc)_(\w+)\s*\(([\s\S]*)\)\s*;?\s*$/), name = m ? m[2] : '';
    note('host', name || c.slice(0, 30));
    if (!m) return /chkBrollLoad/.test(c) ? 'ok' : 'true';
    let args = {}; try { args = JSON.parse(JSON.parse(m[3])); } catch (e) {}
    const a = HOST[name];
    try { if (typeof a === 'function') return JSON.stringify(a(args)); if (a !== undefined) return JSON.stringify(a); } catch (e) {}
    return m[1] === 'cct' ? '{"done":1}' : '{}';
  }

  // ---- модули панели ----
  const ok = (v) => Promise.resolve(v);
  const platformMod = {
    MAC, PYTHON: MAC ? 'python3' : 'python', which: () => null, findPython: () => '/demo/python', findClaude: () => '/demo/claude', findCodex: () => '/demo/codex', findAgy: () => '/demo/agy', findNode: () => '/demo/node',
    killTree() {}, openFile() {}, brainDir: (ext) => pathMod.normalize(ext), spawnProtected: fakeChild, execFileProtected: fakeExec,
    ffSpawn: fakeChild, ffExecFile: fakeExec,   // 20.11: панели зовут ffmpeg через них (platform.js), без них показ падал
    brainEnv: (e) => Object.assign({}, e), agyEnv: (e) => Object.assign({}, e), agyHome: (e) => Object.assign({}, e), claudeEnv: (e) => Object.assign({}, e), agyRealHome: () => ({}), agyProxy: () => '', winProxy: () => '', scrub: (t) => String(t || ''), agyNet: () => false,   // 03.12: новые из platform.js (прокси нейросети); без brainEnv чат показа молчал
    netTrouble: () => false, probe: () => ok({ direct: 'да', via: 'прокси не задан', ok: true }), netReport: () => ok({ line: ANSWER, file: '', ok: true }),
  };
  const licenseCore = { PUB: '', pem: (x) => String(x), machine: () => ({ code: 'DEMO0-DEMO0', id: 'demo' }), check: () => ({ ok: true, id: 1 }), revoked: () => false };
  // шаги монтажа в показе: тот же ход, что в Premiere, с правдоподобным итогом
  const demoPipe = () => new Proxy({
    clipInfo: () => ok({ id: 'seq-001', sequence: SEQ, media: '/demo/C0001.MP4', duration_s: 42.5 }), prepare: () => ok({}), transcribe: () => ok({ words: '' }),
    cutPauses: (seq) => ok({ sequence: seqName(seq), before_s: 58, after_s: 41, pieces: 14, breaths: 0, cuts_missed: [], backup: '', checks: null }),
    transcript: () => ok(EN ? 'Hi. This is a panel preview.' : 'Привет. Это предпоказ панели.'), draftChecks: () => ok(null), addZooms: (seq) => ok({ sequence: seqName(seq), zooms: 6, track: 'V2', scale: 130, faces_found: 1 }),
    relocate: () => ok({}),
    readCaptions: () => ok(ID === 'pr' && window.KE_PR_TOUR_CHECK ? [{ id: 'seq-001', sequence: SEQ, project: PROJECT }] : []),
    timelineChecks: () => ok({ end: 42.5, places: ID === 'pr' && window.KE_PR_TOUR_CHECK ? [
      { t: 8.4, tc: '0:08:12', kind: 'gap', label: EN ? 'Gap between clips' : 'Дыра между клипами', why: EN ? '12 frames' : '12 кадров' }
    ] : [] }),
    gateChecks: () => ok({ places: [], notes: [] }),
    fixCaptions: () => ok({ done: [], skip: [] }), timelineTranscript: () => ok(''),
  }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && k !== 'then' ? () => ok({}) : undefined) });
  const demoAe = () => new Proxy({
    transcript: () => ok(EN ? 'Hi. This is a panel preview.' : 'Привет. Это предпоказ панели.'), words: null,
    captions: (comp, presetId) => ok({ made: 12, preset: presetId || '', removed: 0, controls: true, comp: SEQ }), fromSrt: (comp, presetId) => ok({ made: 12, preset: presetId || '', removed: 0, controls: true, comp: SEQ }),
  }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && k !== 'then' ? () => ok({}) : undefined) });
  // что подменить в настоящем модуле после загрузки (сам модуль исполняется поверх заглушек)
  const PATCH = {
    'mcp/pipeline.js': (m) => (ID === 'pr' ? Object.assign(m, { makePipeline: demoPipe, killKids() {}, whisperMissing: () => '' })
      : Object.assign(m, { makeAe: demoAe, BUILD: false, PRESETS: pathMod.join(HERE, 'presets'), savePreset: (p) => (p && p.id) || 'demo', restyle: () => ok({ comp: SEQ, made: 12 }) })),
    'pp/mcp/pipeline.js': (m) => Object.assign(m, { makePipeline: demoPipe, killKids() {}, whisperMissing: () => '' }),   // 01.12: в предпоказе нет модели Whisper на диске, а «Запустить» должен пройти без красной ошибки
    'mcp/music.js': (m) => Object.assign(m, { roots: () => [], pick: () => ok({ ps: { sequence: SEQ }, picks: [], an: [], about: '' }) }),
    'mcp/gfx.js': (m) => Object.assign(m, { previews: () => ok({}), finalRender: () => Promise.reject(DEMO_ERR()), ensureBundle: () => ok(null) }),
  };
  // запасные версии, если настоящий модуль в показе не загрузился
  const FALLBACK = {
    'mcp/pipeline.js': () => (ID === 'pr' ? { makePipeline: demoPipe, STYLE_FILE: '', CHECK_RE: /$^/, timecode: (s) => { s = Math.max(0, +s || 0); const f = (n) => String(Math.floor(n)).padStart(2, '0'); return f(s / 3600) + ':' + f(s / 60 % 60) + ':' + f(s % 60) + ':' + f(s % 1 * 30); }, killKids() {}, whisperMissing: () => '' }
      : { makeAe: demoAe, presets: () => [], preset: () => ({}), savePreset: () => 'demo', group: () => [], lines: () => [], parseSrt: () => [], restyle: () => ok({ comp: SEQ, made: 12 }), WORK: '/demo/work', PRESETS: pathMod.join(HERE, 'presets'), MINE: '/demo/mine', BUILD: false }),
    'mcp/prompts.js': () => ({ SYSTEM_PROMPT: '', TEXT_RULES: '02_Процессы/Правила текста субтитров.md', batchNote: () => '', ACTIONS: { takes: { label: 'Дубли', prompt: '', tool: '' }, cut: { label: 'Паузы', prompt: '', tool: '' }, subs: { label: 'Субтитры', prompt: '', tool: '' }, takesSubs: { label: 'Дубли + субтитры', prompt: '', tool: '' }, all: { label: 'Паузы + дубли + субтитры', prompt: '', tool: '' } } }),
    'mcp/music.js': () => ({ LIB: '/demo/music', COLORS: [['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']], roots: () => [], pick: () => ok({ ps: { sequence: SEQ }, picks: [], an: [], about: '' }), spec: () => ({}), log() {} }),
    'mcp/gfx.js': () => ({ ENTERS: [], ENTER_NAMES: {}, previews: () => ok({}), finalRender: () => Promise.reject(DEMO_ERR()), parseLines: (t) => String(t || '').split('\n').filter(Boolean).map((text) => ({ text })), mogrtArgs: () => ({}), formOf: () => null, spec: () => ({}), ensureBundle: () => ok(null), REMOTION: '' }),
    'js/host-bridge.js': () => (evaluate) => ({ run: (code) => new Promise((res) => evaluate(code, res)), state: () => ({ busy: false, blocked: false }) }),
  };
  const generic = () => { const fn = function () { return px; }; const px = new Proxy(fn, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : px), apply: () => px, construct: () => px }); return px; };
  // 30.11 его слова: «на сайте точно такая же проблема с субтитрами»: на сайте (http) адрес file:/// браузер не открывает, плитки стилей были пустые
  const toUrl = (p) => (/^https?:$/.test(location.protocol) ? location.origin + '/' + pathMod.normalize(p).replace(/^\//, '').split('/').map(encodeURIComponent).join('/')
    : 'file:///' + pathMod.normalize(p).replace(/^\//, '').split('/').map((s, i) => (i === 0 && /^[A-Za-z]:$/.test(s) ? s : encodeURIComponent(s))).join('/'));
  const B = { from: (x) => { const s = typeof x === 'string' ? x : ''; return { toString: () => s, length: s.length, byteLength: s.length }; }, isBuffer: () => false, concat: () => B.from(''), alloc: () => B.from(''), byteLength: (s) => new Blob([String(s)]).size };
  const MODS = { fs: fsMod, path: pathMod, os: osMod, crypto: cryptoMod, http: netMod, https: netMod, net: netMod, tls: netMod, child_process: cpMod,
    url: { pathToFileURL: (p) => ({ href: toUrl(p), toString: () => toUrl(p) }), fileURLToPath: (u) => decodeURI(String(u).replace(/^file:\/\/\/?/, '')), URL: window.URL, parse: (u) => new URL(u, 'file:///') },
    events: function () { return emitter({}); }, util: { promisify: (f) => (...a) => new Promise((res, rej) => f(...a, (e, v) => (e ? rej(e) : res(v)))), inspect: (x) => String(x), format: (...a) => a.join(' ') },
    zlib: { gunzipSync: () => ({ toString: () => '' }), gzipSync: (x) => x }, readline: { createInterface: () => emitter({ close() {} }) },
    assert: Object.assign((x) => { if (!x) throw new Error('assert'); }, { ok() {}, strictEqual() {}, deepStrictEqual() {} }), stream: generic(), buffer: { Buffer: B } };
  const cache = {};
  const makeRequire = (fromDir) => (name) => {
    const n = String(name);
    if (MODS[n.replace(/^node:/, '')]) return MODS[n.replace(/^node:/, '')];
    let abs = n.startsWith('.') ? pathMod.resolve(fromDir, n) : pathMod.normalize(n);
    if (!/\.(js|json)$/.test(abs)) abs += '.js';
    if (/platform\.js$/.test(abs)) return platformMod;
    if (/license-core\.js$/.test(abs)) return licenseCore;
    if (/proxy-https\.js$/.test(abs)) return () => ({});
    const rel = relOf(abs), key = rel || abs;
    if (key in cache) return cache[key];
    const f = rel && FILES[rel];
    if (f && f.t !== undefined) {
      if (/\.json$/.test(rel)) { try { return (cache[key] = JSON.parse(f.t)); } catch (e) {} }
      else {
        try {
          const module = { exports: {} }; cache[key] = module.exports;
          new Function('module', 'exports', 'require', '__dirname', '__filename', 'process', 'Buffer', 'global', f.t)(module, module.exports, makeRequire(pathMod.dirname(abs)), pathMod.dirname(abs), abs, window.process, B, window);
          return (cache[key] = PATCH[rel] ? PATCH[rel](module.exports) || module.exports : module.exports);
        } catch (e) { note('modfail', rel + ': ' + e.message); delete cache[key]; }
      }
    }
    const short = rel || (abs.match(/((?:pp\/)?(?:mcp|js|scripts\/sbor)\/[\w.-]+\.js)$/) || [])[1];
    if (short && FALLBACK[short]) return (cache[key] = FALLBACK[short]());
    note('require', rel || abs);
    return (cache[key] = generic());
  };
  window.process = { platform: MAC ? 'darwin' : 'win32', env: {}, argv: [], versions: { node: '20.0.0' }, pid: 1, cwd: () => HERE, on() {}, once() {}, nextTick: (f, ...a) => setTimeout(() => f(...a), 0), hrtime: () => [0, 0], exit() {}, execPath: '/demo/node' };
  window.require = makeRequire(pathMod.join(HERE, 'js'));
  window.__dirname = pathMod.join(HERE, 'js'); window.__filename = pathMod.join(HERE, 'js', 'main.js');
  window.Buffer = B; window.global = window;
  window.__adobe_cep__ = {
    evalScript: (code, cb) => { const out = hostAnswer(code); if (cb) setTimeout(() => cb(out), 25); },   // отвечаем всегда: иначе мост Premiere встаёт «не отвечает»
    getHostEnvironment: () => JSON.stringify({ appName: ID === 'ae' ? 'AEFT' : 'PPRO', appVersion: '26.0', appLocale: 'ru_RU', appId: ID === 'ae' ? 'AEFT' : 'PPRO', appSkinInfo: { panelBackgroundColor: { color: { red: 18, green: 18, blue: 22, alpha: 255 } }, baseFontSize: 12 } }),
    getSystemPath: () => HERE, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, requestOpenExtension() {}, closeExtension() {}, getExtensionId: () => 'demo', getScaleFactor: () => 1, setScaleFactorChangedHandler() {},
    invokeSync: () => '', invokeAsync: (a, b, cb) => cb && setTimeout(() => cb(''), 0), registerKeyEventsInterest() {}, getCurrentApiVersion: () => JSON.stringify({ major: 11, minor: 0, micro: 0 }), getHostCapabilities: () => '{}', openURLInDefaultBrowser() {},
  };
  // окна выбора файлов в показе «отменены»; наружу из показа не уходим
  window.cep = { util: { openURLInDefaultBrowser() {} }, process: {}, fs: { showOpenDialogEx: () => ({ data: [], err: 0 }), showOpenDialog: () => ({ data: [], err: 0 }), showSaveDialogEx: () => ({ data: '', err: 0 }), readFile: () => ({ data: '', err: 1 }), writeFile: () => ({ err: 0 }), stat: () => ({ err: 1 }), makedir: () => ({ err: 0 }) } };
  window.open = () => null;
  // Premiere начинает опрос «хоста» с первого нажатия в панели: в показе делаем его сами, чтобы сразу был виден подключённый проект
  if (ID === 'pr') addEventListener('load', () => setTimeout(() => { try { document.dispatchEvent(new Event('pointerdown', { bubbles: true })); } catch (e) {} }, 250));
  // 17.11 его слова: «подсказка быть, типа напиши привет… чтобы человек с большей вероятностью попал на заготовленный ответ».
  // Панель сама переписывает подсказку чата (ширина поля, Claude/Codex, перевод): в показе держим свою, остальные записи пропускаем.
  // shortcut: подсказка на языке KE Studio (ru или en), при смене языка в меню самой панели не меняется; другие языки показа: дописать
  addEventListener('DOMContentLoaded', () => {
    const inp = document.getElementById('input'); if (!inp) return;
    const HINT = EN ? 'Try it: type "hello"' : 'Попробуй: напиши «привет»', set = inp.setAttribute.bind(inp);
    set('placeholder', HINT);
    Object.defineProperty(inp, 'placeholder', { get: () => HINT, set() {}, configurable: true });
    inp.setAttribute = (a, v) => (String(a).toLowerCase() === 'placeholder' ? undefined : set(a, v));
  });
  // 03.12 (его слова выше): в показе нет ошибок. Что панель всё же покрасила (кнопка, которой в показе нечего делать, «Делать нечего»,
  // строка статуса графики и вотермарки), заменяем спокойной строкой «это предпоказ»: человек не должен думать, что сломалось
  const CALM = EN ? 'This is a preview: in ' + APP + ' this works for real.' : 'Это предпоказ: в ' + APP + ' это сработает по-настоящему.';
  const calm = (el) => {
    if (el.classList.contains('msg')) { el.className = 'msg ai done'; el.textContent = CALM; return; }
    el.classList.remove('err'); if (el.textContent.trim()) el.textContent = CALM;
  };
  const sweep = (n) => { if (n.nodeType !== 1) return; if (n.classList.contains('err')) calm(n); n.querySelectorAll('.err').forEach(calm); };
  addEventListener('DOMContentLoaded', () => {
    sweep(document.body);
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'attributes') sweep(m.target); else m.addedNodes.forEach(sweep); } })
      .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  // «Сначала» в KE Studio: вернуть показ к виду первого открытия (настройки настоящей панели в программе это не трогает)
  window.KE_DEMO_RESET = () => { try { const re = ID === 'ae' ? /^cc\./ : /^chk\./; for (const k of Object.keys(localStorage)) if (re.test(k) || k === 'clodex.lang') localStorage.removeItem(k); } catch (e) {} };
})();

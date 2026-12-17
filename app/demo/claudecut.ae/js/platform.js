/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
/* Windows и Mac в одном месте (15.11.2026, пробная сборка для Mac). Общий для обеих панелей: правится здесь,
 * копия в ae-panel/js/platform.js (как look-x.js, тест dev/i18n.test.js сверяет копии).
 * На Windows всё как было: те же пути и программы, что раньше стояли прямо в main.js. */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');

const MAC = process.platform === 'darwin';
const EXE = MAC ? '' : '.exe';

// Программы из «Терминала» (Homebrew, установщик Claude) приложение на Mac в PATH не видит: дописываем
if (MAC) {
  const add = ['/opt/homebrew/bin', '/usr/local/bin', path.join(os.homedir(), '.local', 'bin'), '/usr/bin', '/bin'];
  const have = (process.env.PATH || '').split(':');
  process.env.PATH = have.concat(add.filter((d) => !have.includes(d))).join(':');
  // 16.11 его снимок с Mac: Codex из панели «error sending request for url (https://chatgpt.com/…)», а в Терминале работает.
  // Предположение (на его Mac не подтверждено, ждём отчёт svyaz.txt): программа из Dock не видит прокси VPN — ни переменных из
  // ~/.zshrc, ни системного прокси. Берём оттуда, если своих нет. Вреда нет: без прокси ничего не меняется.
  // 17.11 проверка: zsh при загрузке модуля мог подвесить панель и запускался в каждом процессе MCP. Теперь его ответ помнится
  // 10 минут в ~/.clodexcut/net-env.json, а зависший zsh убивается наверняка (SIGKILL через 3 с)
  try {
    const { execFileSync } = require('child_process');
    const K = ['HTTPS_PROXY', 'HTTP_PROXY', 'ALL_PROXY', 'NO_PROXY'];
    if (!K.some((k) => process.env[k] || process.env[k.toLowerCase()])) {
      const memo = path.join(os.homedir(), '.clodexcut', 'net-env.json');
      let got = null;
      try { const j = JSON.parse(fs.readFileSync(memo, 'utf8')); if (Date.now() - j.at < 600000) got = j.env; } catch (e) {}
      if (!got) {
        let sh = '';
        try { sh = execFileSync('/bin/zsh', ['-lic', 'env'], { encoding: 'utf8', timeout: 3000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { sh = (e && e.stdout) || ''; }
        got = {};
        for (const line of String(sh).split('\n')) { const m = line.match(/^([A-Za-z_]+)=(.+)$/); if (m && K.includes(m[1].toUpperCase())) got[m[1].toUpperCase()] = m[2]; }
        try { fs.mkdirSync(path.dirname(memo), { recursive: true }); fs.writeFileSync(memo, JSON.stringify({ at: Date.now(), env: got })); } catch (e) {}
      }
      for (const k of K) if (got[k]) process.env[k] = got[k];
      if (!process.env.HTTPS_PROXY && !process.env.ALL_PROXY) {
        const sc = execFileSync('/usr/sbin/scutil', ['--proxy'], { encoding: 'utf8', timeout: 3000 });
        const v = (k) => (sc.match(new RegExp('\\b' + k + ' : (\\S+)')) || [])[1];
        const url = (p, s) => v(p + 'Enable') === '1' && v(p + 'Proxy') && v(p + 'Port') ? s + '://' + v(p + 'Proxy') + ':' + v(p + 'Port') : '';
        const px = url('HTTPS', 'http') || url('HTTP', 'http') || url('SOCKS', 'socks5h');
        if (px) { process.env.HTTPS_PROXY = process.env.HTTP_PROXY = px; process.env.NO_PROXY = process.env.NO_PROXY || '127.0.0.1,localhost,::1'; }
      }
    }
  } catch (e) {}
}

// Первый файл name в PATH (на Windows с .exe)
function which(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    const p = dir && path.join(dir, name + EXE);
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}
const first = (list) => list.find((p) => p && fs.existsSync(p)) || null;

// Python панели (17.11). Один и тот же в панели, в проверке KE Studio и в задании на установку: раньше панель на Mac звала
// `python3` (системный 3.9 от Apple), а пакеты ставились в `python3.11` из Homebrew — numpy и Whisper «не находились».
// Порядок версий: 3.11 (на нём всё проверено), 3.12, 3.10, 3.13 (mediapipe под него может не быть)
function findPython() {
  const V = ['3.11', '3.12', '3.10', '3.13'];
  if (MAC) {
    const dirs = ['/opt/homebrew/bin', '/usr/local/bin', path.join(os.homedir(), '.local', 'bin')];
    for (const v of V) {
      const hit = first(dirs.map((d) => path.join(d, 'python' + v)).concat('/Library/Frameworks/Python.framework/Versions/' + v + '/bin/python' + v)) || which('python' + v);
      if (hit) return hit;
    }
    return null;   // /usr/bin/python3 не берём: это заглушка Apple (3.9 или окно «установите инструменты»)
  }
  const L = process.env.LOCALAPPDATA || '', PF = process.env.ProgramFiles || 'C:\\Program Files';
  for (const v of V) {
    const n = 'Python' + v.replace('.', ''), hit = first([path.join(L, 'Programs', 'Python', n, 'python.exe'), path.join(PF, n, 'python.exe'), path.join('C:\\', n, 'python.exe')]);
    if (hit) return hit;
  }
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {   // свой Python в PATH; ярлык магазина Windows (WindowsApps) не Python
    const p = dir && !/WindowsApps/i.test(dir) && path.join(dir, 'python.exe');
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

function findClaude() {
  const local = path.join(os.homedir(), '.local', 'bin', 'claude' + EXE);
  if (fs.existsSync(local)) return local;
  if (MAC) return first(['/opt/homebrew/bin/claude', '/usr/local/bin/claude']) || which('claude');
  const root = path.join(process.env.APPDATA || '', 'Claude', 'claude-code');
  const found = [];
  try {
    for (const ver of fs.readdirSync(root))
      for (const sub of fs.readdirSync(path.join(root, ver))) {
        const exe = path.join(root, ver, sub, 'claude.exe');
        if (fs.existsSync(exe)) found.push({ ver, exe });
      }
  } catch (e) {}
  const num = (v) => v.split('.').map((n) => n.padStart(6, '0')).join('.');
  found.sort((a, b) => (num(a.ver) < num(b.ver) ? 1 : -1));
  return found.length ? found[0].exe : null;
}

function findCodex() {
  if (MAC) {
    // 15.11 его Mac: «не нашёл codex.exe, хотя Codex включён». Где лежит codex у приложения Codex/ChatGPT на Mac, не проверено:
    // ищем в PATH, Homebrew, npm, ~/.codex, ~/.local и внутри приложений (Contents, до 4 уровней)
    const home = os.homedir();
    const hit = which('codex') || first(['/opt/homebrew/bin/codex', '/usr/local/bin/codex', path.join(home, '.local', 'bin', 'codex'),
      path.join(home, '.codex', 'bin', 'codex'), path.join(home, '.npm-global', 'bin', 'codex'), '/Applications/Codex.app/Contents/Resources/codex',
      '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex']);   // 17.11: так лежит на его Mac
    if (hit) return hit;
    const scan = (dir, depth) => {
      if (depth < 0) return null;
      let list = []; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return null; }
      for (const d of list) if (d.isFile() && d.name === 'codex') { const p = path.join(dir, d.name); try { fs.accessSync(p, fs.constants.X_OK); return p; } catch (e) {} }
      for (const d of list) if (d.isDirectory() && !/\.(lproj|framework)$|^_CodeSignature$/.test(d.name)) { const r = scan(path.join(dir, d.name), depth - 1); if (r) return r; }
      return null;
    };
    for (const app of ['Codex.app', 'ChatGPT.app']) for (const root of ['/Applications', path.join(home, 'Applications')]) {
      const r = scan(path.join(root, app, 'Contents'), 6); if (r) return r;
    }
    return null;
  }
  // 12.12 его: «запускатель использует старый Codex 0.167, а Astra появилась позже, приложение обновилось до 0.177.1».
  // Приложение Codex из Магазина Windows держит свежий codex.exe в WindowsApps, а в LOCALAPPDATA остаётся старый: берём самый новый файл из всех
  const root = path.join(process.env.LOCALAPPDATA || '', 'OpenAI', 'Codex', 'bin'), store = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'WindowsApps');
  const cands = [];
  try { for (const d of fs.readdirSync(root)) cands.push(path.join(root, d, 'codex.exe')); } catch (e) {}
  try { for (const d of fs.readdirSync(store)) if (/^OpenAI\.Codex_/.test(d)) cands.push(path.join(store, d, 'app', 'resources', 'codex.exe')); } catch (e) {}
  let best = null;
  for (const exe of cands) { let t = 0; try { t = fs.statSync(exe).mtimeMs; } catch (e) {} if (t && (!best || t > best.t)) best = { exe, t }; }
  // 17.11: Codex, поставленный официальным установщиком без программы Codex Desktop (KE Studio «Поставить»)
  return best ? best.exe : first([path.join(os.homedir(), '.codex', 'bin', 'codex.exe'), path.join(os.homedir(), '.local', 'bin', 'codex.exe')]) || which('codex');
}

// 02.12 третий мозг Antigravity (его «встраивай»): консольный agy ставит официальный установщик Google
// (antigravity.google/docs/getting-started?tab=cli): Windows %LOCALAPPDATA%\agy\bin, Mac ~/.local/bin
function findAgy() {
  return first(MAC ? [path.join(os.homedir(), '.local', 'bin', 'agy'), '/opt/homebrew/bin/agy', '/usr/local/bin/agy']
    : [path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe')]) || which('agy');
}

function findNode() {
  return which('node') || first(MAC ? ['/opt/homebrew/bin/node', '/usr/local/bin/node'] : ['C:\\Program Files\\nodejs\\node.exe', path.join(process.env.LOCALAPPDATA || '', 'Programs', 'nodejs', 'node.exe')]);   // 03.12: без админа KE Studio ставит Node в личную папку
}

// Убить процесс со всеми дочерними (claude → его MCP-node, python → ffmpeg)
function killTree(pid) {
  if (!pid) return;
  if (!MAC) { execFile('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true }, () => {}); return; }   // 08.12: в панели (CEP) без него мелькала консоль
  // 26.11 полная проверка Codex Е8: pkill -P гасил только детей, внуки (python → ffmpeg) жили дальше. Собираем всё дерево, гасим целиком
  const all = [pid];
  for (let i = 0; i < all.length && i < 200; i++) try { all.push(...require('child_process').execFileSync('pgrep', ['-P', String(all[i])], { encoding: 'utf8', timeout: 2000 }).split('\n').filter(Boolean).map(Number)); } catch (e) {}
  for (const p of all) try { process.kill(p, 'SIGTERM'); } catch (e) {}
}

// ---- ffmpeg / ffprobe без зависания панели (20.11, его слова: «нажимаю на рубль, панель… зависает», потом «убери задержку везде»).
// Замер в панели: запуск ffmpeg.exe/ffprobe.exe прямо из CEP держит её 2,3 с (Windows проверяет большой exe), cmd.exe запускается за 15 мс.
// Поэтому на Windows их запускает cmd.exe: ждёт он, а не панель. Не сломать:
//  - нет ffmpeg в PATH → прямой запуск, как раньше: вызывающий видит ENOENT («Не нашёл ffmpeg в PATH»);
//  - кавычки, переводы строк и %ПЕРЕМЕННАЯ% в аргументах cmd испортит → прямой запуск (подождём, зато верно);
//  - kill() гасит всё дерево (иначе ffmpeg переживёт cmd и продолжит писать файл); stdin (запись голоса, «q») cmd отдаёт ffmpeg как есть.
const ffFound = {};
function viaCmd(name, args) {
  if (MAC || process.platform !== 'win32') return null;
  if (ffFound[name] === undefined) ffFound[name] = !!which(name);
  if (!ffFound[name]) return null;
  const q = (a) => (a === '' || /[\s&|<>^()]/.test(a) ? '"' + a + '"' : a);
  const line = [name].concat(args).map((a) => q(String(a))).join(' ');
  if (/["\r\n]/.test(args.join(' '))) return null;
  // 30.11 аудит (к P4): %DATE%, %CD%, %TIME%, %RANDOM% cmd подставляет, хотя в process.env их нет, а «\» в конце аргумента
  // в кавычках съедает кавычку. Любая пара %…% или такой хвост = прямой запуск (медленнее, но верно); обычные имена как были
  if (/%[^%]+%/.test(line) || args.some((x) => /\\$/.test(String(x)))) return null;
  return [process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', '"' + line + '"']];
}
function treeKill(kid) {
  const own = kid.kill.bind(kid);
  kid.kill = (sig) => { if (kid.exitCode === null && kid.signalCode === null && kid.pid) { killTree(kid.pid); return true; } return own(sig); };
  return kid;
}
// 08.12 «ни одной консоли у людей»: окно скрыто по умолчанию, даже если вызывающий забыл windowsHide
const hid = (o) => Object.assign({ windowsHide: true }, o);
function ffSpawn(name, args, options) {
  options = hid(options);
  const c = viaCmd(name, args);
  return c ? treeKill(require('child_process').spawn(c[0], c[1], Object.assign({}, options, { windowsVerbatimArguments: true }))) : require('child_process').spawn(name, args, options);
}
function ffExecFile(name, args, options, callback) {
  if (typeof options === 'function') { callback = options; options = {}; }
  options = hid(options);
  const c = viaCmd(name, args);
  return c ? treeKill(execFile(c[0], c[1], Object.assign({}, options, { windowsVerbatimArguments: true }), callback)) : execFile(name, args, options, callback);
}

// Открыть файл программой по умолчанию
function openFile(file) { execFile(MAC ? 'open' : 'explorer.exe', [file], () => {}); }

// Папка правил и навыков, в которой работает мозг панели (15.11):
//  - в мозге монтажёра — сам мозг (на два уровня выше расширения), как раньше;
//  - установка архивом или .sh — brain/ внутри расширения с настоящими именами;
//  - подписанный ZXP — ZXPSignCmd теряет файлы с кириллицей в путях, поэтому в brain/ они лежат под номерами (brain/map.json),
//    а здесь разворачиваются с настоящими именами в ~/.clodexcut/brain (писать в папку подписанного расширения нельзя).
function brainDir(ext) {
  const mind = path.resolve(ext, '..', '..');
  void mind;
  const inExt = path.join(ext, 'brain'), mapFile = path.join(inExt, 'map.json');
  if (!fs.existsSync(mapFile)) return inExt;
  const out = path.join(os.homedir(), '.clodexcut', 'brain'), stamp = path.join(out, '.from');
  const map = fs.readFileSync(mapFile, 'utf8');
  try { if (fs.readFileSync(stamp, 'utf8') === map) return out; } catch (e) {}
  const copyDir = (a, b) => { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d); } };
  for (const f of fs.readdirSync(inExt)) if (f !== 'r' && f !== 'map.json') { const s = path.join(inExt, f); if (fs.statSync(s).isDirectory()) copyDir(s, path.join(out, f)); else { fs.mkdirSync(out, { recursive: true }); fs.copyFileSync(s, path.join(out, f)); } }
  for (const [real, stored] of Object.entries(JSON.parse(map))) { const d = path.join(out, real); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(inExt, stored), d); }
  fs.writeFileSync(stamp, map);
  return out;
}

// Local opt-in: preserve stdio in Claude's protected package; never fall back after installation.
function protectedCommand(program, args) {
  if (MAC) return { program, args };
  const root = path.join(process.env.APPDATA || '', 'Claude', 'ProtectedToolLaunch');
  if (!fs.existsSync(path.join(root, 'required.json'))) return { program, args };
  const launcher = path.join(root, 'ProtectedToolLaunchHidden.exe');
  if (!fs.existsSync(launcher)) throw new Error('Защищённый запуск недоступен; прямой запуск запрещён.');
  return { program: launcher, args: [program].concat(args || []) };
}
function spawnProtected(program, args, options) {
  const target = protectedCommand(program, args);
  return require('child_process').spawn(target.program, target.args, hid(options));
}
function execFileProtected(program, args, options, callback) {
  const target = protectedCommand(program, args);
  if (typeof options === 'function') { callback = options; options = {}; }
  return execFile(target.program, target.args, hid(options), callback);
}
// ---- Обрыв связи нейросети (17.11, его снимок с Mac: шесть красных плашек «Reconnecting… workspace routing discovery failed»,
// «error sending request for url (https://chatgpt.com/…)»). Вместо сырых ошибок панель пишет одну человеческую строку,
// а подробности кладёт в ~/.clodexcut/svyaz.txt: по этому файлу видно, сеть это, прокси или сама нейросеть. Токенов в отчёте нет.
const NET_RE = /error sending request|Connection failed|Reconnecting\.\.\.|routing discovery failed|ENOTFOUND|ECONNRE(FUSED|SET)|ETIMEDOUT|EAI_AGAIN|Could not resolve host|fetch failed|Connection error|network error|stream disconnected|dns error|tls handshake/i;
const netTrouble = (text) => NET_RE.test(String(text || ''));
const noAuth = (u) => String(u || '').replace(/\/\/[^@/]*@/, '//');   // логин и пароль прокси в отчёт не пишем
function proxyUrl() { return process.env.HTTPS_PROXY || process.env.https_proxy || process.env.ALL_PROXY || process.env.all_proxy || process.env.HTTP_PROXY || process.env.http_proxy || ''; }
// достаёт ли этот процесс до host:443 — напрямую и через прокси из окружения (если он обычный http-прокси)
function probe(host, ms) {
  const tls = require('tls'), net = require('net');
  const t = ms || 7000;
  const direct = new Promise((res) => {
    const s = tls.connect({ host, port: 443, servername: host, timeout: t }, () => { s.destroy(); res('да'); });
    s.on('error', (e) => res('нет (' + (e.code || e.message) + ')')); s.on('timeout', () => { s.destroy(); res('нет (не ответил за ' + t / 1000 + ' с)'); });
  });
  const px = proxyUrl();
  const via = !/^https?:\/\//i.test(px) ? Promise.resolve(px ? 'не проверял (' + noAuth(px).split(':')[0] + ')' : 'прокси не задан') : new Promise((res) => {
    let u; try { u = new URL(px); } catch (e) { return res('адрес прокси не разобрать'); }
    const s = net.connect({ host: u.hostname, port: +u.port || 80, timeout: t }, () => s.write('CONNECT ' + host + ':443 HTTP/1.1\r\nHost: ' + host + ':443\r\n\r\n'));
    s.once('data', (d) => { s.destroy(); res(/^HTTP\/1\.\d 200/.test(String(d)) ? 'да' : 'нет (' + String(d).split('\r\n')[0].slice(0, 60) + ')'); });
    s.on('error', (e) => res('нет (' + (e.code || e.message) + ')')); s.on('timeout', () => { s.destroy(); res('нет (прокси не ответил)'); });
  });
  return Promise.all([direct, via]).then(([d, v]) => ({ direct: d, via: v, ok: d === 'да' || v === 'да' }));
}
// 02.12 agy (Antigravity) ходит в сеть только через прокси из переменных окружения, а Premiere и KE Studio запускаются без них.
// Проба в его терминале: напрямую до Google выхода нет, agy без прокси падает через 92 с («plan model not specified»).
// Берём по порядку: переменные процесса → прокси, который человек дал Claude Code (~/.claude/settings.json env) → системный прокси Windows
function agyProxy() {
  const own = proxyUrl(); if (own) return own;
  try {
    const e = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude', 'settings.json'), 'utf8')).env || {};
    const v = e.HTTPS_PROXY || e.https_proxy || e.ALL_PROXY || e.all_proxy || e.HTTP_PROXY || e.http_proxy;
    if (/^(https?|socks5h?):\/\//i.test(v || '')) return v;
  } catch (e) {}
  return winProxy();
}
// системный прокси Windows, только чтение реестра; на Mac '' (переменные уже взяты из zsh и scutil в начале файла)
function winProxy() {
  if (MAC) return '';
  try {
    const out = require('child_process').execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
    const m = /ProxyEnable\s+REG_DWORD\s+0x1\b/i.test(out) && out.match(/ProxyServer\s+REG_SZ\s+(\S+)/i);
    if (m) { const s = m[1].includes('=') ? ((m[1].match(/https=([^;]+)/i) || m[1].match(/http=([^;]+)/i) || [])[1] || '') : m[1]; if (s) return /:\/\//.test(s) ? s : 'http://' + s; }
  } catch (e) {}
  return '';
}
// 03.12 аудит: Claude и Codex берут прокси только из переменных, системный прокси Windows не видят: у кого VPN работает
// «системным прокси», панель писала «Включи VPN» при включённом VPN. Добавляем им системный прокси, только если своего нет
// нигде (ни в окружении, ни в ~/.claude/settings.json). У монтажёра прокси в settings.json: у него не меняется ничего.
// Только добавление переменных запускаемой программе: в системе ничего не меняется и не выключается.
function brainEnv(base) {
  const env = Object.assign({}, base || process.env);
  if (MAC || env.HTTPS_PROXY || env.https_proxy || env.ALL_PROXY || env.all_proxy || env.HTTP_PROXY || env.http_proxy) return env;
  try {
    const e = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude', 'settings.json'), 'utf8')).env || {};
    if (e.HTTPS_PROXY || e.https_proxy || e.ALL_PROXY || e.all_proxy || e.HTTP_PROXY || e.http_proxy) return env;
  } catch (e) {}
  const px = winProxy();
  if (px) { env.HTTPS_PROXY = env.HTTP_PROXY = px; env.NO_PROXY = env.NO_PROXY || '127.0.0.1,localhost,::1'; }
  return env;
}
function agyEnv(base) {
  const env = Object.assign({}, base || process.env), px = agyProxy();
  if (px && !env.HTTPS_PROXY && !env.https_proxy) { env.HTTPS_PROXY = env.HTTP_PROXY = px; env.NO_PROXY = env.NO_PROXY || '127.0.0.1,localhost,::1'; }
  return env;
}
// 08.12 замер: agy -p поднимает ВСЕ личные хуки человека (~/.gemini/config/plugins/*/hooks.json) и все его MCP-серверы
// (у монтажёра ~8), запрет mcp(*) запуск не отменяет; флага нет (--settings отвергает enabledPlugins, hooks, plugins).
// Своя домашняя папка для agy: 0 хуков, 0 чужих MCP, вход живёт (он в диспетчере учётных данных Windows, не в папке).
// Наш MCP получает настоящую домашнюю папку в env своего mcp_config (agyRealHome). Окружение agy для Python, ffmpeg и моделей не трогаем.
// shortcut: только Windows; на Mac вход в Связке ключей и подмену HOME не проверяли, там пока как было
function agyHome(base) {
  const env = Object.assign({}, base || process.env);
  if (MAC) return env;
  const home = path.join(os.homedir(), '.clodexcut', 'agy-home');
  try { fs.mkdirSync(home, { recursive: true }); } catch (e) { return env; }
  env.KE_REAL_HOME = os.homedir(); env.USERPROFILE = env.HOME = home;
  return env;
}
const agyRealHome = () => (MAC ? {} : { USERPROFILE: os.homedir(), HOME: os.homedir() });
// 08.12: Claude с --setting-sources project не читает ~/.claude/settings.json (там хуки и плагины человека), но и его env оттуда:
// прокси VPN, свой шлюз, Bedrock/Vertex. Их переносим в окружение сами, только сеть и провайдера (плагины CLAUDE_CODE_PLUGIN_DIRS нет)
const CLAUDE_ENV_KEEP = /^(https?_proxy|all_proxy|no_proxy|NODE_USE_ENV_PROXY|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|ANTHROPIC_\w+|AWS_\w+|CLOUD_ML_REGION|VERTEX_REGION\w*|CLAUDE_CODE_(OAUTH_TOKEN|USE_BEDROCK|USE_VERTEX|SKIP_BEDROCK_AUTH|SKIP_VERTEX_AUTH|GIT_BASH_PATH|MAX_OUTPUT_TOKENS))$/i;
function claudeEnv(base) {
  const env = Object.assign({}, base || process.env);
  try {
    const e = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude', 'settings.json'), 'utf8')).env || {};
    for (const [k, v] of Object.entries(e)) if (CLAUDE_ENV_KEEP.test(k) && typeof v === 'string' && env[k] === undefined) env[k] = v;
  } catch (e) {}
  return brainEnv(env);
}
// agy без сети не пишет «connection», а падает так: считаем это обрывом связи (netReport)
const agyNet = (t) => /plan model not specified|timeout waiting for cascade/i.test(String(t || ''));
// 29.11 аудит Codex А-W3: отчёт человек может переслать автору. Без личного: домашняя папка и имя учётки, ключи и токены,
// логины в адресах, почта, внутренние адреса сети (10.*, 192.168.*, 172.16–31.*) заменяются заглушками
function scrub(t) {
  let s = String(t || '');
  const home = os.homedir(), user = path.basename(home), esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // и в виде JSON (двойные \\), и с /, без учёта регистра; имя учётки целым словом и на кириллице (\b в JS видит только латиницу)
  if (home) for (const h of [home, home.replace(/\\/g, '/'), home.replace(/\\/g, '\\\\')]) s = s.replace(new RegExp(esc(h), 'gi'), '~');
  s = s.replace(/\b(sk-[A-Za-z0-9_\-]{8,}|gh[pousr]_[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-.]+|\d{6,12}:[A-Za-z0-9_\-]{30,})/g, '[ключ]')
    .replace(/(Bearer|token|api[_-]?key|authorization)(["'\s:=]+)[^\s"',;]{6,}/gi, '$1$2[скрыто]')
    .replace(/\/\/[^\/\s:@]+:[^\/\s@]+@/g, '//[логин]@')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[почта]')
    .replace(/\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g, '[внутр. адрес]');
  if (user && user.length > 2) s = s.replace(new RegExp('(?<![\\p{L}\\p{N}_])' + esc(user) + '(?![\\p{L}\\p{N}_])', 'giu'), '[учётка]');
  return s;
}
// brain: 'codex' | 'claude' | 'agy'. → { line: строка человеку, file: путь отчёта, ok: достаёт ли до сервера }
// 02.12: сервер agy взят из его cli.log (туда идут все вызовы модели)
async function netReport(brain, exe, errText) {
  const [host, who] = { codex: ['chatgpt.com', 'Codex'], agy: ['daily-cloudcode-pa.googleapis.com', 'Antigravity'] }[brain] || ['api.anthropic.com', 'Claude'];
  const p = await probe(host).catch(() => ({ direct: '?', via: '?', ok: false }));
  let sys = '';
  if (MAC) { try { sys = require('child_process').execFileSync('/usr/sbin/scutil', ['--proxy'], { encoding: 'utf8', timeout: 3000 }).replace(/\s+/g, ' ').slice(0, 400); } catch (e) {} }
  const file = path.join(os.homedir(), '.clodexcut', 'svyaz.txt');
  const rep = ['Отчёт о связи ClodexCut, ' + new Date().toISOString(), 'Система: ' + process.platform + ' ' + os.release() + ', ' + process.arch,
    'Мозг: ' + who + ' (' + (exe ? scrub(exe) : 'не найден') + ')', 'Сервер: ' + host,
    'Напрямую: ' + p.direct, 'Через прокси: ' + p.via, 'Прокси из окружения: ' + scrub(noAuth(proxyUrl()) || 'нет'), 'NO_PROXY: ' + ((v) => v ? 'задан, записей ' + v.split(/[,;\s]+/).filter(Boolean).length : 'нет')(process.env.NO_PROXY || process.env.no_proxy || ''),
    sys ? 'Системный прокси (Mac): ' + scrub(sys) : '', '', 'Что ответила нейросеть:', scrub(String(errText || '').trim().slice(-1500))].filter((x) => x !== '').join('\n');
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, rep + '\n'); } catch (e) {}
  const line = p.ok
    ? `Связь с сервером ${who} есть, но соединение оборвалось. Нажми ещё раз. Если повторится: перезапусти VPN и пришли файл ${file}`
    : `Нет связи с ${who}: программа не достаёт до ${host}. Включи VPN (или смени в нём сервер) и нажми ещё раз. Подробности: ${file}`;
  return { line, file, ok: p.ok };
}

module.exports = { brainEnv, claudeEnv, agyHome, agyRealHome, winProxy, scrub, netTrouble, netReport, probe, spawnProtected, execFileProtected, ffSpawn, ffExecFile, MAC, PYTHON: findPython() || (MAC ? 'python3' : 'python'), findPython, which, findClaude, findCodex, findAgy, agyProxy, agyEnv, agyNet, findNode, killTree, openFile, brainDir };

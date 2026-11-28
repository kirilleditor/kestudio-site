/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
// Кнопка «Графика»: рендер шаблона Gfx из проекта Remotion монтажёра. Без Claude и без токенов: форма → props → видео.
// Превью — маленькие h264 (4 входа параллельно, ~4 с), финал — ProRes 4444 с прозрачностью (~1 с на секунду ролика).
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');

// 24.11.2026 его решение: у людей Remotion ставит KE Studio («Настройка» → «Инструменты», engine.js steps) в KIT, шаблон Gfx берётся
// из панели (gfx-kit/src) и кладётся туда перед сборкой. У монтажёра своя папка Remotion с исходниками: она первой, как было.
// CC_GFX_KIT: другой путь комплекта (проверка на чистом профиле)
const DEV = path.join(os.homedir(), 'Desktop', 'ClaudeHub', 'Cl - Графика', 'Remotion');
const KIT = process.env.CC_GFX_KIT || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support', 'ClodexCut', 'remotion')
  : path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'chernovik', 'remotion'));
const REMOTION = !process.env.CC_GFX_KIT && fs.existsSync(path.join(DEV, 'src')) ? DEV : KIT;
const KIT_SRC = path.join(__dirname, '..', 'gfx-kit', 'src');
// MOGRT из AE (27.10; 12.11 в стиле Gfx.jsx): текст и цвет монтажёр правит сам в Essential Graphics, вход только «По очереди», длина 3 с
const MOGRT_WORDS = path.join(os.homedir(), 'Desktop', 'ClaudeHub', 'Cl - Графика', 'MOGRT', 'ClodexCut Слова.mogrt');
const WORK = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'chernovik', 'gfx');
const ENTERS = ['blur', 'pop', 'slide', 'glitch'];
const ENTER_NAMES = { blur: 'Блюр', pop: 'Вспышка', slide: 'По очереди', glitch: 'Глитч' };   // 12.11: входы по его цифрам из After Effects, id прежние (сохранённые формы открываются)
const KINDS = ['words', 'counter', 'logo'];
const MAX_LINE = 26;

// Текст формы → строки: «*» в начале строки = акцентная (цветная) строка
function parseLines(text) {
  return String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    .map(s => s.startsWith('*') ? { text: s.slice(1).trim(), accent: true } : { text: s });
}

// Проверка входа формы: это граница доверия между панелью и рендером
function spec(form) {
  const kind = KINDS.includes(form.kind) ? form.kind : 'words';
  const seconds = Math.min(15, Math.max(0.5, Number(form.seconds) || 3));
  const accent = /^#[0-9a-f]{6}$/i.test(form.accent || '') ? form.accent : '#ff2a2a';
  const enter = ENTERS.includes(form.enter) ? form.enter : 'blur';
  const lines = parseLines(form.text);
  // крупно в зону кадра (13–87 % ширины) влезает около 26 знаков; длиннее шаблон ужмёт до мелкого, поэтому просим разбить
  const long = lines.find(l => l.text.length > MAX_LINE);
  if (long) throw new Error('Строка «' + long.text.slice(0, 18) + '…» длиннее ' + MAX_LINE + ' знаков и получится мелкой: разбей на две.');
  const out = { kind, seconds, accent, enter, lines, text: String(form.text || '') };
  if (kind === 'words' && !lines.length) throw new Error('Напиши текст графики.');
  if (kind === 'counter') {
    const digits = String(form.value == null ? '' : form.value).replace(',', '.').replace(/[^\d.-]/g, '');   // «4,5» это 4.5, а не 45
    out.value = Number(digits);
    out.decimals = Math.min(2, (digits.split('.')[1] || '').length);
    if (!digits || !isFinite(out.value)) throw new Error('Счётчику нужно число.');
    out.from = Number(form.from) || 0;
    out.label = lines.map(l => l.text).join(' ');
  }
  if (kind === 'logo') {
    if (!form.logo || !fs.existsSync(form.logo)) throw new Error('Выбери картинку логотипа.');
    out.logoPath = form.logo;
  }
  return out;
}

function props(s) {
  const p = { kind: s.kind, seconds: s.seconds, accent: s.accent, enter: s.enter, lines: s.lines };
  if (s.kind === 'counter') Object.assign(p, { value: s.value, from: s.from, label: s.label, decimals: s.decimals || 0 });
  if (s.kind === 'logo') {
    const ext = path.extname(s.logoPath).slice(1).toLowerCase().replace('jpg', 'jpeg');
    p.logo = 'data:image/' + ext + ';base64,' + fs.readFileSync(s.logoPath).toString('base64');
  }
  return p;
}

function run(args, ms) {
  return new Promise((resolve, reject) => {
    // 23.11: на Mac у панели нет PATH терминала, голый 'node' не находился (spawn ENOENT); ищем так же, как мозг панели
    const kid = spawn(require('../js/platform.js').findNode() || 'node', [path.join(REMOTION, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'), ...args],
      { cwd: REMOTION, windowsHide: true });
    let err = '';
    const timer = setTimeout(() => kid.kill(), ms);
    kid.stderr.on('data', d => err += d); kid.stdout.on('data', () => {});
    kid.on('error', e => { clearTimeout(timer); reject(new Error('Remotion не запустился: ' + e.message)); });
    kid.on('close', code => { clearTimeout(timer);
      code === 0 ? resolve() : reject(new Error('Remotion: ' + (err.replace(/\x1b\[[0-9;]*m/g, '').trim().split('\n').pop() || 'код ' + code).slice(0, 200))); });
  });
}

// Сборка шаблона (~35 с) только если исходники Remotion новее сборки — после моих правок шаблона
let bundling = null;
function newest(dir) {
  let m = 0;
  for (const f of fs.readdirSync(dir, { withFileTypes: true }))
    m = Math.max(m, f.isDirectory() ? newest(path.join(dir, f.name)) : fs.statSync(path.join(dir, f.name)).mtimeMs);
  return m;
}
// 12.11.2026: сборка идёт в папку с отметкой времени исходников (build-<метка>), а не в одну и ту же build. Причина: Remotion
// перед сборкой удаляет старую папку, а удаление шло по 90 с на файл (причина в системе не найдена), и сборка не укладывалась
// в 5 минут, кнопка «Графика» переставала работать. Сборка в новую папку занимает секунды. Старые build-* убираются фоном,
// не дожидаясь. Папка build (старое имя) удалена 12.11.
function bundleDir() {
  return 'build-' + Math.round(newest(path.join(REMOTION, 'src'))).toString(36);
}
// Убираем только сборки старше суток: свежую может в эту минуту рендерить другой процесс (тест, вторая панель)
function dropOld(keep) {
  try {
    for (const f of fs.readdirSync(REMOTION)) {
      const full = path.join(REMOTION, f);
      if (/^build-/.test(f) && f !== keep && Date.now() - fs.statSync(full).mtimeMs > 24 * 3600 * 1000) fs.rm(full, { recursive: true, force: true }, () => {});
    }
  } catch (e) {}
}
// '' = можно рендерить, иначе причина простыми словами (23.11: панель показывает её сразу при открытии, а не после нажатия)
function ready() {
  if (REMOTION === DEV) return '';
  if (!fs.existsSync(path.join(KIT, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'))) return 'Для «Графики» нужен Remotion: поставь его в KE Studio → «Настройка» → «Инструменты».';
  return '';
}
// шаблон из панели в комплект: только изменившиеся файлы (время правки = метка сборки, лишний раз не пересобираем)
const put = (to, data) => { if (!fs.existsSync(to) || !Buffer.from(data).equals(fs.readFileSync(to))) fs.writeFileSync(to, data); };
function syncKit() {
  if (REMOTION === DEV) return;
  fs.mkdirSync(path.join(KIT, 'src'), { recursive: true }); fs.mkdirSync(path.join(KIT, 'public', 'fonts'), { recursive: true });
  for (const f of fs.readdirSync(KIT_SRC)) if (f !== 'userfonts.json') put(path.join(KIT, 'src', f), fs.readFileSync(path.join(KIT_SRC, f)));
  // Tactic Sans Extended, если человек поставил его сам: файлы шаблону, вес по окончанию имени (как в его fonts.jsx)
  const W = { thn: 100, lgt: 300, reg: 400, med: 500, bld: 700, blk: 800, ult: 900 }, got = {};
  const dirs = process.platform === 'darwin' ? [path.join(os.homedir(), 'Library', 'Fonts'), '/Library/Fonts']
    : [path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts'), path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')];
  for (const d of dirs) { let names = []; try { names = fs.readdirSync(d); } catch (e) {}
    for (const n of names) { const m = /^TacticSansExd-(thn|lgt|reg|med|bld|blk|ult)\.(otf|ttf)$/i.exec(n); if (!m) continue;
      const w = W[m[1].toLowerCase()]; if (got[w] && /\.otf$/i.test(got[w].n)) continue; got[w] = { n, d }; } }
  const list = {};
  for (const [w, { n, d }] of Object.entries(got)) { put(path.join(KIT, 'public', 'fonts', n), fs.readFileSync(path.join(d, n))); list[w] = n; }
  put(path.join(KIT, 'src', 'userfonts.json'), JSON.stringify(list));
}
// → имя папки сборки (её и рендерить)
function ensureBundle() {
  // 20.11 (отчёт с Мака): у покупателя проекта Remotion нет, был ENOENT; говорим прямо, чего не хватает
  const why = ready();
  if (why) return Promise.reject(new Error(why));
  try { syncKit(); } catch (e) { return Promise.reject(new Error('Шаблон «Графики» не скопировался: ' + e.message)); }
  const dir = bundleDir();
  if (fs.existsSync(path.join(REMOTION, dir, 'index.html'))) return Promise.resolve(dir);
  if (!bundling) bundling = run(['bundle', 'src/index.jsx', '--out-dir=' + dir], 300000).then(() => { dropOld(dir); return dir; }).finally(() => { bundling = null; });
  return bundling;
}

// tag — папка сборки шаблона: превью кэшируются по форме И по версии шаблона (12.11: после смены шаблона панель показывала
// старые превью из кэша, а вставляла уже новый стиль)
function propsFile(s, tag) {
  fs.mkdirSync(WORK, { recursive: true });
  const p = props(s), body = JSON.stringify(p);
  const file = path.join(WORK, 'p-' + crypto.createHash('md5').update(body + '|' + (tag || '')).digest('hex').slice(0, 12) + '.json');
  fs.writeFileSync(file, body, 'utf8');
  return file;
}

// 4 маленьких превью, по одному на вход; результат — {enter: путь}
async function previews(form) {
  const base = spec(form);
  const bundle = await ensureBundle();
  const out = {};
  await Promise.all(ENTERS.map(async enter => {
    const s = Object.assign({}, base, { enter });
    const file = propsFile(s, bundle), mp4 = file.replace(/\.json$/, '.mp4');
    if (!fs.existsSync(mp4)) await run(['render', bundle, 'Gfx', mp4, '--props=' + file, '--scale=0.25', '--codec=h264', '--log=error'], 120000);
    out[enter] = mp4;
  }));
  return out;
}

// Финал рядом с проектом: <папка проекта>\Графика ClodexCut\gfx-<время>.mov + .json с формой (для правки потом)
async function finalRender(form, projectDir) {
  const s = spec(form);
  const bundle = await ensureBundle();
  const dir = path.join(projectDir, 'Графика ClodexCut');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + crypto.randomBytes(2).toString('hex');
  const mov = path.join(dir, 'gfx-' + stamp + '.mov');
  await run(['render', bundle, 'Gfx', mov, '--props=' + propsFile(s, bundle), '--codec=prores', '--prores-profile=4444',
    '--image-format=png', '--pixel-format=yuva444p10le', '--log=error'], 300000);
  const saved = Object.assign({}, form, { seconds: s.seconds, enter: s.enter, accent: s.accent, kind: s.kind });
  fs.writeFileSync(mov.replace(/\.mov$/, '.json'), JSON.stringify(saved, null, 1), 'utf8');
  return { path: mov, seconds: s.seconds };
}

// Форма, из которой сделан клип (если это наша графика)
function formOf(mov) {
  try { return JSON.parse(fs.readFileSync(String(mov).replace(/\.mov$/i, '.json'), 'utf8')); } catch (e) { return null; }
}

// Слова → параметры шаблона: первая обычная строка → «Строка 1», цветная → «Строка 2 (цветная)»
function mogrtArgs(form) {
  const lines = parseLines(form.text);
  if (!lines.length) throw new Error('Напиши текст графики.');
  const plain = lines.filter(l => !l.accent).map(l => l.text).join(' '), acc = lines.filter(l => l.accent).map(l => l.text).join(' ');
  const hex = /^#[0-9a-f]{6}$/i.test(form.accent || '') ? form.accent : '#ff2a2a';
  if (!fs.existsSync(MOGRT_WORDS)) throw new Error('Нет шаблона MOGRT «' + path.basename(MOGRT_WORDS) + '»: в эту версию панели он пока не входит.');
  return { path: MOGRT_WORDS, texts: { 'Строка 1': plain.toUpperCase(), 'Строка 2 (цветная)': acc.toUpperCase() },
    rgb: [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) };
}

module.exports = { spec, mogrtArgs, parseLines, previews, finalRender, formOf, ensureBundle, ready, ENTERS, ENTER_NAMES, REMOTION, KIT };

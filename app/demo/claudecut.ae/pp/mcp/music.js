/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
// Шаг «Музыка» (16.10.2026) — общий для панели (js/main.js) и автомонтажа бота (telegram-bot/tools/montage.js);
// до 19.10.2026 у бота была своя копия. Claude по тексту ролика выбирает 3 трека из библиотеки клиента (лучший — первым)
// и 4-й из «Музыка по настроению» (правила — 02_Процессы/Правила подбора музыки.md, туда же замечания монтажёра),
// scripts/music/music.py находит, где у трека начинается звук, и громкость клипа (пик на Audio Meters не выше −30 дБ).
// Кладёт на таймлайн вызывающий: chk_add_music(spec(...)) — лучший зелёный, остальные на выключенных дорожках A2+.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const BRAIN = require('../js/platform.js').brainDir(path.resolve(__dirname, '..'));   // 15.11: мозг, brain/ или ~/.clodexcut/brain
const LIB = path.join(os.homedir(), 'Desktop', 'ClaudeHub', 'Cl - Музыка');
const CLIENT_LIB = path.join(LIB, 'клиент');
const MOODS = path.join(LIB, 'Музыка по настроению');
const SKIP = 'Не брать от сюда';
const RULES = '02_Процессы/Правила подбора музыки.md';
const LOG = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'chernovik', 'music.jsonl');
// метки Premiere: 13 Green, 15 Yellow, 6 Rose, 4 — голубой; третье — цвет точки в чате панели, как на таймлайне
const COLORS = [[13, 'зелёный', '#4caf50'], [15, 'жёлтый', '#e2c547'], [6, 'красный', '#d9466b'], [4, 'голубой', '#3d8bd9']];

// все папки библиотеки, кроме «Не брать от сюда», — свои: прошлые кандидаты снимаются, дорожки запираются
// dir — своя папка человека (23.11): тогда своя только она. Нет библиотеки (Mac, чужой компьютер) — пусто, а не исключение
const roots = (dir) => {
  if (dir) return [dir];
  try { return fs.readdirSync(LIB, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== SKIP).map((d) => path.join(LIB, d.name)); } catch (e) { return []; }
};
const tsv = (f) => fs.readFileSync(f, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));

function catalog() {
  return tsv(path.join(CLIENT_LIB, '_moods.tsv'))
    .map(([, cat, , file]) => ({ cat, full: path.join(CLIENT_LIB, file), name: path.basename(file).replace(/\.\w+$/, '') }))
    .filter((t) => fs.existsSync(t.full));
}
// 4-й трек (монтажёр, 18.10.2026): _moods.tsv (название, настроения, исходный путь), по строке на трек; файл — в папке
// первого настроения (там жёсткие ссылки, имя «Название [настроения].ext»)
function library() {
  return tsv(path.join(MOODS, '_moods.tsv')).map(([title, moods, src]) => {
    const first = moods.split(',')[0].trim(), name = `${title} [${moods}]`;
    return { cat: moods, name, full: path.join(MOODS, first[0].toUpperCase() + first.slice(1), name + path.extname(src).toLowerCase()) };
  }).filter((t) => fs.existsSync(t.full));
}

// 23.11 его слова: «если у него нет доступа к моей папке… он не может выбрать музыку… чтобы человек мог выбрать папку, из которой он берёт музыку».
// Своя папка: все звуковые файлы в ней и подпапках (категория = подпапка), без _moods.tsv; нейросеть выбирает по названиям
const AUDIO = /\.(mp3|wav|m4a|aac|flac|ogg|aiff?)$/i;
const OWN_MAX = 600;   // shortcut: в промпт идут первые 600 файлов по алфавиту; больше — понадобится свой каталог настроений
function ownTracks(dir) {
  const out = [];
  const walk = (d, depth) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const f of list.sort((a, b) => a.name.localeCompare(b.name, 'ru'))) {
      if (out.length >= OWN_MAX) return;
      const full = path.join(d, f.name);
      if (f.isDirectory() && depth < 4 && f.name !== SKIP && !f.name.startsWith('.')) walk(full, depth + 1);
      else if (f.isFile() && AUDIO.test(f.name)) out.push({ cat: path.relative(dir, d) || 'папка', full, name: f.name.replace(/\.\w+$/, '') });
    }
  };
  walk(dir, 0);
  return out;
}
const NO_DIR = 'не привязана папка с музыкой. Привяжи её: меню ≡ → «Мои папки» → «Музыка», тогда подберу треки оттуда.';
const needDir = (msg) => Object.assign(new Error(msg), { needDir: 'music' });   // панель покажет, куда нажать

function analyze(file, length) {
  return new Promise((resolve, reject) => execFile(require('../js/platform.js').PYTHON, [path.join(__dirname, '..', 'scripts', 'music', 'music.py'), file, String(length)],
    { env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }), windowsHide: true },
    (err, out, se) => {
      if (err) return reject(new Error('music.py: ' + (se || err.message).slice(-300)));
      // JSON.parse в колбэке без try: исключение уходило мимо промиса, и шаг «Музыка» висел без конца
      try { resolve(JSON.parse(out)); } catch (e) { reject(new Error('music.py ответил не JSON: ' + String(out).slice(-200))); }
    }));
}

// Подбор для секвенции (имя или ID). host — chk_*, pipe — clipInfo/transcript, ask(prompt) → ответ Claude текстом.
// → { ps, clip, end, about, picks: [{ cat, full, name, why }], an: [{ start, gain_db }] }. Ошибки — исключением.
async function pick({ host, pipe, ask, sequence, say, dir, noDefault }) {   // noDefault: сборка для других, библиотеки монтажёра нет
  say = say || (() => {});
  // проверка до распознавания и нейросети: без музыки нечего выбирать
  if (!dir && noDefault) throw needDir('музыка не сделана: ' + NO_DIR);
  if (dir && !fs.existsSync(dir)) throw needDir('музыка не сделана: папки «' + dir + '» больше нет. Привяжи другую: меню ≡ → «Мои папки» → «Музыка».');
  const own = dir ? ownTracks(dir) : null;
  if (own && !own.length) throw needDir('музыка не сделана: в папке «' + path.basename(dir) + '» нет звуковых файлов (mp3, wav, m4a, aac, flac, ogg, aiff).');
  if (!own && !fs.existsSync(path.join(CLIENT_LIB, '_moods.tsv'))) throw needDir('музыка не сделана: ' + NO_DIR);
  const ps = await host('pieces', { sequence });
  const end = ps.pieces[ps.pieces.length - 1].end;
  const clip = await pipe.clipInfo(ps.id);
  say('Читаю текст для музыки…');
  const raw = await pipe.transcript(ps.id);
  // строки «R3 1.20–3.40 | 12 слово 13 слово» → только слова; фон и мусор распознавания — мимо
  const text = raw.split('\n').slice(1).filter((l) => l.includes(' | ') && !/\[ФОН/.test(l))
    .map((l) => l.split(' | ')[1].split(' ').filter((w, i) => i % 2).join(' ')).join(' ');
  const cat = own || catalog(), lib = own ? [] : library(), need = Math.min(3, cat.length);
  say('Выбираю музыку…');
  const prompt = [
    'Подбери музыку к рилсу по правилам ниже. Нужно ' + need + ' трека из списка А: первый подходит лучше всех, второй хуже, третий ещё хуже.' +
      (lib.length ? ' И один трек из списка Б — лучший для ролика во всей библиотеке, не повторяя первые три.' : ''),
    '', `=== ${RULES} ===`, fs.readFileSync(path.join(BRAIN, RULES), 'utf8'),
    '', `Ролик: проект «${clip.project}», секвенция «${ps.sequence}», ${Math.round(end)} с. Текст (с дублями, как снято):`, text,
    '', own ? 'Список А, папка с музыкой человека (номер | подпапка | название файла):' : 'Список А (номер | категория клиента | название [настроение]):',
    cat.map((t, i) => `${i + 1} | ${t.cat} | ${t.name}`).join('\n'),
    ...(lib.length ? ['', 'Список Б, «Музыка по настроению» (номер | настроения | название [настроения]):',
      lib.map((t, i) => `${i + 1} | ${t.cat} | ${t.name}`).join('\n')] : []),
    '', 'Ответ — только JSON без пояснений: {"about": "ниша героя и какое настроение нужно ролику — одной фразой", ' +
      `"picks": [{"n": номер из А, "why": "почему, коротко"}, … ровно ${need}]` + (lib.length ? ', "extra": {"n": номер из Б, "why": "почему, коротко"}}' : '}'),
  ].join('\n');
  const ans = String(await ask(prompt));
  let res;
  try { res = JSON.parse(ans.slice(ans.indexOf('{'), ans.lastIndexOf('}') + 1)); } catch (e) { res = { picks: [] }; }
  const picks = (res.picks || []).slice(0, need).map((p) => Object.assign({ why: p.why }, cat[p.n - 1]));
  if (picks.length < need || picks.some((p) => !p.full)) throw new Error('музыка не сделана: нейросеть ответила не по списку треков — ' + ans.slice(0, 160));
  // 4-й необязателен: ошибся номером или повтор — ролик остаётся с тремя
  const ex = res.extra && lib[res.extra.n - 1];
  if (ex && !picks.some((p) => p.full === ex.full)) picks.push(Object.assign({ why: res.extra.why }, ex));
  say('Ищу, где у треков начинается звук…');
  const an = await Promise.all(picks.map((p) => analyze(p.full, end)));
  return { ps, clip, end, about: res.about, picks, an };
}

// Аргументы chk_add_music. lock — запереть дорожки с музыкой (замок шага в панели).
const spec = (sel, lock, dir) => ({ sequence: sel.ps.id, roots: roots(dir), end: sel.end, lock,
  tracks: sel.picks.map((p, i) => ({ path: p.full, start: sel.an[i].start, gain_db: sel.an[i].gain_db, color: COLORS[i][0] })) });

// Каждый подбор — строкой в music.jsonl (по нему видно, что выбиралось и почему). extra — например { bot: true }.
function log(sel, extra) {
  try {
    fs.appendFileSync(LOG, JSON.stringify(Object.assign({ at: new Date().toISOString(), project: sel.clip.project, sequence: sel.ps.sequence }, extra, {
      about: sel.about, picks: sel.picks.map((p, i) => ({ file: path.relative(LIB, p.full), why: p.why, start: sel.an[i].start, gain_db: sel.an[i].gain_db })) })) + '\n');
  } catch (e) {}
}

module.exports = { LIB, COLORS, roots, pick, spec, log, ownTracks };

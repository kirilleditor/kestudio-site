/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
// Субтитры для After Effects: общая часть для панели (js/main.js) и MCP-сервера Claude (ae-mcp.js).
// host(name, args) зовёт cc_<name> в After Effects и возвращает разобранный JSON (бросает {error}).
// Распознавание — то же, что в ClodexCut для Premiere (Whisper, кэш %LOCALAPPDATA%\chernovik\cache общий).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

// Общий модуль Premiere-панели: в мозге рядом (premiere-panel), в установке у других — соседнее расширение (15.11)
const PP = require([path.resolve(__dirname, '..', '..', 'premiere-panel', 'mcp', 'pipeline.js'),
  path.resolve(__dirname, '..', '..', 'com.kirill.chernovik', 'mcp', 'pipeline.js'),
  path.resolve(__dirname, '..', 'pp', 'mcp', 'pipeline.js')].find((f) => fs.existsSync(f))   // pp/ — копия в сборке AE: панель Premiere может быть не установлена
  || path.resolve(__dirname, '..', '..', 'premiere-panel', 'mcp', 'pipeline.js'));
const SCRIPTS = [path.resolve(__dirname, '..', '..', 'skills', 'chernovoy-montazh', 'scripts'),
  path.resolve(__dirname, '..', 'brain', '.claude', 'skills', 'chernovoy-montazh', 'scripts')].find((d) => fs.existsSync(d))
  || path.resolve(__dirname, '..', '..', 'skills', 'chernovoy-montazh', 'scripts');
const TOOL_PLATFORM = require('../js/platform');
const PYTHON = TOOL_PLATFORM.PYTHON;
const PRESETS = path.resolve(__dirname, '..', 'presets');
// 15.11: в установке у других (подписанный ZXP) в папку расширения писать нельзя: Adobe сверяет подпись при каждом запуске,
// изменённая папка = пустая панель. Там свои стили и превью живут в ~/.clodexcut/ae. В мозге монтажёра — как раньше, в presets/
const BUILD = !fs.existsSync(path.resolve(__dirname, '..', '..', '..', '02_Процессы'));
const MINE = BUILD ? path.join(os.homedir(), '.clodexcut', 'ae', 'presets') : PRESETS;
const WORK = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'claudecut-ae');     // референсы, кадры
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));

function python(script, args) {
  return new Promise((resolve, reject) => TOOL_PLATFORM.execFileProtected(PYTHON, [path.join(SCRIPTS, script), ...args],
    { cwd: SCRIPTS, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }), maxBuffer: 64 << 20, windowsHide: true },
    (err, out, errOut) => (err ? reject(new Error(script + ': ' + String(errOut || err.message).slice(-800))) : resolve(out))));
}

/* ---------- пресеты: presets/*.json (README.md там же) и *.ffx — анимация After Effects поверх базового стиля ---------- */
function presets() {
  const out = [];
  const files = fs.readdirSync(PRESETS).map((f) => [PRESETS, f]);
  if (MINE !== PRESETS) try { for (const f of fs.readdirSync(MINE)) files.push([MINE, f]); } catch (e) {}
  for (const [dir, f] of files.sort((a, b) => a[1].localeCompare(b[1]))) {
    const file = path.join(dir, f);
    if (/\.json$/i.test(f)) {
      try { out.push(Object.assign({ id: f.replace(/\.json$/i, '') }, readJson(file))); } catch (e) {}
    } else if (/\.ffx$/i.test(f)) {
      out.push({ id: f, name: f.replace(/\.ffx$/i, ''), tip: 'Своя анимация поверх «Чисто»',
        base: '05-dva-vesa', ffx: file });   // 15.11 аудит: «06-chisto» в presets/ нет (база молча пустая). 05: без анимации слова (word none), .ffx не спорит с «загорается»; tip и presets/README.md ещё говорят «Чисто»
    }
  }
  return out.map((p) => (p.base ? Object.assign({}, out.find((b) => b.id === p.base) || {}, p) : p));
}
function preset(id) {
  const all = presets();
  return all.find((p) => p.id === id || p.name === id) || all[0];
}
function savePreset(p) {
  const id = String(p.id || p.name || 'мой').replace(/[\\/:*?"<>|]+/g, '').trim() || 'мой';
  const clean = Object.assign({}, p);
  delete clean.id;
  fs.mkdirSync(MINE, { recursive: true });
  fs.writeFileSync(path.join(MINE, id + '.json'), JSON.stringify(clean, null, 2));
  return id;
}

/* ---------- слова композиции ---------- */
function makeAe(host, say) {
  say = say || (() => {});
  const pp = PP.makePipeline(null, say);

  // Все слова со звуковых слоёв композиции во времени композиции, по порядку; n — номер для Claude (с 1).
  async function words(comp) {
    const info = await host('audio_layers', { comp });
    if (!info.layers.length) {
      throw new Error('В композиции нет слоя со звуком из файла' +
        (info.skipped.length ? ' (не подходят: ' + info.skipped.join(', ') + ' — Dynamic Link и Time Remap не распознаю)' : '') + '.');
    }
    let out = [];
    for (const L of info.layers) {
      const { words: wp } = await pp.transcribe({ media: L.file });
      const data = readJson(wp);
      // громкость участков и мусор распознавания («Субтитры сделал…») — как в Premiere: фон (≤ −15 дБ) не берём
      let levels = [], noise = new Set();
      try {
        const lv = JSON.parse(await python('cuts.py', ['--levels', wp]));
        levels = Array.isArray(lv) ? lv : lv.levels;
        noise = new Set(lv.noise || []);
      } catch (e) {}
      const k = (L.stretch || 100) / 100;   // Stretch 200 % = слой вдвое медленнее: время в композиции = start + исходник × stretch/100
      for (const w of data.words) {
        if (noise.has(w.i) || (levels[w.r] !== undefined && levels[w.r] <= -15)) continue;
        const s = L.start + w.s * k, e = L.start + w.e * k, mid = (s + e) / 2;
        if (mid < L.in || mid > L.out || mid > info.duration) continue;
        out.push({ w: w.w, s: Math.max(s, L.in), e: Math.min(e, L.out) });
      }
    }
    out.sort((a, b) => a.s - b.s);
    // тот же файл на двух слоях (видео + отдельный звук) — слова дважды
    out = out.filter((w, i) => !out.slice(Math.max(0, i - 3), i).some((x) => x.w === w.w && Math.abs(x.s - w.s) < 0.05));
    out.forEach((w, i) => (w.n = i + 1));
    return { info, words: out };
  }

  async function transcript(comp) {
    const { info, words: ws } = await words(comp);
    const lines = [];
    let cur = null;
    for (const w of ws) {
      if (!cur || w.s - cur.e > 0.6) lines.push(cur = { s: w.s, e: w.e, t: [] });
      cur.t.push(w.n + ' ' + w.w);
      cur.e = w.e;
    }
    return `Композиция «${info.comp}» ${info.w}×${info.h}, ${info.fps} к/с, ${info.duration.toFixed(1)} с, слов ${ws.length}.\n` +
      lines.map((l) => `${l.s.toFixed(2)}–${l.e.toFixed(2)} | ${l.t.join(' ')}`).join('\n');
  }

  // decision: { fixes {"n": "текст" | ""}, breaks [n…] — последнее слово каждого субтитра, keys [n…] — ключевые слова }
  async function captions(comp, presetId, decision) {
    const p = preset(presetId);
    const { info, words: ws } = await words(comp);
    const caps = group(ws, p, decision || {});
    say('Кладу субтитры в After Effects…');
    const r = await host('captions', { comp: info.id, preset: p, captions: caps });
    return Object.assign(r, { preset: p.name, captions: caps.length, text: caps.map((c) => c.lines.join(' / ')).join(' | ') });
  }

  async function fromSrt(comp, presetId, file) {
    const p = preset(presetId);
    const caps = parseSrt(fs.readFileSync(file, 'utf8'), p);
    if (!caps.length) throw new Error('В файле нет субтитров: ' + path.basename(file));
    const r = await host('captions', { comp, preset: p, captions: caps });
    return Object.assign(r, { preset: p.name, captions: caps.length });
  }

  return { words, transcript, captions, fromSrt };
}

/* ---------- разбивка на субтитры ---------- */
const END = /[.!?…]["»)]*$/;
const SOFT = /[,:;—–-]["»)]*$/;
// слова, которыми не кончается ни строка, ни субтитр: предлоги, союзы, частицы (subtitry.md п. 4–5)
const WEAK = /^(и|в|во|на|с|со|к|ко|по|за|из|у|о|об|от|до|для|без|при|про|над|под|через|а|но|да|не|ни|что|как|или|ли|же|бы)$/i;
// правило монтажёра: точек (и многоточий) в конце субтитра нет; ? и ! остаются
const trimEnd = (s) => s.replace(/[\s.,;:…—–-]+$/, '');

function lines(text, p) {
  const max = p.lineChars || p.maxChars || 20;
  // «из-под края» только одной строкой: маска одна на блок, вторая строка проехала бы через первую
  if ((p.lines || 1) < 2 || p.intro === 'rise' || text.length <= max) return [text];
  const ws = text.split(' ');
  let best = null;
  for (let i = 1; i < ws.length; i++) {
    const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' ');
    const cost = Math.abs(a.length - b.length) + (WEAK.test(ws[i - 1].replace(/[^\wа-яё-]/gi, '')) ? 50 : 0);
    if (!best || cost < best.cost) best = { cost, l: [a, b] };
  }
  if (best && best.cost >= 50 && text.length <= (p.maxChars || max * 2)) return [text];   // иначе предлог или союз остался бы в конце строки
  return best ? best.l : [text];
}

function group(ws, p, dec) {
  const fixes = dec.fixes || {}, breaks = new Set(dec.breaks || []), keys = new Set(dec.keys || []);
  const lineEnds = new Set(dec.lineBreaks || []), bigSecond = new Set(dec.bigSecond || []);   // иерархия строк от мозга (14.11)
  const items = [];
  for (const w of ws) {
    const text = fixes[w.n] !== undefined ? String(fixes[w.n]) : w.w;
    if (text.trim()) items.push(Object.assign({}, w, { w: text }));
    else if (breaks.has(w.n) && items.length) breaks.add(items[items.length - 1].n);   // граница на убранном слове — на предыдущем
  }
  const maxW = p.maxWords || 99, maxC = p.maxChars || 20;
  const chunks = [];
  let cur = [];
  const len = (arr) => arr.map((x) => x.w).join(' ').length;
  for (let i = 0; i < items.length; i++) {
    const w = items[i], next = items[i + 1];
    cur.push(w);
    let cut = !next;
    if (!cut && maxW === 1) cut = true;
    else if (!cut && breaks.size) {
      // границы от Claude; слишком длинную фразу всё равно делим
      cut = breaks.has(w.n) || cur.length >= maxW || len(cur.concat(next)) > maxC * 1.6;
    } else if (!cut) {
      cut = cur.length >= maxW || len(cur.concat(next)) > maxC || next.s - w.e > 0.5 || END.test(w.w) ||
        (SOFT.test(w.w) && len(cur) >= maxC * 0.5);
    }
    // рез по длине после предлога/союза: переносим это слово в следующий субтитр («Монтаж за пять / минут без» → «…минут / без лишних»)
    if (cut && next && !breaks.has(w.n) && cur.length > 1 && WEAK.test(w.w)) { cur.pop(); chunks.push(cur); cur = [w]; continue; }
    if (cut) { chunks.push(cur); cur = []; }
  }
  // одно короткое слово отдельным субтитром («слов» на 0,6 с): приклеиваем к предыдущему, если влезает в maxChars
  for (let i = chunks.length - 1; i > 0; i--) {
    const c = chunks[i], prev = chunks[i - 1];
    if (c.length === 1 && maxW > 1 && !breaks.has(prev[prev.length - 1].n) && !END.test(prev[prev.length - 1].w) &&
        c[0].s - prev[prev.length - 1].e <= 0.5 && len(prev.concat(c)) <= maxC && prev.length < maxW) {
      chunks.splice(i - 1, 2, prev.concat(c));
    }
  }
  const caps = chunks.map((c) => ({ start: c[0].s, last: c[c.length - 1].e, ws: c }));
  return caps.map((c, i) => {
    const next = caps[i + 1];
    let end = c.last + 0.25;
    if (next && next.start - c.last < 0.35) end = next.start;          // без мелькания между субтитрами
    if (next) end = Math.min(end, next.start);
    end = Math.max(end, Math.min(c.start + 0.3, next ? next.start : c.start + 0.3));
    const text = trimEnd(c.ws.map((w) => w.w).join(' '));
    // стиль с крупной и мелкой строкой: перенос строки там, где решил мозг (14.11 его слова: «акцент где ставить, выше, больше… чтобы это делал ты»)
    const cut = p.line2 && (p.lines || 1) > 1 && p.intro !== 'rise' ? c.ws.findIndex((w, i) => i < c.ws.length - 1 && lineEnds.has(w.n)) : -1;
    // мозг ставил переносы, а в этом субтитре нет: значит, одной строкой (прогон 14.11: «В интернете» резалось на «В / интернете»)
    const oneLine = p.line2 && lineEnds.size && cut < 0 && text.length <= (p.maxChars || 40);
    const ls = cut >= 0 ? [c.ws.slice(0, cut + 1).map((w) => w.w).join(' '), trimEnd(c.ws.slice(cut + 1).map((w) => w.w).join(' '))] : oneLine ? [text] : lines(text, p);
    const swap = p.line2 && ls.length > 1 && c.ws.some((w) => bigSecond.has(w.n)) ? true : undefined;
    return { start: c.start, end, text, lines: ls, swap,
      words: c.ws.map((w) => ({ t: Math.max(0, w.s - c.start), w: w.w, key: keys.has(w.n) || undefined })) };
  });
}

function srtTime(s) {
  const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : NaN;
}
// SRT (например, из ClodexCut в Premiere): время слов внутри субтитра — по длине слов
function parseSrt(src, p) {
  const out = [];
  for (const block of src.replace(/^﻿/, '').replace(/\r/g, '').split(/\n\s*\n/)) {
    const ls = block.trim().split('\n');
    const t = ls.findIndex((l) => l.includes('-->'));
    if (t < 0) continue;
    const [a, b] = ls[t].split('-->').map(srtTime);
    const text = ls.slice(t + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!text || !(b > a)) continue;
    const ws = text.split(' ');
    const total = ws.reduce((s, w) => s + w.length + 1, 0), span = Math.min(b - a, Math.max(0.2, (b - a) * 0.85));
    let acc = 0;
    const words = ws.map((w) => { const x = { t: span * acc / total, w }; acc += w.length + 1; return x; });
    const keep = ls.slice(t + 1).filter((l) => l.trim());
    out.push({ start: a, end: b, text, lines: (p.lines || 1) >= 2 && keep.length === 2 ? keep : lines(text, p), words });
  }
  return out;
}

// Другой стиль к уже поставленным субтитрам: host отдаёт субтитры со слоёв (collect), строки разбиваются заново под стиль
async function restyle(host, comp, p) {
  const r = await host('restyle', { comp, collect: true });
  const caps = r.captions.map((c) => {
    const text = c.lines.join(' ');
    return Object.assign({}, c, { text, lines: p.line2 && (c.lines || []).length === 2 ? c.lines : lines(text, p) });
  });
  const out = await host('captions', { comp: r.id, preset: p, captions: caps });
  return { comp: r.comp, made: out.made };
}

module.exports = { makeAe, presets, preset, savePreset, group, parseSrt, restyle, lines, WORK, PRESETS, MINE, BUILD, whisperMissing: () => (PP.whisperMissing ? PP.whisperMissing() : '') };

// самопроверка разбивки: node pipeline.js --test
if (require.main === module && process.argv[2] === '--test') {
  const assert = require('assert');
  const ws = 'Привет, это тест. Мы делаем субтитры для After Effects прямо сейчас'.split(' ')
    .map((w, i) => ({ n: i + 1, w, s: i * 0.4, e: i * 0.4 + 0.3 }));
  const c = group(ws, { maxWords: 3, maxChars: 16 }, { keys: [5] });
  assert.strictEqual(c[0].text, 'Привет, это');                   // не длиннее maxChars
  assert.ok(c.every((x) => x.words.length <= 3));
  assert.ok(c.every((x, i) => !c[i + 1] || x.end <= c[i + 1].start));
  assert.ok(c.some((x) => x.words.some((w) => w.key && w.w === 'делаем')));
  const one = group(ws, { maxWords: 1 }, {});
  assert.strictEqual(one.length, ws.length);
  const br = group(ws, { maxWords: 99, maxChars: 30 }, { breaks: [3, 8], fixes: { 2: 'это,', 4: '' } });
  assert.deepStrictEqual(br.map((x) => x.text), ['Привет, это, тест', 'делаем субтитры для After', 'Effects прямо сейчас']);
  // иерархия строк от мозга (14.11): перенос после слова 1, крупная вторая у субтитра со словом 2
  const hp = { line2: { scale: 0.6 }, lines: 2, lineChars: 18, maxWords: 99, maxChars: 40 };
  const hw = 'Монтаж за пять минут'.split(' ').map((w, i) => ({ n: i + 1, w, s: i * 0.3, e: i * 0.3 + 0.2 }));
  const h1 = group(hw, hp, { breaks: [4], lineBreaks: [1] })[0];
  assert.deepStrictEqual(h1.lines, ['Монтаж', 'за пять минут']); assert.strictEqual(h1.swap, undefined);
  const h2 = group(hw, hp, { breaks: [4], lineBreaks: [2], bigSecond: [3] })[0];
  assert.deepStrictEqual(h2.lines, ['Монтаж за', 'пять минут']); assert.strictEqual(h2.swap, true);
  assert.strictEqual(group(hw, { lines: 2, lineChars: 18 }, { breaks: [4], lineBreaks: [1] })[0].swap, undefined);   // без line2 перенос по-старому
  // прогон 14.11: «В интернете» без переноса от мозга остаётся одной строкой, предлог не висит в конце
  const vi = 'В интернете уже'.split(' ').map((w, i) => ({ n: i + 1, w, s: i * 0.3, e: i * 0.3 + 0.2 }));
  assert.deepStrictEqual(group(vi, Object.assign({}, hp, { lineChars: 10, maxChars: 20 }), { breaks: [2, 3], lineBreaks: [99] })[0].lines, ['В интернете']);
  assert.deepStrictEqual(lines('В интернете', { lines: 2, lineChars: 10, maxChars: 20 }), ['В интернете']);
  const srt = parseSrt('1\n00:00:01,000 --> 00:00:02,500\nОдин два\n\n2\n00:00:02,500 --> 00:00:04,000\nтри\n', {});
  assert.strictEqual(srt.length, 2);
  assert.strictEqual(srt[0].words[1].w, 'два');
  const sample = 'Монтаж за пять минут без лишних слов'.split(' ').map((w, i) => ({ n: i + 1, w, s: i * 0.28, e: i * 0.28 + 0.25 }));
  const g1 = group(sample, { maxWords: 6, maxChars: 30 }, {});
  assert.ok(g1.every((x) => !WEAK.test(x.text.split(' ').pop())), 'предлог в конце: ' + g1.map((x) => x.text).join(' | '));
  assert.ok(g1.every((x) => x.words.length > 1), 'слово-сирота: ' + g1.map((x) => x.text).join(' | '));
  assert.deepStrictEqual(lines('Монтаж за пять минут', { lines: 2, lineChars: 10 }), ['Монтаж', 'за пять минут']);   // не «Монтаж за / пять минут»
  const lost = group(ws, { maxWords: 99, maxChars: 30 }, { breaks: [4], fixes: { 4: '' } });
  assert.strictEqual(lost[0].text, 'Привет, это тест');           // граница на убранном слове не теряется
  console.log('ok');
}

/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
// Draft pipeline shared by the MCP server (Claude's tools) and the panel's quick-action buttons.
// host(name, args) runs chk_<name> in Premiere and resolves to the parsed result (throws on {error}).
// Heavy lifting is in Python: <brain>/.claude/skills/chernovoy-montazh/scripts.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

// В мозге — навык рядом (как раньше); в сборке для других (15.11) — копия в brain/ внутри расширения
const PLAT = require('../js/platform.js');
const SCRIPTS = [path.resolve(__dirname, '..', '..', 'skills', 'chernovoy-montazh', 'scripts'),
  path.resolve(__dirname, '..', 'brain', '.claude', 'skills', 'chernovoy-montazh', 'scripts'),
  path.resolve(__dirname, '..', '..', 'brain', '.claude', 'skills', 'chernovoy-montazh', 'scripts')].find((d) => fs.existsSync(d))   // последний: копия в сборке AE (pp/mcp → brain AE)
  || path.resolve(__dirname, '..', '..', 'skills', 'chernovoy-montazh', 'scripts');
const TRANSCRIPT_VERSION = 5; // = "version" in transcribe.py output; bump to re-transcribe cached media
const CACHE = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'chernovik', 'cache');
// Стиль, выбранный чипом в панели (main.js пишет при выборе): по его шрифту draft.py/subs.py меряют строки в px —
// широкий Manrope (KE Studio 2) давал 3 строки там, где узкий Bebas (KE Studio 4) влезал в 2.
const STYLE_FILE = path.join(CACHE, '..', 'style.json');
function chosenStyle() {
  try { return readJson(STYLE_FILE).file || null; } catch (e) { return null; }
}

// bg — фоновая подготовка: уступает видеокарту сборке и кнопкам (scripts/memo.py, CHK_BG)
// onLine — строки stderr по мере появления (transcribe.py: PROGRESS / VRAM)
// 15.11: живые процессы Python, чтобы «стоп» и закрытие панели их убивали (раньше Whisper оставался и держал видеокарту)
const kids = new Set();
function killKids() {
  for (const k of kids) PLAT.killTree(k.pid);
  kids.clear();
}
function python(script, args, bg, onLine) {
  const env = Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' });
  if (bg) env.CHK_BG = '1';
  else delete env.CHK_BG;
  return new Promise((resolve, reject) => {
    const child = PLAT.execFileProtected(PLAT.PYTHON, [path.join(SCRIPTS, script), ...args],
      { cwd: SCRIPTS, env, maxBuffer: 64 << 20, windowsHide: true },
      (err, stdout, stderr) => { kids.delete(child); err ? reject(new Error(script + ': ' + (stderr || err.message).slice(-1500))) : resolve(stdout); });
    kids.add(child);
    if (onLine) child.stderr.on('data', (d) => String(d).split(/\r?\n/).forEach((l) => l && onLine(l)));
  });
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));

// 23.11 его слова: «если нет модели Whisper, не показывать „распознаёт речь“, а писать „не сделано: установите Whisper“».
// Без модели на диске transcribe.py молча качал ~3 ГБ с Hugging Face (на Mac под Radio Silence = вечное «Распознаю речь…»).
// Та же проверка, что «Модель Whisper» в «Настройке» KE Studio (engine.js whisperModel): model.bin больше 1 ГБ = не оборванная загрузка
const NO_WHISPER = 'нет модели Whisper для распознавания речи. Установите Whisper (KE Studio → «Настройка» → «Модель Whisper»), тогда смогу.';
function whisperMissing() {
  const hub = process.env.HF_HUB_CACHE || path.join(process.env.HF_HOME || path.join(os.homedir(), '.cache', 'huggingface'), 'hub');
  const snaps = path.join(hub, 'models--Systran--faster-whisper-large-v3', 'snapshots');
  try { if (fs.readdirSync(snaps).some((d) => { try { return fs.statSync(path.join(snaps, d, 'model.bin')).size > 1e9; } catch (e) { return false; } })) return ''; } catch (e) {}
  return NO_WHISPER;
}

// Время этапов сборки (мс) — строкой в %LOCALAPPDATA%\chernovik\timings.jsonl. Только для разбора «где ушли секунды»
// (10.10.2026: build_draft шёл от 3.6 до 18 с на одинаковых роликах); Claude это не видит, токенов не тратит.
const TIMINGS = path.join(CACHE, '..', 'timings.jsonl');
function stopwatch(what, sequence) {
  const t0 = Date.now(), row = { at: new Date(t0).toISOString(), what, sequence };
  let last = t0;
  return {
    lap(name) { const now = Date.now(); row[name] = now - last; last = now; },
    done(extra) {
      Object.assign(row, extra, { total: Date.now() - t0 });
      try { fs.appendFileSync(TIMINGS, JSON.stringify(row) + '\n'); } catch (e) {}
    },
  };
}

// Строки журнала cuts.py/draft.py, которые монтажёру надо послушать: «71.09–71.69: «уже? [Э -э,] это» — э-э вырезано
// (не подтверждено на слух — проверить)», «40.48: рез у слова «это» поставлен по перераспознаванию — послушать».
const CHECK_RE = /проверить|послушать|не попали|не удалось/;
const TPS = 254016000000;

// Секунды исходника → секунды таймлайна по кускам V1, как они лежат сейчас (с перестановкой и правками монтажёра).
// Место внутри вырезанного (э-э, вдох) — это склейка: ближайший край соседнего куска. Дальше 1.5 с от любого
// куска — место ушло вместе с выкинутым дублем, на таймлайне его нет.
function toTimeline(pieces, t) {
  let best = null;
  for (const p of pieces) {
    const len = p.end - p.start, a = p.in, b = p.in + len;
    if (t >= a - 1e-3 && t <= b + 1e-3) return p.start + Math.min(Math.max(t - a, 0), len);
    const dist = t < a ? a - t : t - b;
    if (dist < 1.5 && (!best || dist < best.dist)) best = { dist, at: t < a ? p.start : p.end };
  }
  return best ? best.at : null;
}

// Таймкод, как его называет монтажёр: «6:29» = 6 с 29 кадров, «1:32:03» = 1 мин 32 с 3 кадра.
function timecode(sec, timebase) {
  const fps = timebase ? TPS / timebase : 29.97, nominal = Math.round(fps);
  const f = Math.round(sec * fps), ff = f % nominal, s = Math.floor(f / nominal);
  const pad = (n) => String(n).padStart(2, '0');
  return (s >= 60 ? Math.floor(s / 60) + ':' + pad(s % 60) : String(s)) + ':' + pad(ff);
}

// Склейка рядом с местом из журнала. Журнал пишет, где рез задуман («92.24–92.78: э-э вырезано»), а на таймлайне
// склейка встала по звуку чуть иначе (92.53, C0034) — кнопка должна вести ровно на склейку. a–b — место по исходнику.
function nearCut(pieces, a, b) {
  let best = null;
  const mid = (a + b) / 2;
  for (const p of pieces) {
    for (const [src, at] of [[p.in, p.start], [p.in + p.end - p.start, p.end]]) {
      if (src < a - 0.3 || src > b + 0.3) continue;
      if (!best || Math.abs(src - mid) < best.d) best = { d: Math.abs(src - mid), at };
    }
  }
  return best ? best.at : null;
}

// Место из журнала (p.a–p.b по исходнику) → время таймлайна по кускам pc (chk_pieces); пишет p.t и p.tc.
// null — места на таймлайне нет (выкинуто дублем или вырезано монтажёром).
function placeAt(pc, p) {
  // растянутое слово и оставленный «вдох» — не склейка: плейхед на их начало
  let t = /тянется|щелчком/.test(p.line) ? null : nearCut(pc.pieces, p.a, p.b);
  if (t === null) t = toTimeline(pc.pieces, p.a);
  if (t === null) return null;
  p.t = t;
  p.tc = timecode(t, pc.timebase);
  return t;
}

function checkLabel(line) {
  let s = line.replace(/^[\d.]+(?:–[\d.]+)?:\s*/, '').split(' — ')[0];
  s = s.replace(/^рез у слова (.+?) (поставлен|не подтверждён).*$/, 'рез у $1');   // «рез у слова «это» поставлен по…»
  s = s.replace(/\s+-/g, '-').replace(/\s+/g, ' ');               // «[Э -э,]» → «[Э-э,]»
  return s.length > 40 ? s.slice(0, 39) + '…' : s;
}

// Что слушать в этом месте — строка под таймкодом в разделе «Проверить:».
const CHECK_WHY = [
  [/э-э вырезано.*не подтверждено/, 'э-э вырезано наугад: не остался ли хвост, цело ли слово'],
  [/по перераспознаванию/, 'склейка у слова поставлена по перераспознаванию: цело ли слово'],
  [/не подтвержд/, 'склейка не подтверждена на слух: цело ли слово'],
  [/тянется/, 'внутри может быть э-э — вырезать, не порвав слово, не смог'],
  [/щелчком/, 'оставил как речь — если это вдох, вырежи'],
];
function checkWhy(line) {
  const hit = CHECK_WHY.find(([re]) => re.test(line));
  return hit ? hit[1] : line.replace(/^[\d.]+(?:–[\d.]+)?:\s*/, '').split(' — ').slice(1).join(' — ')
    .replace(/\s*[—(]*\s*(проверить|послушать)\)?$/, '');
}

// Python runs in flight, by cache dir: the panel prepares a video in the background (while Claude thinks, or
// the next video of «Пачка») — a button pressed meanwhile waits for that run instead of starting a second one.
const inflight = new Map();
const watchers = new Map();   // cache dir → строка состояния того, кто ждёт распознавание (transcribe)
function once(key, run) {
  if (!inflight.has(key)) inflight.set(key, run().finally(() => inflight.delete(key)));
  return inflight.get(key);
}

// progress — строка «чем занят» в панели. opts.background — фоновая подготовка (prepare): уступает видеокарту.
function makePipeline(host, progress, opts) {
  const say = progress || (() => {});
  const bg = !!(opts && opts.background);

  async function clipInfo(sequence) {
    return glue(await host('clip_info', { sequence }));
  }

  // Several files on V1 (clip_info / batch_list «files», 24.10.2026): their sound one after another, file k from
  // second files[k].off — the one source the scripts see (16 kHz mono, as transcribe.py extracts anyway).
  // Glued once per layout: the name is the layout's hash, so the transcript cache stays valid.
  async function glue(clip) {
    if (!clip.files || clip.media) return clip;
    // 26.11 Codex: замена файла тем же путём и той же длины давала старую склейку; размер и время файла = его версия
    const ver = clip.files.map((f) => { try { const s = fs.statSync(f.media); return s.size + '|' + s.mtimeMs; } catch (e) { return ''; } });
    const key = crypto.createHash('md5').update(JSON.stringify([clip.files, ver])).digest('hex').slice(0, 10);
    const wav = path.join(CACHE, 'multi', 'multi-' + key + '.wav');
    if (!fs.existsSync(wav)) {
      await once(wav, () => {
        say('Склеиваю звук файлов V1…');
        fs.mkdirSync(path.dirname(wav), { recursive: true });
        const fs_ = clip.files, tmp = wav + '.part.wav';
        const chains = fs_.map((f, k) => `[${k}:a:0]atrim=0:${f.end},asetpts=PTS-STARTPTS,` +
          `aformat=sample_rates=16000:channel_layouts=mono,apad=whole_dur=${k + 1 < fs_.length ? fs_[k + 1].off - f.off : f.end}[a${k}]`);
        const graph = chains.join(';') + ';' + fs_.map((f, k) => `[a${k}]`).join('') + `concat=n=${fs_.length}:v=0:a=1`;
        const args = ['-y', '-v', 'error', ...fs_.flatMap((f) => ['-i', f.media]), '-filter_complex', graph, '-c:a', 'pcm_s16le', tmp];
        return new Promise((resolve, reject) => require(path.join(__dirname, '..', 'js', 'platform.js')).ffExecFile('ffmpeg', args, { windowsHide: true, maxBuffer: 16 << 20 },   // 20.11: через cmd, панель не замирает
          (err, so, se) => (err ? (fs.rmSync(tmp, { force: true }), reject(new Error('ffmpeg: ' + (se || err.message).slice(-800)))) : resolve(fs.renameSync(tmp, wav)))));   // Д4: недописанный .part.wav не копится
      });
    }
    clip.media = wav;
    return clip;
  }

  // Transcripts are cached per media file (path + size + mtime).
  function cacheOf(clip) {
    const st = fs.statSync(clip.media);
    const key = crypto.createHash('md5').update(clip.media + '|' + st.size + '|' + st.mtimeMs).digest('hex').slice(0, 10);
    const name = path.basename(clip.media, path.extname(clip.media));
    // 30.11 аудит: имя папки не длиннее 40 символов. Полное имя дважды в пути (папка и файл внутри) у длинных названий (yt-dlp)
    // давало больше 260 знаков, а у людей Windows по умолчанию без длинных путей: Python и ffmpeg такой путь не открывают.
    // shortcut: имя файла внутри папки полное (его берут transcribe.py и clicks.py), имена длиннее ~150 знаков всё ещё упрутся в 260
    const dir = path.join(CACHE, Array.from(name).slice(0, 40).join('') + '-' + key);
    return { dir, words: path.join(dir, name + '.words.json') };
  }

  async function transcribe(clip) {
    const { dir, words } = cacheOf(await glue(clip));
    let fresh = false;
    try { fresh = readJson(words).version === TRANSCRIPT_VERSION; } catch (e) {}
    if (!fresh) {
      if (whisperMissing()) throw new Error('Не сделано: ' + NO_WHISPER);
      say('Распознаю речь…');
      // прогресс — тому, кто ждёт: распознавание мог начать фоновый pipe (без строки состояния), а кнопка ждёт его же
      if (progress) watchers.set(dir, say);
      let slow = '';
      const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      const onLine = (l) => {
        const tell = watchers.get(dir);
        if (!tell) return;
        if (l.startsWith('VRAM ')) { slow = ' · ' + l.slice(5); tell('Распознаю речь' + slow); }
        const m = /^PROGRESS (\d+) (\d+)/.exec(l);
        if (m) tell(`Распознаю речь: ${mmss(+m[1])} из ${mmss(+m[2])}${slow}`);
      };
      const run = () => python('transcribe.py', [clip.media, dir], bg, onLine)
        .catch((e) => { throw /No module named '?faster_whisper/.test(e.message) ? new Error('Не сделано: ' + NO_WHISPER) : e; });   // пакета нет совсем
      // фоновая расшифровка этого же ролика могла уступить видеокарту — тогда дораспознаём сами
      // (распознанные участки — в кэше memo, заново не считаются)
      await once(dir, run).catch((e) => { if (bg) throw e; return once(dir, run); })
        .finally(() => { if (watchers.get(dir) === say) watchers.delete(dir); });
    }
    return { dir, words };
  }

  // Заранее, пока Claude решает: распознать ролик и прослушать всё, что сборка слушает при любом его решении
  // (резы пауз и вдохов, начала фраз — draft.py --warm). draft.py потом берёт готовое из кэша распознавания
  // (scripts/memo.py), результат тот же. clip — { media } (clip_info или пункт batch_list).
  // Ошибки не всплывают: настоящий вызов их покажет.
  function prepare(clip) {
    return transcribe(clip)
      .then(({ dir, words }) => once('warm|' + dir, () => python('draft.py', ['--warm', words], bg)))
      .catch(() => {});
  }

  // Текст ролика «как снято» — по исходникам V1 до резов этого запуска. После дублей V1 может сжаться до одного файла
  // (выкинут весь дубль-хук C0359, остался C0360) — clip_info тогда даёт другой исходник, и музыка заново распознавала
  // 10-минутный файл (26.10.2026, SHOOT_1023_11). Поэтому первый ответ clip_info на секвенцию запоминается.
  // shortcut: на всю жизнь pipe (в premiere-mcp.js — весь разговор); новый файл на V1 посреди разговора не увидит — тогда сбрасывать
  const asShot = new Map();
  // Перебивки читают существующий текст даже старой версии: обновление распознавателя не повод считать его заново.
  async function timelineTranscript(sequence) {
    const ps = await host('pieces', { sequence });
    const clip = asShot.get(ps.id) || await clipInfo(ps.id);
    const cached = cacheOf(clip);
    let data, reused = false;
    try {
      data = readJson(cached.words);
      reused = Array.isArray(data.words) && data.words.length > 0;
    } catch (e) {}
    if (!reused) data = readJson((await transcribe(clip)).words);
    const words = require('./broll').timelineWords(ps.pieces, data.words);
    if (!words.length) throw new Error('В оставшихся клипах не найден текст для перебивок.');
    return { id: ps.id, sequence: ps.sequence, width: ps.width, height: ps.height,
      timebase: ps.timebase, words, reused, pieces: ps.pieces };
  }
  async function transcript(sequence) {
    // 15.11: кэш только по ID: без sequence (= активная) и по имени («Sequence 01» в двух проектах) он отдавал
    // расшифровку прошлого ролика, а build_draft резал новый по её номерам слов
    const key = sequence || (await host('active')).id;
    const clip = asShot.get(key) || await clipInfo(key);
    asShot.set(clip.id, clip);
    const { words } = await transcribe(clip);
    const data = readJson(words);
    // громкость участков относительно человека в кадре: тихие (≤ −15 дБ) — фон, они вырезаются сами.
    // noise — «Субтитры сделал DimaTorzok», «Продолжение следует…»: не слова, вырезаются сами, Claude их не видит
    let levels = [], noise = new Set();
    try {
      const lv = JSON.parse(await python('cuts.py', ['--levels', words]));
      levels = Array.isArray(lv) ? lv : lv.levels;
      noise = new Set(lv.noise || []);
    } catch (e) {}
    const lines = data.regions.map(([s, e], r) => {
      const lv = levels[r];
      const tag = lv === undefined ? '' : lv <= -15 ? ` [ФОН ${Math.round(lv)} дБ — вырезается]` : lv <= -8 ? ` [тише ${Math.round(lv)} дБ]` : '';
      const ws = data.words.filter((w) => w.r === r);
      const real = ws.filter((w) => !noise.has(w.i));
      if (ws.length && !real.length) return `R${r} ${s.toFixed(2)}–${e.toFixed(2)} [мусор распознавания — вырезается]`;
      return `R${r} ${s.toFixed(2)}–${e.toFixed(2)}${tag} | ` + real.map((w) => w.i + ' ' + w.w).join(' ');
    });
    const src = clip.files
      ? `${clip.files.length} файла на V1 подряд, время общее: ` + clip.files.map((f) => `${path.basename(f.media)} с ${f.off} с`).join(', ') +
        ' (каждый файл — отдельный дубль; порядок на таймлайне — как у файлов)'
      : `исходник ${path.basename(clip.media)}`;
    return `Секвенция «${clip.sequence}» (проект ${clip.project}), ${src}, ` +
      `${data.duration.toFixed(1)} с, слов ${data.words.length}. Громкость участков — относительно человека в кадре.\n` +
      lines.join('\n');
  }

  // «Убрать паузы»: тишина, вдохи, э-э, шум — прямо в открытой секвенции (копий-черновиков монтажёр не хочет, 06.10.2026).
  // Уже порезанная секвенция режется дальше (каждый кусок теряет свои паузы).
  // 15.11: копия .prproj перед нарезкой (последние 10 на проект) в %LOCALAPPDATA%\chernovik\backups.
  // 26.11 полная проверка Codex Д3: несохранённый проект резался без копии; теперь сначала сохранить (его «делай, как считаешь нужным»)
  async function backup(sequence) {
    const r = await host('backup', { sequence });
    if (!r.path) throw new Error('проект ещё не сохранён: сохрани его (Ctrl+S, на Mac Cmd+S) и нажми ещё раз. Без копии не режу.');
    if (!r.saved || !fs.existsSync(r.path)) throw new Error('проект не сохранился — без копии не режу (проверь, не только ли для чтения файл).');
    // 26.11 Codex: два «Монтаж.prproj» в папках разных клиентов делили копии и лимит; метка полного пути разводит их
    const full = path.resolve(r.path), pid = crypto.createHash('md5').update(process.platform === 'win32' ? full.toLowerCase() : full).digest('hex').slice(0, 6);   // Д5: на Mac диск бывает с учётом регистра
    const dir = path.join(CACHE, '..', 'backups'), base = path.basename(r.path, '.prproj') + ' ' + pid;
    fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 23).replace(/[-:.]/g, '').replace('T', '-');   // с мс: две копии в одну секунду не затирают друг друга
    let out = path.join(dir, `${base} до нарезки ${stamp}.prproj`);
    for (let n = 1; fs.existsSync(out); n++) out = path.join(dir, `${base} до нарезки ${stamp}-${n}.prproj`);
    fs.copyFileSync(r.path, out);
    const mine = fs.readdirSync(dir).filter((f) => f.startsWith(base + ' до нарезки ')).sort();
    for (const f of mine.slice(0, -10)) try { fs.unlinkSync(path.join(dir, f)); } catch (e) {}
    return out;
  }

  async function cutPauses(sequence) {
    const sw = stopwatch('cut_pauses', sequence);
    const clip = await clipInfo(sequence);
    const t0 = Date.now();
    const { dir, words } = await transcribe(clip);
    sw.lap('transcribe');
    say('Ищу паузы, вдохи и э-э…');
    await python('cuts.py', [words]);
    const cuts = readJson(words.replace('.words.json', '.cuts.json'));
    sw.lap('cuts_py');
    say('Сохраняю копию проекта…');
    const saved = await backup(clip.id);
    say('Режу таймлайн…');
    const res = await host('apply_cuts', { sequence: clip.id, keep: cuts.keep });
    sw.lap('apply_cuts');
    saveChecks(dir, clip, cuts.log);
    const checks = await checkPlaces(clip.id, cuts.log).catch(() => null);
    say('Проверяю щелчки на склейках…');
    const clicks = await clickFades(clip.id);
    sw.lap('clicks');
    sw.done({ clips: res.pieces_on_v1, razors: res.razor_points, cuts: res.cuts_removed });
    return {
      sequence: res.sequence, before_s: cuts.duration, after_s: res.duration_s, pieces: res.pieces_on_v1,
      cuts_missed: res.cuts_missed, seconds: (Date.now() - t0) / 1000, backup: saved,
      breaths: cuts.log.filter((l) => l.includes('вдох')).length,
      check: cuts.log.filter((l) => l.includes('проверить')),
      checks, clicks,
    };
  }

  // Места «проверить» → раздел панели: { id (секвенции), places: [{ a, b (исходник), t (таймлайн, с), tc, label, why,
  // line }], notes }. notes — строки без времени («слова из keep не попали в нарезку…»): их панель показывает текстом.
  // t — по таймлайну на момент вызова. монтажёр правит секвенцию по списку, и каждая его правка сдвигает всё, что после
  // неё (09.10.2026: «1:41:22, а видео всего 1:40:27»), — поэтому перед переходом место пересчитывается (relocate).
  async function checkPlaces(sequence, log) {
    const lines = (log || []).filter((l) => CHECK_RE.test(l));
    if (!lines.length) return null;
    const pc = await host('pieces', { sequence });
    const places = [], notes = [];
    for (const line of lines) {
      const m = line.match(/^(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))?:/);
      if (!m) { notes.push(line); continue; }
      const p = { a: Number(m[1]), b: m[2] ? Number(m[2]) : Number(m[1]), label: checkLabel(line), why: checkWhy(line), line };
      if (placeAt(pc, p) !== null) places.push(p);
    }
    places.sort((a, b) => a.t - b.t);
    const uniq = places.filter((p, k) => !k || p.t - places[k - 1].t > 0.2);   // рез и э-э у одной склейки — одна кнопка
    return uniq.length || notes.length ? { id: pc.id, sequence: pc.sequence, places: uniq, notes } : null;
  }

  // Места — заново по кускам, как они лежат сейчас: p.t/p.tc обновляются, p.gone — места на таймлайне больше нет.
  async function relocate(c) {
    const pc = await host('pieces', { sequence: c.id });
    for (const p of c.places) if (!p.fixed) p.gone = placeAt(pc, p) === null;   // fixed — время таймлайна (субтитры)
    return c;
  }

  // «Проверить»: сам таймлайн — дыры между кусками V1 и куски короче 6 кадров (мелькнёт). Время — таймлайновое (fixed).
  async function timelineChecks(sequence) {
    const pc = await host('pieces', { sequence });
    const frame = (pc.timebase || 8475667200) / 254016000000, out = [];
    const ps = pc.pieces.slice().sort((a, b) => a.start - b.start);
    ps.forEach((p, k) => {
      const prev = k ? ps[k - 1].end : 0, gap = p.start - prev;
      if (gap > frame / 2) out.push({ t: prev, label: `дыра ${Math.round(gap / frame)} кадр.`, why: 'чёрный кадр между кусками — сдвинь стык', kind: 'cut' });
      const len = Math.round((p.end - p.start) / frame);
      if (len < 6) out.push({ t: p.start, label: `кусок ${len} кадр.`, why: 'мелькнёт — удали или дотяни', kind: 'cut' });
    });
    for (const p of out) { p.tc = timecode(p.t, pc.timebase); p.fixed = true; }
    return { end: ps.length ? ps[ps.length - 1].end : 0, places: out };
  }

  // Журнал сборки — свой у каждой секвенции: из одного исходника монтажёр собирает несколько секвенций (ROLIK_B_5:
  // C0037, 545352, вапвапвап, ыфваыва), а draft.json в кэше ролика один — меню показывало места чужой сборки.
  function checksFile(dir, id) {
    return path.join(dir, 'checks-' + String(id).replace(/[^\w-]/g, '_') + '.json');
  }
  function saveChecks(dir, clip, log) {
    try { fs.writeFileSync(checksFile(dir, clip.id), JSON.stringify({ sequence: clip.sequence, id: clip.id, log })); } catch (e) {}
  }

  // После сборки (since — начало запуска) и из меню (since = 0): журнал этой секвенции. Сборки до 09.10.2026 своего
  // журнала не имеют — тогда последний draft.json/cuts.json ролика, но только если секвенция порезана по нему.
  async function draftChecks(sequence, since) {
    const clip = await clipInfo(sequence);
    const { dir, words } = cacheOf(clip);
    const own = checksFile(dir, clip.id);
    if (fs.existsSync(own)) return fs.statSync(own).mtimeMs >= since ? checkPlaces(clip.id, readJson(own).log) : null;
    const logs = [path.join(dir, 'draft.json'), words.replace('.words.json', '.cuts.json')]
      .filter((f) => fs.existsSync(f) && fs.statSync(f).mtimeMs >= since)
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    if (!logs.length) return null;
    const d = readJson(logs[0]);
    const pc = await host('pieces', { sequence: clip.id });
    // куски секвенции начинаются там же, где куски этой сборки (монтажёр мог что-то дорезать — большинства хватит)
    const same = pc.pieces.filter((p) => (d.keep || []).some(([s]) => Math.abs(s - p.in) < 0.05)).length;
    return same * 2 >= pc.pieces.length ? checkPlaces(clip.id, d.log) : null;
  }

  // «Убрать дубли» / «Паузы + дубли» / «Сделать всё»: режет саму секвенцию по решению Claude (без копии).
  // Уже порезанная (например, «Убрать паузы») режется дальше: из её кусков остаётся то, что входит в keep.
  async function buildDraft({ sequence, keep, fixes, breaks, phrases, subtitles = true, pauses = true }) {
    const sw = stopwatch('build_draft', sequence);
    const clip = await clipInfo(sequence);
    const { dir, words } = await transcribe(clip);
    sw.lap('transcribe');
    const t0 = Date.now();
    const decision = path.join(dir, 'decision.json');
    fs.writeFileSync(decision, JSON.stringify({ keep, fixes: fixes || {}, breaks: breaks || [], phrases: !!phrases, pauses, timebase: clip.timebase, style: chosenStyle() }));
    say('Считаю резы…');
    await python('draft.py', [words, decision, dir]);
    const d = readJson(path.join(dir, 'draft.json'));
    sw.lap('draft_py');
    // by ID: the projects of a batch all have the same sequence names («Sequence 01»)
    const seq = clip.id;
    say('Сохраняю копию проекта…');
    const saved = await backup(seq);
    say('Режу таймлайн…');
    const cut = await host('apply_cuts', { sequence: seq, keep: d.keep });
    sw.lap('apply_cuts');
    saveChecks(dir, clip, d.log);
    if (d.order) {
      say('Расставляю куски по порядку…');
      const r = await host('reorder', { sequence: seq, keep: d.keep, order: d.order });
      sw.lap('reorder');
      if (r.gaps_or_disorder) throw new Error(`Куски переставлены с ошибкой: ${r.gaps_or_disorder} мест с дырой или не на месте — проверь таймлайн.`);
    }
    say('Проверяю щелчки на склейках…');
    const clicks = await clickFades(seq);
    sw.lap('clicks');
    let captions = 'не делались';
    if (subtitles) {
      say('Кладу субтитры…');
      await host('add_captions', { sequence: seq, srt: d.srt });
      sw.lap('add_captions');
      captions = 'ok';
    }
    const note = subtitles ? await applyStyle(seq) : undefined;     // последним: проект закрывается и открывается
    if (subtitles) sw.lap('style');
    sw.done({ clips: cut.pieces_on_v1, razors: cut.razor_points, cuts: cut.cuts_removed, recognized: d.recognized });
    return {
      sequence: clip.sequence, project: clip.project, before_s: d.before, after_s: cut.duration_s, clips: cut.pieces_on_v1, cuts_missed: cut.cuts_missed,
      captions, subtitles: subtitles ? d.subs : 0, short_subs_under_3s: subtitles ? d.short_subs : 0,
      seconds: (Date.now() - t0) / 1000, log: d.log, text: d.text, note, clicks, backup: saved,
    };
  }

  // «Сделать субтитры»: к черновику как он есть на таймлайне (порезан панелью или вручную).
  async function makeSubtitles({ sequence, fixes, breaks, phrases }) {
    const pieces = await host('pieces', { sequence });
    const clip = await clipInfo(pieces.id);
    const { dir, words } = await transcribe(clip);
    const pp = path.join(dir, 'pieces.json');
    const dp = path.join(dir, 'subs-decision.json');
    fs.writeFileSync(pp, JSON.stringify(pieces));
    fs.writeFileSync(dp, JSON.stringify({ fixes: fixes || {}, breaks: breaks || [], phrases: !!phrases, timebase: pieces.timebase, style: chosenStyle() }));
    say('Разбиваю текст на субтитры…');
    await python('subs.py', [words, pp, dp, dir]);
    const s = readJson(path.join(dir, 'subs.json'));
    say('Кладу субтитры…');
    await host('add_captions', { sequence: pieces.id, srt: s.srt });
    return { sequence: pieces.sequence, subtitles: s.subs, short_subs_under_3s: s.short_subs, text: s.text, note: await applyStyle(pieces.id) };
  }

  // «Зумы»: корректирующий слой с Transform над каждым вторым куском (как монтажёр прячет склейки).
  // Позиция — чтобы глаза при увеличении остались на месте. В «Сделать всё сразу» не входит.
  async function addZooms(sequence, scale) {
    const info = await host('zoom_info', { sequence });
    if (info.existing_zooms) throw new Error(`В «${info.sequence}» уже есть корректирующие слои (${info.existing_zooms}) — зумы не добавлены, чтобы не задвоить.`);
    if (info.pieces.length < 2) throw new Error('На V1 один кусок — зумы ставятся через склейку, сначала порежь секвенцию.');
    const dir = path.join(CACHE, 'zooms');
    fs.mkdirSync(dir, { recursive: true });
    const inp = path.join(dir, 'zoom_info.json'), out = path.join(dir, 'zooms.json');
    fs.writeFileSync(inp, JSON.stringify(info));
    say('Ищу глаза на кадрах…');
    await python('zooms.py', [inp, out].concat(scale ? [String(scale)] : []));
    const z = readJson(out);
    say('Ставлю зумы…');
    let r;
    try {
      r = await host('add_zooms', { sequence: info.id, scale: z.scale, items: z.items.map(({ start, end, pos }) => ({ start, end, pos })) });
    } catch (e) {
      const m = /NO_ADJUSTMENT_LAYER\s*(\d+x\d+)?/.exec(e.message);
      if (m)
        throw new Error(`В проекте нет корректирующего слоя размера кадра${m[1] ? ` ${m[1]}` : ''}. Открой эту секвенцию и создай слой (File → New → Adjustment Layer — размер по умолчанию как у секвенции), дальше ClodexCut возьмёт его сам.`);
      throw e;
    }
    return { sequence: r.sequence, track: r.track, zooms: r.zooms, scale: z.scale, eyes: z.eye_median,
             faces_found: `${z.detected} из ${z.total}` };
  }

  // Субтитры всех секвенций открытых проектов — как они лежат в сохранённом файле (проекты сначала сохраняются).
  // → [{ id, sequence, project, captions: [{ a, b, text, tc }], issues: [{ n, label, why }] }]
  // ids — только эти секвенции (null — все открытые); subs=false — без субтитров (не сохраняет проекты, без captions.py)
  async function readCaptions(ids, subs = true) {
    const { projects } = await host('caption_targets', { save: subs, ids: ids || null });   // 20.11: сохраняет только проекты выбранных секвенций
    const out = [];
    for (const pr of projects) {
      if (ids) pr.sequences = pr.sequences.filter((s) => ids.includes(s.id));
      if (!pr.sequences.length) continue;
      if (!subs) {
        for (const s of pr.sequences) out.push({ id: s.id, sequence: s.name, project: pr.project, timebase: Number(s.timebase), captions: [], issues: [] });
        continue;
      }
      const file = path.join(os.tmpdir(), 'claudecut-captions.json');
      await python('captions.py', [pr.path, file]);
      const got = readJson(file).sequences;
      for (const s of pr.sequences) {
        // секвенция без субтитров тоже нужна — «Проверить» смотрит и сам ролик
        const c = got.find((g) => g.uid === s.id) || got.find((g) => g.name === s.name) || { captions: [], issues: [] };
        for (const x of c.captions) x.tc = timecode(x.a, Number(s.timebase));
        out.push({ id: s.id, sequence: s.name, project: pr.project, path: pr.path, timebase: Number(s.timebase), captions: c.captions, issues: c.issues });
      }
    }
    return out;
  }

  // Щелчки на склейках (12.11.2026, монтажёр: «да, добавь»): после нарезки clicks.py находит по звуку исходника склейки,
  // которые щёлкают, и на них ставится микро-затухание 2 кадра (host click_fades). Нарезку не роняет: → строка для отчёта.
  // Несколько файлов на V1 не проверяем (in куска считается от своего файла, а звук в кэше склеен).
  async function clickFades(sequence) {
    try {
      const pc = await host('pieces', { sequence });
      if (pc.pieces.length < 2) return null;
      const clip = await host('clip_info', { sequence: pc.id });
      if (!clip.media || clip.files) return 'Щелчки на склейках не проверены: на V1 несколько файлов.';
      const fin = path.join(os.tmpdir(), 'claudecut-clicks-in.json'), fout = path.join(os.tmpdir(), 'claudecut-clicks-out.json');
      fs.writeFileSync(fin, JSON.stringify({ pieces: pc.pieces, media: clip.media, dir: cacheOf(clip).dir }));
      await python('clicks.py', [fin, fout]);
      const r = readJson(fout);
      if (!r.cuts.length) return `Щелчков на склейках нет (проверено стыков: ${r.joins}).`;
      const done = await host('click_fades', { sequence: pc.id, cuts: r.cuts, frames: 2 });
      return `Микро-затухание 2 кадра от щелчков: ${done.fades} из ${r.joins} склеек на ${done.track}` +
        (done.had ? `, ещё на ${done.had} уже стояло` : '') + (done.not_found ? `, ${done.not_found} не нашлись на дорожке` : '') + '.';
    } catch (e) {
      return 'Щелчки на склейках не проверены: ' + String(e.message || e).slice(0, 140);
    }
  }

  // «Проверить субтитры» + ворота вертикали (12.11.2026, монтажёр: «да, встраивай»): по тому, что СЕЙЧАС на таймлайне,
  // vorota.py --live ищет точку, знак в конце, короткое слово в конце строки, строку шире рамки стиля, ё; дыру в
  // субтитрах > 0,9 с; рез, который съел конец или начало слова (звук исходника из кэша ролика, если он есть).
  // s — секвенция из readCaptions. → { places: [{ t | n, what, why, kind }], notes: [строки без времени] }.
  async function gateChecks(s) {
    const pc = await host('pieces', { sequence: s.id });
    const inp = { captions: s.captions.map((c) => ({ a: c.a, b: c.b, text: c.text })), pieces: pc.pieces,
                  fps: TPS / Number(pc.timebase || s.timebase || 8475667200), style: chosenStyle(), dir: null, words: null };
    try {   // несколько файлов на V1 (clip.files) не проверяем: in куска считается от своего файла, а звук в кэше склеен
      const clip = await host('clip_info', { sequence: s.id });
      if (clip.media && !clip.files) Object.assign(inp, cacheOf(clip));
    } catch (e) {}
    const fin = path.join(os.tmpdir(), 'claudecut-gate-in.json'), fout = path.join(os.tmpdir(), 'claudecut-gate-out.json');
    fs.writeFileSync(fin, JSON.stringify(inp));
    await python('vorota.py', ['--live', fin, fout]);
    const r = readJson(fout);
    for (const p of r.places) if (p.t !== undefined) { p.tc = timecode(p.t, Number(pc.timebase)); p.fixed = true; }
    return r;
  }

  // Track Style дорожке субтитров — стиль, выбранный в панели. API его не ставит (premiere-panel-tech), поэтому как
  // fixCaptions: сохранить и закрыть проект, capstyle.py правит файл (.bak рядом), открыть снова на той же секвенции.
  // seq — ID секвенции. Сборку не роняет: → строка для отчёта («Стиль … поставлен» или почему нет).
  async function applyStyle(seq) {
    const style = chosenStyle();
    if (!style) return 'Стиль субтитров не выбран — дорожка без стиля.';
    const manual = ' Поставь вручную: дорожка субтитров → Track Style.';
    try {
      say('Ставлю стиль субтитров…');
      const { projects } = await host('caption_targets', { save: false });
      const pr = projects.find((p) => p.sequences.some((x) => x.id === seq));
      if (!pr) throw new Error('проект секвенции не найден');
      const name = (fs.readFileSync(style, 'utf8').match(/<StyleProjectItem[\s\S]*?<Name>([^<]+)<\/Name>/) || [])[1];     // имя стиля — внутри файла
      await host('import_style', { sequence: seq, file: style, name });       // уже в проекте — не дублирует
      const cl = await host('project_close', { path: pr.path });
      let r;
      try {
        // проект остался открытым — Premiere при следующем сохранении затёр бы правку файла
        if (!cl.closed) throw new Error('проект не закрылся');
        const outF = path.join(os.tmpdir(), 'claudecut-style.json');
        await python('capstyle.py', [pr.path, style, outF]);
        r = readJson(outF);
      } finally {
        await host('project_open', { path: pr.path, sequence: seq, back: cl.back });       // проект открывается в любом случае
      }
      return `Стиль ${r.style} поставлен (${r.done} субт.)` + (r.skip.length ? `, без стиля остались ${r.skip.length}: ${r.skip.map((x) => x.text || x.why).join('; ')}` : '') + '.' +
        (r.font_missing ? ' Шрифта этого стиля нет на компьютере: Premiere подставит похожий, длина строк может отличаться. Установи шрифт стиля или выбери другой стиль.' : '');   // 03.12 аудит
    } catch (e) {
      return 'Стиль субтитров не поставлен: ' + (e.message || e) + '.' + manual;
    }
  }

  // «Исправить автоматически»: fixes — [{ path (проект), seq, a, old, new? }]. По проекту: сохранить и закрыть,
  // capfix.py правит файл (копия .bak рядом), открыть снова с той же секвенцией. → { done, skip }
  async function fixCaptions(fixes) {
    const res = { done: [], skip: [] };
    const byProject = new Map();
    for (const f of fixes) (byProject.get(f.path) || byProject.set(f.path, []).get(f.path)).push(f);
    for (const [proj, list] of byProject) {
      say('Исправляю ' + path.basename(proj) + '…');
      let cl;
      try { cl = await host('project_close', { path: proj }); } catch (e) {
        res.skip.push(...list.map((f) => Object.assign({}, f, { why: e.message })));     // не сохранился — файл не трогаем
        continue;
      }
      try {
        // проект остался открытым — Premiere при следующем сохранении затёр бы правку файла
        if (!cl.closed) {
          res.skip.push(...list.map((f) => Object.assign({}, f, { why: 'проект не закрылся — файл не трогаю' })));
          continue;                                                                       // finally всё равно вернёт проект вперёд
        }
        const inF = path.join(os.tmpdir(), 'claudecut-fixes.json'), outF = path.join(os.tmpdir(), 'claudecut-fixed.json');
        fs.writeFileSync(inF, JSON.stringify(list.map(({ seq, a, old, new: nw }) => ({ seq, a, old, new: nw }))));
        await python('capfix.py', [proj, inF, outF]);
        const r = readJson(outF);
        res.done.push(...r.done);
        res.skip.push(...r.skip);
      } finally {
        await host('project_open', { path: proj, sequence: cl.active, back: cl.back });     // проект открывается в любом случае
      }
    }
    return res;
  }

  return { clipInfo, transcribe, prepare, transcript, timelineTranscript, cutPauses, buildDraft, makeSubtitles, addZooms, checkPlaces, draftChecks, relocate, timelineChecks, readCaptions, gateChecks, clickFades, fixCaptions, applyStyle };
}

module.exports = { makePipeline, STYLE_FILE, CHECK_RE, timecode, killKids, whisperMissing };

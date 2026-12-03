/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
// Stdio MCP-сервер, который запускает Claude Code из панели ClodexCut в After Effects. Вызовы After Effects идут
// через мост панели (HTTP 127.0.0.1:CC_PORT, токен CC_TOKEN → cc_* в host/host.jsx); субтитры — pipeline.js.
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const os = require('os');
const readline = require('readline');
const { makeAe, presets, savePreset, restyle, WORK } = require('./pipeline');

const PORT = Number(process.env.CC_PORT || 47812);
const TOKEN = process.env.CC_TOKEN || '';
const TEXT_RULES = '02_Процессы/Правила текста субтитров.md';
const COMP = { comp: { type: 'number', description: 'ID композиции (по умолчанию открытая)' } };

const TOOLS = [
  { name: 'ae_remember_name', description: 'Запомнить, как зовут монтажёра (он сам назвался в разговоре). Вызывать один раз; дальше имя придёт в задании само.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Имя, как он хочет, чтобы к нему обращались' } }, required: ['name'] } },
  { name: 'ae_status', description: 'Проект After Effects: композиции (id, размер, fps, длительность), слои открытой композиции (тип, время, текст), выделенные слои. Вызывай первым.',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'ae_transcript', description: 'Расшифровка речи композиции (Whisper по звуковым слоям), слова с номерами во времени композиции: «8.51–13.61 | 7 Бесполезно, 8 а …». Нужна перед ae_captions.',
    inputSchema: { type: 'object', properties: COMP } },
  { name: 'ae_captions', description: [
    'Анимированные субтитры по голосу: текстовый слой на каждый субтитр (старые субтитры ClodexCut заменяются), анимация по пресету,',
    'слова подсвечиваются по времени речи. Null «CC Субтитры» — ползунки «Size», «Height», цвета «Accent», «Key Words» для всех сразу (с 14.11 эффекты по-английски).',
    'Перед вызовом прочитай ae_transcript и ' + TEXT_RULES + ' (если его нет в запросе).',
  ].join(' '), inputSchema: { type: 'object', properties: Object.assign({
    preset: { type: 'string', description: 'id или название пресета (ae_presets)' },
    fixes: { type: 'object', additionalProperties: { type: 'string' },
      description: '{"номер слова": "исправленный текст"}; "" — не показывать слово (мусор, оговорка). Только изменённые слова: ё, пунктуация, ошибки распознавания, дефисы. Слова не добавлять и не переставлять.' },
    breaks: { type: 'array', items: { type: 'integer' },
      description: 'Номер ПОСЛЕДНЕГО слова каждого субтитра, все границы по порядку — по смыслу, в пределах maxWords/maxChars пресета. Не рвать предлог от слова, прилагательное от существительного, «не» от глагола. Пусто — разобьёт сама по длине и паузам.' },
    keys: { type: 'array', items: { type: 'integer' },
      description: 'Номера ключевых слов (цвет «Ключевые»): главное слово мысли, цифры, «бесплатно», «опасно» — примерно одно на 2–3 субтитра, не служебные слова.' },
    lineBreaks: { type: 'array', items: { type: 'integer' },
      description: 'Только для стиля с крупной и мелкой строкой (у пресета есть line2): номер ПОСЛЕДНЕГО слова первой строки в каждом двухстрочном субтитре. На крупную строку главное (1–2 слова: суть, цифра, действие), на мелкую остальное.' },
    bigSecond: { type: 'array', items: { type: 'integer' },
      description: 'Стиль с крупной и мелкой строкой: номер любого слова субтитров, где главное во второй строке (тогда крупная вторая, мелкая первая). Обычно крупная первая.' },
  }, COMP) } },
  { name: 'ae_restyle', description: 'Другой стиль (пресет) к уже поставленным субтитрам ClodexCut: текст, время и ключевые слова сохраняются, слои ставятся заново. Шрифт, цвет, анимацию менять так, а не правкой слоёв.',
    inputSchema: { type: 'object', properties: Object.assign({ preset: { type: 'string', description: 'id или название пресета (ae_presets)' } }, COMP), required: ['preset'] } },
  { name: 'ae_presets', description: 'Пресеты субтитров: id, название, описание и все поля (шрифт, цвета, анимация). Формат полей — presets/README.md.',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'ae_save_preset', description: 'Сохранить новый пресет субтитров (появится в панели). Поля как в ae_presets / README; base — id пресета, от которого взять остальное. Шрифт проверь через ae_fonts.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'имя файла, латиницей или по-русски' }, name: { type: 'string' }, tip: { type: 'string' } },
      required: ['name'], additionalProperties: true } },
  { name: 'ae_fonts', description: 'PostScript-имена шрифтов, установленных в системе, по части имени (q).',
    inputSchema: { type: 'object', properties: { q: { type: 'string' } } } },
  { name: 'ae_snapshot', description: 'Кадр композиции в PNG (время в секундах, по умолчанию текущее) — потом прочитай файл (Read) и посмотри, что получилось; сравни с референсом.',
    inputSchema: { type: 'object', properties: Object.assign({ time: { type: 'number' } }, COMP) } },
  { name: 'ae_social', description: 'Показать поверх кадра интерфейс площадки (направляющий слой «CC Как в соцсети», в рендер не идёт): reels, feed (лента 4:5), grid (сетка 3:4), tiktok, shorts; off — убрать. Зелёная рамка — безопасная зона для текста.',
    inputSchema: { type: 'object', properties: Object.assign({ kind: { type: 'string', enum: ['reels', 'feed', 'grid', 'tiktok', 'shorts', 'off'] } }, COMP), required: ['kind'] } },
  { name: 'ae_extendscript', description: 'Выполнить ExtendScript в After Effects (ES3: var, без let/стрелок/JSON; ключи in/class/default — в кавычках; вложенный ?: — только в скобках: a ? x : (b ? y : z), без скобок считает неверно). Возвращается String() последнего выражения, всё — одной отменой (Ctrl+Z). Для графики, анимации, выражений, правок слоёв. Match names свойств (ADBE …) надёжнее локализованных имён. Шрифт ставить через d.fontObject = app.fonts.getFontsByPostScriptName(имя)[0] — d.font = имя молча откатывается на Times. Массив в строку — .toString(), не "…"+массив. Точки эффектов (Ramp и т.п.) на текстовом слое: y = позиция.y − anchor.y + sourceRectAtTime().top. Пиксель-арт — корректирующий слой с Mosaic (Sharp Colors) над нужными слоями, свечение — после Mosaic. Сверяй с референсом по увеличенному кропу: шрифт, межстрочный, иконки, затемнение фона.',
    inputSchema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] } },
];

// Без CC_TOKEN (обычный чат Claude, 14.11): порт и токен из файла, который панель пишет при старте; читаем на каждый
// вызов, потому что после перезагрузки панели токен новый (как bridgeConfig в premiere-mcp.js)
function bridgeConfig() {
  if (TOKEN) return { port: PORT, token: TOKEN };
  let env;
  try { env = JSON.parse(fs.readFileSync(path.join(os.tmpdir(), 'claudecut-ae-mcp.json'), 'utf8')).mcpServers.ae.env; }
  catch (_) { throw new Error('Нет подключения ClodexCut: открой After Effects и панель ClodexCut.'); }
  const port = Number(env.CC_PORT || 47812), token = env.CC_TOKEN;
  if (!Number.isInteger(port) || port < 1 || port > 65535 || typeof token !== 'string' || !token)
    throw new Error('Некорректные параметры моста ClodexCut в After Effects.');
  return { port, token };
}

function callPanel(name, args) {
  let conn;
  try { conn = bridgeConfig(); } catch (e) { return Promise.resolve({ ok: false, text: e.message }); }
  return new Promise((resolve) => {
    const body = JSON.stringify({ name, args: args || {} });
    const req = http.request({ host: '127.0.0.1', port: conn.port, path: '/tool', method: 'POST',
      headers: { 'content-type': 'application/json', 'x-cc-token': conn.token, 'content-length': Buffer.byteLength(body) } },
    (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve(res.statusCode === 403 ? { ok: false, text: 'Токен панели устарел: перезапусти панель ClodexCut в After Effects' }
        : { ok: res.statusCode === 200 && !/^\{"error"\s*:/.test(data), text: data }));
    });
    // 15.11 аудит: без ответа (открыт диалог в AE) запрос висел бесконечно
    req.setTimeout(10 * 60 * 1000, () => { resolve({ ok: false, text: 'After Effects не ответил за 10 минут: возможно, открыт диалог' }); req.destroy(); });
    req.on('error', (e) => resolve({ ok: false, text: 'Панель ClodexCut в After Effects недоступна (' + e.code + '). After Effects и панель должны быть открыты.' }));
    req.end(body);
  });
}
async function host(name, args) {
  const r = await callPanel(name, args);
  if (!r.ok) throw new Error(r.text);
  return JSON.parse(r.text);
}
const ae = makeAe(host);

async function runTool(name, a) {
  switch (name) {
    case 'ae_remember_name': {   // 03.12: имя монтажёра для заданий нейросети (whoNote в js/main.js)
      const n = String(a.name || '').replace(/[\r\n"«»]/g, ' ').trim().slice(0, 40);
      if (!n) throw new Error('Пустое имя');
      const dir = require('path').join(require('os').homedir(), '.clodexcut'), f = require('path').join(dir, 'profile.json');
      let prof = {}; try { prof = JSON.parse(require('fs').readFileSync(f, 'utf8')) || {}; } catch (e) {}
      require('fs').mkdirSync(dir, { recursive: true });
      require('fs').writeFileSync(f, JSON.stringify(Object.assign(prof, { name: n })));
      return 'Запомнил: ' + n;
    }
    case 'ae_transcript': return ae.transcript(a.comp);
    case 'ae_captions': {
      const r = await ae.captions(a.comp, a.preset, a);
      return JSON.stringify(r);
    }
    case 'ae_restyle': {
      const p = presets().find((x) => x.id === a.preset || x.name === a.preset);
      if (!p) throw new Error('Нет пресета ' + a.preset);
      return JSON.stringify(await restyle(host, a.comp, p));
    }
    case 'ae_presets': return JSON.stringify(presets().map((p) => Object.assign({}, p, { ffx: p.ffx ? path.basename(p.ffx) : undefined })));
    case 'ae_save_preset': return 'Сохранён пресет ' + savePreset(a);
    case 'ae_snapshot': {
      fs.mkdirSync(WORK, { recursive: true });
      const file = path.join(WORK, 'snap-' + Date.now() + '.png').split('\\').join('/');
      const info = await host('snapshot', { comp: a.comp, time: a.time, file });
      // 14.11: кадр сразу картинкой в ответе (saveFrameToPng пишет не сразу — ждём файл), уменьшенный до 960 px
      let size = -1;
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 250));
        const n = fs.existsSync(file) ? fs.statSync(file).size : 0;
        if (n > 0 && n === size) break;
        size = n;
      }
      if (!(size > 0)) return JSON.stringify(info);
      const small = file.replace(/\.png$/, '-s.png');
      await new Promise((resolve) => require('child_process').execFile('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file,
        '-vf', 'scale=w=960:h=960:force_original_aspect_ratio=decrease', '-y', small], { windowsHide: true }, () => resolve()));
      const img = fs.existsSync(small) ? small : file;
      return { content: [{ type: 'image', data: fs.readFileSync(img).toString('base64'), mimeType: 'image/png' },
        { type: 'text', text: JSON.stringify(Object.assign({}, info, { file })) }] };
    }
    default: return JSON.stringify(await host(name.replace(/^ae_/, ''), a));
  }
}

// 02.12 монтаж монтажёра на Antigravity не порезался: agy иногда обнуляет вложенные аргументы (keep и fixes пришли null,
// пробой воспроизведено без Premiere), а строки доходят всегда. Для agy объекты и массивы объявляем JSON-строкой;
// строку на месте объекта/массива разбираем обратно для любого мозга (Gemini и сама иногда так шлёт)
const AGY = process.env.CC_ENGINE === 'agy';
function propsOf(name) { const t = TOOLS.find((x) => x.name === name); return (t && t.inputSchema && t.inputSchema.properties) || {}; }
const deep = (s) => s && (s.type === 'array' || s.type === 'object');
function listTools() {
  if (!AGY) return TOOLS;
  return TOOLS.map((t) => {
    const p = (t.inputSchema && t.inputSchema.properties) || {}, q = {};
    for (const k in p) q[k] = deep(p[k]) ? { type: 'string', description: 'JSON-строкой (' + JSON.stringify(Object.assign({}, p[k], { description: undefined })) + '). ' + (p[k].description || '') } : p[k];
    return Object.assign({}, t, { inputSchema: Object.assign({}, t.inputSchema, { properties: q }) });
  });
}
function fixArgs(name, a) {
  const p = propsOf(name), t = TOOLS.find((x) => x.name === name), req = (t.inputSchema && t.inputSchema.required) || [];
  for (const k in a) {
    if (a[k] === null) { delete a[k]; continue; }
    if (typeof a[k] === 'string' && deep(p[k])) {
      try { a[k] = JSON.parse(a[k]); } catch (e) { throw new Error(k + ': не разобрал JSON (' + e.message + '). Передай ' + k + ' JSON-строкой без лишнего текста.'); }
    }
  }
  const miss = req.filter((k) => a[k] === undefined);
  if (miss.length) throw new Error('Пришло пустым: ' + miss.join(', ') + '. Ничего не изменено. Повтори вызов, передав ' + miss.join(', ') + ' JSON-строкой, например keep: "[[40,53],[63,82]]".');
  return a;
}

function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  if (id === undefined) return;
  if (method === 'initialize') {
    send({ jsonrpc: '2.0', id, result: { protocolVersion: (params && params.protocolVersion) || '2024-11-05',
      capabilities: { tools: {} }, serverInfo: { name: 'ae', version: '0.1.0' } } });
  } else if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: listTools() } });
  } else if (method === 'tools/call') {
    const name = params && params.name;
    if (!TOOLS.some((t) => t.name === name)) { send({ jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + name } }); return; }
    let text, isError = false;
    try { text = await runTool(name, fixArgs(name, params.arguments || {})); } catch (e) { text = String(e.message || e); isError = true; }
    if (text && typeof text === 'object' && text.content) send({ jsonrpc: '2.0', id, result: { content: text.content, isError } });   // картинка
    else send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], isError } });
  } else if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
  } else {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
  }
});

'use strict';
/* Показ Takt в KE Studio (08.12): настоящее окно Takt (apps/Takt/ui, копия при сборке), вместо Electron заглушка window.api.
   Ничего не пишет на диск, нейросеть не зовёт. Пример: его ролик блога C0442 (его выбор 08.12), 15 с, материалы ui/demo-takt
   (делает test/demo-takt-make.py из настоящего проекта Takt). Ход монтажа, волна, слова и паузы те же, что шлёт движок Takt.
   Своё хранилище в памяти: настройки окна Takt не смешиваются с KE Studio и каждый показ начинается с чистого листа.
   Знакомство ведёт live.js (PANELS.takt.tour), KE_DEMO_RESET = как было. */
(function () {
  const mem = {};
  const store = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, clear: () => { for (const k in mem) delete mem[k]; }, key: (i) => Object.keys(mem)[i] || null, get length() { return Object.keys(mem).length; } };
  try { Object.defineProperty(window, 'localStorage', { value: store, configurable: true }); } catch (e) {}

  // файлы показа лежат в ui/demo-takt; окно Takt делает из пути file:/// (url() в его index.html), поэтому путь настоящий, с диском
  let dir = decodeURIComponent(new URL('../../demo-takt/', location.href).pathname);
  if (/^\/[A-Za-z]:/.test(dir)) dir = dir.slice(1).replace(/\//g, '\\');   // Windows: C:\…\ui\demo-takt\  (Mac: /Applications/…)
  const sep = dir.includes('\\') ? '\\' : '/', F = (n) => dir + n;
  const VIDEO = F('C0442.mp4'), MUSIC = F('music.mp3'), THUMB = F('thumb.jpg');
  const HUB = sep === '\\' ? 'C:\\KE Hub\\Takt' : '/Users/you/KE Hub/Takt';
  const data = () => window.TAKT_DEMO;   // ui/demo-takt/data.js, подключается перед этим файлом (build.js)
  // быстрый прогон ворот знакомства (test/tour-gate.js, KE_TOUR_FAST в окне KE Studio): монтаж и ответы в 10 раз быстрее
  const fast = () => { try { return !!window.parent.KE_TOUR_FAST; } catch (e) { return false; } };
  const wait = (ms) => new Promise((r) => setTimeout(r, fast() ? ms / 10 : ms));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const on = { stage: [], heard: [] };
  let projs = {}, stop = false;
  const fresh = () => {
    projs = {};
    const w = HUB + sep + 'Блог C0442';   // готовый проект в списке предокна
    projs[w] = { name: 'Блог C0442', fmt: '9:16', done: true, at: Date.now() - 86400e3, media: [VIDEO] };
  };
  fresh();
  const full = (w) => { const d = data(), p = clone(d.project); p.work = w; p.name = projs[w].name; p.video = VIDEO; if (p.music) p.music.file = MUSIC; return p; };
  const mediaOf = (w) => (projs[w] ? projs[w].media : []).map((f) => ({ path: f, name: f === VIDEO ? 'C0442.MP4' : f.split(sep).pop(), kind: 'video', ok: true, main: !!projs[w].done && f === VIDEO, thumb: THUMB }));

  async function analyze(file, brain, fmt, work, opts) {
    stop = false;
    const run = typeof RUN !== 'undefined' ? RUN : ['Готовлю видео', 'Слушаю речь', 'Нейросеть выбирает дубли', 'Убираю паузы', 'Расставляю планы', 'Делаю субтитры', 'Собираю ролик на таймлайне'];
    for (let i = 0; i < run.length; i++) {
      if (stop) return { cancelled: true };
      on.stage.forEach((f) => f({ k: i + 1, n: run.length, text: run[i] }));
      if (i === 1) { await wait(700); const d = data(); on.heard.forEach((f) => f(clone(d.heard))); await wait(1500); }
      else await wait(650);
    }
    const p = projs[work] || (projs[work] = { name: 'Новый проект', fmt: '9:16', media: [] });
    p.done = true; if (!p.media.includes(VIDEO)) p.media.unshift(VIDEO);
    const pr = full(work); if (opts && opts.music === 'none') pr.music = null;
    return { project: pr, timeline: { takes: null }, work };
  }

  const GFX = [{ op: 'gfx', t: 'title', s: 0.3, e: 3.3, text: 'Рилсы делает нейронка', accent: 'нейронка' },
    { op: 'gfx', t: 'number', s: 7.1, e: 10.4, value: '2', label: 'клиента отдали монтаж нейронке' }];
  async function ai(text) {
    stop = false; await wait(1400); if (stop) return { error: 'Остановлено' };
    const t = String(text || '');
    if (/анимированную графику/i.test(t)) return { reply: 'Поставила заголовок и цифру по смыслу речи', ops: clone(GFX) };
    if (/загора/i.test(t)) return { reply: 'Сделала: сказанное слово загорается', ops: [{ op: 'style', id: 'glow' }] };
    if (/крупн|ближе|наезд/i.test(t)) return { reply: 'Сделала второй и четвёртый план крупнее', ops: [{ op: 'zoom', i: 1, z: 1.3 }, { op: 'zoom', i: 3, z: 1.3 }] };
    return { reply: 'В показе нейросеть не подключена. Поставь Takt, и она сделает это по-настоящему', ops: [] };
  }

  window.api = {
    pick: async () => null, pickProject: async () => null, pickDir: async () => null, pickMusic: async () => null, pickMediaDir: async () => null,
    pickMedia: async () => [VIDEO],
    pathOf: () => '', win: () => {}, reveal: () => {}, cancel: async () => { stop = true; return {}; }, aiStop: async () => { stop = true; return {}; },
    recent: async () => Object.entries(projs).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([work, p]) => ({ work, name: p.name, fmt: p.fmt, at: p.at || Date.now(), thumb: p.done ? THUMB : '', empty: !p.done })),
    projRoot: async () => ({ dir: HUB, hub: HUB.replace(/[\\/]Takt$/, '') }),
    projNew: async (d, name, fmt) => { let n = String(name || '').trim() || 'Новый проект', w = HUB + sep + n; for (let k = 2; projs[w]; k++) w = HUB + sep + n + ' ' + k;
      projs[w] = { name: w.split(sep).pop(), fmt: fmt === '16:9' ? '16:9' : '9:16', media: [], at: Date.now() }; return { work: w }; },
    project: async (w) => { const p = projs[w]; if (!p) return { error: 'Не получилось открыть проект', code: 'demo' }; return p.done ? full(w) : { empty: true, work: w, name: p.name, fmt: p.fmt }; },
    media: async (w) => mediaOf(w),
    mediaAdd: async (w, files) => { const p = projs[w]; if (!p) return { added: 0 }; let n = 0; for (const f of files || []) if (!p.media.includes(f)) { p.media.push(f); n++; } return { added: n, skip: (files || []).length - n }; },
    mediaDel: async (w, f) => { const p = projs[w]; if (p) p.media = p.media.filter((x) => x !== f); return { ok: true }; },
    exists: async () => true, save: async () => ({ ok: true }),
    format: async () => ({ error: 'В показе формат не меняется: поставь Takt' }),
    export: async () => ({ error: 'В показе ролик не сохраняется: поставь Takt, и он соберёт MP4', code: 'demo' }),
    plan: async () => { await wait(1300); return { reply: 'Смонтирую динамично: лучшие дубли, без пауз, субтитры и музыка', video: VIDEO, style: 'clean', music: MUSIC, gstyle: 'blog' }; },
    ai, analyze,
    loud: async (f) => { const d = data(); return f === MUSIC ? d.loud.music : d.loud.src; },
    wave: async (f) => (f === MUSIC ? clone(data().musWave) : null),
    strip: async (w, v) => ({ ...clone(data().strip), src: v, file: F('strip.jpg') }),
    brains: async () => ({ claude: { name: 'Claude', model: 'Claude Opus 5.5', ok: true }, codex: { name: 'Codex', model: 'GPT-6.3 Astra', ok: true }, agy: { name: 'Antigravity', model: 'Gemini 4 Neon', ok: true } }),
    dictate: async () => ({ ok: false }),
    onStage: (fn) => on.stage.push(fn), onHeard: (fn) => on.heard.push(fn), onPreview: () => {}, onDictate: () => {},
  };
  // звук в показе не играет (его правило: ничего не звучит без спроса)
  const play0 = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { this.muted = true; return play0.call(this); };
  window.KE_TAKT = { videoIn: () => Object.values(projs).some((p) => !p.done && p.media.length) };
  // live.js: показ с начала = чистый лист (проекты, хранилище окна)
  window.KE_DEMO_RESET = () => { stop = true; fresh(); store.clear(); };
})();

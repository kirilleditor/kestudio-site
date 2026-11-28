'use strict';
/* Заглушка движка для живого предпоказа Glassload в KE Studio (17.11). Грузится первой в ui/demo/glassload/ui/index.html (вписывает build.js).
   Его слова: «в Glassload осталась старая… недоработанная, фиговая версия… доработать все версии». Окно Glassload настоящее (его страница,
   стили и скрипт без единой правки), а вместо main и движка JDownloader здесь window.api: две загрузки идут, одна готова, ссылка «находит»
   три файла, «Скачать» их качает, пауза, очистка, настройки работают. Сеть закрыта правилом страницы (connect-src 'none'), диска нет. */
(function () {
  const MAC = /Mac/i.test(navigator.platform), MB = 1024 * 1024, now = () => Date.now();
  let seq = 0;
  const row = (o) => Object.assign({ key: 'k' + ++seq, host: '', total: 0, loaded: 0, speed: 0, running: false, enabled: true, finished: false, inbox: false, failed: false,
    skipped: false, video: false, availability: 'ONLINE', inspecting: false, stale: false, done: 0, folder: '', rawStatus: '' }, o);
  const fresh = () => [
    row({ name: 'Интервью 4K.mp4', host: 'youtube.com', total: 1840 * MB, loaded: 610 * MB, speed: 38 * MB, running: true }),
    row({ name: 'Исходники съёмки.zip', host: 'drive.google.com', total: 6400 * MB, loaded: 2350 * MB, speed: 54 * MB, running: true }),
    row({ name: 'Reels — свет и цвет.mp4', host: 'instagram.com', total: 84 * MB, loaded: 84 * MB, finished: true, done: now() - 60000 }),
  ];
  const S = { rows: fresh(), health: { color: '#4ade80', text: 'Готов к работе', tip: 'Показ в KE Studio: движок не запущен, ничего не скачивается' }, fresh: true, busy: false,
    folder: MAC ? '/Users/ты/Downloads/Glassload' : 'C:\\Users\\Ты\\Downloads\\Glassload', folderWritable: true, running: true, engineState: 'RUNNING', collecting: false,
    theme: 0, scale: 1, mac: MAC, summary: '', notice: '' };
  const subs = {};
  const emit = (ev, d) => (subs[ev] || []).forEach((f) => { try { f(d); } catch (e) {} });
  const push = () => { const act = S.rows.filter((r) => !r.inbox && !r.finished); S.summary = act.length ? act.length + ' в работе' : ''; emit('state', JSON.parse(JSON.stringify(S))); };
  // ход загрузок раз в секунду, как присылает настоящий main
  setInterval(() => {
    for (const r of S.rows) if (!r.inbox && !r.finished && r.enabled && S.running) {
      r.running = true; r.speed = Math.round(r.speed * (0.92 + Math.random() * 0.16)) || 30 * MB;
      r.loaded = Math.min(r.total, r.loaded + r.speed);
      if (r.loaded >= r.total) { r.finished = true; r.running = false; r.speed = 0; r.done = now(); }
    } else if (!r.finished) { r.running = false; }
    push();
  }, 1000);
  const hostOf = (u) => { try { return new URL(/^\w+:\/\//.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch (e) { return 'ссылка'; } };
  const FOUND = { video: [['Видео 1080p.mp4', 420], ['Видео 4K.mp4', 1310], ['Обложка.jpg', 1]], audio: [['Звук.wav', 46], ['Музыка без голоса.wav', 44], ['Голос.wav', 41]], ref: [['Референс.mp4', 96], ['Лист кадров 1.jpg', 3], ['Лист кадров 2.jpg', 3]] };
  const ACT = {
    async add(url, mode) {
      if (!String(url || '').trim()) return { ok: false };
      S.busy = true; S.collecting = true; push();
      await new Promise((r) => setTimeout(r, 1100));
      const host = hostOf(String(url).trim().split(/\s+/)[0]);
      for (const [name, mb] of FOUND[mode] || FOUND.video) S.rows.push(row({ name, host, total: mb * MB, inbox: true, enabled: false }));
      S.busy = false; S.collecting = false; push(); emit('added');
      return { tab: 1 };
    },
    download(keys) { for (const r of S.rows) if (r.inbox && keys.includes(r.key)) Object.assign(r, { inbox: false, enabled: true, running: true, speed: (30 + Math.random() * 30) * MB }); push(); return { tab: 0 }; },
    row(key) { const r = S.rows.find((x) => x.key === key); if (r && !r.finished) { r.enabled = !r.enabled; r.running = r.enabled; if (!r.enabled) r.speed = 0; else r.speed = 40 * MB; } push(); return { ok: true }; },
    dismiss(key) { S.rows = S.rows.filter((x) => x.key !== key); push(); return { ok: true }; },
    discard(keys) { S.rows = S.rows.filter((x) => !(x.inbox && keys.includes(x.key))); push(); return { ok: true }; },
    clearDone() { S.rows = S.rows.filter((x) => x.inbox || !x.finished); push(); return { ok: true }; },
    toggleAll() { S.running = !S.running; for (const r of S.rows) if (!r.finished && !r.inbox && S.running && !r.speed) r.speed = 40 * MB; push(); return { ok: true }; },
    engineSettings() { return { ok: true }; },
  };
  window.api = {
    act: async (name, ...a) => (ACT[name] ? ACT[name](...a) : { ok: false }),
    prefs: async () => ({ theme: S.theme, scale: S.scale, concurrent: 3, chunks: 4, refRoot: '' }),
    look: async (theme, scale) => { S.theme = theme | 0; S.scale = [0.9, 1, 1.15].includes(scale) ? scale : 1; document.body.style.zoom = S.scale; push(); return { ok: true }; },
    chooseFolder: async () => ({ ok: false }), open: async () => ({ ok: true }), exit: async () => ({ ok: true }), win: () => {},
    on: (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); },
  };
  addEventListener('DOMContentLoaded', () => setTimeout(push, 30));
  // «Знакомство» в KE Studio начинает с чистого вида: те же загрузки, что при первом открытии
  window.KE_DEMO_RESET = () => { S.rows = fresh(); S.running = true; S.busy = false; push(); };
})();

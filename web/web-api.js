'use strict';
/* KE Studio на сайте kestudio.pro (28.11): настоящее окно программы (app/ = копия ui из выпуска), вместо движка этот подставной window.api.
   Ничего не ставит и не ходит в сеть: установка рисует полосу, «Получить Pro» и «Ключ» ведут к цене на сайте.
   Подключает sync.py первым скриптом в app/index.html. */
(function () {
  // 07.12 его слова: «окно… абсолютно не кликабельное… загрузилось это обновление… нажал «Понятно»»: KE Studio показывает сводку,
  // когда помнит прошлую версию (ke.news) меньше нынешней. На сайте сводки нет: метка всегда «уже видел» (app.js newsOnce)
  try { localStorage.setItem('ke.news', '9999'); } catch (e) {}
  const wait = (t) => new Promise((r) => setTimeout(r, t));
  const toParent = (what) => { try { parent.postMessage({ ke: what }, location.origin); } catch (e) {} };
  const A = (id, status, extra) => Object.assign({ id, status }, extra);
  const S = {
    os: /Mac/.test(navigator.userAgent) ? 'mac' : 'win', version: '0.2.7', release: 53, verFrom: 46,   // 17.12: выпуск 53 (engine.js version0: 0.2.(n − verFrom))
    apps: [
      A('pr', 'installed', { ext: 1, kind: 'Плагин', name: 'ClodexCut', sub: 'для Premiere Pro', icon: 'Pr', desc: 'Нейропомощник для монтажа: нарезка, зумы, субтитры, музыка', version: '0.1.0' }),
      A('ae', 'installed', { ext: 1, kind: 'Плагин', name: 'ClodexCut', sub: 'для After Effects', icon: 'Ae', desc: 'Полезные инструменты и графика с нейросетью', version: '0.1.0' }),
      A('glow', 'installed', { adobe: 1, kind: 'Плагин', name: 'KE Glow', sub: 'для After Effects', icon: 'Ae', desc: 'Мягкое свечение для текста и графики: радиус и экспозиция' }),
      A('shadow', 'none', { adobe: 1, kind: 'Плагин', name: 'KE Shadow', sub: 'для After Effects', icon: 'Ae', desc: 'Длинная мягкая тень: направление, длина, мягкость' }),
      A('vignette', 'none', { adobe: 1, kind: 'Плагин', name: 'KE Vignette', sub: 'для After Effects', icon: 'Ae', desc: 'Виньетка: форма, мягкий край, цвет и размытие краёв' }),
      A('script', 'installed', { for: /Mac/.test(navigator.userAgent) ? 'Mac' : 'Windows', kind: 'Программа', name: 'KE Script', sub: 'Сценарии', icon: 'KS', img: 'ke-script.png', dark: true, desc: 'Пишет и правит сценарии роликов вместе с нейросетью' }),
      A('snitch', 'none', { kind: 'Программа', name: 'KE Snitch', sub: 'Запрет сети', icon: 'KS', img: 'ke-snitch.png', dark: true, desc: 'Запрещает выбранной программе выходить в интернет напрямую' }),
      A('dictator', 'installed', { winOnly: 1, for: 'Windows', kind: 'Программа', name: 'Dictator', sub: 'Диктовка', icon: 'Di', img: 'dictator.png', dark: true, desc: 'Говоришь голосом, текст сам печатается в любом окне' }),
      A('glassload', 'installed', { kind: 'Программа', name: 'Glassload', sub: 'Загрузчик', icon: 'GL', img: 'glassload.png', dark: true, desc: 'Качает почти всё по ссылке, даже огромные исходники' }),
      // 17.12 выпуск 49: Blip «Советую» (ссылка на официальный сайт) и Takt «В разработке», как engine.js APPS
      A('blip', 'link', { link: 1, have: false, kind: 'Программа', for: 'Windows, Mac, iPhone, Android', name: 'Blip', sub: 'Передача файлов', icon: 'Bl', img: 'blip.png', desc: 'Кидает видео с телефона на компьютер и обратно, без сжатия' }),
      A('takt', 'unavailable', { soon: 1, why: 'В разработке', kind: 'Программа', for: 'Windows', name: 'Takt', sub: 'Монтаж для чайников', icon: 'Tk', img: 'takt.png', dark: true, desc: 'Открыл, закинул видео, получил результат' }),
    ],
    mats: [
      { id: 'mat-skill', cat: 'skill', name: 'Скилл монтажа', sub: 'Для Claude, Codex и Antigravity', desc: 'Нейросеть монтирует ролик: нарезка, субтитры и графика на основе моего опыта', status: 'none', size: 340000 },
    ],
    setup: { claude: { found: true, logged: true }, codex: { found: true, logged: true }, node: { found: true }, python: { found: true }, ffmpeg: { found: true },
      pkgs: { checked: true, miss: [] }, whisper: { found: true }, fonts: { available: 46, installed: 46 }, freeFonts: { total: 46, missing: 0 }, remotion: { found: true },
      paidFonts: [{ name: 'Tactic Sans Extended', use: 'Графика в Premiere', found: false }, { name: 'Gilroy', use: 'Стили субтитров', found: false }, { name: 'Benzin', use: 'Стили субтитров', found: false }] },
    key: { ok: true, id: 1, until: '', sub: false }, machine: 'KE-PREVIEW', studio: { update: false },
  };
  if (S.os === 'mac') S.apps.forEach((a) => { if (a.winOnly) Object.assign(a, { status: 'unavailable', why: 'Пока только Windows' }); });   // как engine.js у людей на Mac
  let onProg = () => {};
  const app = (id) => S.apps.find((a) => a.id === id) || {};
  const pro = async () => { toParent('pro'); return { ok: true }; };
  window.api = {
    state: async () => JSON.parse(JSON.stringify(S)),
    install: async (id) => { const total = 24e6; for (let i = 1; i <= 12; i++) { await wait(90); onProg({ id, done: total * i / 12, total }); } app(id).status = 'installed'; return { ok: true }; },
    remove: async (id) => { app(id).status = 'none'; return { ok: true }; },
    fonts: async () => ({ ok: true }),
    freeFonts: async () => ({ ok: true, note: 'Готово' }),
    mat: async (act, id) => { if (act === 'get') { await wait(500); const m = (S.mats || []).find((x) => x.id === id); if (m) m.status = 'installed'; return { ok: true, note: 'Готово' }; } return { ok: true }; },
    key: pro, tgKey: pro, feedback: async () => ({ ok: true }),
    login: async () => ({ ok: true }), howTo: async () => ({}), clean: async () => ({ ok: true }), tools: async () => ({ ok: true }), toolsRun: async () => ({ state: 'none' }),
    manual: async () => ({ os: S.os === 'mac' ? 'Mac' : 'Windows', where: S.os === 'mac' ? 'Программа «Терминал»' : 'PowerShell', steps: [] }),
    prompt: async () => ({ ok: true }), copy: async (t) => { try { await navigator.clipboard.writeText(String(t || '')); } catch (e) {} return { ok: true }; },
    getBrain: async () => ({ ok: true }), check: async () => { await wait(700); return { ok: true }; }, studio: async () => ({ ok: true }),
    link: async (k) => { const L = { author: 'https://www.instagram.com/kirilleditor/', blip: 'https://blip.net/download' }; if (L[k]) window.open(L[k], '_blank', 'noopener'); return { ok: true }; },
    win: () => {}, icon: () => {}, bg: () => {}, onSynced: () => {}, onProgress: (fn) => { onProg = fn; },
  };

  if (window.KE_TAME) window.KE_TAME(window);   // web/tame.js: фокус и scrollIntoView не двигают страницу сайта

  // Знакомство со всей KE Studio: по очереди открывает продукты и запускает их собственное знакомство.
  // Останавливается от первого настоящего клика человека (клики самого знакомства не настоящие: isTrusted = false).
  const ORDER = ['pr', 'ae', 'glow', 'shadow', 'vignette', 'script', 'dictator'];   // Snitch (значки Adobe) и Glassload (только русский) знакомство не открывает
  let alive = 0, running = false;
  const say = (id) => toParent({ chapter: id });
  async function play(from) {
    const me = ++alive, T = () => window.KE_TOUR; running = true;
    for (let i = Math.max(0, ORDER.indexOf(from)); i < ORDER.length && me === alive; i++) {
      const id = ORDER[i], card = document.querySelector('#apps .card[data-id="' + id + '"]'); if (!card) continue;
      say(id); card.click();
      let b = null; for (let k = 0; k < 40 && me === alive && !(b = document.querySelector('#info [data-live="tour"]')); k++) await wait(100);
      await wait(900); if (me !== alive) return;
      if (b && T()) { b.click(); await wait(600); while (me === alive && T().on()) await wait(250); }
      else await wait(4000);
      if (me === alive) await wait(700);
    }
    if (me === alive) { running = false; say(null); }
  }
  function stop() { alive++; running = false; if (window.KE_TOUR && window.KE_TOUR.on()) window.KE_TOUR.stop(); say(null); }
  window.KE_WEB = { play, stop };
  addEventListener('message', (e) => { if (e.origin !== location.origin || !e.data) return; if (e.data.play !== undefined) play(e.data.play || 'pr'); if (e.data.stop) stop(); });
  addEventListener('pointerdown', (e) => { if (e.isTrusted && running) { alive++; running = false; toParent({ chapter: null, user: true }); } }, true);
})();

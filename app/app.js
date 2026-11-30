'use strict';
/* Экран установщика ClodexCut. Всё делает window.api (preload.js → engine.js); без него — показ на макете (тот же вид). */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DEMO = {
  os: 'mac', version: '0.1.0',
  apps: [
    { id: 'pr', ext: 1, kind: 'Плагин', name: 'ClodexCut', sub: 'для Premiere Pro', icon: 'Pr', desc: 'Нейропомощник для монтажа: нарезка, зумы, субтитры, музыка', status: 'installed', version: '0.1.0' },
    { id: 'ae', ext: 1, kind: 'Плагин', name: 'ClodexCut', sub: 'для After Effects', icon: 'Ae', desc: 'Полезные инструменты и графика с нейросетью', status: 'none' },
    { id: 'glow', adobe: 1, kind: 'Плагин', name: 'KE Glow', sub: 'для After Effects', icon: 'Ae', desc: 'Мягкое свечение для текста и графики: радиус и экспозиция', status: 'none' },
    { id: 'shadow', adobe: 1, kind: 'Плагин', name: 'KE Shadow', sub: 'для After Effects', icon: 'Ae', desc: 'Длинная мягкая тень: направление, длина, мягкость', status: 'none' },
    { id: 'vignette', adobe: 1, kind: 'Плагин', name: 'KE Vignette', sub: 'для After Effects', icon: 'Ae', desc: 'Виньетка: форма, мягкий край, цвет и размытие краёв', status: 'none' },
    { id: 'glassload', kind: 'Программа', name: 'Glassload', sub: 'Загрузчик', img: 'glassload.png', icon: 'GL', dark: true, desc: 'Качает почти всё по ссылке, даже огромные исходники', status: 'unavailable', why: 'Нет в этой сборке' },
  ],
  setup: { claude: { found: true, logged: true, path: '~/.local/bin/claude' }, codex: { found: false }, node: { found: true }, python: { found: true }, ffmpeg: { found: false },
    pkgs: { checked: true, miss: ['mediapipe'] }, whisper: { found: false }, fonts: { available: 46, installed: 46 }, remotion: { found: false },
    paidFonts: [{ name: 'Tactic Sans Extended', use: 'Графика в Premiere', found: false }, { name: 'Gilroy', use: 'Стили субтитров', found: true }, { name: 'Benzin', use: 'Стили субтитров', found: false }] },
  key: { ok: false }, machine: 'DEMO0-DEMO0', studio: { update: true },
};
const A = window.api || {
  state: async () => DEMO,
  install: async (id) => { await new Promise((r) => setTimeout(r, 1200)); DEMO.apps.find((a) => a.id === id).status = 'installed'; return { ok: true }; },
  remove: async (id) => { DEMO.apps.find((a) => a.id === id).status = 'none'; return { ok: true }; },
  key: async () => ({ ok: false, why: 'Ключ не подходит' }), login: async () => ({ ok: true }), howTo: async () => ({}), fonts: async () => ({ ok: true }),
  clean: async () => ({ ok: true }), tools: async () => ({ ok: true }), onProgress: () => {}, onSynced: () => {}, win: () => {},
  manual: async () => ({ os: 'Mac', where: 'Программа «Терминал»', steps: [{ t: 'Node.js, Python 3.11, ffmpeg', cmd: 'brew install node python@3.11 ffmpeg', note: 'Проверка: node --version' }] }),
  prompt: async () => ({ ok: true }), copy: async () => ({ ok: true }), getBrain: async () => ({ ok: true }), studio: async () => ({ ok: true }), link: async () => ({ ok: true }),
  check: async () => { await new Promise((r) => setTimeout(r, 900)); return { ok: false, why: 'Нет связи с Claude: программа не достаёт до api.anthropic.com. Включи VPN и нажми ещё раз' }; },
};

let S = null;
// 26.11 «Написать автору» (было «Идея или ошибка»): только с ключом Pro; ссылка внизу не скрывается: маленькая, не мешает (27.11 его слова)
let FB_KIND = 'bug';
const fbShow = () => { $('fbLink').hidden = !(S && S.key.ok); };   // 27.11 он: скрывать не нужно
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
const STATUS = { installed: ['ok', 'Установлено'], update: ['warn', 'Есть обновление'], none: ['off', 'Не установлено'], unavailable: ['off', 'Недоступно'], dev: ['ok', 'Из мозга (разработчик)'] };

// 19.11 язык: строки интерфейса по-русски, ui/i18n.js переводит их в DOM; LANG нужен там, где перевода по словарю мало (числа, вопросы, промпт)
const I18N = window.KE_I18N || { lang: 'ru', tr: (s) => s, set: () => {} }, LANG = I18N.lang, T = I18N.tr;
const mb = (n) => (n >= 1048576 * 10 ? Math.round(n / 1048576) : (n / 1048576).toFixed(1).replace('.', LANG === 'en' ? '.' : ',')) + (LANG === 'en' ? ' MB' : ' МБ');   // 20.11: неразрывный пробел, число и МБ не разъезжаются
const FX_IC = { glow: 1, shadow: 1, vignette: 1, pr: 1, ae: 1 };   // 20.11 ClodexCut: монограмма «C» как на сайте, та же плитка и плашка, что у эффектов
function drawApps() {
  // карточка как в iOS (его слова 15.11): значок, название, одна строка «для чего», одна строка «что делает»; внизу за чертой статус и кнопка
  const card = (a) => {
    const st = a.status, inst = st === 'installed' || st === 'dev';
    // 26.11 его замечание (через Codex): стоит, но ключа нет = не зелёное «Установлено», а серое «Нужен Pro» и кнопка ключа; удалить можно
    const state = a.locked && st === 'none' ? '<span class="state off"><i></i>Только в KE Studio Pro</span>' : a.locked && (st === 'installed' || st === 'update') ? `<span class="state off"><i></i>${/Срок ключа вышел/.test((S.key && S.key.why) || '') ? 'Срок Pro вышел' : 'Нужен Pro'}</span>` : inst ?'<span class="state ok"><i></i>Установлено</span>' : st === 'update' ? '<span class="state warn"><i></i>Есть обновление</span>'
      : st === 'unavailable' ? `<span class="state off">${esc(a.why || 'Недоступно')}</span>` : `<span class="state off">Не установлено${a.size ? ' · ' + mb(a.size) : ''}</span>`;
    const lock = a.locked && (st === 'none' || st === 'update' || st === 'installed');   // 23.11: ClodexCut без ключа не скачать, только смотреть предпоказ
    const main = lock ? '' : st === 'update' ? 'Обновить' : st === 'none' ? 'Установить' : '';
    const rm = st === 'installed' || st === 'update' ? `<button class="icon-x" data-act="remove" title="Удалить" aria-label="Удалить">${ICON_X}</button>` : '';
    // 16.11 его слова: «чтобы иконки отличались… навожусь на KE Glow и на KE Shadow и уже визуально понимаю, за что они отвечают»:
    // у эффектов свой значок-картинка (светящаяся точка, предмет с длинной тенью), при наведении на карточку он оживает; «Ae» уходит в уголок
    const ic = a.img ? `<img src="${esc(a.img)}" alt="">` : FX_IC[a.id] ? `<span class="fx-ic fx-${esc(a.id)}"><i></i></span><span class="badge">${esc(a.icon)}</span>` : a.ext || a.adobe ? `<span class="adobe">${esc(a.icon)}</span>` : esc(a.icon);
    return `<article class="card${st === 'unavailable' ? ' off' : ''}" data-id="${esc(a.id)}">
      <div class="head"><div class="app-ic${a.dark ? ' dark' : ''}">${ic}</div><div class="names"><h3>${esc(a.name)}</h3><div class="for">${esc(a.sub || '')}</div></div></div>
      <p>${esc(a.desc)}</p>
      <div class="act">${state}<div class="btns">${rm}${main ? `<button class="btn" data-act="install">${main}</button>` : ''}${lock ? `<button class="btn-key" data-act="pro">${KEY_SVG}<span>Ключ</span></button>` : ''}</div></div>
      <div class="msg"></div>
    </article>`;
  };
  // разделы (его слова 15.11: «разделить продукты на плагины, на программы…», дальше паки): порядок задан здесь, новый вид встанет своим разделом в конец
  const SEC = { 'Плагин': 'Плагины', 'Программа': 'Программы', 'Пак': 'Паки' }, kindOf = (a) => a.kind || 'Программа';
  $('apps').innerHTML = [...new Set(Object.keys(SEC).concat(S.apps.map(kindOf)))].map((k) => {
    const list = S.apps.filter((a) => kindOf(a) === k);
    return list.length ? `<section class="sec"><h2>${esc(SEC[k] || k)}</h2><div class="grid">${list.map(card).join('')}</div></section>` : '';
  }).join('');
}

function row(k, title, sub, pill, btn) {
  return `<div class="row" data-k="${k}"><div class="ic">${IC[k] || ''}</div><div class="tx"><b>${esc(title)}</b><small>${esc(sub)}</small></div>
    <div class="st">${pill}${btn || ''}</div></div>`;
}
// 23.11 его слова: «справа кнопочку… в стиле нашем, но дорого… ключ и лёгкая анимация свечения… при нажатии перекидывало в настройки»
const KEY_SVG = '<svg viewBox="0 0 24 24"><circle cx="8.2" cy="15.8" r="3.9"/><path d="M11.1 12.9 19.2 4.8M16.1 7.9l2.6 2.6M13.6 10.4l2 2"/></svg>';
function openKey() {
  document.querySelector('[data-tab=setup]').click();
  const b = $('keyBox'); b.hidden = false; b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
  b.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => $('keyIn').focus({ preventScroll: true }), 380);
}
const IC = {
  look: '<span class="s-ic s-look"><i></i><i></i><i></i><i></i></span>',
  lang: '<span class="s-ic s-lang"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.4 2.6 13.6 0 16M12 4c-2.6 2.4-2.6 13.6 0 16"/></svg></span>',
  // 15.11 его слова: «там должна быть иконка либо Клода, либо кодекса, вот слева от них»
  // 17.11 его слова: «у инструментов тёмная подложка, а у кодекса и Клода нет… они очень сильно выделяются»: все значки на одной плитке
  claude: '<span class="s-ic s-brand"><img src="logo-claude.webp" alt=""></span>',
  codex: '<span class="s-ic s-brand"><img src="logo-codex.webp" alt=""></span>',
  // 17.11 его слова: «иконки инструментов и ключа в нашем стиле, чтобы не выглядели настолько обычно». Как значки эффектов: тёмная плитка,
  // предмет со светом, при наведении на строку оживает. Инструменты = три ползунка настройки, ключ = золотой ключ
  tools: '<span class="s-ic s-tools"><i></i><i></i><i></i></span>',
  key: '<span class="s-ic s-key"><svg viewBox="0 0 24 24"><defs><linearGradient id="kg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f2b54a"/><stop offset="1" stop-color="#fff1c9"/></linearGradient></defs><circle cx="8.2" cy="15.8" r="3.9"/><path d="M11.1 12.9 19.2 4.8M16.1 7.9l2.6 2.6M13.6 10.4l2 2"/></svg></span>',
  // 24.11 его слова: «сделать им нормальную иконку… чтобы как остальные были»: та же тёмная плитка, что у «Языка» и «Инструментов»
  fonts: '<span class="s-ic s-font"><svg viewBox="0 0 24 24"><path d="M4.5 18.5 9.5 5.5h1l5 13M6.4 13.6h7.2"/><path d="M16.2 11.2c.6-.6 1.4-.9 2.2-.9 1.3 0 2.1.8 2.1 2.1v6.1M20.5 14.6c-2.9 0-4.6.8-4.6 2.3 0 1 .8 1.7 1.9 1.7 1.4 0 2.7-1.1 2.7-2.6"/></svg></span>',
};
const pill = (cls, t) => `<span class="pill ${cls}">${esc(t)}</span>`;
const btn = (act, t) => `<button class="ghost" data-act="${act}">${esc(t)}</button>`;

// сообщение под списком «Настройки» (итог проверки связи, «промпт скопирован»): переживает перерисовку
let NOTE = null, KEY_SEEN = false;
const LINK = {};   // итог проверки связи по каждой нейросети: 'ok' | 'bad'
function say(text, err) { NOTE = text ? { text, err: !!err } : null; const m = $('setupMsg'); m.hidden = !NOTE; m.textContent = NOTE ? NOTE.text : ''; m.className = 'setup-msg' + (NOTE && NOTE.err ? ' err' : ''); }

// 18.11 его слова: «сменить тему… с полностью тёмной на более светлую… 4 темы… возможность сменить значок KE Studio… 4 вариации…
// это всё на версии Pro. На обычной такого нельзя». Строка «Вид» над ключом: в Pro выбор, без ключа тихая пометка «В KE Studio Pro»
// темы: его слова 18.11 «тёмную, светлую, тёмно-графитовую, синюю… дорогого синего… и розоватого оттенка»
const LOOK_T = [['temnaya', 'Тёмная'], ['grafit', 'Графит'], ['sinyaya', 'Синяя'], ['svetlaya', 'Светлая'], ['rozovaya', 'Розовая']];
const LOOK_B = [['titan', 'Титан'], ['zoloto', 'Золото'], ['tihaya', 'Тихая'], ['metka', 'Метка'], ['net', 'Без']];   // надпись Pro (его выбор 18.11 «как на макете»)
const LOOK_I = [['temnaya', 'Тёмный'], ['grafit', 'Графит'], ['sinyaya', 'Синий'], ['svetlaya', 'Светлый'], ['rozovaya', 'Розовый']];   // значки под темы (его слова 18.11)
// 19.11 его слова: «кнопочки… скрыть вот этот список инструментов и список вида… занимает почти всё пространство… плавной анимацией
// скрытия и раскрытия». Свёрнуто по умолчанию «Вид» и «Инструменты», когда всё есть; его выбор запоминается (ke.fold).
// «Инструменты», где чего-то не хватает, раскрыты всегда: иначе кнопки установки спрятаны
let FOLD = {}; try { FOLD = JSON.parse(localStorage.getItem('ke.fold') || '{}') || {}; } catch (e) {}
const shut = (k, def) => (FOLD[k] ? FOLD[k] === 'shut' : def);
// 19.11 его слова: «раскрывалось и закрывалось при нажатии на иконку… раскрыть-скрыть так себе выглядит»: без кнопки со стрелкой
const foldIc = (k, ic, on) => `<div class="ic" data-fold="${k}" role="button" tabindex="0" aria-expanded="${!on}" title="${on ? 'Показать список' : 'Скрыть список'}">${ic}</div>`;
const fold = (html) => `<div class="fold"><div class="fold-in">${html}</div></div>`;
function look() {
  if (!S.key.ok || !window.KE_LOOK) return row('look', 'Вид', 'Темы и значок', pill('off', 'В KE Studio Pro'), '');
  const sh = shut('look', true);
  const t = KE_LOOK.theme(), i = KE_LOOK.icon();
  const ths = LOOK_T.map(([v, n]) => `<button class="lk-b${v === t ? ' on' : ''}" data-look="theme:${v}" title="Тема «${n}»"><span class="sw sw-${v}"></span>${n}</button>`).join('');
  const ics = LOOK_I.map(([v, n]) => `<button class="lk-b${v === i ? ' on' : ''}" data-look="icon:${v}" title="Значок «${n}»"><span class="li li-${v}"><img src="logo-mark.png" alt=""></span>${n}</button>`).join('');
  const b = KE_LOOK.badge(), tx = esc(KE_LOOK.badgeText());
  const bds = LOOK_B.map(([v, n]) => `<button class="lk-b${v === b ? ' on' : ''}" data-look="badge:${v}" title="Надпись «${n}»"><span class="sw pv pv-${v}"><span data-i18n-skip>${v === 'net' ? '—' : tx}</span></span>${n}</button>`).join('');
  return `<div class="row look can-fold${sh ? ' shut' : ''}" data-k="look">${foldIc('look', IC.look, sh)}<div class="tx"><b>Вид</b><small>Тема, значок и надпись KE Studio Pro</small></div><div class="st"></div>
    ${fold(`<div class="lk"><span class="lk-n">Тема</span><div class="lk-o">${ths}</div><span class="lk-n">Значок</span><div class="lk-o">${ics}</div>
    <span class="lk-n">Надпись</span><div class="lk-o">${bds}</div>
    <span class="lk-n">Свой текст</span><div class="lk-t"><input id="lkText" maxlength="12" spellcheck="false" placeholder="Pro" value="${esc(KE_LOOK.text())}"><small>вместо «Pro», до 12 знаков, в выбранном виде</small></div></div>`)}</div>`;
}
// 23.11 (чистовой отчёт Codex с Mac, 0.1.16): над «Нейросетью» заранее сказать, что откроется терминал, спросят пароль и скачается 3 ГБ;
// пока скрипт в терминале работает (метка toolsRun), сказать, что ждать можно и где отвечать; по концу список обновляется сам
let TRUN = { state: 'none' }, trunT = 0;
function toolsHint(s) {
  if (TRUN.state === 'run') return `<p class="t-hint run"><span class="t-spin"></span>${esc('Идёт установка в терминале. Если он ждёт пароль или ответ «y», ответь там. Модель качается долго, бывает до часа')}</p>`;
  if (TRUN.state === 'fail') return `<p class="t-hint bad">${esc('Не получилось: ' + (TRUN.bad || '?') + '. Нажми «Нейросетью» ещё раз')}</p>`;
  // куски отдельными span: i18n.js переводит текст узла целиком
  return `<p class="t-hint"><span>${esc(S.os === 'mac' ? 'Откроется Терминал и поставит инструменты для панелей. Mac может попросить пароль администратора' : 'Откроется окно команд и поставит инструменты для панелей. Windows может спросить разрешение')}</span>${s.whisper && s.whisper.found ? '' : '<span>. </span><span>' + esc('Модель для распознавания речи займёт около 3 ГБ') + '</span>'}</p>`;
}
function watchTools() {
  if (trunT || !A.toolsRun) return;
  trunT = setInterval(async () => {
    let r; try { r = await A.toolsRun(); } catch (e) { return; }
    if (r.state === 'run') return;
    clearInterval(trunT); trunT = 0; TRUN = r.state === 'fail' ? r : { state: 'none' };
    await refresh(true);
    const st = S.setup || {}, pk = st.pkgs || {};
    if (r.state === 'ok') say([st.node, st.python, st.ffmpeg, st.whisper, st.remotion].every((x) => x && x.found) && pk.checked && !pk.miss.length ? 'Все 6 инструментов готовы' : '');
  }, 5000);
}
// 24.11 его слова: «написать… шрифты, которые я использую… человек уже сам решает, как их скачать». Платные в комплект не входят:
// только список со статусом, без кнопки. Без них графика и стили берут запасной шрифт из системы
// 24.11 его слова: «мои шрифты нужно положить внутрь инструментов»: подраздел под списком инструментов, в общий счёт не входит
function paid(list) {
  if (!list.length) return '';
  // 24.11 его слова: «чтобы мои шрифты отличалась вкладка… чуть правее»: свой блок со сдвигом и линией слева
  return `<div class="t-group"><p class="t-sub"><b>${esc('Шрифты панели')}</b><span>${esc('Используются в графике и стилях. Платные, в комплект не входят: без них берётся похожий шрифт из системы')}</span></p>
    <div class="t-list">${list.map((f) => `<div class="t-it"><span class="t-n" data-i18n-skip>${esc(f.name)}</span><span class="t-d">${esc(f.use)}</span></div>`).join('')}</div></div>`;   // 26.11 его слова: «шрифты панели… просто их подписать… без „есть“»: только список, без статуса
}
function drawSetup() {
  const s = S.setup;
  // мозг: нет → «Поставить» одной кнопкой (официальный установщик) и «Сам» (страница); есть → вход и проверка связи
  const brain = (k, name) => {
    const b = s[k], st = !b.found ? pill('off', 'Нет') : !b.logged ? pill('warn', 'Нужен вход') : LINK[k] === 'bad' ? pill('bad', 'Нет связи') : pill('ok', LINK[k] === 'ok' ? 'Связь есть' : 'Вошёл');
    const bt = !b.found ? btn('get:' + k, 'Поставить') + btn('how:' + k, 'Сам') : !b.logged ? btn('login:' + k, 'Войти') : btn('check:' + k, 'Связь') + btn('login:' + k, 'Сменить');
    return row(k, name, 'Мозг панелей', st, bt);
  };
  // 17.11 его слова: «разбить инструмент… чтобы снизу были подразделы, которые установлены или нет… чтобы оно столбиком шло… красиво и
  // удобно… привести к общему, пропорциональному стилю». Блок: заголовок с общим счётом, под ним каждая вещь своей строкой со статусом,
  // внизу три равные кнопки (его слова: «установить самому, автоматически через нейросеть и промпт для своей нейросети»).
  // «Есть» у пакетов и модели значит то же, что увидит панель: тот же Python (platform.js findPython), его пакеты, модель Whisper на диске
  const pk = s.pkgs || { checked: false, miss: [] }, pyOk = s.python.found;
  const items = [
    ['Node.js', 'Связь панели с нейросетью', s.node.found],
    ['Python 3.11', 'Нарезка, паузы и зумы', pyOk],
    ['ffmpeg', 'Звук и видео роликов', s.ffmpeg.found],
    ['Пакеты Python', pyOk && pk.checked && pk.miss.length ? 'Не хватает: ' + pk.miss.join(', ') : 'numpy, pillow, opencv, mediapipe, faster-whisper', !pyOk ? false : !pk.checked ? null : !pk.miss.length],
    ['Модель Whisper', 'Распознавание речи, около 3 ГБ', !!(s.whisper && s.whisper.found)],
    ['Remotion', 'Графика в Premiere', !!(s.remotion && s.remotion.found)],   // 24.11: ставит человек сам, мы его не раздаём
  ];
  const have = items.filter((x) => x[2] === true).length, all = have === items.length;
  const way = (act, title, sub, off) => `<button class="way" data-act="${act}"${off ? ' disabled title="Сначала поставь Claude Code или Codex"' : ''}><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
  const tsh = all && shut('tools', true);   // чего-то не хватает: список и кнопки установки всегда видны
  const tools = `<div class="row tools can-fold${tsh ? ' shut' : ''}" data-k="tools">${foldIc('tools', IC.tools, tsh)}<div class="tx"><b>Инструменты</b><small>Для субтитров, пауз и зумов</small></div>
    <div class="st">${all ? pill('ok', 'Есть') : pill('warn', have + ' из ' + items.length)}</div>
    ${fold(`<div class="t-list">${items.map(([n, d, ok]) => `<div class="t-it"><span class="t-n">${esc(n)}</span><span class="t-d">${esc(d)}</span><span class="t-s ${ok === true ? 'ok' : ok === null ? 'wait' : 'no'}">${ok === true ? 'Есть' : ok === null ? 'Проверяю' : 'Нет'}</span></div>`).join('')}</div>
    ${paid(s.paidFonts || [])}
    ${all ? '' : toolsHint(s)}
    ${all ? '' : `<div class="t-ways">${way('tools', 'Нейросетью', 'Поставит всё сама')}${way('prompt', 'Промпт', 'Скопировать для своей нейросети')}${way('manual', 'Сам', 'Команды по шагам')}</div>`}`)}</div>`;
  // 15.11 его слова «не повторялось»: подпись говорит, зачем это, статус — есть ли, кнопка — что сделать
  // поле «Свой текст» не теряет фокус и место курсора, когда «Настройка» перерисовывается сама (проверка связи и т. п.)
  const fx = document.activeElement && document.activeElement.id === 'lkText' ? document.activeElement.selectionStart : -1;
  $('setup').innerHTML = [
    brain('claude', 'Claude Code'),
    // 15.11 его слова: «кодекс — это не запасной мозг. Это мозг, который человек может включить просто потому, что захочет… Это его выбор»
    brain('codex', 'Codex'),
    tools,
    s.fonts.available ? row('fonts', 'Шрифты', 'Для стилей субтитров', s.fonts.installed >= s.fonts.available ? pill('ok', 'Есть') : pill('off', 'Нет'), s.fonts.installed >= s.fonts.available ? '' : btn('fonts', 'Поставить')) : '',
    // 17.11 его слова: «чтобы человек чувствовал, что у него есть ключ к крутому продукту… не кричащее… выглядело дорого»; потом: «кружочек
    // зелёный и надпись „активен“ зелёной… ключ в самый низ… „ключ № 1“ убрать». У активного ключа тонкая золотая кромка и один тихий
    // блик при открытии, статус как у всех строк
    look(),
    // 19.11 его слова: «два варианта на английском и на русском»: язык по системе, здесь можно сменить; названия языков не переводятся.
    // Место (его слова тем же днём): «в самом низу, но выше ключа. То есть под видом»
    row('lang', 'Язык', 'Язык окна KE Studio', `<div class="seg lang-seg" data-i18n-skip>${[['ru', 'Русский'], ['en', 'English']].map(([v, n]) => `<button data-lang="${v}"${v === LANG ? ' class="on"' : ''}>${n}</button>`).join('')}</div>`),
    S.key.ok ? `<div class="row key-on${KEY_SEEN ? '' : ' first'}" data-k="key"><div class="ic">${IC.key}</div><div class="tx"><b>Ключ</b><small>Полный доступ: KE Studio Pro</small></div><div class="st">${pill('ok', 'Активен')}</div></div>`
      // 26.11 его слова: «видишь „ключ нужен“ и „ввести“… а откуда у него ключ, если он не приобрёл Pro»: без ключа строка продаёт Pro, ключ вторым
      : row('key', 'KE Studio Pro', '', '', `<button class="link key-have" data-act="key">У меня есть ключ</button><button class="btn-key" data-act="get-pro">${KEY_SVG}<span>Получить Pro</span></button>`),
  ].join('');
  if (fx >= 0 && $('lkText')) { $('lkText').focus(); $('lkText').setSelectionRange(fx, fx); }
  // 17.11 его слова: «версию… только в настройках, и красиво», потом: «KE Studio очень сильно выделяется… чтобы не было каши… сборка не
  // нужна… без нуля». Не карточка, а тихая строка под списком: версия растёт сама с каждым выпуском (0.1, 0.2…), рядом обновление
  // 18.11 его слова: «здесь должно быть KE Studio Pro… когда ты активируешь»: строка версии с активным ключом
  $('verLine').innerHTML = `<span>${S.key.ok ? 'KE Studio Pro' : 'KE Studio'}</span><b>${esc(S.version)}</b>` + (S.studio && S.studio.update
    ? `<button class="link new" data-act="studio">${S.studio.self ? 'Обновить до новой версии' : 'Скачать новую версию'}</button>` : '<span class="v-ok">последняя версия</span>')
    + (newsFor().length ? '<button class="link" data-act="news">что нового</button>' : '')
    // 17.11 его мысль («made by Kirill Editor… со ссылкой на мой Инстаграм… может, не сейчас, не уверен»): тихая подпись в той же строке
    // 17.11 правки.docx: «Сделал kirilleditor – должно быть что то в стиле made by kirilleditor»
    + (S.key.ok ? '<button class="link" data-act="fb" title="Нашёл ошибку или есть идея для KE Studio Pro? Напиши мне">написать автору</button>' : '')   // 26.11: здесь всегда, даже если ссылку внизу скрыли
    + '<button class="link" data-act="author" title="Instagram @kirilleditor">made by kirilleditor</button>';
  newsOnce();
  if (S.key.ok) KEY_SEEN = true;
  $('machCode').textContent = S.machine || '';
  $('keyDot').className = 'dot' + (S.key.ok ? ' ok' : '');
  $('footNote').textContent = S.key.ok ? 'Ключ активен' : 'Ключ не введён';
  $('proTop').hidden = !!S.key.ok;
  fbShow();
  // 18.11 его слова: «активированная версия с полным доступом называется теперь KE Studio Pro, а бесплатная версия просто KE Studio»
  $('brand').classList.toggle('pro', !!S.key.ok); document.title = S.key.ok ? 'KE Studio Pro' : 'KE Studio';
  try { localStorage.setItem('ke.pro', S.key.ok ? '1' : '0'); } catch (e) {}   // заставка и шапка при следующем запуске сразу с верным названием
  $('brand').setAttribute('aria-label', S.key.ok ? 'KE Studio Pro: KirillEditor Studio Pro' : 'KE Studio: KirillEditor Studio');
  if (window.KE_LOOK) KE_LOOK.apply(!!S.key.ok);   // тема и значок Pro (look.js); без ключа обычный вид
  $('studioNew').hidden = !(S.studio && S.studio.update);   // 17.11: вышла новая версия самой программы
  $('studioNew').textContent = 'Вышла новая версия · ' + (S.studio && S.studio.self ? 'Обновить' : 'Скачать');
}

// Сводка обновлений (17.11, его слова: «сводка обновлений… мы поправили… добавили функцию такую-то»). Записи в news.js, номер = последнее
// число версии. Окно тихое: показывается само один раз после обновления, в остальное время по ссылке «что нового» в «Настройке»
const verN = () => +String(S && S.version || '').split('.').pop() || 0;
const verOf = (n) => String(S.version).split('.').slice(0, -1).concat(n).join('.');
const newsFor = () => (window.NEWS || []).filter((x) => x.n <= verN());
function showNews() {
  const list = newsFor(); if (!list.length) return;
  $('newsBody').innerHTML = list.map((x, i) => `<section class="nw${i ? ' old' : ''}"><h4>${i ? 'Версия ' : 'Что нового в версии '}${esc(verOf(x.n))}</h4><ul>${x.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('');
  $('newsBox').hidden = false;
}
function newsOnce() {   // первый запуск ничего не показывает: человек ещё ничего не обновлял
  let seen = null; try { seen = localStorage.getItem('ke.news'); } catch (e) {}
  const n = verN(); if (!n) return;
  try { localStorage.setItem('ke.news', n); } catch (e) {}
  if (seen !== null && +seen < n && (window.NEWS || []).some((x) => x.n === n)) showNews();
}

// «Сам»: команды по шагам, у каждой своя кнопка «Скопировать»
async function showManual() {
  const m = await A.manual(LANG); if (!m || !m.steps) return;
  $('manBox').hidden = false;
  $('manBody').innerHTML = `<div class="man-h"><b>Поставить самому · ${esc(m.os)}</b><button class="link" data-act="manual-close">Закрыть</button></div>
    <div class="man-w">${esc(m.where)}: выполняй команды по порядку, сверху вниз.</div>` + m.steps.map((x, i) =>
    `<div class="man-s"><div class="man-t">${i + 1}. ${esc(x.t)}</div><div class="man-c"><pre>${esc(x.cmd)}</pre><button class="ghost" data-act="copy" data-i="${i}">Скопировать</button></div><small>${esc(x.note)}</small></div>`).join('') +
    '<div class="man-w">В конце закрой и снова открой Premiere Pro или After Effects и нажми здесь «Проверить обновления».</div>';
  $('manBox').__steps = m.steps;
  $('manBox').scrollIntoView({ block: 'nearest' });
}

try { if ((new URLSearchParams(location.search).get('pro') || localStorage.getItem('ke.pro')) === '1') { $('brand').classList.add('pro'); document.title = 'KE Studio Pro'; } } catch (e) {}   // до первого состояния: как в прошлый раз
async function refresh(force) { S = await A.state(force === true); document.documentElement.classList.toggle('os-mac', S.os === 'mac'); drawApps(); drawSetup(); }
A.onSynced(() => refresh());   // облако ответило позже, чем нарисовалось окно
// лёгкая сборка качает продукт: на кнопке видно, сколько скачано
// 20.11 (отчёт с Мака): «9%» одним куском; размер ещё неизвестен: «Скачиваю…»; скачано всё: «Устанавливаю…»
A.onProgress((p) => { const b = document.querySelector(`.card[data-id="${p.id}"] [data-act=install]`); if (!b) return;
  b.textContent = !p.total ? T('Скачиваю…') : p.done >= p.total ? T('Устанавливаю…') : T('Скачиваю ' + Math.floor(p.done / p.total * 100) + '%'); });

document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-fold]')) { e.preventDefault(); e.target.click(); } });   // иконка-переключатель с клавиатуры
// свой текст вместо «Pro»: меняется сразу при наборе, образцы в строке «Надпись» тоже
document.addEventListener('input', (e) => { if (e.target.id !== 'lkText' || !window.KE_LOOK) return; KE_LOOK.set('text', e.target.value);
  for (const sp of document.querySelectorAll('.pv:not(.pv-net) span')) sp.textContent = KE_LOOK.badgeText(); });
document.addEventListener('click', async (e) => {
  const lg = e.target.closest('[data-lang]');
  if (lg) { if (lg.dataset.lang !== LANG) I18N.set(lg.dataset.lang, 'setup'); return; }
  const lb = e.target.closest('[data-look]');
  if (lb) { const [k, v] = lb.dataset.look.split(':'); KE_LOOK.set(k, v); drawSetup(); return; }
  // свернуть / развернуть: клик по иконке или заголовку строки
  const fr = e.target.closest('.row.can-fold'), fh = fr && e.target.closest('.row.can-fold > .ic, .row.can-fold > .tx');
  if (fh) { const sh = fr.classList.toggle('shut'), b = fr.querySelector('[data-fold]'); FOLD[fr.dataset.k] = sh ? 'shut' : 'open';
    b.setAttribute('aria-expanded', String(!sh)); b.title = sh ? 'Показать список' : 'Скрыть список'; try { localStorage.setItem('ke.fold', JSON.stringify(FOLD)); } catch (x) {} return; }
  const t = e.target.closest('[data-act]'); if (!t) return;
  // окна поверх (сводка, «Идея или ошибка») закрываются кликом мимо карточки; клик внутри не закрывает (onclick в разметке CSP не пускает)
  if (t.classList.contains('news') && e.target !== t) return;
  const act = t.dataset.act, card = t.closest('.card'), msg = card && card.querySelector('.msg');
  if (act === 'pro') return openKey();
  if (card) {
    const id = card.dataset.id;
    if (act === 'remove' && !confirm(T('Удалить ' + card.querySelector('h3').textContent + ' · ' + card.querySelector('.for').textContent + '?'))) return;
    t.classList.add('busy'); t.disabled = true;
    const r = await (act === "install" ? A.install(id) : A.remove(id)).catch((err) => ({ ok: false, why: err.message }));
    await refresh();
    const m = document.querySelector(`.card[data-id="${id}"] .msg`);
    if (m) { m.textContent = r.ok ? (r.note || (act === 'install' ? 'Готово. Перезапусти программу Adobe' : 'Удалено')) : r.why; m.className = 'msg' + (r.ok ? '' : ' err'); }
    // 20.11 его слова: после установки сообщение о папке висит и раздувает карточку → убрать через 5 с (ошибки и «перезапусти Adobe» остаются)
    if (m && r.ok && r.note) { const was = m.textContent; setTimeout(() => { if (m.isConnected && m.textContent === was) m.textContent = ''; }, 5000); }
    return;
  }
  if (act === 'key') return openKey();
  if (act === 'get-pro') { openKey(); return $('keyTg').click(); }   // «Получить Pro» = сразу в Telegram, окно ключа показывает, что ждём
  if (act === 'fonts') { t.disabled = true; await A.fonts(); return refresh(); }
  // 23.11: установка уже идёт: второй терминал параллельно (два Homebrew) только с явного «да»; «да» = и выход, если терминал бросили (метка висит до 4 ч)
  if (act === 'tools' && TRUN.state === 'run' && !confirm(T('Установка уже идёт в терминале. Начать заново? Если терминал закрыт, нажми «ОК»'))) return;
  if (act === 'tools') { const r = await A.tools(LANG); if (r && !r.ok) say(r.why, true); else { say('Открыл терминал: ставлю всё по шагам. Спросит пароль от компьютера или разрешение: подтверди сам. Когда закончит, список обновится сам'); TRUN = { state: 'run' }; drawSetup(); watchTools(); } return; }
  if (act === 'prompt') { await A.prompt(LANG); return say('Промпт скопирован. Вставь его в свою нейросеть (Claude, ChatGPT, Codex, любую): она поставит всё сама или проведёт по шагам'); }
  if (act === 'manual') return showManual();
  if (act === 'manual-close') { $('manBox').hidden = true; return; }
  if (act === 'news') return showNews();
  if (act === 'author') return A.link('author');
  if (act === 'news-close') { $('newsBox').hidden = true; return; }
  if (act === 'fb') { $('fbErr').textContent = ''; $('fbErr').classList.remove('ok'); $('fbBox').hidden = false; return setTimeout(() => $('fbText').focus(), 50); }
  if (act === 'fb-kind') { FB_KIND = t.dataset.k; for (const b of $('fbKind').children) b.classList.toggle('on', b === t); for (const p of document.querySelectorAll('.fb-t')) p.hidden = p.dataset.k !== FB_KIND;
    $('fbText').placeholder = FB_KIND === 'idea' ? 'Например: хочу, чтобы панель Premiere сама подбирала музыку под настроение ролика' : 'Например: ClodexCut для After Effects, «Субтитры из SRT». Выбрал файл, нажал «Поставить», появилась ошибка «…», субтитров нет'; return; }
  if (act === 'fb-close') { $('fbBox').hidden = true; return; }
  if (act === 'fb-send') {
    t.classList.add('busy'); t.disabled = true; $('fbErr').textContent = '';
    const r = await A.feedback($('fbText').value, '', FB_KIND).catch((err) => ({ ok: false, why: err.message }));
    t.classList.remove('busy'); t.disabled = false;
    $('fbErr').textContent = r.ok ? r.note : r.why; $('fbErr').classList.toggle('ok', !!r.ok);
    if (r.ok) { $('fbText').value = ''; setTimeout(() => { $('fbBox').hidden = true; $('fbErr').textContent = ''; }, 1600); }
    return;
  }
  if (act === 'copy') { const st = $('manBox').__steps || []; await A.copy((st[+t.dataset.i] || {}).cmd || ''); const was = t.textContent; t.textContent = 'Скопировано'; setTimeout(() => { t.textContent = was; }, 1200); return; }
  if (act === 'studio') {
    t.disabled = true; const was = t.textContent; t.textContent = 'Обновляю…';
    const r = await A.studio().catch((err) => ({ ok: false, why: err.message }));
    if (r && r.restart) { t.textContent = 'Перезапускаюсь…'; return; }
    t.disabled = false; t.textContent = was;
    if (r && r.ok === false) { document.querySelector('[data-tab=setup]').click(); say(r.why, true); }
    return;
  }
  const [k, what] = act.split(':');
  if (k === 'login') return A.login(what);
  if (k === 'how') return A.howTo(what);
  if (k === 'get') { const r = await A.getBrain(what, LANG); return say(r && r.ok === false ? r.why : r && r.open ? 'Открыл официальную страницу установки' : 'Открыл терминал с официальным установщиком. Когда закончит, нажми «Проверить обновления»', r && r.ok === false); }
  if (k === 'check') {
    // настоящий короткий вопрос нейросети: до 2 минут
    t.disabled = true; t.textContent = 'Проверяю…'; say('Спрашиваю ' + (what === 'codex' ? 'Codex' : 'Claude Code') + ', это до двух минут');
    const r = await A.check(what).catch((err) => ({ ok: false, why: err.message }));
    LINK[what] = r.ok ? 'ok' : 'bad'; drawSetup();
    return say(r.ok ? (what === 'codex' ? 'Codex' : 'Claude Code') + ' ответил: связь есть' : r.why, !r.ok);
  }
});
// 23.11 поле ключа: при вставке ключ раскладывается по группам, 25 делений загораются золотом, целый ключ = золотая кнопка и блик
const KEY_LEN = 124;   // знаков base32 в ключе вида 2 (lib/license-core.js: 13 + 64 байта)
$('kbIc').innerHTML = IC.key;
$('keySegs').innerHTML = Array.from({ length: 25 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
function keyMeter(paste) {
  const t = $('keyIn'), raw = t.value.toUpperCase().replace(/^\s*CLDX/, '').replace(/[^0-9A-Z]/g, '');
  if (paste && raw) { t.value = 'CLDX-' + raw.match(/.{1,5}/g).join('-'); t.setSelectionRange(t.value.length, t.value.length); }
  const full = raw.length >= KEY_LEN, n = full ? 25 : Math.floor(raw.length / 5);
  $('keySegs').querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i < n));
  $('keyBox').classList.toggle('full', full); $('keyN').textContent = raw ? n + ' / 25' : '';
}
$('keyGo').addEventListener('click', async () => {
  const b = $('keyGo'); if (b.classList.contains('busy')) return; b.classList.add('busy');
  const r = await A.key($('keyIn').value).catch((err) => ({ ok: false, why: err.message }));
  b.classList.remove('busy');
  if (!r.ok) { $('keyErr').textContent = r.why; $('keyBox').classList.remove('nope'); void $('keyBox').offsetWidth; $('keyBox').classList.add('nope'); return; }
  keyDone();
});
function keyDone() {
  const b = $('keyGo'); $('keyBox').classList.add('done'); b.textContent = 'Ключ принят';
  setTimeout(() => { $('keyBox').hidden = true; $('keyBox').classList.remove('done', 'full'); b.textContent = 'Активировать'; $('keyIn').value = ''; keyMeter(); refresh(); }, 1100);
}
// 26.11 KE PRIVATE: «Войти через Telegram» открывает бота, KE Studio ждёт ключ из облака (engine.js tgKey). Кнопка показывает, что ждёт
$('keyTg').addEventListener('click', async () => {
  const b = $('keyTg'); if (b.classList.contains('busy')) return; b.classList.add('busy'); b.textContent = 'Жду ключ из Telegram…'; $('keyErr').textContent = '';
  const r = await A.tgKey().catch((err) => ({ ok: false, why: err.message }));
  b.classList.remove('busy'); b.textContent = 'Получить Pro';
  if (!r.ok) { $('keyErr').textContent = r.why; return; }
  $('keyBox').classList.add('full'); keyDone();
});
$('keyIn').addEventListener('input', (e) => { $('keyErr').textContent = ''; keyMeter(/^insertFrom(Paste|Drop)/.test(e.inputType || '')); });
$('machCode').addEventListener('click', (e) => { const r = document.createRange(); r.selectNodeContents(e.target); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); $('keyErr').textContent = 'Код скопирован'; });
for (const b of document.querySelectorAll('#tabs button')) b.addEventListener('click', () => {
  for (const x of document.querySelectorAll('#tabs button')) x.classList.toggle('on', x === b);
  for (const p of document.querySelectorAll('.pane')) p.hidden = p.dataset.pane !== b.dataset.tab;
});
// 17.11 его слова (правки.docx): «Проверить снова… что проверить снова? …по-другому написать», «чтобы была анимация, что идёт проверка,
// а так он нажимает, и ничего не происходит». Подпись говорит, что проверяем; пока идёт проверка, крутилка и «Проверяю…» (не меньше 0,7 с,
// иначе быстрый ответ мелькнёт незаметно), потом «Проверено» на 1,5 с
$('refresh').addEventListener('click', async (e) => {
  const b = e.currentTarget; if (b.classList.contains('checking')) return;
  b.classList.add('checking'); b.textContent = 'Проверяю…';
  try { await Promise.all([refresh(true), new Promise((r) => setTimeout(r, 700))]); b.textContent = 'Проверено'; }
  catch (err) { b.textContent = 'Не вышло проверить'; }
  b.classList.remove('checking'); setTimeout(() => { if (!b.classList.contains('checking')) b.textContent = 'Проверить обновления'; }, 1500);
});
$('clean').addEventListener('click', async () => {
  if (!confirm(T('Удалить все продукты KE Studio и поставить заново? Ключ и твои стили сохранятся.'))) return;
  const r = await A.clean(); refresh();
  if (r && !r.ok) alert(T(r.why));   // 26.11: раньше результат молча терялся
});
// 17.11 его слова: «чтобы проверить обновление, мне нужно было нажать „Проверить снова“. Нужно, чтобы обновления автоматически сами
// проверялись… вышло, и человек сразу видел». Каталог спрашиваем сами: каждые 5 минут и когда окно снова стало активным
// (движок ходит в облако не чаще раза в минуту). Пока идёт установка или открыто окно ввода ключа, не перерисовываем
const quietNow = () => !document.querySelector('.btn.busy') && $('keyBox').hidden && $('manBox').hidden && $('newsBox').hidden && $('fbBox').hidden;
let lastAuto = Date.now();
const autoCheck = () => { if (Date.now() - lastAuto < 65000 || !quietNow()) return; lastAuto = Date.now(); refresh(); };
setInterval(autoCheck, 5 * 60000);
addEventListener('focus', autoCheck);
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoCheck(); });
// 17.11 его слова: «при нажатии на иконку KE Studio слово KE плавно и дорого трансформировалось (разъезжалось) в Kirilleditor Studio».
// Буквы K и E стоят на месте, между ними выезжают «irill» и «ditor»; через 5 с имя собирается обратно, второй клик собирает сразу
{
  const br = $('brand'); let t = 0;
  const flip = () => { clearTimeout(t); if (br.classList.toggle('open')) t = setTimeout(() => br.classList.remove('open'), 5000); };
  br.addEventListener('click', flip);
  br.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
}
if (/[?&]tab=setup\b/.test(location.search)) document.querySelector('[data-tab=setup]').click();   // сменили язык: окно открылось заново на «Настройке»
$('wMin').addEventListener('click', () => A.win('min'));
$('proTop').addEventListener('click', () => { openKey(); $('keyTg').click(); });
$('wClose').addEventListener('click', () => A.win('close'));
// 23.11: KE Studio перезапустили, пока «Нейросетью» ещё ставит в терминале: продолжаем ждать метку. Только после refresh: до него S = null
refresh().then(() => A.toolsRun && A.toolsRun()).then((r) => { if (r && r.state === 'run') { TRUN = r; drawSetup(); watchTools(); } }).catch(() => {});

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
    { id: 'blip', kind: 'Программа', name: 'Blip', sub: 'Передача файлов', img: 'blip.png', icon: 'Bl', desc: 'Кидает видео с телефона на компьютер и обратно, без сжатия', status: 'link' },
  ],
  setup: { claude: { found: true, logged: true, path: '~/.local/bin/claude' }, antigravity: { found: false }, codex: { found: false }, node: { found: true }, python: { found: true }, ffmpeg: { found: false },
    pkgs: { checked: true, miss: ['mediapipe'] }, whisper: { found: false }, fonts: { available: 46, installed: 46 }, remotion: { found: false },
    panelFonts: [{ name: 'Golos Text', use: 'Стиль «KE Studio 1», стили текста в AE', kind: 'free' }, { name: 'Bebas Neue Cyrillic', use: 'Стиль «KE Studio 4»', kind: 'self' },
      { name: 'Tactic Sans Extended', use: 'Графика в Premiere и AE', kind: 'paid' }], freeFonts: { missing: 3 } },
  key: { ok: false }, machine: 'DEMO0-DEMO0', studio: { update: true },
  mats: [{ id: 'mat-skill', cat: 'skill', name: 'Скилл монтажа', sub: 'Для Claude, Codex и Antigravity', desc: 'Монтаж по моему опыту: вертикальный ролик на зелёном фоне, нарезка, субтитры, графика. Windows, лучше с NVIDIA. Шрифт Tactic Sans платный, отдельно', status: 'none', locked: true, size: 340000 }],
};
const A = window.api || {
  state: async () => DEMO,
  install: async (id) => { await new Promise((r) => setTimeout(r, 1200)); DEMO.apps.find((a) => a.id === id).status = 'installed'; return { ok: true }; },
  remove: async (id) => { DEMO.apps.find((a) => a.id === id).status = 'none'; return { ok: true }; },
  key: async () => ({ ok: false, why: 'Ключ не подходит' }), login: async () => ({ ok: true }), howTo: async () => ({}), fonts: async () => ({ ok: true }), freeFonts: async () => { DEMO.setup.freeFonts.missing = 0; return { ok: true, note: 'Бесплатные шрифты поставлены: 3. Перезапусти Premiere и After Effects' }; },
  clean: async () => ({ ok: true }), mat: async () => ({ ok: true }), tools: async () => ({ ok: true }), onProgress: () => {}, onSynced: () => {}, win: () => {},
  manual: async () => ({ os: 'Mac', where: 'Программа «Терминал»', steps: [{ t: 'Node.js, Python 3.11, ffmpeg', cmd: 'brew install node python@3.11 ffmpeg', note: 'Проверка: node --version' }] }),
  prompt: async () => ({ ok: true }), copy: async () => ({ ok: true }), getBrain: async () => ({ ok: true }), job: async () => ({ state: 'none' }), loginCode: async () => ({ ok: true }), loginOpen: async () => ({ ok: true }), toolsAi: async () => ({ ok: true }), studio: async () => ({ ok: true }), link: async () => ({ ok: true }),
  check: async () => { await new Promise((r) => setTimeout(r, 900)); return { ok: false, why: 'Нет связи с Claude: программа не достаёт до api.anthropic.com. Включи VPN и нажми ещё раз' }; },
};

let S = null;
// 29.11 аудит Codex А-L3: вместо «Полный доступ» видно, какой у человека Pro: навсегда, подписка до даты или ключ до даты
function keyTerm() {
  const u = S && S.key && S.key.until; if (!u) return 'KE Studio Pro навсегда';
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(u), d = m ? (LANG === 'en' ? `${m[2]}/${m[3]}/${m[1]}` : `${m[3]}.${m[2]}.${m[1]}`) : u;
  return (S.key.sub ? T('Подписка Pro до') : T('KE Studio Pro до')) + ' ' + d;
}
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
    // 08.12 чужая программа (Blip): метка «Советую», «Скачать» открывает её официальный сайт (main.js LINKS)
    if (st === 'link') return `<article class="card" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.name + ' ' + (a.sub || ''))}">
      <div class="head"><div class="app-ic">${a.img ? `<img src="${esc(a.img)}" alt="">` : esc(a.icon)}</div><div class="names"><h3>${esc(a.name)}</h3><div class="for">${esc(a.sub || '')}</div></div></div>
      <p>${esc(a.desc)}</p>
      <div class="act">${a.have ? '<span class="state ok"><i></i>Установлено</span><div class="btns"><button class="btn" data-act="run">Открыть</button></div>' : '<span class="state rec"><i></i>Советую</span><div class="btns"><button class="btn" data-act="site" title="Откроется официальный сайт Blip">Скачать</button></div>'}</div>
      <div class="msg"></div>
    </article>`;
    const rm = st === 'installed' || st === 'update' ? `<button class="icon-x" data-act="remove" title="Удалить" aria-label="Удалить">${ICON_X}</button>` : '';
    // 16.11 его слова: «чтобы иконки отличались… навожусь на KE Glow и на KE Shadow и уже визуально понимаю, за что они отвечают»:
    // у эффектов свой значок-картинка (светящаяся точка, предмет с длинной тенью), при наведении на карточку он оживает; «Ae» уходит в уголок
    const ic = a.img ? `<img src="${esc(a.img)}" alt="">` : FX_IC[a.id] ? `<span class="fx-ic fx-${esc(a.id)}"><i></i></span><span class="badge">${esc(a.icon)}</span>` : a.ext || a.adobe ? `<span class="adobe">${esc(a.icon)}</span>` : esc(a.icon);
    return `<article class="card${st === 'unavailable' ? ' off' : ''}" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.name + ' ' + (a.sub || ''))}">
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

// 01.12 «Материалы» (его слова: «чтобы было ещё место… скачать при подписке на Pro… мой пак музыки, мои наработки, скиллы, ролики
// обучения по типу курса»). Те же карточки, что у продуктов; материал качает бот KE PRIVATE по ключу (engine.js matGet).
// Категория без материалов = тихая карточка в ряду «Скоро»; новый материал = строка в engine.js MATS и в release.py MATS.
// Круг 2 (его слова): без Pro «просто недоступно в бесплатной версии» (никаких кнопок); скилл «для нейронки», не значок Claude
// («можно загрузить ещё и в Codex, и в Antigravity»); значки «интереснее, продающие»: своя тёмная плитка, один золотой акцент
// (как ключ в «Настройке»), при наведении предмет оживает; ролики обучения отдельным блоком плиток-видео по 3 в ряд
// круг 6 (его слова: «в материал я бы добавил ещё шрифты. И SFX… если у нас есть музыка, ещё саунд-эффекты»)
// 01.12 после выпуска 40 его слова: «музыка, звуки, шрифты… как будто бы у нас будет куча музыки… Нет, это все одни материалы… сверху должно
// быть сразу все то, что Pro, и бесплатное под тем… золотые иконки только… у того, что Pro… то, что бесплатно… по-другому. Возможно, синеньким»:
// два раздела вместо разделов по категориям; значок Pro золотой (#mg), бесплатный синий (#mb, ui/index.html), у обоих своя рамка и свечение
const MAT_TIERS = [['pro', 'KE Studio Pro', ['skill', 'presets', 'graphics']], ['free', 'Бесплатно', ['music', 'sfx', 'fonts']]];   // заголовков в окне нет (01.12 вечер), порядок и цвет значка
const TG_SVG = '<svg viewBox="0 0 24 24"><path d="M20.6 4.3 3.4 11c-1 .4-.9 1.4.1 1.7l4.3 1.3 1.7 5.2c.3.8 1.2.9 1.7.3l2.4-2.4 4.4 3.2c.7.5 1.6.1 1.8-.7l2.9-13.2c.2-1-.7-1.5-1.5-1.1z" fill="#fff"/><path d="m8.1 13.9 9.3-6.3-7 7.1-.3 3.3z" fill="#cfe8f6"/></svg>';
const MAT_FREE = new Set(MAT_TIERS[1][2]);
const matIc = (cat) => (MAT_FREE.has(cat) ? (MAT_IC[cat] || '').replace(/url\(#mg\)/g, 'url(#mb)') : MAT_IC[cat] || '');
const GOLD = '';   // золотой градиент #mg один на страницу (ui/index.html): внутри скрытой вкладки он не рисуется на других вкладках
const MAT_IC = {
  // таймлайн: три клипа на дорожках и золотая линия воспроизведения (при наведении едет)
  skill: `<svg viewBox="0 0 24 24">${GOLD}<rect class="cl" x="3" y="6" width="9" height="3" rx="1.2"/><rect class="cl" x="7" y="11" width="13" height="3" rx="1.2"/><rect class="cl" x="3" y="16" width="7" height="3" rx="1.2"/><g class="ph"><rect x="13.7" y="4" width="1.6" height="17" rx=".8" fill="url(#mg)"/><path d="M12.4 2.6h3.6v1.6l-1.8 1.7-1.8-1.7z" fill="url(#mg)"/></g></svg>`,
  // пластинка: дорожки и золотая середина (при наведении крутится)
  music: `<svg viewBox="0 0 24 24">${GOLD}<g class="rec"><circle cx="12" cy="12" r="9" fill="#0e0f13" stroke="rgba(255,255,255,.28)" stroke-width="1"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="rgba(255,255,255,.1)"/><circle cx="12" cy="12" r="5" fill="none" stroke="rgba(255,255,255,.08)"/><path d="M5.6 8.4a7.4 7.4 0 0 1 3.4-3.3" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.1" stroke-linecap="round"/><circle cx="12" cy="12" r="2.8" fill="url(#mg)"/><circle cx="12" cy="12" r=".8" fill="#0e0f13"/></g></svg>`,
  // ползунки цвета, как в Lumetri: золотые ручки (при наведении встают на место)
  presets: `<svg viewBox="0 0 24 24">${GOLD}<path class="tr" d="M6.5 4v16M12 4v16M17.5 4v16"/><circle class="k1" cx="6.5" cy="14" r="2.2" fill="url(#mg)"/><circle class="k2" cx="12" cy="8.5" r="2.2" fill="url(#mg)"/><circle class="k3" cx="17.5" cy="12.5" r="2.2" fill="url(#mg)"/></svg>`,
  // звуковая волна: столбики разной высоты, середина золотая (при наведении волна «дышит»)
  sfx: `<svg viewBox="0 0 24 24">${GOLD}<g class="wv"><rect x="3.2" y="10" width="2" height="4" rx="1" class="cl"/><rect x="6.6" y="7.5" width="2" height="9" rx="1" class="cl"/><rect x="10" y="4" width="2" height="16" rx="1" fill="url(#mg)"/><rect x="13.4" y="6.5" width="2" height="11" rx="1" fill="url(#mg)"/><rect x="16.8" y="9" width="2" height="6" rx="1" class="cl"/><rect x="20.2" y="10.8" width="1.6" height="2.4" rx=".8" class="cl"/></g></svg>`,
  // шрифт: большая «Aa», «A» светлая, «a» золотая (при наведении буквы чуть расходятся)
  fonts: `<svg viewBox="0 0 24 24">${GOLD}<path class="fa" d="M2.6 19.2 8 4.8h1.4l5.4 14.4M4.7 14.1h7.9" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path class="fb" d="M15.4 11.6c.7-.9 1.7-1.3 2.8-1.3 1.7 0 2.7 1 2.7 2.7v6.2M20.9 14.6c-3.4 0-5.6.8-5.6 2.6 0 1.2 1 2 2.3 2 1.8 0 3.3-1.4 3.3-3.2" fill="none" stroke="url(#mg)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // стопка картинок: задняя повёрнута, на передней горы и золотое солнце (при наведении расходятся)
  graphics: `<svg viewBox="0 0 24 24">${GOLD}<rect class="bk" x="5" y="4.5" width="14" height="11" rx="2" transform="rotate(-9 12 10)"/><g class="fr"><rect x="4" y="8" width="16" height="12" rx="2" fill="#16181e" stroke="rgba(255,255,255,.5)" stroke-width="1.2"/><path d="m6.5 17.5 4-4.2 2.6 2.6 1.8-1.7 2.6 3.3z" fill="rgba(255,255,255,.55)"/><circle cx="15.6" cy="11.4" r="1.6" fill="url(#mg)"/></g></svg>`,
};
const MAT_SOON = { skill: ['Новые скиллы', 'Скоро новые скиллы', 'Для Claude, Codex и Antigravity'], music: ['Пак музыки', 'Музыка, которую я ставлю в ролики', 'Для роликов'], presets: ['Пресеты и заготовки', 'Мои пресеты для Premiere и After Effects', 'Premiere и After Effects'], graphics: ['Графика', 'Иконки, картинки и референсы', 'Для моушна'],
  sfx: ['Пак звуков', 'Звуки, которые я ставлю под графику и переходы', 'SFX для роликов'], fonts: ['Шрифты', 'Шрифты, которыми я делаю субтитры и графику', 'Для субтитров и графики'] };
// ролики обучения: своя вкладка (круг 3), пока заготовки «Скоро», ничего не нажимается (его слова: «нельзя на них ничего кликнуть… ничего не происходит»);
// темы его словами 01.12; появятся видео = список придёт из каталога, как материалы
const LESSONS = ['Как пользоваться KE Studio', 'Скилл монтажа в Claude, Codex и Antigravity', 'Как правильно пользоваться нейросетями', 'Логика мышления монтажёра',
  'Куда вложить первые деньги', 'Где искать клиентов'];   // круг 5: шестой про клиентов; рабочее место внутри «первых денег», в названии не раскрываем (его слова: «смысл смотреть, когда уже сам написан»)
function drawMats() {
  const card = (m) => {
    const st = m.status, tgOnly = m.tg && st === 'unavailable', lock = m.locked && st !== 'unavailable';   // 01.12: есть Telegram = не «Скоро», а кнопка, и без Pro (его выбор)
    // 01.12 вечер его слова: «получить в Telegram… выглядит дешево, очень много пространства… показать иконку Телеграма и… кратко»: круглая кнопка-значок
    // круг 3 его слова: «не просто значок… написать еще „скачать“… одна такая кнопочка, внутри которой Телеграм»
    const tg = m.tg && (tgOnly || !lock) ? `<button class="btn tg-btn" data-act="mat-tg" title="Получить в Telegram"><span class="tg-i">${TG_SVG}</span><span>Скачать</span></button>` : '';
    // 01.12 вечер его слова: «у людей, у которых нет доступа… такая же штука, как у Claude Code»: «Только в KE Studio Pro» и золотая «Ключ»
    const state = tgOnly && !lock ? '<span class="state off">В Telegram</span>' : st === 'unavailable' && !lock ? `<span class="state off">${esc(m.why || 'Скоро')}</span>` : lock ? '<span class="state off"><i></i>Только в KE Studio Pro</span>'
      : st === 'installed' ? '<span class="state ok"><i></i>Скачано</span>' : st === 'update' ? '<span class="state warn"><i></i>Есть обновление</span>'
      : `<span class="state off">Не скачано${m.size ? ' · ' + mb(m.size) : ''}</span>`;
    const main = lock || st === 'unavailable' ? '' : st === 'update' ? 'Обновить' : st === 'none' ? 'Скачать' : '';
    const open = !lock && (st === 'installed' || st === 'update') ? '<button class="ghost" data-act="mat-open">Открыть</button>' : '';
    return `<article class="card mat${st === 'unavailable' && !tgOnly ? ' off' : ''}" data-id="${esc(m.id)}" data-mat="1">
      <div class="head"><div class="app-ic mat-ic ${MAT_FREE.has(m.cat) ? 'free' : 'pro'}">${matIc(m.cat)}</div><div class="names"><h3>${esc(m.name)}</h3><div class="for">${esc(m.sub || '')}</div></div></div>
      <p>${esc(m.desc)}</p>
      <div class="act">${state}<div class="btns">${open}${tg}${main ? `<button class="btn" data-act="install">${main}</button>` : ''}${lock ? `<button class="btn-key" data-act="pro">${KEY_SVG}<span>Ключ</span></button>` : ''}</div></div>
      <div class="msg"></div>
    </article>`;
  };
  // 01.12 вечер его слова: «в материалах убрать бесплатно и Case Studio Pro»: без заголовков; значки Pro золотые, бесплатные синие
  const list = (S.mats || []).filter((m) => !m.lang || m.lang === LANG);
  const soon = (k) => card({ id: 'soon-' + k, cat: k, name: MAT_SOON[k][0], sub: MAT_SOON[k][2], desc: MAT_SOON[k][1], status: 'unavailable', why: 'Скоро' });
  // круг 2 его слова: «про — это одна строка… бесплатная — это строка под про… разделение не должно писаться словами»: два ряда, между ними тонкая черта
  $('mats').innerHTML = MAT_TIERS.map(([t, , cats]) => `<section class="sec mat-tier ${t}"><div class="grid">${cats.map((k) => {
    const own = list.filter((m) => m.cat === k); return own.length ? own.map(card).join('') : soon(k); }).join('')}</div></section>`).join('');
}
// 01.12 вечер его слова: «пространство свободное… чтобы это выглядело подороже, потому что… доступ к обучению продаваться отдельно от
// KE Studio Pro»: шапка курса (золотая пометка «отдельный курс», сколько уроков), плитки с крупным номером и замком «Скоро». Цены и кнопки
// покупки нет: как платить, он ещё не решил
const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
function drawLearn() {
  $('learn').innerHTML = `<div class="learn-hero"><div class="lh-tx"><span class="lh-tag">${LOCK_SVG}<span>Скоро · отдельный курс</span></span><h2>Обучение KE Studio</h2>
    <p>Шесть уроков: KE Studio, нейросети, логика монтажа, первые деньги и клиенты</p></div><div class="lh-n"><b>${LESSONS.length}</b><small>уроков</small></div></div>
    <div class="lessons">` + LESSONS.map((t, i) => `<article class="lesson"><div class="thumb"><span class="big" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="soon">${LOCK_SVG}<span>Скоро</span></span><span class="play"><svg viewBox="0 0 24 24">${GOLD}<path d="M9.5 7.2v9.6l7.6-4.8z" fill="url(#mg)"/></svg></span></div>
    <div class="cap"><small>Урок ${i + 1}</small><b>${esc(t)}</b></div></article>`).join('') + '</div>';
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
  // 02.12 его слова: «иконку такую же, какая у антигравити»: настоящий знак из установки Antigravity, как у Claude и Codex
  antigravity: '<span class="s-ic s-brand"><img src="logo-antigravity.svg" alt=""></span>',
  // 17.11 его слова: «иконки инструментов и ключа в нашем стиле, чтобы не выглядели настолько обычно». Как значки эффектов: тёмная плитка,
  // предмет со светом, при наведении на строку оживает. Инструменты = три ползунка настройки, ключ = золотой ключ
  // 07.12 его слова: «в настройках иконка еще есть, ее тоже нужно поменять на мозг»; графитовый на тёмной плитке «слишком незаметно»:
  // тот же мозг, что у папки KE Hub, только серебряный, как светлые значки рядом
  hub: '<span class="s-ic s-brand s-hub"><img src="ke-hub-light.png" alt=""></span>',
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
// 03.12 его слова: «все ошибки не должны быть непонятными… как для человека… что вот произошло, что сделать»: сырой текст через ui/oshibki.js
const errHtml = (why) => (window.KE_ERR ? window.KE_ERR.html(why, LANG) : esc(why)), errText = (why) => T(window.KE_ERR ? window.KE_ERR.human(why, LANG).text : String(why || ''));
function say(text, err) { NOTE = text ? { text, err: !!err } : null; const m = $('setupMsg'); m.hidden = !NOTE; if (NOTE && NOTE.err) m.innerHTML = errHtml(NOTE.text); else m.textContent = NOTE ? NOTE.text : ''; m.className = 'setup-msg' + (NOTE && NOTE.err ? ' err' : ''); }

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
  // 08.12 Windows: ставится скрыто (engine.js hidden), шаг виден здесь; сбой = кнопка «Разобраться с нейросетью» (её окно, toolsAi)
  if (TRUN.state === 'run') return `<p class="t-hint run"><span class="t-spin"></span>${esc(TRUN.hidden ? 'Ставлю: ' + (TRUN.line || 'готовлю шаги') + '. Модель качается долго, бывает до часа' : 'Идёт установка в терминале. Если он ждёт пароль или ответ «y», ответь там. Модель качается долго, бывает до часа')}</p>`;
  if (TRUN.state === 'fail') return `<p class="t-hint bad">${esc('Не получилось: ' + (TRUN.bad || '?') + '. Нажми «Нейросетью» ещё раз')}${S.os !== 'mac' && ['claude', 'antigravity', 'codex'].some((k) => s[k] && s[k].found) ? ` <button class="link" data-act="tools-ai">${esc('Разобраться с нейросетью')}</button>` : ''}</p>`;
  // куски отдельными span: i18n.js переводит текст узла целиком
  return `<p class="t-hint"><span>${esc(S.os === 'mac' ? 'Откроется Терминал и поставит инструменты для панелей. Mac может попросить пароль администратора' : 'Поставлю инструменты для панелей сам, без окон: ход будет виден здесь. Windows может спросить разрешение')}</span>${s.whisper && s.whisper.found ? '' : '<span>. </span><span>' + esc('Модель для распознавания речи займёт около 3 ГБ') + '</span>'}</p>`;
}
function watchTools() {
  if (trunT || !A.toolsRun) return;
  trunT = setInterval(async () => {
    let r; try { r = await A.toolsRun(); } catch (e) { return; }
    if (r.state === 'run') { if (r.line !== TRUN.line) { TRUN = r; drawSetup(); } return; }
    clearInterval(trunT); trunT = 0; TRUN = r.state === 'fail' ? r : { state: 'none' };
    await refresh(true);
    const st = S.setup || {}, pk = st.pkgs || {};
    if (r.state === 'ok') say([st.node, st.python, st.ffmpeg, st.whisper, st.remotion].every((x) => x && x.found) && pk.checked && !pk.miss.length ? 'Все 6 инструментов готовы' : '');
  }, 5000);
}
// 08.12 «ни одной консоли у людей»: установка и вход Claude Code и Codex идут скрыто (engine.js hidden), ход и ошибка здесь.
// Вход: claude/codex сами открывают браузер и ждут; браузер не открылся = ссылка ещё раз, Claude дал код вместо возврата = поле для кода
const BNAME = { claude: 'Claude Code', codex: 'Codex', antigravity: 'Antigravity' };
const JOBT = {};
function watchJob(name, onEnd) {
  clearInterval(JOBT[name]);
  JOBT[name] = setInterval(async () => {
    let r; try { r = await A.job(name); } catch (e) { return; }
    if (r.state === 'run') return;
    clearInterval(JOBT[name]); delete JOBT[name];
    if (r.state === 'terminal') return say('Этот вход идёт только в окне: открыл его, войди там');
    if (r.state === 'stopped') return;   // сами погасили (второе «Войти»): новое задание скажет своё
    onEnd(r);
  }, 1500);
}
const jobErr = (j) => (j.tail || []).slice(-3).map((x) => T(x)).join(' · ') || T('без подробностей');
async function loginGo(what) {
  const r = await A.login(what);
  if (!r || !r.job) { if (r && r.ok === false) say(r.why, true); return; }
  const nm = BNAME[what] || 'Claude Code';
  say(`Открыл браузер: войди в ${nm} там. Когда войдёшь, здесь всё обновится само`);
  loginHelp(what);
  watchJob(r.job, async (j) => { await refresh(true); say(j.state === 'ok' ? `${nm}: вход есть` : `Вход не получился: ${jobErr(j)}`, j.state !== 'ok'); });
}
function loginHelp(what) {
  $('setupMsg').insertAdjacentHTML('beforeend', `<span class="lg-help"><button class="link" data-act="login-open:${what}">${esc('Браузер не открылся? Открыть ещё раз')}</button>`
    + (what === 'claude' ? `<span class="lg-code"><input id="lgCode" spellcheck="false" placeholder="${esc('Браузер показал код? Вставь его сюда')}"><button class="link" data-act="login-code:claude">${esc('Отправить')}</button></span>` : '') + '<span id="lgErr" class="lg-err"></span></span>');
}
// 24.11 его слова: «мои шрифты нужно положить внутрь инструментов»: подраздел под списком инструментов, в общий счёт не входит.
// 30.11 его слова: «написать все шрифты, которые используются… маленькая кнопочка „Установить все бесплатные“… чтобы не мешала дизайну»:
// все шрифты панелей и стилей, у каждого тихая пометка (не «Есть / Нет», 26.11), кнопка справа в заголовке, пока хоть одного бесплатного нет
const FONT_KIND = { free: 'бесплатный', self: 'скачать самому', paid: 'платный', mac: 'есть на Mac' };
function paid(list, free) {
  if (!list.length) return '';
  // 24.11 его слова: «чтобы мои шрифты отличалась вкладка… чуть правее»: свой блок со сдвигом и линией слева
  return `<div class="t-group"><div class="t-head"><p class="t-sub"><b>${esc('Шрифты панели')}</b><span>${esc('Бесплатные ставятся вместе с панелью. Без остальных берётся похожий шрифт из системы')}</span></p>
    ${free && free.missing ? `<button class="link t-free" data-act="free-fonts">${esc('Установить все бесплатные')}</button>` : ''}</div>
    <div class="t-list">${list.map((f) => `<div class="t-it"><span class="t-n" data-i18n-skip>${esc(f.name)}</span><span class="t-d">${esc(f.use)}</span><span class="t-k">${esc(FONT_KIND[f.kind] || '')}</span></div>`).join('')}</div></div>`;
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
    ${paid(s.panelFonts || [], s.freeFonts)}
    ${all ? '' : toolsHint(s)}
    ${all ? '' : `<div class="t-ways">${way('tools', 'Нейросетью', 'Поставит всё сама')}${way('prompt', 'Промпт', 'Скопировать для своей нейросети')}${way('manual', 'Сам', 'Команды по шагам')}</div>`}`)}</div>`;
  // 15.11 его слова «не повторялось»: подпись говорит, зачем это, статус — есть ли, кнопка — что сделать
  // поле «Свой текст» не теряет фокус и место курсора, когда «Настройка» перерисовывается сама (проверка связи и т. п.)
  const fx = document.activeElement && document.activeElement.id === 'lkText' ? document.activeElement.selectionStart : -1;
  $('setup').innerHTML = [
    brain('claude', 'Claude Code'),
    // 01.12 его слова: «добавить мозг антигравити… сразу после Claude кода, а кодекс будет третий». 02.12 «Да, встраивай»: консольный
    // Antigravity (agy) подключается так же, как Claude и Codex (engine.js BRAIN.antigravity)
    s.antigravity ? brain('antigravity', 'Antigravity') : '',
    // 15.11 его слова: «кодекс — это не запасной мозг. Это мозг, который человек может включить просто потому, что захочет… Это его выбор»
    brain('codex', 'Codex'),
    tools,
    s.fonts.available ? row('fonts', 'Шрифты', 'Для стилей субтитров', s.fonts.installed >= s.fonts.available ? pill('ok', 'Есть') : pill('off', 'Нет'), s.fonts.installed >= s.fonts.available ? '' : btn('fonts', 'Поставить')) : '',
    // 17.11 его слова: «чтобы человек чувствовал, что у него есть ключ к крутому продукту… не кричащее… выглядело дорого»; потом: «кружочек
    // зелёный и надпись „активен“ зелёной… ключ в самый низ… „ключ № 1“ убрать». У активного ключа тонкая золотая кромка и один тихий
    // блик при открытии, статус как у всех строк
    // 01.12 вечер его слова: «куда это скачивается, непонятно… папку K-Hub»: где лежит всё скачанное, открыть и сменить
    row('hub', 'KE Hub', S.hub ? S.hub.dir : '', '', btn('hub-open', 'Открыть') + btn('hub-pick', 'Изменить')),
    look(),
    // 19.11 его слова: «два варианта на английском и на русском»: язык по системе, здесь можно сменить; названия языков не переводятся.
    // Место (его слова тем же днём): «в самом низу, но выше ключа. То есть под видом»
    row('lang', 'Язык', 'Язык окна KE Studio', `<div class="seg lang-seg" data-i18n-skip>${[['ru', 'Русский'], ['en', 'English']].map(([v, n]) => `<button data-lang="${v}"${v === LANG ? ' class="on"' : ''}>${n}</button>`).join('')}</div>`),
    S.key.ok ? `<div class="row key-on${KEY_SEEN ? '' : ' first'}" data-k="key"><div class="ic">${IC.key}</div><div class="tx"><b>Ключ</b><small>${esc(keyTerm())}</small></div><div class="st">${pill('ok', 'Активен')}</div></div>`
      // 26.11 его слова: «видишь „ключ нужен“ и „ввести“… а откуда у него ключ, если он не приобрёл Pro»: без ключа строка продаёт Pro, ключ вторым
      : row('key', 'KE Studio Pro', '', '', `<button class="link key-have" data-act="key">У меня есть ключ</button><button class="btn-key" data-act="get-pro">${KEY_SVG}<span>Получить Pro</span></button>`),
  ].join('');
  if (fx >= 0 && $('lkText')) { $('lkText').focus(); $('lkText').setSelectionRange(fx, fx); }
  // 17.11 его слова: «версию… только в настройках, и красиво», потом: «KE Studio очень сильно выделяется… чтобы не было каши… сборка не
  // нужна… без нуля». Не карточка, а тихая строка под списком: версия растёт сама с каждым выпуском (0.1, 0.2…), рядом обновление
  // 18.11 его слова: «здесь должно быть KE Studio Pro… когда ты активируешь»: строка версии с активным ключом
  $('verLine').innerHTML = `<span>${S.key.ok ? 'KE Studio Pro' : 'KE Studio'}</span><b>${esc(S.version)}</b>` + (S.studio && S.studio.update
    ? `<button class="link new" data-act="studio">${S.studio.self ? 'Обновить до новой версии' : 'Скачать новую версию'}</button>` : S.cloud && !S.cloud.ok ? '<span class="v-ok">обновления проверить не удалось</span>' : '<span class="v-ok">последняя версия</span>')   // 29.11 аудит: без связи не врём «последняя»
    + (newsFor().length ? '<button class="link" data-act="news">что нового</button>' : '')
    // 17.11 его мысль («made by Kirill Editor… со ссылкой на мой Инстаграм… может, не сейчас, не уверен»): тихая подпись в той же строке
    // 17.11 правки.docx: «Сделал kirilleditor – должно быть что то в стиле made by kirilleditor»
    + (S.key.ok ? '<button class="link" data-act="fb" title="Нашёл ошибку или есть идея для KE Studio Pro? Напиши мне">написать автору</button>' : '')   // 26.11: здесь всегда, даже если ссылку внизу скрыли
    // 03.12 аудит: без Pro писать было некуда («пришли в поддержку» без контакта). «Написать автору» остаётся только Pro (его слова 26.11), поддержка для всех: бот в Telegram
    + '<button class="link" data-act="support" title="Telegram @KEPrivateBot: вопрос или ошибка, ответ придёт туда же">поддержка</button>'
    + '<button class="link" data-act="author" title="Instagram @kirilleditor">made by kirilleditor</button>';
  newsOnce();
  if (S.key.ok) KEY_SEEN = true;
  $('machCode').textContent = S.machine || '';
  $('keyDot').className = 'dot' + (S.key.ok ? ' ok' : '');
  // 29.11 аудит Codex А-L3: истёк или отключён = не «Ключ не введён», а что случилось
  $('footNote').textContent = S.key.ok ? 'Ключ активен' : /Срок ключа вышел/.test(S.key.why || '') ? 'Срок Pro вышел' : /отключён/.test(S.key.why || '') ? 'Доступ Pro отключён' : 'Ключ не введён';
  $('proTop').hidden = !!S.key.ok;
  fbShow();
  // 18.11 его слова: «активированная версия с полным доступом называется теперь KE Studio Pro, а бесплатная версия просто KE Studio»
  $('brand').classList.toggle('pro', !!S.key.ok); document.title = S.key.ok ? 'KE Studio Pro' : 'KE Studio';
  try { localStorage.setItem('ke.pro', S.key.ok ? '1' : '0'); } catch (e) {}   // заставка и шапка при следующем запуске сразу с верным названием
  $('brand').setAttribute('aria-label', S.key.ok ? 'KE Studio Pro' : 'KE Studio');
  if (window.KE_LOOK) KE_LOOK.apply(!!S.key.ok);   // тема и значок Pro (look.js); без ключа обычный вид
  $('studioNew').hidden = !(S.studio && S.studio.update);   // 17.11: вышла новая версия самой программы
  $('studioNew').textContent = 'Вышла новая версия · ' + (S.studio && S.studio.self ? 'Обновить' : 'Скачать');
}

// Сводка обновлений (17.11, его слова: «сводка обновлений… мы поправили… добавили функцию такую-то»). Записи в news.js, номер = последнее
// число версии. Окно тихое: показывается само один раз после обновления, в остальное время по ссылке «что нового» в «Настройке»
// 08.12 (его «Сейчас 0.2.3»): номер выпуска n приходит отдельно (state.release), на экране версия внутри 0.2: выпуск 46 = 0.2.0, 49 = 0.2.3
const verN = () => +(S && S.release) || +String(S && S.version || '').split('.').pop() || 0;
const verOf = (n) => (n <= 45 ? '0.1.' + n : String(S.version).split('.').slice(0, -1).concat(S.verFrom && n >= S.verFrom ? n - S.verFrom : n).join('.'));   // 07.12: с выпуска 46 версия 0.2, прежние выпуски были 0.1.n
const newsFor = () => (window.NEWS || []).filter((x) => x.n <= verN());
function showNews() {
  const list = newsFor(); if (!list.length) return;
  // 03.12 его слова: «когда добавлялось бы какое-то новое приложение… показывалось бы чуть по-другому, поинтереснее… иконка… краткий предпоказ»:
  // у выпуска поле apps: [id] = плитки новых продуктов над списком (значок, имя, строка), клик открывает карточку с показом и «Знакомством»
  const fresh = (x) => (x.apps || []).map((id) => (S.apps || []).find((a) => a.id === id)).filter(Boolean).map((a) =>
    `<button class="nw-app" data-act="news-app" data-id="${esc(a.id)}"><span class="app-ic${a.dark ? ' dark' : ''}">${a.img ? `<img src="${esc(a.img)}" alt="">` : esc(a.icon)}</span><span class="nw-tx"><b>${esc(a.name)}<em>Новое</em></b><small>${esc(a.desc)}</small></span>${a.locked ? '<span class="nw-pro">Pro</span>' : ''}<span class="nw-go">Посмотреть</span></button>`).join('');
  $('newsBody').innerHTML = list.map((x, i) => `<section class="nw${i ? ' old' : ''}"><h4>${i ? 'Версия ' : 'Что нового в версии '}${esc(verOf(x.n))}</h4>${fresh(x)}<ul>${x.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('');
  $('newsBox').hidden = false;
}
function newsOnce() {   // первый запуск ничего не показывает: человек ещё ничего не обновлял
  let seen = null; try { seen = localStorage.getItem('ke.news'); } catch (e) {}
  const n = verN(); if (!n) return;
  try { localStorage.setItem('ke.news', n); } catch (e) {}
  // 30.11: не поверх заставки, а после неё (intro.js KE_INTRO); заставка сломалась = через 4 с всё равно
  if (seen !== null && +seen < n && (window.NEWS || []).some((x) => x.n === n)) Promise.race([window.KE_INTRO, new Promise((r) => setTimeout(r, 4000))]).then(showNews);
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
// 01.12 вечер его слова: «карточки… исчезают и появляются заново»: то же состояние = окно не перерисовываем
let LAST = '';
async function refresh(force, quiet) { const n = await A.state(force === true), j = JSON.stringify(n) + LANG; S = n; if (quiet && j === LAST) return; LAST = j;   // quiet: сам по таймеру или облаку
  document.documentElement.classList.toggle('os-mac', S.os === 'mac'); drawApps(); drawMats(); drawLearn(); drawSetup();
  for (const id in DL) { const b = document.querySelector(`.card[data-id="${id}"] [data-act=install]`); if (b) { dlStart(b); dlProg(DL[id]); } } }
A.onSynced(() => { if (!document.querySelector('.dl')) refresh(false, true); });   // облако ответило позже; идёт скачивание = перерисует его конец
// 01.12 вечер его слова: «нажимаешь „Скачать“… кнопка начинает растягиваться и постоянно дергаться… не показываются проценты… либо плавно
// растягиваться… либо вообще не меняться»: кнопка держит свою ширину и заполняется полосой, проценты пишутся слева вместо статуса
// (цифры одной ширины). Размер ещё неизвестен: «Скачиваю…» и бегущий блик; скачано всё: «Устанавливаю…» / «Сохраняю…»
const DL = {};   // идущие скачивания: перерисовка окна (другая загрузка кончилась, язык, ключ) возвращает им кольцо и проценты
function dlStart(b) {
  DL[b.closest('.card').dataset.id] = DL[b.closest('.card').dataset.id] || { id: b.closest('.card').dataset.id, done: 0, total: 0 };
  b.style.width = b.getBoundingClientRect().width + 'px'; b.classList.add('dl'); b.disabled = true; b.setAttribute('aria-busy', 'true');
  const st = b.closest('.card').querySelector('.act .state'); if (st) { st.className = 'state dl-st'; st.textContent = T('Скачиваю…'); }
}
function dlProg(p) { if (DL[p.id]) DL[p.id] = p; const c = document.querySelector(`.card[data-id="${p.id}"]`), b = c && c.querySelector('.dl'); if (!b) return;
  const st = c.querySelector('.dl-st'), all = p.total && p.done >= p.total, pc = p.total ? Math.min(100, Math.floor(p.done / p.total * 100)) : 0;
  b.classList.toggle('known', !!p.total); b.classList.toggle('full', !!all); b.style.setProperty('--p', (p.total ? pc : 0) / 100);
  if (st) st.textContent = !p.total ? T('Скачиваю…') : all ? T(c.classList.contains('mat') ? 'Сохраняю…' : 'Устанавливаю…') : T('Скачиваю ' + pc + '%'); }
A.onProgress(dlProg);   // dlProg отдельно: проверка снимками зовёт её с выдуманным ходом

document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-fold]')) { e.preventDefault(); e.target.click(); } });   // иконка-переключатель с клавиатуры
// 29.11 аудит Codex А-U3: карточка открывается и с клавиатуры (Tab, Enter или пробел); окна поверх закрываются Escape, фокус в окно и обратно
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('article.card')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === 'Tab') {   // Tab ходит по кругу внутри открытого окна, на фон не уходит (проверка 29.11)
    const box = ['newsBox', 'fbBox', 'helloBox'].map($).find((x) => x && !x.hidden); if (!box) return;
    const f = [...box.querySelectorAll('button, textarea, input, [tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent); if (!f.length) return;
    const i = f.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1);
    e.preventDefault(); f[n].focus(); return;
  }
  if (e.key !== 'Escape') return;
  for (const [id, act] of [['newsBox', 'news-close'], ['fbBox', 'fb-close'], ['helloBox', 'hub-later']]) if (!$(id).hidden) { e.stopPropagation(); const b = $(id).querySelector(`button[data-act="${act}"]`) || $(id); b.click(); return; }
}, true);
const dlgObs = new MutationObserver((ms) => { for (const m of ms) { const el = m.target; if (el.hidden) { if (el.__from && el.__from.isConnected) el.__from.focus(); }
  else { el.__from = document.activeElement; const f = el.querySelector('textarea, button.btn, button'); if (f) setTimeout(() => f.focus(), 0); } } });
for (const id of ['newsBox', 'fbBox', 'helloBox']) dlgObs.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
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
  if (act === 'hub-make' || act === 'hub-later') { const r = await A.hub(act === 'hub-make' ? 'make' : 'later'); if (r && !r.ok) { $('hubPath').textContent = errText(r.why); return; } $('helloBox').hidden = true; return refresh(); }
  if (act === 'hub-pick') { const r = await A.hub('pick'); if (r && r.ok) { $('hubPath').textContent = r.dir; refresh(); } else if (r && r.why) say(r.why, true); return; }
  if (act === 'hub-open') { const r = await A.hub('open'); if (r && !r.ok) say(r.why, true); return refresh(); }
  if (act === 'site' && card) { const r = await A.link(card.dataset.id).catch(() => ({ ok: false })); if (msg) { msg.textContent = r && r.ok ? 'Открыл сайт в браузере' : 'Сайт не открылся: проверь браузер по умолчанию'; msg.className = 'msg' + (r && r.ok ? '' : ' err');
    const was = msg.textContent; setTimeout(() => { if (msg.isConnected && msg.textContent === was) msg.textContent = ''; }, 5000); } lastAuto = 0; return; }   // вернулся из браузера и Store: сразу видно «Установлено»
  if (act === 'run' && card) { const r = await A.linkOpen(card.dataset.id).catch((err) => ({ ok: false, why: err.message })); if (!r.ok) { if (msg) { msg.textContent = errText(r.why); msg.className = 'msg err'; } refresh(); } return; }
  if (card && card.dataset.mat) {   // 01.12 «Материалы»: «Скачать» / «Обновить» качает бот по ключу, «Открыть» = папка в Загрузках
    const id = card.dataset.id, put = (r, ok) => { const m = document.querySelector(`.card[data-id="${id}"] .msg`); if (!m) return; if (r.ok) m.textContent = ok; else m.innerHTML = errHtml(r.why); m.className = 'msg' + (r.ok ? '' : ' err');
      if (r.ok) setTimeout(() => { if (m.isConnected && m.textContent === ok) m.textContent = ''; }, 5000); };
    if (act === 'mat-open') { const r = await A.mat('open', id).catch((err) => ({ ok: false, why: err.message })); if (!r.ok) put(r); return; }
    if (act === 'mat-tg') { const r = await A.mat('tg', id).catch((err) => ({ ok: false, why: err.message })); put(r, 'Открыл Telegram'); return; }
    if (act !== 'install') return;
    dlStart(t);
    const r = await A.mat('get', id).catch((err) => ({ ok: false, why: err.message })); delete DL[id];
    await refresh(); put(r, r.note || 'Готово');
    return;
  }
  if (card) {
    const id = card.dataset.id;
    if (act === 'remove' && !confirm(T('Удалить ' + card.querySelector('h3').textContent + ' · ' + card.querySelector('.for').textContent + '?'))) return;
    if (act === 'install') dlStart(t); else { t.classList.add('busy'); t.disabled = true; }
    const r = await (act === "install" ? A.install(id) : A.remove(id)).catch((err) => ({ ok: false, why: err.message })); delete DL[id];
    await refresh();
    const m = document.querySelector(`.card[data-id="${id}"] .msg`);
    if (m) { if (r.ok) m.textContent = r.note || (act === 'install' ? 'Готово. Перезапусти программу Adobe' : 'Удалено'); else m.innerHTML = errHtml(r.why); m.className = 'msg' + (r.ok ? '' : ' err'); }
    // 20.11 его слова: после установки сообщение о папке висит и раздувает карточку → убрать через 5 с (ошибки и «перезапусти Adobe» остаются)
    if (m && r.ok && r.note) { const was = m.textContent; setTimeout(() => { if (m.isConnected && m.textContent === was) m.textContent = ''; }, 5000); }
    return;
  }
  if (act === 'key') return openKey();
  if (act === 'get-pro') { openKey(); return $('keyTg').click(); }   // «Получить Pro» = сразу в Telegram, окно ключа показывает, что ждём
  if (act === 'fonts') { t.disabled = true; await A.fonts(); return refresh(); }
  if (act === 'free-fonts') { t.disabled = true; const r = await A.freeFonts(); say(r.ok ? r.note : r.why, !r.ok); return refresh(); }
  // 23.11: установка уже идёт: второй терминал параллельно (два Homebrew) только с явного «да»; «да» = и выход, если терминал бросили (метка висит до 4 ч)
  if (act === 'tools' && TRUN.state === 'run' && !confirm(T(S.os === 'mac' ? 'Установка уже идёт в терминале. Начать заново? Если терминал закрыт, нажми «ОК»' : 'Установка уже идёт. Начать заново?'))) return;
  if (act === 'tools') { const r = await A.tools(LANG, TRUN.state === 'run'); if (r && !r.ok) say(r.why, true); else { say(S.os === 'mac' ? 'Открыл терминал: ставлю всё по шагам. Спросит пароль от компьютера или разрешение: подтверди сам. Когда закончит, список обновится сам' : 'Ставлю всё по шагам, без окон: ход виден здесь. Windows может спросить разрешение: подтверди. Когда закончит, список обновится сам'); TRUN = { state: 'run', hidden: S.os !== 'mac' }; drawSetup(); watchTools(); } return; }
  if (act === 'tools-ai') { const r = await A.toolsAi(LANG); return say(r && r.ok === false ? r.why : 'Открыл окно нейросети: она разберётся с упавшими шагами и спросит разрешение на команды. Отвечай ей там', r && r.ok === false); }
  if (act === 'prompt') { await A.prompt(LANG); return say('Промпт скопирован. Вставь его в свою нейросеть (Claude, ChatGPT, Codex, любую): она поставит всё сама или проведёт по шагам'); }
  if (act === 'manual') return showManual();
  if (act === 'manual-close') { $('manBox').hidden = true; return; }
  if (act === 'news') return showNews();
  if (act === 'author' || act === 'support') return A.link(act);
  if (act === 'news-app') { $('newsBox').hidden = true; const tb = document.querySelector('[data-tab=apps]'); if (tb && !tb.classList.contains('on')) tb.click(); const c = document.querySelector(`.card[data-id="${t.dataset.id}"]`); if (c) { c.scrollIntoView({ block: 'nearest' }); c.click(); } return; }
  if (act === 'news-close') { $('newsBox').hidden = true; if (HELLO_WAIT) { HELLO_WAIT = false; $('helloBox').hidden = false; } return; }
  if (act === 'fb') { $('fbErr').textContent = ''; $('fbErr').classList.remove('ok'); $('fbBox').hidden = false; return setTimeout(() => $('fbText').focus(), 50); }
  if (act === 'fb-kind') { FB_KIND = t.dataset.k; for (const b of $('fbKind').children) b.classList.toggle('on', b === t); for (const p of document.querySelectorAll('.fb-t')) p.hidden = p.dataset.k !== FB_KIND;
    $('fbText').placeholder = FB_KIND === 'idea' ? 'Например: хочу, чтобы панель Premiere сама подбирала музыку под настроение ролика' : 'Например: ClodexCut для After Effects, «Субтитры из SRT». Выбрал файл, нажал «Поставить», появилась ошибка «…», субтитров нет'; return; }
  if (act === 'fb-close') { $('fbBox').hidden = true; return; }
  if (act === 'fb-send') {
    t.classList.add('busy'); t.disabled = true; $('fbErr').textContent = '';
    const r = await A.feedback($('fbText').value, '', FB_KIND).catch((err) => ({ ok: false, why: err.message }));
    t.classList.remove('busy'); t.disabled = false;
    if (r.ok) $('fbErr').textContent = r.note; else $('fbErr').innerHTML = errHtml(r.why); $('fbErr').classList.toggle('ok', !!r.ok);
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
  if (k === 'login') return loginGo(what);
  if (k === 'login-open') { const r = await A.loginOpen(what); if (r && r.ok === false) { const e = $('lgErr'); if (e) e.textContent = T('Ссылки ещё нет: подожди пару секунд и нажми ещё раз'); } return; }
  if (k === 'login-code') { const r = await A.loginCode(what, ($('lgCode') || {}).value); if (r && r.ok === false) { const e = $('lgErr'); if (e) e.textContent = T(r.why); } else { const h = document.querySelector('.lg-help'); if (h) h.remove(); } return; }
  if (k === 'how') return A.howTo(what);
  if (k === 'get') {
    const r = await A.getBrain(what, LANG);
    if (!r || !r.job) return say(r && r.ok === false ? r.why : r && r.open ? 'Открыл официальную страницу установки' : 'Открыл терминал с официальным установщиком. Когда закончит, нажми «Проверить обновления»', r && r.ok === false);
    const nm = BNAME[what] || 'Claude Code'; t.disabled = true; t.textContent = T('Ставлю…');
    say(`Ставлю ${nm}. Скачивание идёт 1-3 минуты, окно не нужно. Windows может спросить разрешение: подтверди`);
    return watchJob(r.job, async (j) => { await refresh(true); say(j.state === 'ok' ? `${nm} поставлен. Теперь нажми «Войти»` : `Не поставилось: ${jobErr(j)}. Пришли это в поддержку: Telegram @KEPrivateBot, команда /support`, j.state !== 'ok'); });
  }
  if (k === 'check') {
    // настоящий короткий вопрос нейросети: до 2 минут
    const nm = { codex: 'Codex', antigravity: 'Antigravity' }[what] || 'Claude Code';
    t.disabled = true; t.textContent = 'Проверяю…'; say('Спрашиваю ' + nm + ', это до двух минут');
    const r = await A.check(what).catch((err) => ({ ok: false, why: err.message }));
    LINK[what] = r.ok ? 'ok' : 'bad'; drawSetup();
    return say(r.ok ? nm + ' ответил: связь есть' : r.why, !r.ok);
  }
});
// 23.11 поле ключа: при вставке ключ раскладывается по группам, 25 делений загораются золотом, целый ключ = золотая кнопка и блик
// 29.11 аудит Codex А-L7: длина зависит от вида ключа (первый байт): вид 2 = 13 + 64 байта = 124 знака, виды 3 и 4 (со сроком) = 15 + 64 = 127.
// Раньше шкала горела 25/25 на 124 знаках и у срочного ключа, хотя трёх последних ещё не было
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const keyLen = (raw) => { const k = raw.length >= 2 ? ((B32.indexOf(raw[0]) << 3) | (B32.indexOf(raw[1]) >> 2)) & 255 : 2; return k === 1 ? 114 : k >= 3 ? 127 : 124; };   // 30.11 аудит А-L7: вид 1 (ключ №1) 114 знаков
$('kbIc').innerHTML = IC.key;
$('keySegs').innerHTML = Array.from({ length: 25 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
function keyMeter(paste) {
  const t = $('keyIn'), raw = t.value.toUpperCase().replace(/^\s*CLDX/, '').replace(/[^0-9A-Z]/g, '');
  if (paste && raw) { t.value = 'CLDX-' + raw.match(/.{1,5}/g).join('-'); t.setSelectionRange(t.value.length, t.value.length); }
  const L = keyLen(raw), full = raw.length >= L, n = full ? 25 : Math.min(24, Math.floor(raw.length * 25 / L));
  $('keySegs').querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i < n));
  $('keyBox').classList.toggle('full', full); $('keyN').textContent = raw ? n + ' / 25' : '';
}
$('keyGo').addEventListener('click', async () => {
  const b = $('keyGo'); if (b.classList.contains('busy')) return; b.classList.add('busy');
  const r = await A.key($('keyIn').value).catch((err) => ({ ok: false, why: err.message }));
  b.classList.remove('busy');
  if (!r.ok) { $('keyErr').innerHTML = errHtml(r.why); $('keyBox').classList.remove('nope'); void $('keyBox').offsetWidth; $('keyBox').classList.add('nope'); return; }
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
  if (!r.ok) { $('keyErr').innerHTML = errHtml(r.why); return; }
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
  try { await Promise.all([refresh(true), new Promise((r) => setTimeout(r, 700))]); b.textContent = S && S.cloud && !S.cloud.ok ? 'Не вышло проверить' : 'Проверено'; }   // 29.11 аудит: облако 503 давало «Проверено»
  catch (err) { b.textContent = 'Не вышло проверить'; }
  b.classList.remove('checking'); setTimeout(() => { if (!b.classList.contains('checking')) b.textContent = 'Проверить обновления'; }, 1500);
});
$('clean').addEventListener('click', async () => {
  if (!confirm(T('Удалить все продукты KE Studio и поставить заново? Ключ и твои стили сохранятся.'))) return;
  const r = await A.clean(); refresh();
  if (r && !r.ok) alert(errText(r.why));   // 26.11: раньше результат молча терялся
});
// 17.11 его слова: «чтобы проверить обновление, мне нужно было нажать „Проверить снова“. Нужно, чтобы обновления автоматически сами
// проверялись… вышло, и человек сразу видел». Каталог спрашиваем сами: каждые 5 минут и когда окно снова стало активным
// (движок ходит в облако не чаще раза в минуту). Пока идёт установка или открыто окно ввода ключа, не перерисовываем
const quietNow = () => !document.querySelector('.btn.busy, .dl') && $('keyBox').hidden && $('manBox').hidden && $('newsBox').hidden && $('fbBox').hidden && $('helloBox').hidden;
let lastAuto = Date.now();
const autoCheck = () => { if (Date.now() - lastAuto < 65000 || !quietNow()) return; lastAuto = Date.now(); refresh(false, true); };
setInterval(autoCheck, 5 * 60000);
addEventListener('focus', autoCheck);
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoCheck(); });
// 07.12 его слова: «убрать вот эту анимацию… чтобы всегда было KE Studio. И чтобы там не появлялось Kirill Editor»: раскрытие имени по клику (17.11) убрано
if (/[?&]tab=setup\b/.test(location.search)) document.querySelector('[data-tab=setup]').click();   // сменили язык: окно открылось заново на «Настройке»
$('wMin').addEventListener('click', () => A.win('min'));
$('proTop').addEventListener('click', () => { openKey(); $('keyTg').click(); });
$('wClose').addEventListener('click', () => A.win('close'));
// 23.11: KE Studio перезапустили, пока «Нейросетью» ещё ставит в терминале: продолжаем ждать метку. Только после refresh: до него S = null
// 01.12 вечер знакомство первого запуска с папкой KE Hub: один раз (engine hub.json seen), после заставки; в снимках проверки только с --hello
let HELLO_WAIT = false;
function helloOnce() {
  if (!S.hub || S.hub.seen || !A.hub || /[?&]shot=1/.test(location.search)) return;
  $('hubPath').textContent = S.hub.dir;
  Promise.race([window.KE_INTRO, new Promise((r) => setTimeout(r, 4000))]).then(() => { if ($('newsBox').hidden) $('helloBox').hidden = false; else HELLO_WAIT = true; });   // сводка открыта: знакомство после неё
}
refresh().then(helloOnce).then(() => A.toolsRun && A.toolsRun()).then((r) => { if (r && r.state === 'run') { TRUN = r; drawSetup(); watchTools(); } }).catch(() => {});

'use strict';
// KE Script: окно читалки. Данные приходят из main.js (все .md папки), разбор в parse.js.
const P = window.KEParse, K = window.KEIcons;
const tile = (k, cls = '') => `<span class="kt ${cls}${K.tone(k) ? ' t-' + K.tone(k) : ''}">${K.svg(k)}</span>`;
const $ = (s) => document.querySelector(s);
const LABEL = { screen: 'Экран', insert: 'Вставка', mine: 'Твоё', check: 'Проверь' };
const ICON = {
  screen: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  insert: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m7 16 4-4 3 3 2-2 3 3"/><circle cx="15.5" cy="9.5" r="1.2"/></svg>',
  mine: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>',
};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = (s) => esc(s)
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/🔴/gu, '<span class="dot mine"></span>').replace(/🟡/gu, '<span class="dot check"></span>');
function inl(segs) {
  return segs.map((x) => {
    if (x[0] === 't') return md(x[1]);
    if (x[1] === 'remark') return `<span class="rmk">${inl(x[2])}</span>`;
    if (x[1] === 'mine') return `<span class="fill" title="Впиши своё">${inl(x[2])}</span>`;   // пропуск в предложении: дописать своими словами
    return `<span class="ask k-${x[1]}"><b>${LABEL[x[1]]}:</b> ${inl(x[2])}</span>`;
  }).join('');
}
const cue = (k, html) => `<div class="dir k-${k}">${ICON[k]}<span><b>${LABEL[k]}</b>${html}</span></div>`;   // режиссёрская строка под абзацем, без карточки
function blocks(bs) {
  return bs.map((b) => {
    if (b.k === 'p') return `<p>${inl(b.v)}</p>`;
    if (b.k === 'h') return `<h3>${inl(b.v)}</h3>`;
    if (b.k === 'ul' || b.k === 'ol') return `<${b.k}>${b.items.map((i) => `<li>${inl(i)}</li>`).join('')}</${b.k}>`;
    if (b.k === 'cue') return cue(b.kind, inl(b.v));
    if (b.k === 'quote') return `<div class="say card"><div class="top"><span class="lab">Пишешь нейросети</span><button class="main-btn" data-copy="${esc(P.plain(b.v))}">Скопировать</button></div><div class="q">${inl(b.v)}</div></div>`;
    if (b.k === 'table') return `<div class="tbl"><table>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return '';
  }).join('');
}

// ---- данные ----
// cur: 'home' = «Давай придумаем идею»; 'step:idea|hooks|script|shoot' = шаг проекта; иначе имя файла или 'todo'
let docs = [], dir = '', proj = null, H = { projects: [], recent: [] }, S = null, cur = 'home', done = store.get('ks-done', {});
const lessons = () => docs.filter((d) => d.kind === 'lesson');
const notes = () => docs.filter((d) => d.kind !== 'lesson');
const keyOf = (d, it) => d.name + '|' + it.text.slice(0, 80);
function todosOf(d) {
  const items = P.todos(d);
  for (const e of d.extras || []) {
    if (!/вопрос/i.test(e.title)) continue;
    for (const b of e.b) for (const it of b.items || []) {
      const t = P.plain(it).trim();
      if (!items.some((x) => t.includes(x.text.slice(0, 40)))) items.push({ k: /🔴/u.test(t) ? 'mine' : 'check', text: t.replace(/^[🔴🟡]\s*/u, ''), ch: 'q' });
    }
  }
  return items;
}
const openOf = (d) => todosOf(d).filter((it) => !done[keyOf(d, it)]).length;

async function load(res) {
  const r = res || await window.api.read() || { dir: '', files: [] };
  dir = r.dir; proj = r.project || null;
  docs = r.files.map((f) => Object.assign(P.parse(f.text, f.name), { mtime: f.mtime }));
  return r;
}
async function loadHome() { H = await window.api.home() || H; }
async function loadSet() { S = await window.api.settings() || S; }
const brainName = () => (S && S.brains[S.brain] ? S.brains[S.brain].name : 'Claude');
const FMT = { reels: 'Reels', yt: 'YouTube' };
// его слова 03.12: «просто оставить Reels и YouTube… в среднем минута»
const FMT_S = { reels: 'Вертикальный, в среднем около минуты', yt: 'Горизонтальный, длинный, с экраном' };
const FMT_IC = { reels: 'phone', yt: 'play' };
const fileOf = (n) => docs.find((d) => d.name.toLowerCase() === n);
const firstStep = () => 'step:' + (fileOf('сценарий.md') ? 'script' : fileOf('хуки.md') ? 'hooks' : 'idea');
const ago = (t) => { const d = Math.round((Date.now() - t) / 864e5); return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d + ' дн. назад'; };

// ---- вид ----
// слева (вариант B, его выбор 03.12): «Новая идея», недавние проекты строками без значков, внизу «Настройки»
const GEAR = '<svg class="bi" viewBox="0 0 24 24"><path d="M5 7h9M18 7h1M5 17h3M12 17h7"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
const PLUS = '<svg class="bi" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
function nav() {
  const it = (attr, id, t, on, n = '', cnt) => `<button class="it" ${attr}="${esc(id)}" aria-current="${on}">${n ? `<span class="n">${esc(n)}</span>` : ''}<span class="t">${esc(t)}</span>${cnt === undefined ? '' : `<span class="cnt${cnt ? '' : ' zero'}">${cnt || '✓'}</span>`}</button>`;
  const L = proj ? [] : lessons(), N = proj ? [] : notes(), total = L.reduce((s, d) => s + openOf(d), 0), free = cur === 'home' || cur === 'settings';
  const named = L.some((d) => d.num);
  $('#nav').innerHTML = `<button class="new" data-go="home" aria-current="${cur === 'home'}">${PLUS}Новая идея</button>`
    + (H.projects.length ? '<h4>Недавние</h4>' + H.projects.slice(0, 30).map((p) => it('data-open', p.dir, p.title, !free && !!proj && p.dir === dir)).join('') : '')
    + (L.length ? `<h4>${named ? 'Уроки' : 'Сценарии'}</h4>` + L.map((d) => it('data-go', d.name, d.title, cur === d.name, d.num)).join('') + it('data-go', 'todo', 'Что нужно от тебя', cur === 'todo', '', total) : '')
    + (N.length ? '<h4>Заметки</h4>' + N.map((d) => it('data-go', d.name, d.title, cur === d.name)).join('') : '')
    + `<button class="foot" data-go="settings" aria-current="${cur === 'settings'}">${GEAR}Настройки</button>`;
}

// хук = глава с «хук» в названии, иначе первая; красный только у неё (цвет = смысл, круг 5)
const hookIx = (d) => { const i = d.chapters.findIndex((c) => /хук|hook/i.test(c.title)); return i < 0 ? 0 : i; };
const cap = (s) => s.replace(/^(\s*[«"]?)(\S)/u, (m, a, b) => a + b.toUpperCase());
const capSegs = (segs) => segs.map((x, i) => (i === 0 && x[0] === 't' ? ['t', cap(x[1])] : x));
const secOf = (tc) => { const [m, s] = tc.split(':').map(Number); return m * 60 + s; };

// шапка: одна тихая строка цифр, остальное под «О ролике» (круг 8: «куча непонятного мусора, очень громоздко»)
function subLine(d) {
  const M = Object.fromEntries(d.meta.map(([k, v]) => [k.toLowerCase(), v]));
  const len = M['длина'] ? P.plain(M['длина']) : '';
  const mins = (len.match(/~?[\d,.–-]+\s*(?:мин|сек|min|sec)/i) || [''])[0], open = openOf(d);
  const n = d.chapters.length, gl = n % 10 === 1 && n % 100 !== 11 ? 'глава' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'главы' : 'глав';
  const parts = [mins, n + ' ' + gl].filter(Boolean).map(esc);
  if (open) parts.push(`<button data-go="${proj ? 'step:shoot' : 'todo'}">${open} впиши своё</button>`);
  return `<div class="sub">${parts.join('<i></i>')}</div>`;
}
function aboutBox(d) {
  const keep = d.meta.filter(([k]) => !/^длина$/i.test(k));
  if (!keep.length) return '';
  return `<details class="about"><summary>О ролике</summary><div class="ab">${keep.map(([k, v]) => `<div><span>${esc(k)}</span><p>${inl(capSegs(v))}</p></div>`).join('')}</div></details>`;
}
function metaCard(d) {
  const M = Object.fromEntries(d.meta.map(([k, v]) => [k.toLowerCase(), v]));
  const len = M['длина'] ? P.plain(M['длина']) : '';
  const mins = (len.match(/~?[\d,–-]+\s*(?:мин|сек)/) || [''])[0], words = (len.match(/~?[\d\s]+(?=\s*слов)/) || [''])[0].trim();
  const two = ['для кого', 'что унесёт'].filter((k) => M[k]);
  const rest = d.meta.filter(([k]) => !['для кого', 'что унесёт', 'длина', 'съёмка'].includes(k.toLowerCase()));
  const open = openOf(d);
  const st = (b, s, cls = '', go = '') => `<${go ? 'button' : 'div'} class="st ${cls}"${go ? ` data-go="${go}"` : ''}><b>${esc(b)}</b><span>${esc(s)}</span></${go ? 'button' : 'div'}>`;
  return `<section class="meta card">
    ${two.length ? `<div class="m2">${two.map((k) => `<div><div class="ml">${k === 'для кого' ? 'Для кого' : 'Что унесёт'}</div><div class="mv">${inl(capSegs(M[k]))}</div></div>`).join('')}</div>` : ''}
    <div class="stats">${mins ? st(mins, 'Длина') : ''}${words ? st(words, 'Слов') : ''}${st(String(d.chapters.length), 'Глав')}${st(open ? String(open) : '✓', open ? 'Нужно от тебя' : 'Всё готово', open ? 'mine' : 'ok', 'todo')}</div>
    ${M['съёмка'] ? `<div class="shoot">${tile('camera', 'sm')}<div><div class="ml">Съёмка</div><div class="mv">${inl(capSegs(M['съёмка']))}</div></div></div>` : ''}
    ${rest.map(([k, v]) => `<div class="shoot"><div></div><div><div class="ml">${esc(k)}</div><div class="mv">${inl(capSegs(v))}</div></div></div>`).join('')}
  </section>`;
}

// хронометраж: главы полоской, длина куска = длина главы, как клипы на таймлайне
function timeline(d) {
  const C = d.chapters; if (C.length < 2) return '';
  const len = d.meta.find(([k]) => /длина/i.test(k)), m = len ? P.plain(len[1]).match(/(\d+(?:,\d+)?)\s*(мин|сек)/) : null;
  const top = m ? Math.round(parseFloat(m[1].replace(',', '.')) * (m[2] === 'мин' ? 60 : 1)) : 0;   // Reels пишет длину в секундах
  const end = Math.max(top, secOf(C[C.length - 1].tc) + (top && top < 120 ? 5 : 30));
  const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const segs = C.map((c, j) => { const a = secOf(c.tc), b = j + 1 < C.length ? secOf(C[j + 1].tc) : end; return { j, w: Math.max(b - a, 15), c }; });
  return `<section class="tl card"><div class="tl-top"><span class="ml">Хронометраж</span><span class="tc">0:00 … ${fmt(end)}</span></div>
    <div class="tl-bar">${segs.map((s) => `<button class="${s.j === hookIx(d) ? 'is-hook' : ''}" data-seg="${s.j}" data-ch="${s.j}" data-w="${s.w}" title="${esc(s.c.tc + '  ' + s.c.title)}">${K.svg(K.pick(s.c.title))}</button>`).join('')}</div></section>`;
}
// ширина кусков: стиль ставится из кода, атрибут style в разметке запрещён правилами окна (CSP)
function sizeTimeline() { document.querySelectorAll('.tl-bar [data-w]').forEach((b) => { b.style.flexGrow = b.dataset.w; }); }

const tocBtns = (items) => items.map((c, j) => `<button data-ch="${j}" data-toc="${j}"><span class="tc">${esc(c.tc || String(j + 1))}</span><span>${esc(c.title)}</span></button>`).join('');
let TOP = '';   // шаги проекта над любым видом внутри проекта
const page = (col, toc, cc = '') => toc
  ? `<div class="page ${cc}"><article class="col">${TOP}${col}</article><aside class="toc"><h4>Главы</h4>${toc}</aside></div>`
  : `<div class="page solo ${cc}"><article class="col">${TOP}${col}</article></div>`;

function lessonView(d) {
  const L = lessons(), i = L.indexOf(d), prev = d.num && L[i - 1], next = d.num && L[i + 1], hk = hookIx(d);
  const col = `<header class="head"><div class="eyebrow"><span>${d.num ? `Урок ${esc(d.num)} из ${L.length}` : 'Сценарий'}</span><span>·</span><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button></div>
  <h1>${esc(d.title)}</h1>${subLine(d)}</header>
  ${aboutBox(d)}
  ${d.note.length ? `<div class="note">${cue('mine', d.note.map((b) => inl(b.v || [])).join(' ').replace(/^<span class="dot mine"><\/span>\s*/, ''))}</div>` : ''}
  <div class="rd card">${d.chapters.map((c, j) => `<section class="ch rch${j === hk ? ' hook' : ''}" id="c${j}"><div class="rd-h"><span class="tc">${esc(c.tc)}</span><h2>${esc(c.title)}</h2>${j === hk && !/хук|hook/i.test(c.title) ? '<span class="hk-lab">Хук</span>' : ''}</div><div class="body">${blocks(c.b)}</div></section>`).join('')}</div>
  ${d.extras.length ? `<details class="prep card"><summary>К съёмке: что снять, откуда, вопросы</summary>${d.extras.map((e) => `<h3>${esc(e.title)}</h3><div class="body">${blocks(e.b)}</div>`).join('')}</details>` : ''}
  ${prev || next ? `<div class="pager">${prev ? `<button class="card" data-go="${esc(prev.name)}"><small>← Урок ${esc(prev.num)}</small>${esc(prev.title)}</button>` : '<span></span>'}${next ? `<button class="card next" data-go="${esc(next.name)}"><small>Урок ${esc(next.num)} →</small>${esc(next.title)}</button>` : ''}</div>` : ''}`;
  return page(col, tocBtns(d.chapters));
}

// ---- студия ----
const MIC = '<svg class="bi" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
const ACTS = [
  ['script', 'doc', 'Сценарий', 'Хук, главы, хронометраж, что на экране'],
  ['hooks', 'hook', 'Хуки', '5 вариантов: ясные, с интригой, дерзкий'],
  ['think', 'compass', 'Разбор идеи', 'Для кого, что поймёт, 3 подачи'],
];
const ACT_T = { script: 'Сценарий', hooks: 'Хуки', think: 'Разбор идеи' };
const DOWN = '<svg viewBox="0 0 12 12"><path d="m3 4.5 3 3 3-3"/></svg>';
const UP = '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
const LOGO = { claude: 'logo-claude.webp', codex: 'logo-codex.webp', agy: 'logo-antigravity.svg' };   // настоящие знаки, как в KE Studio
const brainKey = () => (S && S.brain) || 'claude';
const brainModel = () => (S && S.brains[brainKey()] ? S.brains[brainKey()].model : 'Claude Opus 5.5');
// кнопка-меню внутри поля: выбранное словом, список по клику
const chip = (attr, cur0, opts) => `<span class="chip" data-chip>${esc(opts[cur0])}${DOWN}<span class="menu">${Object.entries(opts).map(([k, t]) => `<button ${attr}="${k}" class="${k === cur0 ? 'on' : ''}">${esc(t)}</button>`).join('')}</span></span>`;
const actBtns = (attr) => `<div class="acts">${ACTS.map(([id, , t, sub]) => `<button class="ghost act" ${attr}="${id}"><b>${t}</b><span>${sub}</span></button>`).join('')}</div>`;
function homeView() {
  const fmt = store.get('ks-fmt', 'reels'), act = store.get('ks-act', 'script');
  return `<div class="b-home"><h1>Что снимаем?</h1>
    <div class="composer">
      <textarea id="idea" rows="4" placeholder="О чём ролик? Наговори или напиши, даже сырую мысль" aria-label="Идея ролика">${esc(store.get('ks-draft', ''))}</textarea>
      <div class="cbar"><button class="mic" id="mic" title="Надиктовать" aria-label="Надиктовать">${MIC}</button><span class="hint" id="mic-hint">Нажми и говори</span><span class="grow"></span>
        ${chip('data-fmt', fmt, FMT)}${chip('data-pick', act, ACT_T)}<button class="send" id="start" title="Начать (Ctrl+Enter)" aria-label="Начать">${UP}</button></div>
    </div>
    <button class="b-under" data-go="settings">Пишет ${esc(brainModel())}</button></div>`;
}
// настройки строками, как вкладка «Настройка» KE Studio
const SIZES = [[17, 'Мельче'], [19, 'Обычный'], [22, 'Крупнее']];
// темы как в KE Studio: те же цвета, фон окна уходит в main, чтобы при запуске не мигало
const THEMES = [['temnaya', 'Тёмная'], ['grafit', 'Графит'], ['sinyaya', 'Синяя'], ['svetlaya', 'Светлая'], ['rozovaya', 'Розовая']];
const THEME_BG = { temnaya: '#0e0e11', grafit: '#1f2226', sinyaya: '#0a1226', svetlaya: '#e8e9ed', rozovaya: '#f1e3e7' };
let theme = store.get('ks-theme', 'temnaya');
function setTheme(t) {
  if (!THEME_BG[t]) t = 'temnaya';
  theme = t; store.set('ks-theme', t);
  const H = document.documentElement;
  t === 'temnaya' ? H.removeAttribute('data-theme') : H.setAttribute('data-theme', t);
  H.classList.toggle('lt', t === 'svetlaya' || t === 'rozovaya');
  window.api.bg(THEME_BG[t]);
}
const SI = {
  voice: '<svg class="bi" viewBox="0 0 24 24"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5"/></svg>',
  text: '<svg class="bi" viewBox="0 0 24 24"><path d="M4 19 9 5l5 14M5.8 14h6.4M15 19l3-8 3 8M15.9 16.6h4.2"/></svg>',
  folder: '<svg class="bi" viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10h17"/></svg>',
  theme: '<svg class="bi" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/></svg>',
  key: '<svg class="bi" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4.2"/><path d="M11 12 20 3M16.5 6.5l2.3 2.3M14.3 8.7l1.8 1.8"/></svg>',
};
const row = (ic, t, sub, right, cls = '', attr = '') => `<div class="row ${cls}"${attr}><span class="ic">${ic}</span><div class="rt"><b>${t}</b><small>${sub}</small></div><div class="r">${right}</div></div>`;
function settingsView() {
  const s = S || { brains: {} };
  const brains = Object.entries(s.brains).map(([k, b]) => row(`<img src="${LOGO[k]}" alt="">`, esc(b.name), b.ok ? esc(b.model) : 'Не установлен: поставь в KE Studio, вкладка «Настройка»',
    (s.brain === k ? '<span class="pill">Пишет</span>' : '') + '<span class="radio"></span>', 'brain' + (s.brain === k ? ' on' : '') + (b.ok ? '' : ' off'), b.ok ? ` data-brain="${k}"` : '')).join('');
  return `<div class="s-page"><div class="s-h">Кто пишет сценарии</div>${brains}
    <div class="s-h">Под тебя</div>
    ${row(SI.voice, 'Твой голос', 'Твои правила письма, нейросеть ставит их выше общих', `<button class="ghost" id="voice">${s.voice ? 'Открыть' : 'Создать'}</button>`)}
    ${row(SI.theme, 'Тема', 'Цвета как в KE Studio: ' + THEMES.find(([k]) => k === theme)[1], `<div class="sws">${THEMES.map(([k, t]) => `<button class="sw sw-${k}" data-theme-set="${k}" aria-pressed="${theme === k}" title="${t}" aria-label="${t}"></button>`).join('')}</div>`)}
    ${row(SI.text, 'Текст сценария', 'Размер при чтении', `<div class="seg">${SIZES.map(([v, t]) => `<button data-size="${v}" aria-pressed="${fs === v}">${t}</button>`).join('')}</div>`)}
    ${row(SI.folder, 'Папка проектов', esc(s.root || ''), '<button class="ghost" id="root">Открыть</button>')}</div>`;
}
// без Pro в KE Script не пускаем (его слова 03.12: «если Pro нету, к нему не должно даваться доступа»)
function lockView() {
  return `<div class="lock"><span class="ic big">${SI.key}</span><h1>KE Script работает в KE Studio Pro</h1>
    <p>Подключи Pro в KE Studio, потом нажми «Проверить ещё раз».</p><button class="main-btn big" id="recheck">Проверить ещё раз</button></div>`;
}
const STEPS = [['idea', 'Идея'], ['hooks', 'Хуки'], ['script', 'Сценарий'], ['shoot', 'К съёмке']];
function stepsBar() {   // шаги проекта сегментом, как вкладки KE Studio: без номеров
  return `<nav class="steps seg" aria-label="Шаги проекта">${STEPS.map(([k, t]) => `<button data-go="step:${k}" aria-pressed="${cur === 'step:' + k}">${t}</button>`).join('')}</nav>`;
}
// шаг, который делает нейросеть: кнопка запуска или ожидание с живым текстом
let PRO = false, busy = null, aiErr = {}, tick = null;
const BTN = { hooks: 'Придумать хуки', script: 'Собрать сценарий', think: 'Разобрать идею' };
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const since = () => (busy ? Math.round((Date.now() - busy.t) / 1000) : 0);
const liveFmt = (t) => esc(t).split('\n').map((l) => {
  const h = l.match(/^(#{1,3})\s+(.*)$/);
  l = (h ? h[2] : l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, '<span class="lc">$1</span>');
  return h ? `<span class="lh${h[1].length}">${l}</span>` : l;
}).join('\n');
const liveBox = (kind) => (busy && busy.kind === kind && busy.dir === dir ? `<div class="live${busy.live ? '' : ' empty-live'}" id="live">${busy.live ? liveFmt(busy.live) : esc(brainName()) + ' думает над идеей. Текст появится здесь, как только начнёт писать.'}</div>` : '');
const wTop = (txt, btn) => `<div class="w-top"><img src="${LOGO[brainKey()]}" alt="">${txt}<span class="grow"></span>${btn}</div>`;
function stub(kind, t, s) {
  const run = busy && busy.kind === kind && busy.dir === dir;
  if (run) return wTop(`<span class="dot"></span><span>Пишет ${esc(brainName())} · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>') + liveBox(kind);
  return `<div class="empty-step"><p>${s}</p>${aiErr[kind] ? `<p class="err">${esc(aiErr[kind])}</p>` : ''}<button class="main-btn big" data-ai="${kind}"${busy ? ' disabled' : ''}>${BTN[kind]}</button></div>`;
}
// над готовым результатом: ещё вариант (прежний остаётся рядом файлом «_… прежние.md»)
function aiBar(kind) {
  const run = busy && busy.kind === kind && busy.dir === dir;
  return wTop(run ? `<span class="dot"></span><span>${esc(brainName())} пишет новый вариант · <b class="el">${mmss(since())}</b></span>` : aiErr[kind] ? `<span class="err">${esc(aiErr[kind])}</span>` : `<span>Написал ${esc(brainName())}. Проверь и поправь под себя</span>`,
    run ? '<button class="ghost" data-ai-stop>Стоп</button>' : `<button class="ghost" data-ai="${kind}"${busy ? ' disabled' : ''}>${kind === 'hooks' ? 'Ещё 5 хуков' : 'Новый вариант'}</button>`) + liveBox(kind);
}
async function startAI(kind) {
  if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
  busy = { kind, t: Date.now(), live: '', dir, title: proj ? proj.title : '' }; delete aiErr[kind]; render(true);
  clearInterval(tick); tick = setInterval(() => document.querySelectorAll('.el').forEach((e) => { e.textContent = mmss(since()); }), 1000);
  const r = await window.api.ai(kind, window.KE_I18N ? window.KE_I18N.lang : 'ru') || { ok: false, why: 'KE Script работает в KE Studio Pro' };
  const was = busy; busy = null; clearInterval(tick);
  if (!r.ok) aiErr[kind] = r.why; else { await load(); toast('Готово: ' + r.file.replace('.md', '') + (was.dir !== dir ? ' в «' + was.title + '»' : '')); }
  render(true);
}
window.api.onAiLive((d) => {
  if (!busy || busy.kind !== d.kind || busy.dir !== dir) return;
  busy.live = d.text;
  const el = $('#live'), m = $('#main'); if (!el) return;
  const bottom = m.scrollTop + m.clientHeight >= m.scrollHeight - 60;
  el.classList.remove('empty-live'); el.innerHTML = liveFmt(d.text);
  if (bottom) m.scrollTop = m.scrollHeight;   // едет за текстом, пока он сам не прокрутил вверх
});
function projectView() {
  const step = cur.slice(5), idea = fileOf('идея.md'), hooks = fileOf('хуки.md'), sc = fileOf('сценарий.md'), th = fileOf('разбор.md');
  if (step === 'script' && sc && sc.kind === 'lesson') { TOP += aiBar('script'); return lessonView(sc); }
  if (step === 'shoot' && sc && sc.kind === 'lesson') return todoView();
  const head = `<header class="head"><h1>${esc(proj.title)}</h1><div class="w-meta">${esc(FMT[proj.format] || '')}</div></header>`;
  if (step === 'hooks' && hooks) {
    const S = hooks.sections;
    return page(head + aiBar('hooks') + (hooks.lead.length ? `<div class="pick">${blocks(hooks.lead)}</div>` : '') + `<div class="hks">${S.map((s, j) => `<div class="hk card${proj.hook === j ? ' taken' : ''}"><div class="hk-top"><span class="hk-type"><b>${j + 1}</b>${esc(s.title || 'Хук')}</span><button class="ghost" data-take="${j}">${proj.hook === j ? 'Взят в сценарий' : 'Взять'}</button></div><div class="body">${blocks(s.b)}</div></div>`).join('')}</div>`);
  }
  if (step === 'think' && th) return page(head + aiBar('think') + th.sections.map((s) => `<section class="ch card"><div class="ch-head">${tile(K.pick(s.title, 'compass'))}<div><h2>${esc(s.title)}</h2></div></div><div class="body">${blocks(s.b)}</div></section>`).join(''));
  if (step === 'hooks') return page(head + stub('hooks', 'Хуки придумает нейросеть', '5 вариантов по твоим правилам: 2 ясных, 2 с интригой, 1 горячий. Выберешь один, он уйдёт в сценарий.'));
  if (step === 'script') return page(head + stub('script', 'Сценарий соберёт нейросеть', (proj.format === 'yt' ? 'YouTube: хук, главы с хронометражем, что на экране, где нужна твоя история.' : 'Reels: хук, тело, концовка, что на экране. В среднем около минуты.') + (Number.isInteger(proj.hook) ? ' Начнёт со взятого хука.' : '')));
  if (step === 'think') return page(head + stub('think', 'Разбор сделает нейросеть', 'Для кого ролик, что зритель поймёт после него, 3 разные подачи одной мысли.'));
  if (step === 'shoot') return page(head + '<div class="empty card"><b>Сначала сценарий</b>Когда он будет, здесь появится всё, что нужно от тебя перед съёмкой.</div>');
  return page(head + `<section class="ch card"><div class="ch-head plain"><div><div class="tc">Идея</div><h2>Твоими словами</h2></div></div><div class="body">${idea ? blocks(idea.lead.concat(...idea.sections.map((s) => s.b))) : '<p>Файла идея.md нет</p>'}</div></section>` + actBtns('data-step'));
}
function docView(d) {
  const col = `<header class="head"><div class="eyebrow"><span>Заметка</span><span>·</span><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button></div><h1>${esc(d.title)}</h1></header>
  ${d.lead.length ? `<section class="ch card"><div class="body">${blocks(d.lead)}</div></section>` : ''}
  ${d.sections.map((s, j) => `<section class="ch card" id="c${j}"><div class="ch-head">${tile(K.pick(s.title, 'doc'))}<div><h2>${esc(s.title)}</h2></div></div><div class="body">${blocks(s.b)}</div></section>`).join('')}`;
  return page(col, d.sections.length > 2 ? tocBtns(d.sections) : '', 'cn');
}
function todoView() {
  const groups = lessons().map((d) => ({ d, items: todosOf(d) })).filter((g) => g.items.length);
  if (!groups.length) return page('<div class="empty card"><b>Ничего не ждёт</b>В сценариях нет пометок «Твоё» и «Проверь».</div>');
  const col = `<header class="head"><div class="eyebrow"><span>Перед съёмкой</span></div><h1>Что нужно от тебя</h1></header>
  <p class="lead"><span class="dot mine"></span>твоя история или цифра, без неё глава не готова &nbsp; <span class="dot check"></span>факт, который надо проверить. Галочки помнит этот компьютер.</p>
  ${groups.map(({ d, items }) => `<div class="tgroup" id="g-${esc(d.num)}"><h2>${d.num ? esc(d.num) + '. ' : ''}${esc(d.title)} <span class="cnt${openOf(d) ? '' : ' zero'}">${openOf(d) || '✓'}</span></h2>${items.map((it) => {
    const k = keyOf(d, it), c = typeof it.ch === 'number' ? d.chapters[it.ch] : null;
    const where = c ? `<button data-go="${esc(d.name)}" data-ch="${it.ch}">${esc(c.tc)} ${esc(c.title)}</button>` : it.ch === 'q' ? 'вопрос к тебе' : 'начало урока';
    return `<label class="todo card${done[k] ? ' done' : ''}"><input type="checkbox" data-k="${esc(k)}"${done[k] ? ' checked' : ''}><div><div class="where"><span class="dot ${it.k}"></span>${where}</div><div class="what">${md(it.text)}</div></div></label>`;
  }).join('')}</div>`).join('')}`;
  return page(col, '', 'cm');
}

// какая глава сейчас на экране: подсветить её в оглавлении справа
function markToc() {
  const secs = [...document.querySelectorAll('.ch[id^="c"]')];
  if (!secs.length) return;
  const top = $('#main').getBoundingClientRect().top + 120;
  let on = 0;
  secs.forEach((s, j) => { if (s.getBoundingClientRect().top <= top) on = j; });
  if ($('#main').scrollTop + $('#main').clientHeight >= $('#main').scrollHeight - 4) on = secs.length - 1;
  document.querySelectorAll('.toc [data-toc], .tl-bar [data-seg]').forEach((b) => b.classList.toggle('on', +(b.dataset.toc ?? b.dataset.seg) === on));
}
$('#main').addEventListener('scroll', () => requestAnimationFrame(markToc), { passive: true });

function render(keepScroll) {
  const top = $('#main').scrollTop;
  document.body.classList.toggle('locked', !PRO);
  if (!PRO) { $('#view').innerHTML = lockView(); $('#nav').innerHTML = ''; return; }
  const free = cur === 'home' || cur === 'settings';
  if (!free && proj && !cur.startsWith('step:')) cur = firstStep();
  if (!free && !proj && cur.startsWith('step:')) cur = '';
  TOP = !free && proj ? stepsBar() : '';
  document.body.classList.toggle('at-home', cur === 'home');
  document.body.classList.toggle('at-set', cur === 'settings');
  if (cur === 'home') $('#view').innerHTML = homeView();
  else if (cur === 'settings') $('#view').innerHTML = settingsView();
  else if (proj) $('#view').innerHTML = projectView();
  else if (!docs.length) {
    $('#view').innerHTML = page(`<div class="empty card"><b>В папке нет сценариев</b>Здесь пока нет файлов .md: ${esc(dir)}<br><br><button class="main-btn" id="pick2">Выбрать папку</button></div>`);
    nav(); return;
  } else {
    if (cur !== 'todo' && !docs.some((d) => d.name === cur)) cur = (lessons()[0] || docs[0]).name;
    const d = docs.find((x) => x.name === cur);
    $('#view').innerHTML = cur === 'todo' ? todoView() : d.kind === 'lesson' ? lessonView(d) : docView(d);
  }
  nav();
  $('#main').style.scrollBehavior = 'auto';
  $('#main').scrollTop = keepScroll ? top : 0;
  $('#main').style.scrollBehavior = '';
  sizeTimeline();
  markToc();
  document.body.classList.toggle('no-read', !document.querySelector('.ch[id^="c"]'));   // «Только речь» есть смысл только у сценария с главами
  if (cur === 'home') { const t = $('#idea'); if (t && !keepScroll) t.focus(); }
}
function go(id, ch) {
  if (id && id !== cur) { cur = id; render(false); }
  if (id === 'home') loadHome().then(() => cur === 'home' && render(true));
  if (id === 'settings') loadSet().then(() => cur === 'settings' && render(true));
  if (ch !== undefined && ch !== '') document.getElementById('c' + ch)?.scrollIntoView({ block: 'start' });
}

let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2200); }

// ---- события ----
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]');
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Скопировано'; setTimeout(() => { c.textContent = 'Скопировать'; }, 1500); } catch { toast('Не скопировалось: выдели текст и Ctrl+C'); } return; }
  const ed = e.target.closest('[data-edit]');
  if (ed) { window.api.edit(ed.dataset.edit); return; }
  const w = e.target.closest('[data-win]');
  if (w) { window.api.win(w.dataset.win); return; }
  if (e.target.closest('#folder, #pick2')) { const r = await window.api.pick(); if (r) { await load(r); await loadHome(); cur = ''; render(false); toast('Открыта папка: ' + r.dir.split(/[\\/]/).pop()); } return; }
  const o = e.target.closest('[data-open]');
  if (o) { const r = await window.api.open(o.dataset.open); if (r) { await load(r); await loadHome(); cur = ''; render(false); } else toast('Папка не открылась'); return; }
  const f = e.target.closest('[data-fmt]');
  if (f) { store.set('ks-fmt', f.dataset.fmt); chipPick(f, FMT[f.dataset.fmt]); return; }
  if (e.target.closest('#mic')) { mic(); return; }
  const pk = e.target.closest('[data-pick]');
  if (pk) { store.set('ks-act', pk.dataset.pick); chipPick(pk, ACT_T[pk.dataset.pick]); return; }
  const ch = e.target.closest('[data-chip]');
  document.querySelectorAll('.chip.open').forEach((c) => c !== ch && c.classList.remove('open'));
  if (ch && !e.target.closest('.menu')) { ch.classList.toggle('open'); return; }
  if (e.target.closest('#start')) {   // «Начать»: проект из идеи, сразу пишет выбранное
    const idea = $('#idea').value.trim(), act = store.get('ks-act', 'script');
    if (!idea) { $('#idea').focus(); toast('Сначала напиши или надиктуй идею'); return; }
    const r = await window.api.newProject({ idea, format: store.get('ks-fmt', 'reels'), action: act });
    if (!r || !r.ok) { toast(r ? r.why : 'Нужен KE Studio Pro'); return; }
    store.set('ks-draft', '');
    await load(r.read); await loadHome();
    cur = 'step:' + act; render(false);
    startAI(act);
    return;
  }
  const br = e.target.closest('[data-brain]');
  if (br) { if (await window.api.setBrain(br.dataset.brain)) { await loadSet(); render(true); toast('Теперь пишет ' + brainName()); } return; }
  const th = e.target.closest('[data-theme-set]');
  if (th) { setTheme(th.dataset.themeSet); render(true); return; }
  const sz = e.target.closest('[data-size]');
  if (sz) { fs = +sz.dataset.size; prefs(); document.querySelectorAll('[data-size]').forEach((b) => b.setAttribute('aria-pressed', b === sz)); return; }
  if (e.target.closest('#voice')) { await window.api.voiceOpen(); await loadSet(); render(true); return; }
  if (e.target.closest('#root')) { window.api.rootOpen(); return; }
  if (e.target.closest('#recheck')) { PRO = !!(await window.api.pro()); if (PRO) await boot(); else toast('Pro на этом компьютере пока нет'); return; }
  const ai = e.target.closest('[data-ai]');
  if (ai) { startAI(ai.dataset.ai); return; }
  if (e.target.closest('[data-ai-stop]')) { window.api.aiStop(); return; }
  const s = e.target.closest('[data-step]');
  if (s) { go('step:' + s.dataset.step); return; }
  const tk = e.target.closest('[data-take]');
  if (tk) { const j = +tk.dataset.take, v = proj.hook === j ? null : j; if (await window.api.projSet({ hook: v })) { proj.hook = v; render(true); } return; }
  if (e.target.closest('[data-reveal]')) { window.api.reveal(); return; }
  const g = e.target.closest('[data-go], [data-ch]');
  if (g) { e.preventDefault(); go(g.dataset.go, g.dataset.ch); }
});
// выбор в меню кнопки: слово на кнопке меняется, меню закрывается, курсор остаётся в поле
function chipPick(btn, t) {
  const c = btn.closest('.chip'); if (!c) return;
  c.firstChild.textContent = t; c.classList.remove('open');
  c.querySelectorAll('.menu button').forEach((b) => b.classList.toggle('on', b === btn));
  const ta = $('#idea'); if (ta) ta.focus();
}
document.addEventListener('mousedown', (e) => { if (e.target.closest('#mic')) e.preventDefault(); });   // курсор остаётся в поле: туда Dictator вставит текст

// ---- диктовка: Dictator слушает; новый Dictator шлёт текст по мере речи (dictate-live), старый вставляет сам в конце ----
let dict = null;   // {pre, post}: текст поля до и после курсора на момент старта
async function mic() {
  const m = $('#mic'), ta = $('#idea'), on = !m.classList.contains('rec');
  ta.focus();
  const pre = ta.value.slice(0, ta.selectionStart), post = ta.value.slice(ta.selectionEnd);
  const r = await window.api.dictate();
  if (!r || !r.ok) { toast('Не нашёл диктовщик Dictator. Поставь его в KE Studio, вкладка «Инструменты»'); return; }
  if (on && r.live) dict = { pre, post };
  m.classList.toggle('rec', on); m.title = on ? 'Остановить' : 'Надиктовать';
  $('#mic-hint').textContent = on ? 'Слушаю. Нажми ещё раз, чтобы закончить' : 'Распознаю…';
  if (!on && dict) { const d0 = dict; setTimeout(() => { if (dict === d0) { dict = null; if ($('#mic-hint')) $('#mic-hint').textContent = 'Dictator не прислал текст. Нажми микрофон и скажи ещё раз'; } }, 45000); }   // done потерялся: не висим вечно
  if (!on && !r.live) setTimeout(() => { if ($('#mic-hint') && !$('#mic').classList.contains('rec')) $('#mic-hint').textContent = 'Нажми и говори'; }, 4000);
}
window.api.onDictateLive((d) => {
  const ta = $('#idea'); if (!dict || !ta) return;
  if (!dict.session) dict.session = d.session; else if (d.session !== dict.session) return;   // только своя запись
  const sep = dict.pre && !/\s$/.test(dict.pre) && d.text ? ' ' : '';
  ta.value = dict.pre + sep + d.text + dict.post;
  const at = (dict.pre + sep + d.text).length; ta.setSelectionRange(at, at);
  store.set('ks-draft', ta.value);
  ta.classList.toggle('live', d.state === 'recording');
  if (d.state === 'transcribing') $('#mic-hint').textContent = 'Дописываю точный текст…';
  if (d.state === 'done' || d.state === 'cancelled') { dict = null; $('#mic').classList.remove('rec'); $('#mic-hint').textContent = 'Нажми и говори'; }
});
document.addEventListener('input', (e) => { if (e.target.id === 'idea') store.set('ks-draft', e.target.value); });
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.k; if (!k) return;
  if (e.target.checked) done[k] = 1; else delete done[k];
  store.set('ks-done', done);
  e.target.closest('.todo').classList.toggle('done', e.target.checked);
  render(true);
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'idea' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#start') && $('#start').click(); return; }
  if (e.target.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey || proj) return;
  const L = lessons(), i = L.findIndex((d) => d.name === cur);
  if (i < 0) return;
  if (e.key === 'ArrowRight' && L[i + 1]) go(L[i + 1].name);
  if (e.key === 'ArrowLeft' && L[i - 1]) go(L[i - 1].name);
});

let mode = store.get('ks-mode', 'all'), fs = store.get('ks-fs2', 19);
function prefs() {
  document.body.classList.toggle('speech', mode === 'speech');
  $('#m-all').setAttribute('aria-pressed', mode !== 'speech');
  $('#m-speech').setAttribute('aria-pressed', mode === 'speech');
  document.documentElement.style.setProperty('--fs', fs + 'px');
  document.body.classList.add('ic-tile');
  store.set('ks-mode', mode); store.set('ks-fs2', fs);
}
$('#m-all').onclick = () => { mode = 'all'; prefs(); };
$('#m-speech').onclick = () => { mode = 'speech'; prefs(); };
document.body.classList.add('os-' + window.api.platform);

// файл поменялся на диске: перечитать и остаться на том же месте
window.api.onChanged(async () => {
  const before = new Map(docs.map((d) => [d.name, d.mtime]));
  await load();
  const changed = docs.find((d) => before.get(d.name) !== d.mtime);
  if (cur === 'home' || cur === 'settings') return;   // на старте ничего не дёргаем: он печатает идею
  render(true);
  if (changed) toast('Обновлено: ' + changed.name.replace(/\.md$/i, ''));
});

prefs(); setTheme(theme);
// сначала Pro: без него окно ничего не читает (main тоже не отдаёт)
async function boot() { if (PRO) await Promise.all([load(), loadHome(), loadSet()]); render(false); }
window.api.pro().then((v) => { PRO = !!v; return boot(); });

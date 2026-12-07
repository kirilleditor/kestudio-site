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
// data-ed = строки файла блока: щелчок по блоку открывает правку прямо на месте (edOpen ниже)
const edA = (b) => (Number.isInteger(b.a) ? ` data-ed="${b.a}-${b.b}"` : '');
function blocks(bs) {
  return bs.map((b) => {
    const A = edA(b);
    if (b.k === 'p') return `<p${A}>${inl(b.v)}</p>`;
    if (b.k === 'h') return `<h3${A}>${inl(b.v)}</h3>`;
    if (b.k === 'ul' || b.k === 'ol') return `<${b.k}${A}>${b.items.map((i) => `<li>${inl(i)}</li>`).join('')}</${b.k}>`;
    if (b.k === 'cue') return cue(b.kind, inl(b.v)).replace('<div ', `<div${A} `);
    if (b.k === 'quote') return `<div class="say card"${A}><div class="top"><span class="lab">Пишешь нейросети</span><button class="main-btn" data-copy="${esc(P.plain(b.v))}">Скопировать</button></div><div class="q">${inl(b.v)}</div></div>`;
    if (b.k === 'table') return `<div class="tbl"${A}><table>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return '';
  }).join('');
}
// заголовок файла (# …) или главы (## …): правится без решёток, они остаются в файле
const edH = (at, pre) => (at >= 0 ? ` data-ed="${at}-${at}" data-pre="${pre}"` : '');

// ---- данные ----
// cur: 'home' = «Давай придумаем идею»; 'step:idea|hooks|script|shoot' = шаг проекта; иначе имя файла или 'todo'
let docs = [], dir = '', proj = null, H = { projects: [], recent: [] }, S = null, V = null, cur = 'home', done = store.get('ks-done', {});
let AIT = '';   // сценарий проекта, как его написала нейросеть (_сценарий нейросети.md): опора времени и сравнение
let MK = [];   // оценки хуков проекта по номеру: good / ok / bad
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
  if (r.dir !== dir) cOff = new Set();   // снятые выводы разбора относятся к своему проекту
  dir = r.dir; proj = r.project || null; AIT = r.ai || ''; MK = r.marks || [];
  docs = r.files.map((f) => Object.assign(P.parse(f.text, f.name), { mtime: f.mtime, raw: f.text }));
  return r;
}
// V = голос: сколько правок и выборов с прошлой сверки, предложения нейросети, история (показ в KE Studio: подставной api без голоса)
const loadV = async () => { V = window.api.voiceState ? (await window.api.voiceState()) || V : null; };
async function loadHome() { H = await window.api.home() || H; await loadV(); }
async function loadSet() { S = await window.api.settings() || S; await loadV(); if (cur === 'taste') await loadStyle(); }
// виды вне проекта: без шагов проекта, данные грузятся при заходе (go) и по кнопкам назад/вперёд (travel)
const FREE = (c) => c === 'home' || c === 'settings' || c === 'ready' || c === 'taste';
const loadFree = (c) => (c === 'home' || c === 'ready' ? loadHome() : c === 'settings' ? loadSet() : c === 'taste' ? loadTaste() : Promise.resolve());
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
// 04.12 его слова: «в недавние нужно дать возможность удалить сценарий»: корзина у строки при наведении, проект уходит в Корзину Windows
const TRASH = '<svg class="bi" viewBox="0 0 24 24"><path d="M5 7h14M10 4h4M7 7l.8 11.2A2 2 0 0 0 9.8 20h4.4a2 2 0 0 0 2-1.8L17 7M10.5 11v5M13.5 11v5"/></svg>';
const PLUS = '<svg class="bi" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
function nav() {
  const it = (attr, id, t, on, n = '', cnt) => `<button class="it" ${attr}="${esc(id)}" aria-current="${on}">${n ? `<span class="n">${esc(n)}</span>` : ''}<span class="t"${attr === 'data-open' ? ' data-i18n-skip' : ''}>${esc(t)}</span>${cnt === undefined ? '' : `<span class="cnt${cnt ? '' : ' zero'}">${cnt || '✓'}</span>`}</button>`;
  const L = proj ? [] : lessons(), N = proj ? [] : notes(), total = L.reduce((s, d) => s + openOf(d), 0), free = FREE(cur);
  const named = L.some((d) => d.num), RD = H.projects.filter((p) => p.approved).length, W = H.projects.filter((p) => !p.approved);
  // утверждённые уходят из «Недавних» в «Готовые сценарии» (его «после этого она бы перемещалась в раздел»)
  $('#nav').innerHTML = `<button class="new" data-go="home" aria-current="${cur === 'home'}">${PLUS}Новая идея</button>`
    + (window.api.readySet ? `<button class="it rdy-it" data-go="ready" aria-current="${cur === 'ready' || (!free && !!proj && !!proj.approved)}">${K.svg('clapper')}<span class="t">Готовые сценарии</span>${RD ? `<span class="n">${RD}</span>` : ''}</button>` : '')
    + (window.api.tasteGet ? `<button class="it rdy-it" data-go="taste" aria-current="${cur === 'taste'}">${K.svg('target')}<span class="t">Мой стиль</span></button>` : '')
    + (W.length ? '<h4>Недавние</h4>' + W.slice(0, 30).map((p) => `<div class="rit">${it('data-open', p.dir, p.title, !free && !!proj && p.dir === dir)}<button class="del" data-del="${esc(p.dir)}" title="Удалить" aria-label="Удалить">${TRASH}</button></div>`).join('') : '')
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
  // 06.12 аудит: дата утверждения и «О ролике» живут в строке цифр, шапка сценария на строку ниже не растёт
  if (scriptOf(d) && proj.approved) parts.push(`<span>${esc('утверждён ' + dmy(proj.approved.at).slice(0, 5))}</span>`);
  if (d.meta.some(([k]) => !/^длина$/i.test(k))) parts.push('<button class="ab-tg" data-about aria-expanded="false">О ролике</button>');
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

const tocBtns = (items) => items.map((c, j) => `<button data-ch="${j}" data-toc="${j}" title="${esc(c.title)}"><span class="tc">${esc(c.tc || String(j + 1))}</span><span>${esc(c.title)}</span></button>`).join('');
let TOP = '';   // шаги проекта над любым видом внутри проекта
const page = (col, toc, cc = '') => toc
  ? `<div class="page ${cc}"><article class="col">${TOP}${col}</article><aside class="toc"><h4>Главы</h4>${toc}</aside></div>`
  : `<div class="page solo ${cc}"><article class="col">${TOP}${col}</article></div>`;

function lessonView(d) {
  const L = lessons(), i = L.indexOf(d), prev = d.num && L[i - 1], next = d.num && L[i + 1], hk = hookIx(d);
  const own = scriptOf(d) && window.api.save;   // главы удаляются только в сценарии проекта (уроки из своей папки не трогаем)
  EDF = d.name;
  const col = `<header class="head">${scriptOf(d) ? '' : `<div class="eyebrow"><span>${d.num ? `Урок ${esc(d.num)} из ${L.length}` : 'Сценарий'}</span><span>·</span><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button></div>`}
  <h1${edH(d.at, '# ')}>${esc(d.title)}</h1>${subLine(d)}${d.chapters.length ? viewSw() : ''}</header>
  ${aboutBox(d)}
  ${d.note.length ? `<div class="note">${cue('mine', d.note.map((b) => inl(b.v || [])).join(' ').replace(/^<span class="dot mine"><\/span>\s*/, ''))}</div>` : ''}
  <div class="rd card">${d.chapters.map((c, j) => `<section class="ch rch${j === hk ? ' hook' : ''}" id="c${j}"><div class="rd-h"><span class="tc">${esc(c.tc)}</span><h2${edH(c.at, '## ' + c.tc + ' ')}>${esc(c.title)}</h2>${j === hk && !/хук|hook/i.test(c.title) ? '<span class="hk-lab">Хук</span>' : ''}${own && d.chapters.length > 1 ? `<button class="ch-del" data-chdel="${j}" title="Удалить главу" aria-label="Удалить главу">${TRASH}</button>` : ''}</div><div class="body">${blocks(c.b)}</div></section>`).join('')}</div>
  ${d.extras.length ? `<details class="prep card"><summary>К съёмке: что снять, откуда, вопросы</summary>${d.extras.map((e) => `<h3>${esc(e.title)}</h3><div class="body">${blocks(e.b)}</div>`).join('')}</details>` : ''}
  ${approveEnd(d)}
  ${scriptOf(d) ? `<div class="rd-foot"><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button>${proj.approved && window.api.readySet ? '<button class="ghost" data-approve-off title="Сценарий вернётся в «Недавние», его снова можно переписать">Вернуть в работу</button>' : ''}</div>` : ''}
  ${prev || next ? `<div class="pager">${prev ? `<button class="card" data-go="${esc(prev.name)}"><small>← Урок ${esc(prev.num)}</small>${esc(prev.title)}</button>` : '<span></span>'}${next ? `<button class="card next" data-go="${esc(next.name)}"><small>Урок ${esc(next.num)} →</small>${esc(next.title)}</button>` : ''}</div>` : ''}`;
  return page(col, tocBtns(d.chapters));
}

// ---- студия ----
const MIC = '<svg class="bi" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
const ACTS = [
  ['script', 'doc', 'Сценарий', 'Хук, главы, хронометраж, что на экране'],
  ['hooks', 'hook', 'Хуки', '5 вариантов: ясные, с интригой, дерзкий'],
];
// 04.12 его «в хуках видеть, нравится или не нравится… как в раскадровках: лайк, дизлайк, пойдёт»: оценка уходит на полку вкуса,
// нейросеть видит полки в каждом промпте. Повторный щелчок снимает оценку
const RATE = [['good', 'Нравится'], ['ok', 'Пойдёт'], ['bad', 'Не то']];
const RATE_ERR = { empty: 'В этом хуке одни ремарки, оценивать нечего', broken: 'Файл оценок «_вкус.json» повреждён. Новые оценки не пишу, чтобы не стереть прежние: поправь или удали его в папке проектов', write: 'Оценка не сохранилась: нет доступа к папке проектов' };
const rateSeg = (j) => (window.api.rate && MK[j] !== false ? `<div class="seg rate" role="group" aria-label="Оценка хука">${RATE.map(([k, t]) => `<button data-rate="${j}" data-mark="${k}" aria-pressed="${MK[j] === k}">${t}</button>`).join('')}</div>` : '');
// 06.12 его слова: «разбор нужно делать под уже готовый сценарий… не должен быть во вкладке «Новая идея»»: «Разбор идеи» убран,
// разбор готового сценария живёт в шторке «Готовых» (выбор 06.12). Старый выбор «think» в памяти окна = «Сценарий»
const ACT_T = { script: 'Сценарий', hooks: 'Хуки' };
const actOf = () => { const a = store.get('ks-act', 'script'); return ACT_T[a] ? a : 'script'; };
const DOWN = '<svg viewBox="0 0 12 12"><path d="m3 4.5 3 3 3-3"/></svg>';
const UP = '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
const LOGO = { claude: 'logo-claude.webp', codex: 'logo-codex.webp', agy: 'logo-antigravity.svg' };   // настоящие знаки, как в KE Studio
const brainKey = () => (S && S.brain) || 'claude';
const brainModel = () => (S && S.brains[brainKey()] ? S.brains[brainKey()].model : 'Claude Opus 5.5');
// кнопка-меню внутри поля: выбранное словом, список по клику
const chip = (attr, cur0, opts) => `<span class="chip" data-chip>${esc(opts[cur0])}${DOWN}<span class="menu">${Object.entries(opts).map(([k, t]) => `<button ${attr}="${k}" class="${k === cur0 ? 'on' : ''}">${esc(t)}</button>`).join('')}</span></span>`;
const actBtns = (attr) => `<div class="acts">${ACTS.map(([id, , t], i) => `<button class="${i ? 'ghost' : 'main-btn'} act" ${attr}="${id}">${t}</button>`).join('')}</div>`;   // 06.12 аудит: без подписи под каждой кнопкой
function homeView() {
  const fmt = store.get('ks-fmt', 'reels'), act = actOf();
  // 04.12 его «впервые здесь я нажимаю, и вообще ничего не понятно»: пока своих проектов нет, одна строка зачем и пример с подсказками
  const fresh = !H.projects.some((p) => !p.example);
  return `<div class="b-home">${fresh ? '<div class="b-hh"><h1>Что снимаем?</h1><p class="b-sub">Наговори мысль, получишь хуки и сценарий твоим голосом. Чем больше оцениваешь, тем точнее он пишет</p></div>' : '<h1>Что снимаем?</h1>'}
    <div class="composer">
      <textarea id="idea" rows="3" placeholder="О чём ролик? Наговори или напиши, даже сырую мысль" aria-label="Идея ролика">${esc(store.get('ks-draft', ''))}</textarea>
      <div class="cbar"><button class="mic${micOn ? ' rec' : ''}" id="mic" title="${micOn ? 'Остановить' : 'Надиктовать'}" aria-label="Надиктовать">${MIC}</button><span class="hint" id="mic-hint">${micOn ? 'Слушаю. Нажми ещё раз, чтобы закончить' : 'Нажми и говори'}</span><span class="grow"></span>
        ${chip('data-fmt', fmt, FMT)}${chip('data-pick', act, ACT_T)}<button class="send" id="start" title="Начать (Ctrl+Enter)" aria-label="Начать">${UP}</button></div>
    </div>
    <div class="b-foot">${fresh && window.api.exampleOpen ? '<button class="b-under b-ex" data-example>Впервые здесь? Открой пример: из одной мысли в готовый сценарий</button>' : ''}<button class="b-under" data-go="settings"><img src="${LOGO[brainKey()] || LOGO.claude}" alt="">Пишет ${esc(brainModel())}</button>
    ${V && !voiceT && (V.pending || V.due) ? `<div class="b-vrow"><button class="b-under b-voice" data-st-voice>${V.pending ? 'Голос обновился? Нейросеть предлагает изменения' : 'Голос мог измениться: сверь его с правками'} · Посмотреть</button>${V.pending ? '' : '<button class="b-under b-voice" id="v-later">Не сейчас</button>'}</div>` : ''}</div></div>`;
}
// настройки строками, как вкладка «Настройка» KE Studio
const SIZES = [[15, 'Мельче'], [17, 'Обычный'], [20, 'Крупнее']];   // 04.12 «интерфейс очень большой»: всё на ступень мельче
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
// 04.12 его слова: «чтобы иконка меняла цвет… как у Studio»: значок окна и ярлыков, те же пять цветов (main.js 'icon')
const ICONS = [['temnaya', 'Тёмный'], ['grafit', 'Графит'], ['sinyaya', 'Синий'], ['svetlaya', 'Светлый'], ['rozovaya', 'Розовый']];
let appIcon = store.get('ks-appicon', 'svetlaya');   // 04.12 его слова: «иконку keyscript по дефолту белой, а не черной»
function setIcon(v, pick) {
  if (!ICONS.some(([k]) => k === v)) v = 'svetlaya';
  appIcon = v; if (pick) store.set('ks-appicon', v);
  const tile = document.querySelector('.brand .tile');   // плитка в шапке тем же значком, как у KE Studio
  if (tile) { tile.classList.add('ic'); tile.innerHTML = `<img src="ic-${v}.png" alt="">`; }
  if (window.api.icon) window.api.icon(v);   // показ в KE Studio и на сайте: подставной api без значка
}
const SI = {
  voice: '<svg class="bi" viewBox="0 0 24 24"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5"/></svg>',
  text: '<svg class="bi" viewBox="0 0 24 24"><path d="M4 19 9 5l5 14M5.8 14h6.4M15 19l3-8 3 8M15.9 16.6h4.2"/></svg>',
  folder: '<svg class="bi" viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10h17"/></svg>',
  theme: '<svg class="bi" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/></svg>',
  icon: '<svg class="bi" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.5 9.5h7M8.5 12h7M8.5 14.5h4"/></svg>',
  key: '<svg class="bi" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4.2"/><path d="M11 12 20 3M16.5 6.5l2.3 2.3M14.3 8.7l1.8 1.8"/></svg>',
  me: '<svg class="bi" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  brain: '<svg class="bi" viewBox="0 0 24 24"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4H11v16H7.5A2.5 2.5 0 0 1 5 17.5z"/><path d="M19 6.5A2.5 2.5 0 0 0 16.5 4H13v16h3.5a2.5 2.5 0 0 0 2.5-2.5z"/><path d="M8 8h1.5M8 11h1.5M14.5 8H16M14.5 11H16"/></svg>',
};
// второй мозг: папка его заметок. Подключена = нейросеть ищет в ней по теме каждого сценария; «Собрать» пишет «О тебе» и «Твой голос»
let mindT = 0, mindTick = null;
function mindRow(s) {
  const m = s.mind, run = mindT || s.mindRun;
  if (!m) return row(SI.brain, 'Мозг', 'Папка с твоими заметками: нейросеть возьмёт из неё факты и твой стиль', '<button class="ghost" id="mind-pick">Подключить</button>');
  const sub = run ? `Читаю «${esc(m.name)}» и собираю «О тебе» и «Твой голос» · <b class="mel">${mmss(mindT ? Math.round((Date.now() - mindT) / 1000) : 0)}</b>`
    : `«${esc(m.name)}», ${m.count} ${plural(m.count, 'заметка', 'заметки', 'заметок')}: ищет по теме каждого сценария`;
  return row(SI.brain, 'Мозг', sub, run ? '<button class="ghost" data-ai-stop>Стоп</button>'
    : `<button class="ghost" id="mind-build" title="Нейросеть прочитает заметки и заполнит «О тебе» и «Твой голос»">Собрать «О тебе»</button><button class="ghost" id="mind-off">Отключить</button>`);
}
// 04.12 его «человек… будет расти и меняться в стиле… Что с этим делать?» → «Все четыре»: после ~10 правок и выборов нейросеть сверяет
// «Твой голос» с ними и предлагает изменения строками: отмечает, что берёт; прежний голос уходит в историю, оттуда можно вернуть
let voiceT = 0, voiceTick = null, vOff = new Set(), vHist = false;
const VI = {
  new: PLUS, edit: '<svg class="bi" viewBox="0 0 24 24"><path d="M5 19h4L19 9l-4-4L5 15z"/><path d="m13.5 6.5 4 4"/></svg>',
  old: '<svg class="bi" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  hist: '<svg class="bi" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9M12 8v4.5l3 2"/></svg>',
};
function voiceRows(s) {
  const v = V, open = `<button class="ghost" id="voice">${s.voice ? 'Открыть' : 'Создать'}</button>`;
  const sub = 'Твои правила письма, нейросеть ставит их выше основы' + (s.edits ? ` · учится на ${s.edits} ${plural(s.edits, 'правке', 'правках', 'правках')}` : '');
  if (!v) return row(SI.voice, 'Твой голос', sub, open);
  const fr = (voiceT && vFrom) || v.from || '';
  if (voiceT || v.run) return row(SI.voice, 'Твой голос', `${fr === 'texts' ? 'Читаю твои тексты' : fr === 'compress' ? 'Ищу повторы и длинные правила' : 'Сверяю правила с твоими правками'} · <b class="vel">${mmss(voiceT ? Math.round((Date.now() - voiceT) / 1000) : 0)}</b>`, '<button class="ghost" data-ai-stop>Стоп</button>', 'vsec');
  let out;
  if (v.pending) {
    const C = v.pending.changes, k = C.filter((c) => !vOff.has(c.id)).length, pf = v.pending.from, nC = `${C.length} ${plural(C.length, 'изменение', 'изменения', 'изменений')}`;
    out = row(SI.voice, pf === 'texts' ? 'Вот как ты пишешь' : pf === 'compress' ? 'Сжать голос?' : 'Голос обновился?',
      (pf === 'texts' ? `Нейросеть прочитала твои тексты: ${nC}` : pf === 'compress' ? `Повторы основы и длинные правила: ${nC}, смысл тот же` : `Нейросеть сверила правила с твоими правками и выбором: ${nC}`) + '. Отметь, что берёшь', open, 'vsec')
      + C.map((c) => row(c.type === 'base' ? K.svg('box') : VI[c.type], esc(c.type === 'old' || c.type === 'base' ? c.rule : c.text), (c.type === 'new' ? 'Новое правило' : c.type === 'edit' ? 'Вместо: ' + esc(c.rule) : c.type === 'base' ? 'Выключить в основе: это не твоё' : pf === 'compress' ? 'Убрать: повтор' : 'Убрать: так ты больше не пишешь') + (c.why ? ' · ' + esc(c.why) : ''),
        '<span class="radio"></span>', 'brain vch' + (vOff.has(c.id) ? '' : ' on'), ` data-vch="${c.id}"`)).join('')
      + `<div class="v-acts"><button class="main-btn" id="v-apply"${k ? '' : ' disabled'}>Обновить голос</button><button class="ghost" id="v-skip">Оставить как есть</button></div>`;
  } else {
    const n = v.since, chk = `<button class="${v.due ? 'main-btn' : 'ghost'}" id="v-check">Сверить</button>`;
    out = row(SI.voice, 'Твой голос', v.due ? `Голос мог измениться: с прошлой сверки ${n} ${plural(n, 'правка или выбор', 'правки или выбора', 'правок и выборов')}` : sub,
      (n ? chk : '') + (v.due ? '<button class="ghost" id="v-later">Не сейчас</button>' : '') + (v.rules >= 15 && !v.due ? '<button class="ghost" id="v-compress" title="Убрать повторы основы и сократить длинные правила: нейросеть читает голос быстрее и точнее">Сжать</button>' : '') + open, 'vsec');
  }
  if (v.history.length) {
    out += row(VI.hist, 'История голоса', `${v.history.length} ${plural(v.history.length, 'прежняя версия', 'прежние версии', 'прежних версий')}: можно открыть и вернуть`, `<button class="ghost" id="v-hist">${vHist ? 'Скрыть' : 'Показать'}</button>`);
    if (vHist) out += v.history.map((h) => row(VI.hist, esc(h.at), `${h.rules} ${plural(h.rules, 'правило', 'правила', 'правил')}`,
      `<button class="ghost" data-vh-open="${esc(h.file)}">Открыть</button><button class="ghost" data-vh-back="${esc(h.file)}">Вернуть</button>`, 'vh')).join('');
  }
  return out;
}
function ownRow() {
  if (!V || voiceT || V.run || V.pending) return '';
  const n = V.own || 0;
  return row(SI.text, 'Мои тексты', n ? `${n} ${plural(n, 'текст', 'текста', 'текстов')}: по ним нейросеть знает твой тон, пока своих сценариев здесь мало` : 'Вставь свои сценарии или посты: нейросеть поймёт, как ты пишешь, и что из основы не твоё',
    (n && window.api.ownFolder ? '<button class="ghost" id="own-dir" title="Тексты лежат файлами: открыть, поправить или удалить">Открыть</button>' : '') + (ownOpen ? '' : `<button class="ghost" id="own-open">${n ? 'Добавить' : 'Вставить'}</button>`));
}
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const row = (ic, t, sub, right, cls = '', attr = '') => `<div class="row ${cls}"${attr}><span class="ic">${ic}</span><div class="rt"><b>${t}</b><small>${sub}</small></div><div class="r">${right}</div></div>`;
// 07.12 его слова: «вкладку в самом KE Script… персонализация, и там бы… настраивалось и цвета, и все вот эти вот колонки»; «важно, чтобы сразу
// можно было посмотреть… не переключаться бесконечно… с персонализацией на готовые сценарии»: две вкладки, справа живой просмотр «Готовых»
let setTab = store.get('ks-set-tab', 'main');
const SET_TABS = [['main', 'Основное'], ['look', 'Персонализация']];
const pzRow = (ic, t, sub, ctrl) => `<div class="pz-it"><div class="pz-ht"><span class="ic">${ic}</span><div class="rt"><b>${t}</b><small>${sub}</small></div></div>${ctrl}</div>`;
function pzPreview() {   // настоящий вид «Готовых» уменьшенным: в основном виде с открытой шторкой, чтобы видно было и её
  // 07.12 его «превью огромное, а готовые сценарии его не заполняют… куча пустого… обрезано»: пока готовых мало, свободные места
  // занимают серые строки-заготовки без текста (не выдуманные сценарии); что не влезает целиком, pzFit прячет, а не режет
  const real = H.projects.filter((p) => p.approved), was = rdySel, keep = H.projects;
  const ghosts = Array.from({ length: real.length ? Math.max(0, 21 - real.length) : 0 }, (_, i) => ({ dir: '~pz' + i, name: '', hook: '', len: '', format: '', ghost: true, approved: { status: ST_ORD[i % 3], rating: 0, at: i } }));
  H.projects = keep.concat(ghosts);
  rdySel = rdyLook === 'list' && real[0] ? real[0].dir : '';
  const html = readyView(); rdySel = was; H.projects = keep;
  return `<div class="pz-p card"><div class="pz-lab">Превью</div><div class="pz-prev" aria-hidden="true" inert><div class="pz-in">${html}</div></div></div>`;
}
function pzFit() {   // окно превью той же формы, что его место (без полей); строки и карточки, что не влезают целиком, прячем снизу вверх
  const box = document.querySelector('.pz-prev'), inn = box && box.querySelector('.pz-in'); if (!inn) return;
  const W = box.clientWidth, Hh = box.clientHeight, k = W / 1180, ih = Math.round(Hh / k);
  inn.style.height = ih + 'px'; inn.style.transform = `scale(${k})`;
  const items = [...inn.querySelectorAll('.rr, .rb3-k, .rc9-k')]; items.forEach((e) => { e.hidden = false; });
  const bk = [...inn.querySelectorAll('.rb3-k')], bh = Math.max(0, ...bk.map((e) => e.offsetHeight)); bk.forEach((e) => { e.style.minHeight = bh + 'px'; });   // доска: заготовки той же высоты, что настоящие
  const lim = inn.getBoundingClientRect().top + (ih - 24) * k;
  for (let i = items.length - 1; i >= 0; i--) if (items[i].getBoundingClientRect().bottom > lim) items[i].hidden = true;
}
window.addEventListener('resize', () => { if (cur === 'settings') pzFit(); });
function settingsView() {
  const s = S || { brains: {} };
  const tabs = `<div class="seg s-tabs" role="tablist">${SET_TABS.map(([k, t]) => `<button data-set-tab="${k}" aria-pressed="${setTab === k}">${t}</button>`).join('')}</div>`;
  if (setTab === 'look') return `<div class="s-page pz">${tabs}<div class="pz-g"><div class="pz-c">
    ${pzRow(SI.theme, 'Тема', 'Цвета как в KE Studio: ' + THEMES.find(([k]) => k === theme)[1], `<div class="sws">${THEMES.map(([k, t]) => `<button class="sw sw-${k}" data-theme-set="${k}" aria-pressed="${theme === k}" title="${t}" aria-label="${t}"></button>`).join('')}</div>`)}
    ${pzRow(SI.icon, 'Значок', 'На рабочем столе и в панели задач: ' + ICONS.find(([k]) => k === appIcon)[1], `<div class="sws">${ICONS.map(([k, t]) => `<button class="sw ic-sw" data-icon-set="${k}" aria-pressed="${appIcon === k}" title="${t}" aria-label="${t}"><img src="ic-${k}.png" alt=""></button>`).join('')}</div>`)}
    ${pzRow(SI.text, 'Текст сценария', 'Размер при чтении', `<div class="seg">${SIZES.map(([v, t]) => `<button data-size="${v}" aria-pressed="${fs === v}">${t}</button>`).join('')}</div>`)}
    ${pzRow(K.svg('clapper'), 'Готовые сценарии', 'Основной: список, сценарий и разбор справа', `<div class="seg">${LOOKS.map(([k, t]) => `<button data-rlook="${k}" aria-pressed="${rdyLook === k}">${t}</button>`).join('')}</div>`)}
    ${pzRow(K.svg('sliders'), 'Строки списка', 'Плотно: только названия', `<div class="seg">${[[0, 'Свободно'], [1, 'Плотно']].map(([v, t]) => `<button data-rdense="${v}" aria-pressed="${+rdyDense === v}">${t}</button>`).join('')}</div>`)}
    </div>${pzPreview()}</div></div>`;
  const brains = Object.entries(s.brains).map(([k, b]) => row(`<img src="${LOGO[k]}" alt="">`, esc(b.name), b.ok ? esc(b.model) : 'Не установлен: поставь в KE Studio, вкладка «Настройка»',
    (s.brain === k ? '<span class="pill">Пишет</span>' : '') + '<span class="radio"></span>', 'brain' + (s.brain === k ? ' on' : '') + (b.ok ? '' : ' off'), b.ok ? ` data-brain="${k}"` : '')).join('');
  return `<div class="s-page">${tabs}<div class="s-h">Кто пишет сценарии</div>${brains}
    <div class="s-h">Проекты</div>
    ${row(SI.folder, 'Папка проектов', esc(s.root || ''), '<button class="ghost" id="root">Открыть</button>')}
    <div class="s-h">Обучение</div>
    ${row(SI.brain, 'Мой стиль', 'Голос, факты о тебе, оценки и правки: всё, на чём учится нейросеть', '<button class="ghost" data-go="taste">Открыть</button>')}
    ${window.api.exampleOpen ? row(K.svg('play'), 'Пример проекта', 'Как из одной мысли получается сценарий, с подсказками на каждом шаге', '<button class="ghost" data-example>Открыть</button>') : ''}</div>`;
}
// без Pro в KE Script не пускаем (его слова 03.12: «если Pro нету, к нему не должно даваться доступа»)
function lockView() {   // 06.12 аудит: не тупик, сразу кнопка в KE Studio и где там ключ
  return `<div class="lock"><span class="ic big">${SI.key}</span><h1>KE Script работает в KE Studio Pro</h1>
    <p>Pro включается ключом в KE Studio: «Настройка», «Ключ». Потом нажми «Проверить ещё раз»</p><div class="lock-b"><button class="main-btn big" id="studio">Открыть KE Studio</button><button class="ghost big" id="recheck">Проверить ещё раз</button></div></div>`;
}
const STEPS = [['idea', 'Идея'], ['hooks', 'Хуки'], ['script', 'Сценарий'], ['shoot', 'К съёмке']];
function stepsBar() {   // шаги проекта сегментом, как вкладки KE Studio: без номеров
  return `<nav class="steps seg" aria-label="Шаги проекта">${STEPS.map(([k, t]) => `<button data-go="step:${k}" aria-pressed="${cur === 'step:' + k}">${t}</button>`).join('')}</nav>`;
}
// шаг, который делает нейросеть: кнопка запуска или ожидание с живым текстом
let PRO = false, busy = null, aiErr = {}, tick = null, starting = false;
const BTN = { hooks: 'Придумать хуки', script: 'Собрать сценарий', review: 'Найти слабые места', compare: 'Разобрать, что я поменял' };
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
  return wTop(run ? `<span class="dot"></span><span>${esc(brainName())} пишет новый вариант · <b class="el">${mmss(since())}</b></span>` : aiErr[kind] ? `<span class="err">${esc(aiErr[kind])}</span>` : `<span>Написал ${esc(brainName())}. Щёлкни по тексту, чтобы поправить</span>`,
    run ? '<button class="ghost" data-ai-stop>Стоп</button>' : `<button class="ghost" data-ai="${kind}"${busy ? ' disabled' : ''}>${kind === 'hooks' ? 'Ещё 5 хуков' : kind === 'review' ? 'Разобрать заново' : 'Новый вариант'}</button>`) + liveBox(kind);
}

// 04.12 его «справа сверху сценарий, только речь… выглядит, будто что-то важное»: переключатель вида над текстом, словами «что показать»
// id m-all / m-speech: на них жмёт знакомство KE Script в KE Studio (ClodexCut-Installer/ui/live.js)
const viewSw = () => `<div class="vw"><span>Показать</span><div class="seg"><button id="m-all" data-mode="all" aria-pressed="${mode !== 'speech'}">Речь и экран</button><button id="m-speech" data-mode="speech" aria-pressed="${mode === 'speech'}">Только речь</button></div></div>`;
// пример ведёт за руку: над каждым шагом одна карточка «что это и что сделать» и «Дальше». Без номеров: шаги и так видны сверху
const GUIDE = {
  'step:idea': ['Это пример', 'Сюда ты наговариваешь мысль как есть, даже сырую. Из неё нейросеть делает хуки и сценарий.', 'step:hooks', 'Дальше: хуки'],
  'step:hooks': ['Хуки: первые секунды ролика', 'Нейросеть дала 5 вариантов начала. Отметь, что нравится, а что нет: так она учится твоему вкусу. Лучший возьми в сценарий.', 'step:script', 'Дальше: сценарий'],
  'step:script': ['Сценарий: весь текст ролика', 'Белым то, что ты говоришь в кадр. Синие строки «Экран» и «Вставка» подсказывают монтаж. Щёлкни по абзацу и поправь: нейросеть запомнит, как ты пишешь.', 'step:shoot', 'Дальше: к съёмке'],
  'step:shoot': ['К съёмке: что нужно от тебя', 'Что снять, что найти и что вспомнить до съёмки. Всё, что ты оценил и поправил, лежит в «Мой стиль».', 'home', 'Попробовать со своей идеей'],
};
const guideCard = () => { const g = proj && proj.example && GUIDE[cur]; return g ? `<div class="guide card"><div><b>${g[0]}</b><p>${g[1]}</p></div><button class="main-btn" data-guide="${g[2]}">${g[3]}</button></div>` : ''; };
async function openExample() {
  const r = window.api.exampleOpen && await window.api.exampleOpen(window.KE_I18N ? window.KE_I18N.lang : 'ru');
  if (!r || !r.ok) { toast((r && r.why) || 'Пример не открылся'); return; }
  const o = await window.api.open(r.dir); if (!o) { toast('Папка не открылась'); return; }
  remember(); await load(o); await loadHome(); cur = 'step:idea'; render(false);
}

// ---- готовые сценарии ----
// 04.12 его «кнопка «Утвердить»… раздел… все готовые сценарии… максимально удобно, комфортно читать… оценка в звёздочках… готов к съёмке,
// набросок, на разборе… в своей подкатегории». Шкала 5 звёзд (он оставил «5 или 10» на меня: 5 читается с одного взгляда)
const STATUS = [['shoot', 'Готов к съёмке'], ['review', 'На разборе'], ['draft', 'Набросок']];
const STAR = '<svg viewBox="0 0 24 24"><path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>';
const stars = (n, d) => `<span class="stars" role="group" aria-label="Оценка">${[1, 2, 3, 4, 5].map((k) => `<button class="star${k <= n ? ' on' : ''}" data-star="${k}" data-sdir="${esc(d)}" title="Оценка ${k} из 5" aria-label="Оценка ${k} из 5">${STAR}</button>`).join('')}</span>`;
const dmy = (t) => { const x = new Date(t); return String(x.getDate()).padStart(2, '0') + '.' + String(x.getMonth() + 1).padStart(2, '0') + '.' + x.getFullYear(); };
const scriptOf = (d) => !!proj && d.name === 'сценарий.md' && d.kind === 'lesson';
// 04.12 круг 2, его слова: «утвердить должно быть снизу, а не сверху»: в конце сценария, когда дочитал. Пока нейросеть переписывает его, кнопки нет
const approveEnd = (d) => (scriptOf(d) && !proj.approved && window.api.readySet && !(busy && busy.kind === 'script' && busy.dir === dir)
  ? `<div class="appr card"><div><b>Сценарий готов?</b><span>Уйдёт в «Готовые сценарии». Звёзды, которые поставишь, научат нейросеть</span></div><button class="main-btn big" data-approve>Утвердить</button></div>` : '');
function readyBar() {   // 06.12 аудит: одна строка (звёзды, статус, сравнение); «Вернуть в работу» внизу сценария, дата в строке цифр
  const a = proj.approved;
  return `<div class="rb">${stars(a.rating || 0, dir)}<div class="seg st-seg">${STATUS.map(([k, t]) => `<button data-st="${k}" aria-pressed="${(a.status || 'shoot') === k}">${t}</button>`).join('')}</div><span class="grow"></span>
    <button class="ghost" data-copy-sc title="Весь текст по блокам: главы, таймкоды, экран. В режиме «Только речь» только речь">Скопировать</button>${AIT ? '<button class="ghost" data-go="step:compare">Сравнить с нейросетью</button>' : ''}</div>`;
}
// 06.12 его выбор из 10 макетов (`макеты/готовые 06.12`): основной вид «Шторка» (список, справа выезжает сценарий или разбор), ещё виды
// «Доска», «Карточки», «Главный» переключателем. Кружок статуса слева: зелёный готов, оранжевый на разборе, красный набросок (его слова:
// «готовый сценарий… кругляшок зелененький, на разборе… оранжевенький, набросок… красненьким»). Разбор и «Скопировать» у сценария прямо
// здесь («возможность разбора не отдельной вкладкой… кнопка «Отправить на разбор»… и там же… скопировать»). Двойной щелчок открывает
// сценарий целиком. Длина и кнопки делят одно место справа: без наведения пустоты нет (его «пространство справа пустое не очень нравится»)
// 07.12 его слова: «чтобы можно было настроить внешний вид в настройках… а в готовом сценарии по стандарту… 10-й макет»: переключатель в «Настройках», не в шапке
const LOOKS = [['list', 'Список'], ['board', 'Доска'], ['cards', 'Карточки'], ['focus', 'Главный']];
let rdyDense = !!store.get('ks-rdy-dense', false), rdyLastPane = '';   // 07.12 моя добавка в «Персонализацию» (он: «какую-то настройку… которую ты считаешь нужным»): плотные строки
let rdyTab = store.get('ks-rdy-tab', 'all'), rdyLook = store.get('ks-rdy-look', 'list'), rdySel = '', rdyRv = false;
if (!LOOKS.some(([k]) => k === rdyLook)) rdyLook = 'list';   // прежние «Обложки / Таблица» = основной вид
const STL = Object.fromEntries(STATUS), ST_ORD = STATUS.map(([k]) => k);
const rdot = (k) => `<i class="sdot s-${k}"></i>`;
const RIC = {
  copy: '<svg class="bi" viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>',
  rev: '<svg class="bi" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/></svg>',
  go: '<svg class="bi" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  x: '<svg class="bi" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
// текст сценария и разбора каждого готового: читается без открытия проекта (peek), заново, когда папка поменялась
const PEEK = {}; let peeking = false;
async function peekAll(R) {
  if (peeking || !window.api.peek) return;
  const todo = R.filter((p) => !p.ghost && (!PEEK[p.dir] || PEEK[p.dir].mt !== p.mtime)); if (!todo.length) return;
  peeking = true;
  for (const p of todo) {
    const o = await Promise.resolve(window.api.peek(p.dir)).catch(() => null), f = (n) => o && o.files && o.files.find((x) => x.name === n);
    PEEK[p.dir] = { mt: p.mtime, sc: f('сценарий.md') ? P.parse(f('сценарий.md').text, 'сценарий.md') : null, rv: f('разбор сценария.md') ? P.parse(f('разбор сценария.md').text, 'разбор сценария.md') : null };
  }
  peeking = false; if (cur === 'ready' || (cur === 'settings' && setTab === 'look')) render(true);
}
const weakN = (p) => { const r = PEEK[p.dir] && PEEK[p.dir].rv; return r ? r.sections.filter((s) => /^(Слабое место|Weak spot)/i.test(s.title)).length : 0; };
const speechOf = (p, n) => { const d = PEEK[p.dir] && PEEK[p.dir].sc, out = []; if (d) for (const c of d.chapters) for (const b of c.b) if (b.k === 'p' && out.length < n) out.push(P.plain(b.v.filter((x) => x[0] === 't'))); return out.join(' '); };
const rlen = (p) => esc((p.len || '').split(',')[0]);
const rday = (t) => { const d = new Date(t), en = window.KE_I18N && window.KE_I18N.lang === 'en';   // 07.12 проверка английского: месяц был русским
  return en ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getDate() : d.getDate() + ' ' + ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.getMonth()]; };
const stOfP = (p) => p.approved.status || 'shoot';
// справа одно место: длина, по наведению на её месте «Скопировать» и «Отправить на разбор»
const rslot = (p) => `<span class="rs"><span class="rs-len">${rlen(p)}</span><span class="rs-a"><button class="rib" data-rcopy="${esc(p.dir)}" title="Скопировать" aria-label="Скопировать">${RIC.copy}</button><button class="rib" data-rrev="${esc(p.dir)}" title="${weakN(p) ? 'Разбор' : 'Отправить на разбор'}" aria-label="Разбор">${RIC.rev}</button></span></span>`;
const rrow = (p) => `<div class="rr rcard${p.dir === rdySel ? ' on' : ''}" data-rsel="${esc(p.dir)}" tabindex="0" role="button" title="Двойной щелчок: открыть сценарий">${rdot(stOfP(p))}<span class="rr-t" data-i18n-skip><b>${esc(p.name)}</b>${p.hook ? `<small>${esc(p.hook)}</small>` : ''}</span>${rslot(p)}</div>`;
// 07.12: ключи разбора нейросеть пишет по-русски на любом языке (main.js TASKS.review); в английском окне показываем их по-английски
const RV_KEYS = { 'Что работает': 'What works', 'Начни с этого': 'Start with this', 'Где': 'Where', 'Почему': 'Why', 'Как поправить': 'How to fix' };
const RV_EN = () => !!(window.KE_I18N && window.KE_I18N.lang === 'en');
function rdyPane(p) {
  const d = PEEK[p.dir], run = busy && busy.kind === 'review' && busy.dir === p.dir, n = weakN(p), k = stOfP(p);
  const st = `<span class="chip rp-st" data-chip>${rdot(k)}${esc(STL[k])}${DOWN}<span class="menu">${STATUS.map(([x, t]) => `<button data-st="${x}" data-sdir="${esc(p.dir)}" class="${x === k ? 'on' : ''}"><span>${rdot(x)}${t}</span></button>`).join('')}</span></span>`;
  const body = !rdyRv ? (d && d.sc ? d.sc.chapters.map((c) => `<section class="rp-ch"><span class="tc">${esc(c.tc)}</span><div><h4>${esc(c.title)}</h4><div class="body">${blocks(c.b)}</div></div></section>`).join('') : '<p class="rp-soft">Читаю сценарий…</p>')
    : run ? wTop(`<span class="dot"></span><span>${esc(brainName())} читает сценарий · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>') + liveBox('review')
    : d && d.rv ? d.rv.sections.map((s) => { const w = /^(Слабое место|Weak spot)/i.test(s.title), t0 = s.title.replace(/^(Слабое место|Weak spot):\s*/i, ''), t = (RV_EN() && RV_KEYS[t0]) || t0;
      const body = RV_EN() ? blocks(s.b).replace(/<strong>(Где|Почему|Как поправить):<\/strong>/g, (m, k) => `<strong>${RV_KEYS[k]}:</strong>`) : blocks(s.b);
      return `<section class="rp-rs${w ? ' weak' : ''}"><h4>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</h4><div class="body">${body}</div></section>`; }).join('') + `${aiErr.review && busy === null && rdySel === p.dir ? `<p class="err">${esc(aiErr.review)}</p>` : ''}<button class="ghost rp-again" data-rrev="${esc(p.dir)}" data-again${busy ? ' disabled' : ''}>Разобрать заново</button>`
    : `<div class="rp-empty"><b>Разбора ещё нет</b><span>Нейросеть прочитает сценарий как зритель: где уйдёт, что непонятно, где затянуто, и как поправить</span>${aiErr.review && rdySel === p.dir ? `<p class="err">${esc(aiErr.review)}</p>` : ''}<button class="main-btn big" data-rrev="${esc(p.dir)}"${busy ? ' disabled' : ''}>Отправить на разбор</button></div>`;
  const still = rdyLastPane === p.dir; rdyLastPane = p.dir;   // та же шторка при перерисовке (звезда, статус, конец разбора): без повторного въезда
  return `<aside class="rpane card${still ? ' still' : ''}" data-d="${esc(p.dir)}" aria-label="Сценарий"><div class="rp-h">${st}<span class="grow"></span><button class="rib" data-del="${esc(p.dir)}" title="Удалить" aria-label="Удалить">${TRASH}</button><button class="rib" data-rx title="Закрыть (Esc)" aria-label="Закрыть">${RIC.x}</button></div>
    <h2 class="rp-t" data-i18n-skip>${esc(p.name)}</h2><div class="rp-m"><span>${[rlen(p), esc(FMT[p.format] || ''), 'утверждён ' + rday(p.approved.at)].filter(Boolean).join(' · ')}</span>${stars(p.approved.rating || 0, p.dir)}</div>
    <div class="rp-b"><button class="ghost" data-rcopy="${esc(p.dir)}">${RIC.copy}Скопировать</button><button class="ghost" data-ropen="${esc(p.dir)}">${RIC.go}Открыть</button></div>
    <div class="seg rp-sw"><button data-rrv="0" aria-pressed="${!rdyRv}">Сценарий</button><button data-rrv="1" aria-pressed="${rdyRv}">Разбор${n ? ' · ' + n : ''}</button></div>
    <div class="rp-body">${body}</div></aside>`;
}
function readyView() {
  const R = H.projects.filter((p) => p.approved), cnt = (k) => R.filter((p) => stOfP(p) === k).length;
  const head = `<header class="rdy-h"><h1>Готовые сценарии</h1>${R.length ? `<span class="rdy-n">${R.length}</span>` : ''}</header>`;
  if (!R.length) return page(head + `<div class="empty card">${tile('clapper')}<b>Пока пусто</b>Открой сценарий, дочитай до конца и нажми «Утвердить»</div>`, '', 'rdy');
  peekAll(R);
  if (rdyTab !== 'all' && !cnt(rdyTab)) store.set('ks-rdy-tab', rdyTab = 'all');
  const byOrd = (a, b) => !!a.ghost - !!b.ghost || ST_ORD.indexOf(stOfP(a)) - ST_ORD.indexOf(stOfP(b)) || b.approved.at - a.approved.at;   // заготовки превью всегда после настоящих
  const L = R.filter((p) => rdyTab === 'all' || stOfP(p) === rdyTab).sort(byOrd);
  const tabs = `<div class="rdy-tabs">${[['all', 'Все', R.length], ...STATUS.map(([k, t]) => [k, t, cnt(k)])].map(([k, t, n]) => `<button data-rtab="${k}" aria-pressed="${rdyTab === k}"${n ? '' : ' disabled'}>${k === 'all' ? '' : rdot(k)}${t}<i>${n}</i></button>`).join('')}</div>`;
  let body, wide = false;
  if (rdyLook === 'board') {   // макет 3: столбцы по статусу
    wide = true;
    body = `<div class="rb3">${ST_ORD.map((k) => { const C = R.filter((p) => stOfP(p) === k).sort(byOrd);
      return `<div class="rb3-c"><div class="rb3-h">${rdot(k)}<b>${esc(STL[k])}</b><i>${C.length}</i></div>${C.map((p) => `<div class="rb3-k card rcard${p.dir === rdySel ? ' on' : ''}" data-rsel="${esc(p.dir)}" tabindex="0" role="button" title="Двойной щелчок: открыть сценарий"><b data-i18n-skip>${esc(p.name)}</b>${p.hook ? `<p data-i18n-skip>${esc(p.hook)}</p>` : ''}<div class="rb3-f">${rslot(p)}</div></div>`).join('') || '<div class="rb3-0">Пусто</div>'}</div>`; }).join('')}</div>`;
  } else if (rdyLook === 'cards') {   // макет 9: первые строки речи на карточке, кнопки словами
    wide = true;
    body = tabs + `<div class="rc9">${L.map((p) => `<div class="rc9-k card rcard${p.dir === rdySel ? ' on' : ''}" data-rsel="${esc(p.dir)}" tabindex="0" role="button" title="Двойной щелчок: открыть сценарий"><div class="rc9-t">${rdot(stOfP(p))}<b data-i18n-skip>${esc(p.name)}</b><span class="grow"></span><span class="rs-len">${rlen(p)}</span></div><p class="rc9-p" data-i18n-skip>${esc(speechOf(p, 3))}</p>
      <div class="rc9-f"><button class="ghost" data-rcopy="${esc(p.dir)}">${RIC.copy}Скопировать</button><button class="ghost" data-rrev="${esc(p.dir)}">${RIC.rev}${weakN(p) ? 'Разбор · ' + weakN(p) : 'На разбор'}</button><span class="grow"></span><button class="ghost" data-ropen="${esc(p.dir)}">Открыть</button></div></div>`).join('')}</div>`;
  } else if (rdyLook === 'focus') {   // макет 6: следующий к съёмке крупно, остальные списком
    const A = R.slice().sort(byOrd), h = A[0];
    body = `<div class="rf6 card rcard" data-rsel="${esc(h.dir)}" title="Двойной щелчок: открыть сценарий"><div class="rf6-l">${rdot(stOfP(h))}${stOfP(h) === 'shoot' ? 'Следующий к съёмке' : esc(STL[stOfP(h)])}</div><h2 data-i18n-skip>${esc(h.name)}</h2>${h.hook ? `<p data-i18n-skip>«${esc(h.hook)}»</p>` : ''}
      <div class="rf6-f"><span class="rs-len">${[rlen(h), esc(FMT[h.format] || '')].filter(Boolean).join(' · ')}</span><span class="grow"></span><button class="ghost" data-rcopy="${esc(h.dir)}">${RIC.copy}Скопировать</button><button class="ghost" data-rrev="${esc(h.dir)}">${RIC.rev}${weakN(h) ? 'Разбор · ' + weakN(h) : 'Отправить на разбор'}</button><button class="ghost" data-ropen="${esc(h.dir)}">${RIC.go}Открыть</button></div></div>`
      + (A.length > 1 ? `<div class="rl card">${A.slice(1).map(rrow).join('')}</div>` : '');
  } else body = tabs + `<div class="rl card">${L.map(rrow).join('')}</div>`;   // макет 10, основной
  const s = rdySel && R.find((p) => p.dir === rdySel);
  if (!s) rdyLastPane = '';
  return `<div class="page solo rdy rdy2${wide ? ' wide' : ''}${s ? ' dr' : ''}${rdyDense ? ' dense' : ''}"><article class="col">${head + body}</article></div>` + (s ? rdyPane(s) : '');
}
// выбор строки и шторка без перерисовки списка: иначе первый щелчок пересоздаёт строку и двойной щелчок не срабатывает
function rdyPaint() {
  const pg = document.querySelector('.page.rdy2'); if (!pg) { render(true); return; }
  const s = rdySel && H.projects.find((p) => p.dir === rdySel && p.approved);
  document.querySelectorAll('[data-rsel]').forEach((e) => e.classList.toggle('on', e.dataset.rsel === rdySel));
  pg.classList.toggle('dr', !!s);
  const old = document.querySelector('.rpane'), html = s ? rdyPane(s) : '';
  if (old && s && old.dataset.d === rdySel) { const t = document.createElement('div'); t.innerHTML = html; old.innerHTML = t.firstElementChild.innerHTML; return; }   // та же шторка: без повторного въезда
  if (old) old.remove();
  if (s) $('#view').insertAdjacentHTML('beforeend', html.replace(' still"', '"')); else rdyLastPane = '';
}
async function rdyOpen(d) {   // открыть сценарий целиком: как щелчок по проекту, сразу на шаг «Сценарий»
  const r = await window.api.open(d); if (!r) { toast('Папка не открылась'); return; }
  remember(); await load(r); await loadHome(); rdySel = ''; cur = 'step:script'; render(false); $('#main').scrollTop = 0;
}
async function rdyReview(d) {   // разбор считает выбранная нейросеть по открытому проекту: сначала делаем его открытым, окно остаётся в «Готовых»
  if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
  rdySel = d; rdyRv = true;
  if (d !== dir) { const r = await window.api.open(d); if (!r) { toast('Папка не открылась'); return; } await load(r); }
  await startAI('review');
}
// 04.12 его выбор B после «„Мой вкус“ я не понимаю… почему туда не попадают сценарии, которые мне понравились?»: страница «Мой стиль».
// Всё, на чём учится нейросеть, в одном месте вкладками: Вкус (хуки кнопками + готовые сценарии звёздами), Голос, О тебе, Правки
let TST = null, STY = null, stTab = store.get('ks-st-tab', 'taste'), stType = store.get('ks-st-type', 'all');
async function loadStyle() {
  STY = window.api.styleGet ? (await window.api.styleGet()) || STY : null;
  BASEL = window.api.baseGet ? (await window.api.baseGet()) || BASEL : null;
  GRW = window.api.growGet ? (await window.api.growGet()) || GRW : null;
}
// 05.12 его «мои установки по стандарту… а человек развивает свой стиль, приложение гибкое… визуально понятно»:
// «Основа» = правила KE Script (его стиль) строками с «Беру / Не моё»; карта сверху: основа → твой голос → свежее, правее главнее
let BASEL = null, GRW = null, ownOpen = false, vFrom = '', ownDraft = '';
const LOCKI = '<svg class="bi" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
// строка правила одним текстом (английское окно переводит его целиком); длинные запертые коротким названием вместо стены текста
const ruleShow = (r) => (/^Формулы-каркасы/.test(r.text) ? 'Формулы-каркасы для сценария: шаблоны, их наполняют твоим случаем и словами'
  : /^Темп чтения/.test(r.text) ? 'Темп чтения 2,2 слова в секунду: по нему считается длина ролика' : r.text.replace(/\*\*/g, ''));
function baseTab() {
  if (!BASEL) return '<p class="st-none">Основа не читается: переустанови KE Script</p>';
  const secs = [...new Set(BASEL.map((r) => r.section))];
  return `<p class="ts-lead">${K.svg('box')}Стиль KE Script по умолчанию. Выключи, что не твоё: нейросеть перестанет так писать. «Мой голос» главнее основы</p>`
    + secs.map((sec) => { const L = BASEL.filter((r) => r.section === sec);
      return `<section class="st-shelf"><h3>${esc(sec)}<i>${L.filter((r) => r.on).length} из ${L.length}</i></h3><div class="st-rows">${L.map((r) => `<div class="card bs${r.on ? '' : ' off'}"><p class="bs-t">${esc(ruleShow(r))}</p>`
        + (r.locked ? `<span class="bs-lk" title="На этом правиле держится окно: пачка хуков, разметка, время">${LOCKI}Нужно для работы</span>`
          : `<div class="seg"><button data-base="${r.id}" data-on="1" aria-pressed="${r.on}">Беру</button><button data-base="${r.id}" data-on="0" aria-pressed="${!r.on}">Не моё</button></div>`) + '</div>').join('')}</div></section>`; }).join('');
}
// замер попадания: доля текста нейросети, которая осталась в утверждённых сценариях (main.js grow-get)
function growLine() {
  const g = GRW, P = (g && g.pts) || [];
  if (!P.length) return `<div class="mp-grow"><b>Попадание в тебя</b><span>Утверди первый сценарий: здесь будет видно, сколько текста нейросети ты оставил без правок</span></div>`;
  const a = P[0].pct, z = P[P.length - 1].pct, bars = P.slice(-12).map((p) => `<i style="transform:scaleY(${Math.max(0.06, p.pct / 100).toFixed(2)})" title="${esc(p.title)}: ${p.pct}%"></i>`).join('');
  return `<div class="mp-grow"><b>Попадание в тебя</b><span>${P.length > 1 ? `${a}% → <em>${z}%</em> текста нейросети без правок, ${P.length} ${plural(P.length, 'сценарий', 'сценария', 'сценариев')}` : `Первый замер: <em>${z}%</em> текста нейросети осталось без правок`}</span>${P.length > 1 ? `<div class="mp-bars" aria-hidden="true">${bars}</div>` : ''}</div>`;
}
let mapOpen = store.get('ks-map-open', '') === '1';
function mapCard() {   // 06.12 аудит: карта одной строкой, пояснение и полная строка попадания по кнопке «?»
  if (!BASEL) return '';   // показ в KE Studio: подставной api без основы
  const g = GRW || {}, b = BASEL || [], on = b.filter((r) => !r.locked && r.on).length, all = b.filter((r) => !r.locked).length, fresh = (V && V.since) || 0;
  const P = g.pts || [];
  const box = (tab, t, n) => `<button class="mp" data-st-tab="${tab}"><small>${t}</small><b>${n}</b></button>`;
  const ar = '<span class="mp-ar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  return `<div class="card st-map${mapOpen ? ' open' : ''}"><div class="mp-top"><div class="mp-row">${box('base', 'Основа KE', on + (on < all ? ` <s>из ${all}</s>` : ''))}${ar}${box('voice', 'Мой голос', g.rules || 0)}${ar}${box('edits', 'Свежее', fresh)}</div>`
    + `<span class="mp-hit"><b>Попадание в тебя</b>${P.length ? `<em>${P[P.length - 1].pct}%</em>` : '<span>пока нет</span>'}</span><button class="mp-q" data-map-q aria-expanded="${mapOpen}" title="Как это работает" aria-label="Как это работает">?</button></div>`
    + (mapOpen ? `<p class="mp-cap">Дальше по стрелке = главнее. Ты правишь тексты и оцениваешь хуки: это ложится в «Свежее». Накопится 10, KE Script предложит перенести в голос</p>${growLine()}` : '') + '</div>';
}
// вставка своих текстов (новичку без сценариев и без папки заметок): до 5 текстов, разделитель = пустая строка «---»
function ownBox() {
  return `<div class="card own"><p class="own-h">Вставь свои сценарии, посты или расшифровки роликов. Можно несколько: раздели их строкой из трёх минусов</p>
    <textarea id="own-t" rows="7" placeholder="Твой текст, от 200 знаков">${esc(ownDraft)}</textarea>
    <div class="v-acts"><button class="ghost" id="own-file">${SI.folder}Из файлов</button><button class="ghost" id="own-x">Отмена</button><button class="main-btn" id="own-go">Изучить</button></div></div>`;
}
async function loadTaste() { TST = window.api.tasteGet ? (await window.api.tasteGet()) || TST : null; await loadStyle(); }
const SHELF = [['good', 'Лучшее', 'trophy', 'Нейросеть пишет в эту сторону, но не копирует'], ['ok', 'Средне', 'gauge', 'Пойдёт, но не цепляет: нейросеть ищет сильнее'], ['bad', 'Не повторять', 'ban', 'Нейросеть не повторяет ни фраз, ни приёмов']];
// звёзды готового сценария = полка: 4–5 «Лучшее», 3 «Средне», 1–2 «Не повторять» (main.js shelfOf то же самое)
const shelfOf = (r) => (r >= 4 ? 'good' : r === 3 ? 'ok' : r >= 1 ? 'bad' : '');
const STYPES = [['all', 'Всё'], ['hook', 'Хуки'], ['script', 'Сценарии']];
function tasteItems() {
  const hk = ((TST && TST.items) || []).map((x, i) => ({ ...x, i }));
  const sc = H.projects.filter((p) => p.approved && shelfOf(p.approved.rating || 0)).map((p) => ({ kind: 'script', mark: shelfOf(p.approved.rating), text: p.hook || p.name, p }));
  return [...hk, ...sc];
}
function tasteRow(x) {
  if (x.kind === 'script') {
    const r = x.p.approved.rating;
    return `<div class="ts card ts-sc" data-open="${esc(x.p.dir)}" tabindex="0" role="button"><p class="ts-t" data-i18n-skip>«${esc(x.text)}»</p>
      <div class="ts-f"><span class="ts-m"><b class="ts-k">Сценарий</b><span>·</span><span data-i18n-skip>${esc(x.p.name)}</span><span>·</span><span>${dmy(x.p.approved.at)}</span></span><span class="grow"></span><span class="ts-why">Полка по звёздам</span>${stars(r, x.p.dir)}</div></div>`;
  }
  const day = String(x.at || '').slice(8, 10) + '.' + String(x.at || '').slice(5, 7);
  return `<div class="ts card" data-ti="${x.i}"><p class="ts-t" data-i18n-skip>«${esc(x.text)}»</p>
    <div class="ts-f"><span class="ts-m"><b class="ts-k">Хук</b><span>·</span><span data-i18n-skip>${esc(x.project || '')}</span><span>·</span><span>${day}</span>${x.taken ? '<b class="ts-tk">Взял в сценарий</b>' : ''}</span>
    <span class="grow"></span><div class="seg rate" role="group" aria-label="Полка">${SHELF.map(([k, t]) => `<button data-tmv="${k}" aria-pressed="${x.mark === k}">${t}</button>`).join('')}</div><button class="del" data-tdel title="Убрать с полки" aria-label="Убрать с полки">${TRASH}</button></div></div>`;
}
function tasteTab() {
  if (TST && TST.err) return `<div class="empty card">${tile('alert')}<b>Полки не читаются</b>${esc(RATE_ERR.broken)}</div>`;
  const all = tasteItems();
  if (!all.length) return `<div class="empty card">${tile('target')}<b>Пока пусто</b>Оценивай хуки кнопками «Нравится», «Пойдёт», «Не то» и ставь звёзды готовым сценариям: всё ляжет сюда${window.api.exampleOpen ? '<br><br><button class="main-btn" data-example>Открыть пример</button>' : ''}</div>`;
  const I = all.filter((x) => stType === 'all' || x.kind === stType);
  const types = `<div class="seg st-types" role="group" aria-label="Что показать">${STYPES.map(([k, t]) => `<button data-st-type="${k}" aria-pressed="${stType === k}">${t}</button>`).join('')}</div>`;
  return types + SHELF.map(([k, t, ic, lead]) => {
    const L = I.filter((x) => x.mark === k).reverse();
    return `<section class="st-shelf"><h3>${K.svg(ic)}${t}<i>${L.length}</i><span>${lead}</span></h3>${L.length ? `<div class="tss">${L.map(tasteRow).join('')}</div>` : '<p class="st-none">Пока ничего</p>'}</section>`;
  }).join('');
}
const listCard = (L) => `<div class="card st-list" data-i18n-skip>${L.map((r) => `<div class="st-rule">${esc(r)}</div>`).join('')}</div>`;
function tasteView() {
  const m = STY || { voice: [], about: [], edits: [], nEdits: 0 }, s = S || { brains: {} };
  const T = [['taste', 'Вкус', tasteItems().length], ['voice', 'Голос', m.voice.length], ['about', 'О тебе', m.about.length], ['edits', 'Правки', m.nEdits], ...(BASEL ? [['base', 'Основа', BASEL.filter((r) => !r.locked && r.on).length]] : [])];
  if (!T.some(([k]) => k === stTab)) stTab = 'taste';
  const map = mapCard();
  const head = '<header class="head"><h1>Мой стиль</h1><div class="w-meta">Всё, на чём учится нейросеть. Она читает это перед каждым текстом, всё можно поправить или убрать</div></header>' + map;
  const tabs = `<div class="seg rdy-tabs">${T.map(([k, t, n]) => `<button data-st-tab="${k}" aria-pressed="${stTab === k}">${t}<i>${n}</i></button>`).join('')}</div>`;
  let body;
  if (stTab === 'taste') body = `<p class="ts-lead">${K.svg('target')}Что ты оценил: хуки кнопками, готовые сценарии звёздами</p>` + tasteTab();
  else if (stTab === 'voice') body = `<p class="ts-lead">${K.svg('chat')}Как ты пишешь. Одна строка = одно правило, нейросеть ставит их выше основы</p><div class="st-rows">${voiceRows(s)}${ownRow()}</div>`
    + (ownOpen ? ownBox() : '')
    + (m.voice.length ? listCard(m.voice) : `<div class="empty card">${tile('chat')}<b>Голоса пока нет</b>Вставь пару своих текстов в «Мои тексты», подключи папку заметок во вкладке «О тебе» или просто правь сценарии: голос соберётся сам</div>`);
  else if (stTab === 'base') body = baseTab();
  else if (stTab === 'about') body = `<p class="ts-lead">${K.svg('idcard')}Факты о тебе: нейросеть берёт их отсюда и не придумывает своих</p><div class="st-rows">${mindRow(s)}${row(SI.me, 'О тебе', s.about ? 'Кто ты и что делаешь: нейросеть берёт факты отсюда' : 'Напиши, кто ты и что делаешь, иначе нейросеть будет додумывать', `<button class="ghost" id="about">${s.about ? 'Открыть' : 'Заполнить'}</button>`)}</div>`
    + (m.about.length ? listCard(m.about) : '');
  else body = `<p class="ts-lead">${K.svg('pencil')}Что ты поправил за нейросетью. Свежие правки главнее старых правил</p>`
    + (m.edits.length ? `<div class="st-eds">${m.edits.map((e) => `<div class="card st-ed"><div class="st-ed-h"><span data-i18n-skip>${esc(e.where)}</span><span>${esc(e.at.slice(8, 10) + '.' + e.at.slice(5, 7))}</span></div><div class="cl-ex"><div class="was"><span>Нейросеть</span><p data-i18n-skip>${esc(String(e.was).replace(/^#+\s*(?:\d+:\d+\s+)?/, ''))}</p></div><div class="now"><span>Ты</span><p data-i18n-skip>${esc(String(e.now).replace(/^#+\s*(?:\d+:\d+\s+)?/, ''))}</p></div></div></div>`).join('')}</div>`
      : `<div class="empty card">${tile('pencil')}<b>Правок пока нет</b>Щёлкни по любому абзацу сценария и поправь: нейросеть запомнит, как ты пишешь</div>`);
  return page(head + tabs + body.replace(/Твой голос/g, 'Мой голос'), '', 'tst');
}
// выводы разбора с примером «нейросеть → ты»; в учёбу только отмеченные и только по его кнопке (04.12 круг 2)
let cOff = new Set();
function lessonsBox(cmp) {
  const I = P.lessonsOf(cmp.raw), taken = proj && proj.compareTaken, k = I.filter((_x, i) => !cOff.has(i)).length;
  const on = (i) => (taken ? taken.ids.includes(i) : !cOff.has(i));
  const q = (s) => esc(s.replace(/^Например:\s*/i, ''));
  const item = (x, i) => `<div class="cl${on(i) ? ' on' : ''}${taken ? ' done' : ''}"${taken ? '' : ` data-cl="${i}" role="checkbox" aria-checked="${on(i)}" tabindex="0"`}>
      <div class="cl-h"><span class="ck"></span><b data-i18n-skip>${esc(x.title)}</b></div>${x.why ? `<p class="cl-why" data-i18n-skip>${esc(x.why)}</p>` : ''}
      ${x.rule ? `<p class="cl-rule"><span>Правило</span><em data-i18n-skip>${esc(x.rule)}</em></p>` : ''}
      ${x.was || x.now ? `<div class="cl-ex">${x.was ? `<div class="was"><span>Нейросеть</span><p data-i18n-skip>${q(x.was)}</p></div>` : ''}${x.now ? `<div class="now"><span>${/^Например:/i.test(x.now) ? 'По правилу, пример' : 'Ты'}</span><p data-i18n-skip>${q(x.now)}</p></div>` : ''}</div>` : ''}</div>`;
  const old = I.length && !I.some((x) => x.was || x.now);
  const foot = taken ? `<p class="cmp-note">${taken.ids.length ? `Взято в учёбу: ${taken.ids.length} из ${I.length}. Нейросеть пишет так в следующих сценариях, а повторяющееся предложит в «Твой голос»` : 'Не взял в учёбу: нейросеть эти выводы не использует'} <button class="lnk" data-cedit>Изменить</button></p>`
    : `<div class="v-acts"><button class="main-btn" data-ctake${k ? '' : ' disabled'}>Взять в учёбу</button><button class="ghost" data-cskip>Не брать</button></div>`;
  return `<section class="card cmp-ai"><div class="cmp-top"><h2>Что ты поменял</h2><button class="ghost" data-ai="compare"${busy ? ' disabled' : ''}>Разобрать заново</button></div>
    ${taken ? '' : '<p class="cmp-lead">Отметь, что взять в учёбу: так нейросеть будет писать следующие сценарии</p>'}
    ${old ? '<p class="cmp-lead">У этого разбора нет примеров: он сделан до обновления. Нажми «Разобрать заново»</p>' : ''}
    <div class="cls">${I.map(item).join('')}</div>${foot}</section>`;
}
// 04.12 его «сравнить версию нейросети и мою… почему, что использовал… чтобы в следующих улучшаться»: разница словами + разбор нейросети
function compareView() {
  const sc = fileOf('сценарий.md'), cmp = fileOf('сравнение.md');
  const head = `<header class="head"><h1>Твой сценарий и вариант нейросети</h1><div class="w-meta">Что ты поменял в тексте нейросети и что из этого взять в учёбу</div></header>`;
  if (!AIT || !sc) return page(head + '<div class="empty card"><b>Не с чем сравнить</b>Вариант нейросети сохраняется с этого обновления, у этого сценария его нет</div>');
  const L = P.diff(AIT, sc.raw), s = P.diffStats(L), pct = s.same + s.cut ? Math.round((s.same / (s.same + s.cut)) * 100) : 0;
  const st = (b, t) => `<div class="st"><b>${esc(b)}</b><span>${esc(t)}</span></div>`;
  const run = busy && busy.kind === 'compare' && busy.dir === dir;
  const ai = run ? wTop(`<span class="dot"></span><span>${esc(brainName())} разбирает разницу · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>') + liveBox('compare')
    : cmp ? lessonsBox(cmp)
    : `<div class="empty-step"><p>Нейросеть посмотрит на разницу и объяснит, что ты поменял и чем так лучше, с примером к каждому выводу. Что взять в учёбу, решишь сам.</p>${aiErr.compare ? `<p class="err">${esc(aiErr.compare)}</p>` : ''}<button class="main-btn big" data-ai="compare"${busy ? ' disabled' : ''}>Разобрать, что я поменял</button></div>`;  const seg = ([k, x]) => (k === '=' ? esc(x) : `<${k === '-' ? 'del' : 'ins'}>${esc(x)}</${k === '-' ? 'del' : 'ins'}>`);
  const line = (l) => { const t = l.map((x) => x[1]).join(' '), h = /^## /.test(t); return h ? `<h3>${l.map((x) => [x[0], x[1].replace(/^## /, '')]).map(seg).join(' ')}</h3>` : `<p${/^\[/.test(t) ? ' class="cue-l"' : ''}>${l.map(seg).join(' ')}</p>`; };
  return page(head + `<div class="stats cmp-st">${st(pct + '%', 'Осталось от нейросети')}${st('−' + s.cut, 'Слов убрал')}${st('+' + s.add, 'Слов дописал')}</div>` + ai
    + `<details class="cmp-all"><summary>Весь текст с правками: убранное зачёркнуто, твоё подсвечено</summary><div class="rd card cmp" data-i18n-skip>${L.map(line).join('')}</div></details>`);
}
async function startAI(kind) {
  if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
  busy = { kind, t: Date.now(), live: '', dir, title: proj ? proj.title : '' }; delete aiErr[kind]; if (kind === 'compare') cOff = new Set(); render(true);
  clearInterval(tick); tick = setInterval(() => document.querySelectorAll('.el').forEach((e) => { e.textContent = mmss(since()); }), 1000);
  // 04.12 баги: ошибка внутри main (папку удалили, нет места на диске) раньше оставляла «Пишет…» навсегда
  const r = await Promise.resolve(window.api.ai(kind, window.KE_I18N ? window.KE_I18N.lang : 'ru')).catch((e) => ({ ok: false, why: 'Нейросеть остановилась с ошибкой: ' + String((e && e.message) || e).replace(/^Error invoking remote method '\w+': (Error: )?/, '').slice(0, 160) }))
    || { ok: false, why: 'KE Script работает в KE Studio Pro' };
  const was = busy; busy = null; clearInterval(tick);
  if (!r.ok) aiErr[kind] = r.why; else { await load(); if (kind === 'review') await loadHome(); toast('Готово: ' + r.file.replace('.md', '') + (was.dir !== dir ? ' в «' + was.title + '»' : '')); }
  render(true);
}
window.api.onAiLive((d) => {
  if (!busy || busy.kind !== d.kind || busy.dir !== dir) return;
  busy.live = d.text;
  const el = $('#live'); if (!el) return;
  // 06.12 его слова: «оказываешься снизу всего этого текста, происходит рывок вверх, когда карточка уже готова». Окно за текстом
  // больше не едет: читаешь с начала, пока нейросеть пишет, и готовый сценарий встаёт на том же месте. Листать вниз можно самому
  el.classList.remove('empty-live'); el.innerHTML = liveFmt(d.text);
});
function projectView() {
  const step = cur.slice(5), idea = fileOf('идея.md'), hooks = fileOf('хуки.md'), sc = fileOf('сценарий.md');
  if (step === 'script' && sc && sc.kind === 'lesson') { TOP += proj.approved ? readyBar() : aiBar('script'); return lessonView(sc); }
  if (step === 'compare') return compareView();
  if (step === 'shoot' && sc && sc.kind === 'lesson') return todoView();
  const head = `<header class="head"><h1 data-i18n-skip>${esc(proj.title)}</h1><div class="w-meta">${esc(FMT[proj.format] || '')}</div></header>`;
  EDF = (step === 'hooks' ? hooks : step === 'idea' || !step ? idea : null)?.name || '';
  if (step === 'hooks' && hooks) {
    const S = hooks.sections;
    return page(head + aiBar('hooks') + (!proj.example && !MK.some(Boolean) && window.api.rate ? `<p class="hk-tip">${K.svg('target')}<span>Отметь, что нравится, а что нет: следующие хуки будут ближе к тебе. «Взять» отправит хук в сценарий</span></p>` : '') + (hooks.lead.length ? `<div class="pick">${blocks(hooks.lead)}</div>` : '') + `<div class="hks">${S.map((s, j) => `<div class="hk card${proj.hook === j ? ' taken' : ''}${MK[j] ? ' m-' + MK[j] : ''}"><div class="hk-top"><span class="hk-type"><b>${j + 1}</b>${esc(s.title || 'Хук')}</span><span class="grow"></span>${rateSeg(j)}<button class="ghost" data-take="${j}">${proj.hook === j ? 'Взят в сценарий' : 'Взять'}</button></div><div class="body">${blocks(s.b)}</div></div>`).join('')}</div>`);
  }
  if (step === 'hooks') return page(head + stub('hooks', 'Хуки придумает нейросеть', '5 вариантов по твоим правилам: 2 ясных, 2 с интригой, 1 горячий. Выберешь один, он уйдёт в сценарий.'));
  if (step === 'script') return page(head + stub('script', 'Сценарий соберёт нейросеть', (proj.format === 'yt' ? 'YouTube: хук, главы с хронометражем, что на экране, где нужна твоя история.' : 'Reels: хук, тело, концовка, что на экране. В среднем около минуты.') + (Number.isInteger(proj.hook) ? ' Начнёт со взятого хука.' : '')));
  if (step === 'shoot') return page(head + '<div class="empty card"><b>Сначала сценарий</b>Когда он будет, здесь появится всё, что нужно от тебя перед съёмкой.</div>');
  return page(head + `<section class="ch card"><div class="ch-head plain"><div><div class="tc">Идея</div><h2>Твоими словами</h2></div></div><div class="body">${idea ? blocks(idea.lead.concat(...idea.sections.map((s) => s.b))) : '<p>Файла идея.md нет</p>'}</div></section>` + actBtns('data-step'));
}
function docView(d) {
  EDF = d.name;
  const col = `<header class="head"><div class="eyebrow"><span>Заметка</span><span>·</span><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button></div><h1${edH(d.at, '# ')}>${esc(d.title)}</h1></header>
  ${d.lead.length ? `<section class="ch card"><div class="body">${blocks(d.lead)}</div></section>` : ''}
  ${d.sections.map((s, j) => `<section class="ch card" id="c${j}"><div class="ch-head">${tile(K.pick(s.title, 'doc'))}<div><h2${edH(s.at, '## ')}>${esc(s.title)}</h2></div></div><div class="body">${blocks(s.b)}</div></section>`).join('')}`;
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
  if (ED) { ED.later = true; return; }   // идёт правка: перерисовка (нейросеть, файл, галочка) подождёт, иначе текст в поле пропадёт
  const top = $('#main').scrollTop;
  EDF = '';
  document.body.classList.toggle('locked', !PRO);
  if (!PRO) { $('#view').innerHTML = lockView(); $('#nav').innerHTML = ''; return; }
  const free = FREE(cur);
  if (!free && proj && !cur.startsWith('step:')) cur = firstStep();
  if (!free && !proj && cur.startsWith('step:')) cur = '';
  TOP = !free && proj ? stepsBar() + guideCard() : '';
  document.body.classList.toggle('at-home', cur === 'home');
  document.body.classList.toggle('at-set', cur === 'settings');
  if (cur === 'home') $('#view').innerHTML = homeView();
  else if (cur === 'settings') { $('#view').innerHTML = settingsView(); pzFit(); }
  else if (cur === 'ready') { const sc = (document.querySelector('.rpane') || {}).scrollTop || 0; $('#view').innerHTML = readyView(); const np = document.querySelector('.rpane.still'); if (np) np.scrollTop = sc; }
  else if (cur === 'taste') $('#view').innerHTML = tasteView();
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
  document.body.classList.toggle('can-ed', !!(EDF && window.api.save));   // показ в KE Studio и на сайте: подставной api без сохранения
  $('#main').style.scrollBehavior = 'auto';
  $('#main').scrollTop = keepScroll ? top : 0;
  $('#main').style.scrollBehavior = '';
  sizeTimeline();
  markToc();
  document.body.classList.toggle('no-read', !document.querySelector('.ch[id^="c"]'));   // «Только речь» есть смысл только у сценария с главами
  if (cur === 'home') { const t = $('#idea'); if (t && !keepScroll) t.focus(); growIdea(); }
}
// 04.12 круг 2, его слова: «вернуться… как в браузере… боковую кнопку на мышке»: своя история переходов (вид + проект).
// Назад и вперёд: боковые кнопки мыши (окну приходит и команда Windows, и щелчок 4/5 кнопкой: второй за 300 мс отбрасываем), Alt+← и Alt+→
let backS = [], fwdS = [], navT = 0, traveling = false;
const here = () => ({ dir: proj ? dir : '', cur });
function remember() {
  if (traveling) return;
  const h = here(), l = backS[backS.length - 1];
  if (!l || l.dir !== h.dir || l.cur !== h.cur) backS.push(h);
  if (backS.length > 60) backS.shift();
  fwdS = [];
}
async function travel(dirn) {
  if (Date.now() - navT < 300 || PRO === false) return;
  navT = Date.now();
  if (ED) edClose(true);
  if (saving) await saving;
  const from = dirn < 0 ? backS : fwdS, to = dirn < 0 ? fwdS : backS, was = here();
  while (from.length) {
    const h = from.pop();
    const free = FREE(h.cur);
    if (h.dir && h.dir !== dir && !free) { const r = await window.api.open(h.dir); if (!r) continue; await load(r); }   // проект удалили: шаг дальше
    to.push(was);
    traveling = true;
    try { cur = h.cur; await loadFree(cur); render(false); } finally { traveling = false; }
    return;
  }
}
document.addEventListener('mousedown', (e) => { if (e.button === 3 || e.button === 4) e.preventDefault(); });
document.addEventListener('mouseup', (e) => { if (e.button === 3 || e.button === 4) { e.preventDefault(); travel(e.button === 3 ? -1 : 1); } });
if (window.api.onNav) window.api.onNav((d) => travel(d));
document.addEventListener('keydown', (e) => { if (e.altKey && !e.ctrlKey && !e.target.closest('input, textarea') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); travel(e.key === 'ArrowLeft' ? -1 : 1); } });
function go(id, ch) {
  if (id && id !== cur) { remember(); cur = id; render(false); }
  if (FREE(id)) loadFree(id).then(() => cur === id && render(true));
  if (ch !== undefined && ch !== '') document.getElementById('c' + ch)?.scrollIntoView({ block: 'start' });
}

let toastT;
function toast(t, act) {   // act {label, fn}: кнопка в подсказке («Вернуть»), подсказка держится дольше
  const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT);
  if (act) { const b = document.createElement('button'); b.className = 't-act'; b.textContent = act.label; b.onclick = () => { el.hidden = true; act.fn(); }; el.append(b); }
  el.classList.toggle('has-act', !!act);
  toastT = setTimeout(() => { el.hidden = true; }, act ? 7000 : 2200);
}

// ---- правка текста прямо в окне ----
// 04.12 его слова: «дать возможность редактирования текста… настолько удобным, чтобы мне самому хотелось делать и читать там сценарии».
// Как в Notion: щёлкнул по абзацу, он стал полем тем же шрифтом на том же месте; ушёл с него (или Ctrl+Enter) = записано в .md,
// Esc = отмена. В поле видны строки файла как есть: метки [ЭКРАН: …] тоже правятся. Пустой абзац = удалён
let ED = null, EDF = '';
// курсор туда, куда щёлкнул: текст абзаца до точки щелчка (edPrefix), потом те же слова в строках файла (edAt)
function edPrefix(el, x, y) {
  try {
    const r = document.caretRangeFromPoint(x, y); if (!r || !el.contains(r.startContainer)) return '';
    const pre = document.createRange(); pre.setStart(el, 0); pre.setEnd(r.startContainer, r.startOffset);
    return pre.toString().replace(/\s+/g, ' ');
  } catch { return ''; }
}
function edAt(src, t) {   // shortcut: ищет по последним словам, правка с разметкой ** внутри них даст конец абзаца
  const flat = src.replace(/\s+/g, ' ');
  for (const n of [24, 12, 6]) { const tail = t.slice(-n).trimStart(); if (tail.length < 3) continue; const i = flat.lastIndexOf(tail); if (i >= 0) return i + tail.length; }
  return src.length;
}
function edSrc(el, d) {   // строки блока в файле без решёток заголовка
  const [a, b] = el.dataset.ed.split('-').map(Number);
  let pre = el.dataset.pre || '', src = P.srcOf(d.raw, a, b);
  if (pre && !src.startsWith(pre)) pre = (src.match(/^#+\s+/) || [''])[0];
  return { a, b, pre, src: src.slice(pre.length) };
}
function edOpen(el, x, y, t0) {
  const d = docs.find((z) => z.name === EDF);
  if (!d || !window.api.save) return;
  const { a, b, pre, src } = edSrc(el, d);
  const at = edAt(src, t0 ?? edPrefix(el, x, y));   // до того, как абзац спрячется под полем
  const ta = document.createElement('textarea'), cs = getComputedStyle(el);
  ta.className = 'ed' + (pre ? ' ed-h' : ''); ta.value = src; ta.spellcheck = true; ta.rows = 1;   // по умолчанию 2 строки: заголовок вставал выше себя
  for (const k of ['fontSize', 'fontWeight', 'lineHeight', 'fontFamily', 'letterSpacing', 'color']) ta.style[k] = cs[k];
  const same = [...el.parentElement.querySelectorAll(`[data-ed="${a}-${b}"]`)];   // абзац и строки «Экран» под ним = одни строки файла
  same.forEach((x) => { x.hidden = true; });
  same[0].before(ta);
  ED = { d, a, b, pre, src, ta, same, mtime: d.mtime, raw0: d.raw };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
  grow(); ta.addEventListener('input', grow);
  ta.focus({ preventScroll: true });
  ta.setSelectionRange(at, at);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); edClose(false); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || pre)) { e.preventDefault(); edClose(true); }   // заголовок в одну строку: Enter = готово
  });
  // ушёл в другое окно (Alt+Tab, Dictator) = поле остаётся открытым; закрывает только щелчок или клавиша внутри окна
  ta.addEventListener('blur', () => { if (document.hasFocus()) edClose(true); });
}
// Щелчок мимо поля: сначала уходит фокус (mousedown), поле пишется, а окно перерисовывается только после того, как кнопку отпустили:
// иначе клик по соседнему абзацу, оглавлению или кнопке терялся (проверено настоящей мышью 04.12)
let saving = null, btnDown = false;
document.addEventListener('mousedown', () => { btnDown = true; }, true);
document.addEventListener('mouseup', () => { btnDown = false; }, true);
const afterClick = () => new Promise((r) => {
  if (!btnDown) return r();
  const t = setTimeout(r, 3000);
  document.addEventListener('mouseup', () => setTimeout(() => { clearTimeout(t); r(); }, 0), { once: true, capture: true });   // click идёт сразу за mouseup
});
async function edClick(el, x, y) {
  if (!saving) { if (!ED && EDF) edOpen(el, x, y); return; }
  // щёлкнул по другому блоку, пока прежний пишется: блок ищем по его строкам со сдвигом от правки (высота поля и абзаца разная)
  const [a, b] = el.dataset.ed.split('-').map(Number), t = edPrefix(el, x, y);   // строки и слова берём со старой разметки, пока она на экране
  const done = await saving;
  if (!done || ED) return;
  const sh = (n) => (n > done.b ? n + done.delta : n);
  const el2 = document.querySelector(`[data-ed="${sh(a)}-${sh(b)}"]`);
  if (el2) edOpen(el2, x, y, t);
}
function edClose(save) {
  if (!ED) return saving;
  saving = edSave(save).finally(() => { saving = null; });
  return saving;
}
async function edSave(save) {   // -> {b, delta}: где кончилась правка и на сколько строк сдвинулся файл ниже неё; null = файл перечитан
  const e = ED; ED = null;
  const val = e.ta.value.replace(/\s+$/, '');
  let res = { b: e.b, delta: 0 };
  if (save && e.pre && !val.trim() && /^## \d/.test(e.pre) && scriptOf(e.d)) toast('Чтобы убрать главу целиком, нажми корзину справа от её названия');
  if (save && val !== e.src.replace(/\s+$/, '') && !(e.pre && !val.trim())) {   // пустой заголовок не пишем: глава слилась бы с соседней
    const text = retimeOf(e.d, P.replaceLines(e.d.raw, e.a, e.b, e.pre ? e.pre + val.replace(/\s*\n\s*/g, ' ') : val));
    const r = await Promise.resolve(window.api.save(e.d.name, text, e.mtime, { was: e.src, now: val })).catch(() => null);   // «было → стало»: нейросеть учится на его правках
    if (r && r.ok) { res.delta = text.split(/\r?\n/).length - e.d.raw.split(/\r?\n/).length; Object.assign(e.d, P.parse(text, e.d.name), { raw: text, mtime: r.mtime }); docs = docs.map((z) => (z.name === e.d.name ? e.d : z)); }   // файл перечитался, пока поле было открыто: в списке другой объект, а эхо своей записи не должно давать «Обновлено»
    else {
      try { await navigator.clipboard.writeText(val); } catch {}   // правку не теряем: она в буфере
      toast((r && r.why ? r.why : 'Не сохранилось') + '. Твой текст в буфере, Ctrl+V');
      if (r && r.stale) e.later = true;
    }
  }
  if (e.later) { await load(); res = null; }
  await afterClick();
  if (!res || res.delta || e.d.raw !== e.raw0) render(true);
  else { e.ta.remove(); e.same.forEach((x) => { x.hidden = false; }); }   // ничего не поменял: без перерисовки, иначе сбивалась прокрутка от щелчка по оглавлению
  return res;
}

// время глав и «Длина» сценария проекта пересчитываются после каждой правки (parse.js retime): опора = текст нейросети, нет его = текст до правки
const retimeOf = (d, text) => (scriptOf(d) ? P.retime(text, AIT || d.raw, !!AIT) : text);
// 04.12 его «раздел «Картинка и звук»… не нужен… удалить я его не могу»: корзина у названия главы. Глава уходит целиком
// (заголовок, текст, «Экран»), время пересчитывается, в подсказке «Вернуть» на случай промаха
async function chDel(j) {
  if (saving) await saving;   // абзац ещё пишется: строки и время файла сдвинутся, главу берём из свежего текста
  if (ED) return;
  const d = docs.find((z) => z.name === 'сценарий.md'), c = d && d.chapters[j];
  if (!c || !scriptOf(d)) return;
  const L = d.raw.split(/\r?\n/), nx = L.findIndex((l, i) => i > c.at && /^## /.test(l)), end = (nx < 0 ? L.length : nx) - 1;
  const was = P.srcOf(d.raw, c.at, end).trim(), raw0 = d.raw, dir0 = dir;
  const text = retimeOf(d, P.replaceLines(d.raw, c.at, end, ''));
  const r = await Promise.resolve(window.api.save(d.name, text, d.mtime, { was, now: '' })).catch(() => null);   // удалил главу = урок нейросети
  if (!r || !r.ok) { toast(r && r.why ? r.why : 'Не удалилось'); if (r && r.stale) { await load(); render(true); } return; }
  Object.assign(d, P.parse(text, d.name), { raw: text, mtime: r.mtime });
  render(true);
  // shortcut: «Вернуть» возвращает текст, но урок «удалил главу» в _правки.md остаётся; если начнёт мешать, писать обратную правку
  toast(`Глава «${c.title}» удалена, время пересчитано`, { label: 'Вернуть', fn: async () => {
    // только тот же проект и только если файл с удаления не менялся: иначе затёрли бы его свежую правку или чужой сценарий
    const d2 = dir === dir0 && docs.find((z) => z.name === 'сценарий.md' && z.raw === text && z.mtime === r.mtime);
    const r2 = d2 && await Promise.resolve(window.api.save(d2.name, raw0, d2.mtime)).catch(() => null);
    if (r2 && r2.ok) { Object.assign(d2, P.parse(raw0, d2.name), { raw: raw0, mtime: r2.mtime }); render(true); toast('Глава вернулась'); } else toast('Не вернулось: файл уже поменялся');
  } });
}

// ---- события ----
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]');
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Скопировано'; setTimeout(() => { c.textContent = 'Скопировать'; }, 1500); } catch { toast('Не скопировалось: выдели текст и Ctrl+C'); } return; }
  // «Готовые» (06.12): копия, разбор, открыть, шторка. Раньше выбора строки: кнопки лежат внутри неё
  const rc = e.target.closest('[data-rcopy]');
  if (rc) { const d = PEEK[rc.dataset.rcopy] && PEEK[rc.dataset.rcopy].sc; if (!d) { toast('Сценарий ещё читается'); return; }
    try { await navigator.clipboard.writeText(P.copyText(d, false, window.KE_I18N && window.KE_I18N.lang === 'en')); toast('Скопировал сценарий по блокам'); } catch { toast('Не скопировалось: выдели текст и Ctrl+C'); } return; }
  const rr = e.target.closest('[data-rrev]');
  if (rr) { const d = rr.dataset.rrev; if (PEEK[d] && PEEK[d].rv && rr.dataset.again === undefined) { rdySel = d; rdyRv = true; rdyPaint(); } else rdyReview(d); return; }
  const ro = e.target.closest('[data-ropen]');
  if (ro) { rdyOpen(ro.dataset.ropen); return; }
  if (e.target.closest('[data-rx]')) { rdySel = ''; rdyPaint(); return; }
  const rv = e.target.closest('[data-rrv]');
  if (rv) { rdyRv = rv.dataset.rrv === '1'; rdyPaint(); return; }
  const rs = e.target.closest('[data-rsel]');
  if (rs) { if (rdySel !== rs.dataset.rsel) rdyRv = false; rdySel = rs.dataset.rsel; rdyPaint(); return; }
  if (e.target.closest('[data-copy-sc]')) {   // 06.12 «Скопировать» в готовом сценарии: простой текст по блокам (parse.js copyText)
    const sc = fileOf('сценарий.md'), b = e.target.closest('[data-copy-sc]');
    if (!sc || sc.kind !== 'lesson') { toast('Сценария нет'); return; }
    try { await navigator.clipboard.writeText(P.copyText(sc, mode === 'speech', window.KE_I18N && window.KE_I18N.lang === 'en')); b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать'; }, 1500); toast(mode === 'speech' ? 'Скопировал только речь' : 'Скопировал весь сценарий по блокам'); }
    catch { toast('Не скопировалось: выдели текст и Ctrl+C'); }
    return;
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) { window.api.edit(ed.dataset.edit); return; }
  const stt = e.target.closest('[data-st-tab], [data-st-type]');
  if (stt) { if (stt.dataset.stTab) store.set('ks-st-tab', stTab = stt.dataset.stTab); else store.set('ks-st-type', stType = stt.dataset.stType); render(true); return; }
  if (e.target.closest('[data-st-voice]')) { store.set('ks-st-tab', stTab = 'voice'); go('taste'); return; }
  const md = e.target.closest('[data-mode]');
  if (md) { mode = md.dataset.mode; prefs(); return; }
  const gd = e.target.closest('[data-guide]');
  if (gd) { go(gd.dataset.guide); $('#main').scrollTop = 0; return; }
  if (e.target.closest('[data-example]')) { openExample(); return; }
  const tm = e.target.closest('[data-tmv], [data-tdel]');
  if (tm) { const x = TST && TST.items[+tm.closest('[data-ti]').dataset.ti], mark = tm.dataset.tmv || null;
    if (!x || x.mark === mark) return;
    const r = await window.api.tasteSet(x.dir, x.text, mark);
    if (r && r.items) {
      TST = { items: r.items }; if (proj) await load(); render(true);   // load: оценки и «Взять» у хуков открытого проекта
      const back = r.gone && window.api.tasteRestore ? { label: 'Вернуть', fn: async () => { const b = await window.api.tasteRestore(r.gone); if (b && b.items) { TST = { items: b.items }; if (proj) await load(); render(true); } else toast(RATE_ERR[b && b.err] || RATE_ERR.write); } } : undefined;
      toast(mark ? 'Переложил в «' + SHELF.find(([k]) => k === mark)[1] + '»' : 'Убрал с полки', back); }
    else toast(RATE_ERR[r && r.err] || RATE_ERR.write);
    return; }
  const rt = e.target.closest('[data-rtab], [data-rlook]');
  if (rt) { if (rt.dataset.rtab) store.set('ks-rdy-tab', rdyTab = rt.dataset.rtab); else store.set('ks-rdy-look', rdyLook = rt.dataset.rlook); render(true); const f = document.querySelector(rt.dataset.rtab ? `[data-rtab="${rt.dataset.rtab}"]` : `[data-rlook="${rt.dataset.rlook}"]`); if (f) f.focus({ preventScroll: true }); return; }
  const cl = e.target.closest('[data-cl]');
  if (cl) { const i = +cl.dataset.cl; cOff.has(i) ? cOff.delete(i) : cOff.add(i); render(true); const f = document.querySelector(`[data-cl="${i}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (e.target.closest('[data-cedit]')) { const t = proj.compareTaken, n = P.lessonsOf((fileOf('сравнение.md') || {}).raw).length; cOff = new Set([...Array(n).keys()].filter((i) => !t.ids.includes(i))); proj.compareTaken = null; render(true); return; }   // передумал: выбор снова открыт, прежний отмечен
  if (e.target.closest('[data-ctake], [data-cskip]')) {
    if (!window.api.compareTake) return;
    const n = P.lessonsOf((fileOf('сравнение.md') || {}).raw).length, ids = e.target.closest('[data-ctake]') ? [...Array(n).keys()].filter((i) => !cOff.has(i)) : [];
    const r = await window.api.compareTake(ids);
    if (!r) { toast(r === false ? 'Не получилось: открой проект ещё раз' : 'Нужен KE Studio Pro'); return; }
    proj.compareTaken = r; cOff = new Set();
    toast(ids.length ? `Взял в учёбу: ${ids.length} ${plural(ids.length, 'вывод', 'вывода', 'выводов')}` : 'Не взял в учёбу');
    render(true); return;
  }  const cd = e.target.closest('[data-chdel]');
  if (cd) { chDel(+cd.dataset.chdel); return; }
  // готовые: звёзды (та же звезда ещё раз = без оценки), статус, утвердить и вернуть в работу. Без Pro main отдаёт null
  const sr = e.target.closest('[data-star], [data-st], [data-approve], [data-approve-off]');
  if (sr) {
    if (!window.api.readySet) return;   // показ в KE Studio: подставной api
    const d0 = sr.dataset.sdir || dir, p0 = H.projects.find((x) => x.dir === d0), a0 = (p0 && p0.approved) || (proj && d0 === dir && proj.approved) || {};
    if (sr.dataset.approve !== undefined && saving) await saving;   // последняя правка абзаца сначала записывается
    const patch = sr.dataset.star ? { rating: a0.rating === +sr.dataset.star ? 0 : +sr.dataset.star } : sr.dataset.st ? { status: sr.dataset.st } : { approve: sr.dataset.approve !== undefined };
    const r = await window.api.readySet(d0, patch);
    if (!r) { toast(r === false ? 'Не получилось: открой проект ещё раз' : 'Нужен KE Studio Pro'); return; }
    const a = r.off ? undefined : r;
    if (p0) p0.approved = a;
    if (proj && d0 === dir) proj.approved = a;
    if ('approve' in patch) { await loadHome(); toast(a ? 'Утверждён: теперь он в «Готовых сценариях»' : 'Вернул в работу: он снова в «Недавних»'); }
    render(true); return;
  }
  // правка на месте: не по ссылке и кнопке, и не когда он выделил текст мышью, чтобы скопировать
  const pe = e.target.closest('[data-ed]');
  if (pe && !e.target.closest('a, button, input, label, textarea') && document.getSelection().isCollapsed && document.body.classList.contains('can-ed')) { edClick(pe, e.clientX, e.clientY); return; }
  const w = e.target.closest('[data-win]');
  if (w) { window.api.win(w.dataset.win); return; }
  if (e.target.closest('#folder, #pick2')) { const r = await window.api.pick(); if (r) { await load(r); await loadHome(); cur = ''; render(false); toast('Открыта папка: ' + r.dir.split(/[\\/]/).pop()); } return; }
  const dl = e.target.closest('[data-del]');
  if (dl) {
    const gone = dl.dataset.del, r = window.api.trash ? await window.api.trash(gone, window.KE_I18N ? window.KE_I18N.lang : 'ru') : null;   // показ в KE Studio: без удаления
    if (r && r.ok) { await loadHome(); if (proj && gone === dir) { await load(); cur = cur === 'ready' ? 'ready' : 'home'; render(false); } else if (cur === 'ready') render(true); else nav(); toast('Удалено: проект в Корзине'); }   // открытый удалили: забываем его, иначе шаги вели в пустую папку
    else if (r && r.why) toast(r.why);
    return;
  }
  const o = e.target.closest('[data-open]');
  if (o) { const r = await window.api.open(o.dataset.open); if (r) { remember(); await load(r); await loadHome(); cur = ''; render(false); } else toast('Папка не открылась'); return; }
  const f = e.target.closest('[data-fmt]');
  if (f) { store.set('ks-fmt', f.dataset.fmt); chipPick(f, FMT[f.dataset.fmt]); return; }
  if (e.target.closest('#mic')) { mic(); return; }
  const pk = e.target.closest('[data-pick]');
  if (pk) { store.set('ks-act', pk.dataset.pick); chipPick(pk, ACT_T[pk.dataset.pick]); return; }
  const ch = e.target.closest('[data-chip]');
  document.querySelectorAll('.chip.open').forEach((c) => c !== ch && c.classList.remove('open'));
  if (ch && !e.target.closest('.menu')) { ch.classList.toggle('open'); return; }
  if (e.target.closest('#start')) {   // «Начать»: проект из идеи, сразу пишет выбранное
    const idea = $('#idea').value.trim(), act = actOf();
    if (!idea) { $('#idea').focus(); toast('Сначала напиши или надиктуй идею'); return; }
    // 04.12 баги: двойной клик или зажатый Ctrl+Enter делали два проекта; пока нейросеть пишет другой, проект создавался без работы
    if (starting) return;
    if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
    starting = true;
    try {   // флаг держим, пока startAI не поставит busy (он ставит его сразу): иначе автоповтор Ctrl+Enter успевал между ними
      const r = await Promise.resolve(window.api.newProject({ idea, format: store.get('ks-fmt', 'reels'), action: act })).catch(() => null);
      if (!r || !r.ok) { toast(r ? r.why : 'Нужен KE Studio Pro'); return; }
      store.set('ks-draft', '');
      remember(); await load(r.read); await loadHome();
      cur = 'step:' + act; render(false);
      startAI(act);
    } finally { starting = false; }
    return;
  }
  const br = e.target.closest('[data-brain]');
  if (br) { if (await window.api.setBrain(br.dataset.brain)) { await loadSet(); render(true); toast('Теперь пишет ' + brainName()); } return; }
  const dn = e.target.closest('[data-rdense]');
  if (dn) { store.set('ks-rdy-dense', rdyDense = dn.dataset.rdense === '1'); render(true); return; }
  const stb = e.target.closest('[data-set-tab]');
  if (stb) { store.set('ks-set-tab', setTab = stb.dataset.setTab); render(false); return; }
  const th = e.target.closest('[data-theme-set]');
  if (th) { setTheme(th.dataset.themeSet); render(true); return; }
  const ic = e.target.closest('[data-icon-set]');
  if (ic) { setIcon(ic.dataset.iconSet, true); render(true); return; }
  const sz = e.target.closest('[data-size]');
  if (sz) { fs = +sz.dataset.size; prefs(); document.querySelectorAll('[data-size]').forEach((b) => b.setAttribute('aria-pressed', b === sz)); pzFit(); return; }
  if (e.target.closest('#voice')) { await window.api.voiceOpen(); await loadSet(); render(true); return; }
  const bs = e.target.closest('[data-base]');
  if (bs) { const on = bs.dataset.on === '1', r = BASEL && BASEL.find((x) => x.id === bs.dataset.base);
    if (!r || r.on === on || !window.api.baseSet) return;
    if (!(await window.api.baseSet(r.id, on))) { toast('Не записалось: папка проектов недоступна'); return; }
    await loadStyle(); render(true); toast(on ? 'Включил: нейросеть снова так пишет' : 'Выключил: нейросеть больше так не пишет'); return; }
  if (e.target.closest('#own-open')) { ownOpen = true; render(true); const t = $('#own-t'); if (t) t.focus(); return; }
  if (e.target.closest('#own-x')) { ownOpen = false; render(true); return; }
  if (e.target.closest('#own-dir')) { window.api.ownFolder(); return; }
  if (e.target.closest('#own-file')) { const L = window.api.ownPick ? await window.api.ownPick() : null; const t = $('#own-t');
    if (L && L.length && t) { t.value = ownDraft = [t.value.trim(), ...L.map((x) => x.trim())].filter(Boolean).join('\n\n---\n\n'); toast(`Добавил ${L.length} ${plural(L.length, 'файл', 'файла', 'файлов')}`); } return; }
  const vrun = async (from, call, okMsg, noMsg) => {
    if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
    vFrom = from; voiceT = Date.now(); render(true);
    clearInterval(voiceTick); voiceTick = setInterval(() => document.querySelectorAll('.vel').forEach((x) => { x.textContent = mmss(Math.round((Date.now() - voiceT) / 1000)); }), 1000);
    const r = await Promise.resolve(call()).catch((er) => ({ ok: false, why: String((er && er.message) || er).slice(0, 160) })) || { ok: false, why: 'Нужен KE Studio Pro' };
    voiceT = 0; vFrom = ''; clearInterval(voiceTick); vOff = new Set();
    toast(!r.ok ? r.why : r.changes ? okMsg : noMsg);
    await loadSet(); render(true); return r;
  };
  const lang = () => (window.KE_I18N ? window.KE_I18N.lang : 'ru');
  if (e.target.closest('#v-check')) { vrun('edits', () => window.api.voiceCheck(lang()), 'Готово: посмотри, что поменялось', 'Голос не изменился: правила те же'); return; }
  if (e.target.closest('#v-compress')) { vrun('compress', () => window.api.voiceCompress(), 'Готово: отметь, что сжать', 'Сжимать нечего: повторов нет'); return; }
  if (e.target.closest('#own-go')) {
    const T = ($('#own-t') || { value: '' }).value.split(/^\s*---\s*$/m).map((x) => x.trim()).filter(Boolean);
    if (!T.some((x) => x.length >= 200)) { toast('Нужен хотя бы один текст от 200 знаков'); return; }
    ownOpen = false;
    const r = await vrun('texts', () => window.api.ownLearn(T, lang()), 'Готово: отметь, что про тебя', 'Тексты сохранил, новых правил не нашёл: голос и так похож');
    if (r && r.ok) ownDraft = ''; else if (r) { ownOpen = true; render(true); }   // не вышло: вставка на месте (ownDraft), можно нажать ещё раз
    return;
  }
  const vc = e.target.closest('[data-vch]');
  if (vc) { const id = +vc.dataset.vch; vOff.has(id) ? vOff.delete(id) : vOff.add(id); render(true); return; }
  if (e.target.closest('#v-apply, #v-skip, #v-later')) {
    const ids = e.target.closest('#v-apply') && V && V.pending ? V.pending.changes.filter((c) => !vOff.has(c.id)).map((c) => c.id) : [];
    const r = await window.api.voiceApply(ids);
    if (!r) { toast('Нужен KE Studio Pro'); return; }
    if (e.target.closest('#v-later')) { await loadV(); render(true); toast('Напомню после следующих 10 правок'); return; }
    toast(r.applied ? `Голос обновлён: ${r.applied} ${plural(r.applied, 'изменение', 'изменения', 'изменений')}. Прежний лежит в истории` + (r.skipped ? `, ${r.skipped} не нашёл в файле: ты его уже поправил` : '') : r.skipped ? 'Этих правил в файле уже нет: ты его поправил сам' : 'Оставил голос как есть');
    await loadSet(); render(true); return;
  }
  if (e.target.closest('#v-hist')) { vHist = !vHist; render(true); return; }
  const vh = e.target.closest('[data-vh-open], [data-vh-back]');
  if (vh) {
    if (vh.dataset.vhOpen) { window.api.voiceHistOpen(vh.dataset.vhOpen); return; }
    const r = await window.api.voiceRestore(vh.dataset.vhBack) || {};
    toast(r.ok ? 'Вернул голос от ' + vh.closest('.row').querySelector('b').textContent + '. Нынешний лежит в истории' : r.why || 'Нужен KE Studio Pro');
    await loadSet(); render(true); return;
  }
  if (e.target.closest('#mind-pick')) { if (!window.api.mindPick) return; const r = await window.api.mindPick(); if (r && !r.ok && r.why) toast(r.why); if (r && r.ok) toast('Подключил «' + r.name + '»: нейросеть будет искать в нём по теме'); await loadSet(); render(true); return; }
  if (e.target.closest('#mind-off')) { await window.api.mindOff(); await loadSet(); render(true); toast('Мозг отключён'); return; }
  if (e.target.closest('#mind-build')) {
    if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
    mindT = Date.now(); render(true);
    clearInterval(mindTick); mindTick = setInterval(() => document.querySelectorAll('.mel').forEach((x) => { x.textContent = mmss(Math.round((Date.now() - mindT) / 1000)); }), 1000);
    const r = await Promise.resolve(window.api.mindBuild(window.KE_I18N ? window.KE_I18N.lang : 'ru')).catch((er) => ({ ok: false, why: String((er && er.message) || er).slice(0, 160) })) || { ok: false, why: 'Нужен KE Studio Pro' };
    mindT = 0; clearInterval(mindTick);
    toast(r.ok ? 'Готово: «О тебе» и «Твой голос» собраны из мозга. Проверь их' : r.why);
    await loadSet(); render(true); return;
  }
  if (e.target.closest('#about')) { if (window.api.aboutOpen) await window.api.aboutOpen(); await loadSet(); render(true); return; }
  if (e.target.closest('#root')) { window.api.rootOpen(); return; }
  const abt = e.target.closest('[data-about]');
  if (abt) { const d = document.querySelector('details.about'); if (d) { d.open = !d.open; abt.setAttribute('aria-expanded', String(d.open)); } return; }
  if (e.target.closest('[data-map-q]')) { mapOpen = !mapOpen; store.set('ks-map-open', mapOpen ? '1' : ''); render(true); return; }
  if (e.target.closest('#studio')) { if (!(window.api.studioOpen && await window.api.studioOpen())) toast('KE Studio на этом компьютере не нашлась. Открыл сайт, где её скачать'); return; }
  if (e.target.closest('#recheck')) { PRO = !!(await window.api.pro()); if (PRO) await boot(); else toast('Pro на этом компьютере пока нет'); return; }
  const ai = e.target.closest('[data-ai]');
  if (ai) { startAI(ai.dataset.ai); return; }
  if (e.target.closest('[data-ai-stop]')) { window.api.aiStop(); return; }
  const s = e.target.closest('[data-step]');
  if (s) { go('step:' + s.dataset.step); return; }
  const ra = e.target.closest('[data-rate]');
  // правка хука ещё пишется (щёлкнул по кнопке прямо из поля): ждём, иначе оценка ушла бы со старым временем файла = «Хуки поменялись»
  if (ra) { if (saving) await saving; const j = +ra.dataset.rate, k = MK[j] === ra.dataset.mark ? null : ra.dataset.mark, hf = fileOf('хуки.md'), r = await window.api.rate(j, k, hf ? hf.mtime : 0);
    if (r && r.marks) { MK = r.marks; if ('hook' in r) proj.hook = r.hook; render(true); const f = document.querySelector(`[data-rate="${j}"][data-mark="${ra.dataset.mark}"]`); if (f) f.focus({ preventScroll: true }); }
    else if (r && r.err === 'stale') { toast('Хуки поменялись, пока ты смотрел. Показал новые, оцени ещё раз'); await load(); }
    else toast(RATE_ERR[r && r.err] || RATE_ERR.write);
    return; }
  const tk = e.target.closest('[data-take]');
  if (tk) { if (saving) await saving; const j = +tk.dataset.take, v = proj.hook === j ? null : j, r = await window.api.projSet({ hook: v }); if (r) { proj.hook = v; if (r.marks) MK = r.marks; render(true); } return; }
  if (e.target.closest('[data-reveal]')) { window.api.reveal(); return; }
  const g = e.target.closest('[data-go], [data-ch]');
  // правка ещё пишется: окно перерисуется и собьёт прокрутку, поэтому к главе едем после записи (сразу после перерисовки Chromium её глотал)
  if (g) { e.preventDefault(); if (saving && g.dataset.ch && !g.dataset.go) saving.then(() => setTimeout(() => go(undefined, g.dataset.ch), 30)); else go(g.dataset.go, g.dataset.ch); }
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
// 04.12 баги: запись помним переменной, а не классом кнопки: «Новая идея» или уход в настройки во время записи
// перерисовывали кнопку без записи, следующий клик путал старт и стоп, а текст без поля терялся
let dict = null, micOn = false, micWait = false;   // dict {pre, post}: текст поля до и после курсора на момент старта
// 06.12 вечер: микрофон есть и в строке «Попросить» (его слова: «кнопочку микрофона, чтобы я просто мог наговорить, что поправить»).
// micTo = куда идёт запись: 'idea' (поле идеи) или 'ask' (строка «Попросить»); кнопка и поле берутся по нему
let micTo = 'idea';
const micBtn = () => $(micTo === 'ask' ? '#ask-mic' : '#mic'), micField = () => $(micTo === 'ask' ? '#ask-in' : '#idea');
const micMark = (on) => { for (const id of ['#mic', '#ask-mic']) { const m = $(id); if (m) { const mine = on && m === micBtn(); m.classList.toggle('rec', mine); m.title = mine ? 'Остановить' : id === '#mic' ? 'Надиктовать' : 'Наговорить просьбу'; } } };
const hint = (t) => { if (micTo === 'ask') { askIn.setAttribute('placeholder', /^Нажми и говори$/.test(t) ? (askUsed ? '' : 'Попроси: короче, жёстче, убери мат, добавь факт о себе') : t); return; } const h = $('#mic-hint'); if (h) h.textContent = t; };
// показ в KE Studio (demo-script.js, грузится раньше): его сброс «как было» забывает и запись, раньше хватало снять класс кнопки
if (window.KE_DEMO_RESET) { const r0 = window.KE_DEMO_RESET; window.KE_DEMO_RESET = (...a) => { dict = null; micOn = false; micTo = 'idea'; return r0(...a); }; }
async function mic(to = 'idea') {
  if (micWait) return;   // двойной клик: второй toggle выключал только что начатую запись
  if (micOn && to !== micTo) { toast('Сначала закончи запись в другом поле'); return; }
  micTo = to;
  const ta = micField(), on = !micOn; if (!ta) return;
  ta.focus();
  const pre = ta.value.slice(0, ta.selectionStart), post = ta.value.slice(ta.selectionEnd);
  micWait = true;
  const r = await Promise.resolve(window.api.dictate()).catch(() => null).finally(() => { micWait = false; });
  if (r && r.starting) {   // Dictator не был запущен (или закрылся посреди записи): прежнюю запись забываем
    dict = null; micOn = false; micMark(false);
    hint('Запускаю Dictator. Нажми микрофон ещё раз через пару секунд'); if (micTo === 'ask') toast('Запускаю Dictator. Нажми микрофон ещё раз через пару секунд'); return;
  }
  if (!r || !r.ok) { toast('Не нашёл диктовщик Dictator. Поставь его в KE Studio, вкладка «Инструменты»'); return; }
  if (on && r.live) dict = { pre, post };
  micOn = on;
  micMark(on);
  hint(on ? 'Слушаю. Нажми ещё раз, чтобы закончить' : 'Распознаю…');
  if (!on && dict) { const d0 = dict; setTimeout(() => { if (dict === d0) { dict = null; hint('Dictator не прислал текст. Нажми микрофон и скажи ещё раз'); } }, 45000); }   // done потерялся: не висим вечно
  if (!on && !r.live) setTimeout(() => { if (!micOn) hint('Нажми и говори'); }, 4000);
}
window.api.onDictateLive((d) => {
  if (!dict) return;
  if (!dict.session) dict.session = d.session; else if (d.session !== dict.session) return;   // только своя запись
  const sep = dict.pre && !/\s$/.test(dict.pre) && d.text ? ' ' : '';
  const val = dict.pre + sep + d.text + dict.post;
  if (micTo !== 'ask') store.set('ks-draft', val);   // поля нет (ушёл в настройки): текст ждёт в черновике
  const ta = micField();
  if (ta) { ta.value = val; const at = (dict.pre + sep + d.text).length; ta.setSelectionRange(at, at); ta.classList.toggle('live', d.state === 'recording');
    if (micTo === 'ask') { askGrow(); askReady(); askSync(); askTouch(); } else growIdea(); }
  if (d.state === 'transcribing') hint('Дописываю точный текст…');
  if (d.state === 'done' || d.state === 'cancelled') { dict = null; micOn = false; micMark(false); hint('Нажми и говори'); }
});
// 04.12 поле идеи пустым низкое (его «пропорционально»), под длинный текст растёт до ~10 строк, дальше прокрутка внутри
const growIdea = () => { const t = $('#idea'); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 300) + 'px'; };
document.addEventListener('input', (e) => { if (e.target.id === 'idea') { store.set('ks-draft', e.target.value); growIdea(); } else if (e.target.id === 'own-t') ownDraft = e.target.value; });   // own-t: вставка своих текстов переживает перерисовку окна
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.k; if (!k) return;
  if (e.target.checked) done[k] = 1; else delete done[k];
  store.set('ks-done', done);
  e.target.closest('.todo').classList.toggle('done', e.target.checked);
  render(true);
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || (e.key === ' ' && e.target.matches && e.target.matches('[data-cl], .rcard'))) && e.target.matches && e.target.matches('.rcard, [data-cl]')) { e.preventDefault(); e.target.click(); return; }   // строка «Готовых» и вывод разбора с клавиатуры
  if (e.target.id === 'idea' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#start') && $('#start').click(); return; }
  if (e.target.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey || proj) return;
  const L = lessons(), i = L.findIndex((d) => d.name === cur);
  if (i < 0) return;
  if (e.key === 'ArrowRight' && L[i + 1]) go(L[i + 1].name);
  if (e.key === 'ArrowLeft' && L[i - 1]) go(L[i - 1].name);
});

let mode = store.get('ks-mode', 'all'), fs = store.get('ks-fs3', 17);
function prefs() {
  document.body.classList.toggle('speech', mode === 'speech');
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mode === 'speech') === (mode === 'speech'))));
  document.documentElement.style.setProperty('--fs', fs + 'px');
  document.body.classList.add('ic-tile');
  store.set('ks-mode', mode); store.set('ks-fs3', fs);
}
// 04.12 его слова: «слева панель… задвинулась влево, и при этом… карточка… идеально в центре»: кнопка в шапке и Ctrl+B,
// панель уезжает влево, колонка текста встаёт по центру всего окна. Выбор помним
function setSide(off) {
  document.body.classList.toggle('side-off', off); store.set('ks-side-off', off);
  const b = $('#side-tg'), t = off ? 'Показать панель' : 'Скрыть панель';
  b.title = t + ' (Ctrl+B)'; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(off));
}
const toggleSide = () => { document.body.classList.add('side-anim'); setSide(!document.body.classList.contains('side-off')); };
$('#side-tg').onclick = toggleSide;
// двойной щелчок по готовому сценарию открывает его целиком (его слова 06.12: «полного открытия сценария по двойному клику»); Esc закрывает шторку
document.addEventListener('dblclick', (e) => { const r = e.target.closest('[data-rsel]'); if (r && !e.target.closest('button')) rdyOpen(r.dataset.rsel); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur === 'ready' && rdySel && !e.target.closest('input, textarea')) { rdySel = ''; rdyPaint(); } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyB') { e.preventDefault(); toggleSide(); } });
setSide(store.get('ks-side-off', false));

document.body.classList.add('os-' + window.api.platform);

// файл поменялся на диске: перечитать и остаться на том же месте
window.api.onChanged(async () => {
  const before = new Map(docs.map((d) => [d.name, d.mtime])), had = proj;
  await load();
  // 04.12 баги: открытый проект удалили в Проводнике: раньше пустая «В папке нет сценариев» и мёртвая строка в «Недавних»
  if (had && !proj) { await loadHome(); if (!FREE(cur) || cur === 'home') { cur = 'home'; render(false); } else if (cur === 'settings') nav(); else render(true); toast('Проект удалён с диска'); return; }
  const changed = docs.find((d) => before.get(d.name) !== d.mtime);
  if (FREE(cur)) return;   // на старте ничего не дёргаем: он печатает идею
  if (!changed && docs.length === before.size) return;   // эхо своей же правки в окне: файл уже показан, лишняя перерисовка сбивала бы щелчки
  render(true);
  askFxRun();
  if (changed) toast('Обновлено: ' + changed.name.replace(/\.md$/i, ''));
});
// 06.12 вечер, его слова: «не просто бац… прошлое удалилось, и новое появилось… с красивой анимацией: текст так пропадает, как-то
// интересно, и на месте него появляется другой». После «Беру» правка ложится в файл, окно перерисовывается, и на месте нового текста:
// прежний текст (призрак поверх) растворяется вверх с размытием, новый проявляется слева направо из размытия, под ним секунду держится
// мягкая подсветка, чтобы было видно, где поменялось. Место правки плавно подъезжает в середину окна, если его не видно
let askFx = null;
const fxPlain = (s) => String(s || '').replace(/\[[^\]]*\]/g, ' ').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
function askFxRun() {
  const fx = askFx; askFx = null;
  if (!fx || Date.now() - fx.at > 8000 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const blocks = [...document.querySelectorAll('#view .rd p, #view .rd h2, #view .rd li, #view .ch p, #view .ch h2, #view .hook-t, #view .rd-b')];
  const hits = [];
  for (const c of fx.items) {
    const key = fxPlain(c.now).slice(0, 28); if (key.length < 6) continue;
    const el = blocks.find((x) => fxPlain(x.textContent).includes(key)); if (el && !hits.some((h) => h.el === el)) hits.push({ el, c });
  }
  if (!hits.length) return;
  // место правки должно быть видно: над строкой «Попросить» и её ответом (они закрывают низ окна), иначе анимация шла бы под карточкой.
  // Не видно: сначала плавно подъезжаем так, чтобы правка встала в середину свободной части окна, и только потом меняем текст
  const m = $('#main'), mr = m.getBoundingClientRect(), wrap = askDock.querySelector('.ask-wrap').getBoundingClientRect(), r = hits[0].el.getBoundingClientRect();
  const top = mr.top + 40, bottom = Math.max(top + 120, Math.min(mr.bottom, wrap.top) - 24), hidden = r.top < top || r.bottom > bottom;
  if (hidden) m.scrollBy({ top: (r.top + r.height / 2) - (top + bottom) / 2, behavior: 'smooth' });
  const base = hidden ? 420 : 0;
  hits.forEach(({ el, c }, n) => {
    const delay = base + n * 140;
    if (c.was) {
      const g = document.createElement('div'), cs = getComputedStyle(el);
      g.className = 'fx-ghost'; g.textContent = fxPlain(c.was);
      Object.assign(g.style, { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', font: cs.font, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, animationDelay: delay + 'ms' });
      (el.offsetParent || el.parentElement).appendChild(g);
      setTimeout(() => g.remove(), 900 + delay);
    }
    el.style.animationDelay = `${delay + (c.was ? 220 : 0)}ms, ${delay + (c.was ? 220 : 0)}ms`;
    el.classList.add('fx-in');
    setTimeout(() => { el.classList.remove('fx-in'); el.style.animationDelay = ''; }, 2800 + delay);
  });
}


// ---- «Попросить» (05.12, его выбор «А: строка»): строка внизу экрана, знает, где ты. Ответ нейросети = коротко + карточки
// «было → стало» с «Беру / Не надо»; без его «Беру» ничего не меняется (main.js ask / ask-apply)
const ASK_UP = '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
let askRes = null, askT = 0, askTick = null, askLastK = '';
function askWhere() {
  if (!PRO || !window.api.ask || cur === 'home' || cur === 'settings' || !cur) return null;
  if (cur === 'step:script') { const ch = document.querySelector('.toc [data-toc].on'); return { k: 'script', t: 'Сценарий', ch: ch ? ch.textContent.replace(/^\s*[\d:]+\s*/, '').trim() : '', s: ['Короче', 'Концовку жёстче', 'Почему такой хук?'] }; }
  if (cur === 'step:hooks') return { k: 'hooks', t: 'Хуки', s: fileOf('хуки.md') ? ['Ещё 5 хуков', 'Без вопросов в хуках', 'Какой хук сильнее?'] : [] };
  if (cur === 'step:idea') return { k: 'idea', t: 'Идея', s: ['Сделай мысль чётче', 'Чего не хватает для ролика?'] };
  if (cur === 'taste') {
    if (stTab === 'about') return { k: 'about', t: 'Мой стиль · О тебе', s: ['Что ты обо мне знаешь?', 'Добавь факт обо мне'] };
    if (stTab === 'voice') return { k: 'voice', t: 'Мой стиль · Голос', s: ['Пиши без мата', 'Перестань начинать с вопроса'] };
    if (stTab === 'base') return { k: 'base', t: 'Мой стиль · Основа', s: ['Почему ты пишешь на «ты»?'] };
    return { k: 'style', t: 'Мой стиль', s: ['Пиши короче, как я'] };
  }
  if (cur.startsWith('step:') || cur === 'ready') return { k: 'other', t: cur === 'ready' ? 'Готовые сценарии' : 'Проект', s: [] };
  return null;
}
const askDock = document.createElement('div');
askDock.className = 'ask-dock';
askDock.innerHTML = `<div class="ask-wrap"><div class="ask-slot"></div><div class="ask-sug"></div>
  <div class="ask-bar" title="Попросить нейросеть (Ctrl+K)"><img class="ask-logo" alt=""><textarea id="ask-in" rows="1" placeholder="Попроси: короче, жёстче, убери мат, добавь факт о себе" aria-label="Попросить нейросеть" autocomplete="off"></textarea>
  <button class="ask-mic" id="ask-mic" title="Наговорить просьбу" aria-label="Наговорить просьбу">${MIC}</button>
  <button class="ask-go" id="ask-go" title="Отправить (Enter)" aria-label="Отправить" disabled>${ASK_UP}</button></div></div>`;
$('#main').append(askDock);
const askIn = $('#ask-in'), askSlot = askDock.querySelector('.ask-slot'), askSug = askDock.querySelector('.ask-sug'), askLogo = askDock.querySelector('.ask-logo');
// 06.12 круг 2, его слова: «много мусора… должно пропадать после того, как ты уже один раз написал»: примеры в поле и кнопки-подсказки живут до первого запроса
let askUsed = store.get('ks-ask-used', '') === '1';
if (askUsed) askIn.setAttribute('placeholder', '');
// 06.12 его слова: «нажимаешь, и оно разворачивается, либо сворачивается через время»: в покое кнопка, по щелчку или Ctrl+K строка с подсказками;
// ушёл из неё с пустым полем и без ответа: через 2,5 с снова кнопка
let askFold = 0;
function askShut() { if (askDock.contains(document.activeElement) || askIn.value.trim() || askSlot.innerHTML || askT) return; askDock.classList.remove('open'); askDock.querySelector('.ask-bar').setAttribute('title', window.KE_I18N && window.KE_I18N.lang === 'en' ? 'Ask the AI (Ctrl+K)' : 'Попросить нейросеть (Ctrl+K)'); }
// 06.12 круг 3, его слова: «сворачиваться должно гораздо дольше… сам подумай» и «свернуть по повторному нажатию на иконку»:
// сама сворачивается через 10 с покоя (хватает дочитать и вернуться к полю), сразу: по значку и по Esc. Набранный текст при этом остаётся в поле
// 06.12 вечер, его слова: «он не должен пропадать вообще… пока ты мышкой двигаешь или что-то печатаешь… только после минуты полного
// бездействия»: строка открыта, пока он что-то делает где угодно в окне (мышь, клавиши, колесо, диктовка); минуту ничего = сворачивается.
// Набранный текст, ответ с карточками и идущий запрос держат её открытой и дольше. Сразу свернуть: значок нейросети или Esc
const ASK_IDLE = 60000;
let askAct = Date.now();
const askTouch = () => { askAct = Date.now(); };
for (const ev of ['mousemove', 'mousedown', 'keydown', 'wheel', 'input', 'touchstart']) document.addEventListener(ev, askTouch, { capture: true, passive: true });
const askArm = askTouch;
setInterval(() => {
  if (!askDock.classList.contains('open') || micOn || Date.now() - askAct < ASK_IDLE) return;
  if (askIn.value.trim() || askSlot.innerHTML || askT) return;
  askFoldNow();
}, 1000);
const askFoldNow = () => { clearTimeout(askFold); if (askDock.contains(document.activeElement)) document.activeElement.blur(); clearTimeout(askFold); askDock.classList.remove('open'); askDock.querySelector('.ask-bar').setAttribute('title', window.KE_I18N && window.KE_I18N.lang === 'en' ? 'Ask the AI (Ctrl+K)' : 'Попросить нейросеть (Ctrl+K)'); };
askDock.addEventListener('focusin', () => { askTouch(); clearTimeout(askFold); askDock.classList.add('open'); askDock.querySelector('.ask-bar').removeAttribute('title'); });
askDock.querySelector('.ask-bar').addEventListener('click', (e) => { if (e.target.closest('.ask-logo') && askDock.classList.contains('open')) { askFoldNow(); return; } if (!e.target.closest('button')) { askTouch(); askDock.classList.add('open'); askIn.focus(); askGrow(); } });   // open сразу, не только по фокусу: в окне без фокуса событие фокуса не приходит
function askSync() {
  const w = askWhere();
  document.body.classList.toggle('ask-off', !w);
  if (!w) return;
  // 06.12 круг 2, его слова: «меняет свой размер… рваным кажется… иконку антигравити или модель, которая у тебя выбрана, а не сценарий и хуки»:
  // на кнопке знак выбранной нейросети, экран и глава только подсказкой при наведении: ширина одна на всех вкладках
  const lg = LOGO[brainKey()] || LOGO.claude; if (askLogo.getAttribute('src') !== lg) askLogo.setAttribute('src', lg);
  askIn.title = w.t + (w.ch ? ' · ' + w.ch : '');   // где нейросеть будет править: подсказка при наведении на поле
  const key = w.k + '|' + (proj ? dir : '');
  if (key !== askLastK) { askLastK = key; askSug.innerHTML = w.s.map((s) => `<button>${esc(s)}</button>`).join(''); if (!askT) { askRes = null; askSlot.innerHTML = ''; } }
  askSug.hidden = askUsed || !!askSlot.innerHTML || !!askIn.value.trim();
  // 06.12 его слова: строка «перемещается, и это выглядит очень дешево»: больше не подгоняем под колонку вкладки, она на одном месте (CSS .ask-wrap)
}
setInterval(askSync, 400);
const askReady = () => { $('#ask-go').disabled = !askIn.value.trim() || !!askT; };
// поле растёт под длинную просьбу (он наговаривает доработки на полсценария): до ~5 строк, дальше прокрутка внутри
// 06.12 вечер, его скриншот («строка стала двойной, огромной, всё поплыло»): высота считалась, пока строка ещё раскрывалась и была узкой,
// подсказка переносилась и поле запоминало высоту на 5 строк. Пустое поле всегда в одну строку; с текстом высота по тексту и только в
// раскрытой строке, после раскрытия пересчёт; кнопки и значок уходят к низу (tall), только когда текста больше строки
const askGrow = () => {
  const bar = askDock.querySelector('.ask-bar');
  if (!askIn.value || !askDock.classList.contains('open')) { askIn.style.height = ''; bar.classList.remove('tall'); return; }
  askIn.style.height = 'auto'; const h = Math.min(askIn.scrollHeight, 116);
  askIn.style.height = h > 34 ? h + 'px' : ''; bar.classList.toggle('tall', h > 40);
};
askDock.querySelector('.ask-bar').addEventListener('transitionend', (e) => { if (e.propertyName === 'width') askGrow(); });
askIn.addEventListener('input', () => { askReady(); askSync(); askGrow(); });
$('#ask-mic').addEventListener('mousedown', (e) => e.preventDefault());   // курсор остаётся в поле: старый Dictator вставляет текст туда сам
$('#ask-mic').addEventListener('click', () => { askDock.classList.add('open'); mic('ask'); });
askIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && askIn.value.trim()) { e.preventDefault(); askSend(askIn.value.trim()); } if (e.key === 'Escape') askFoldNow(); });   // 06.12 проверка выпуска 45: Esc только сворачивает, набранное и карточки остаются (закрыть ответ: ×)
$('#ask-go').addEventListener('click', () => askIn.value.trim() && askSend(askIn.value.trim()));
askSug.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { askIn.value = b.textContent; askSend(b.textContent); } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK' && askWhere()) { e.preventDefault(); askIn.focus(); } });
function askClose() { if (askT) return; askRes = null; askSlot.innerHTML = ''; askIn.value = ''; askGrow(); askReady(); askSync(); askArm(); }
const askQ = (q) => `<div class="ask-q"><span>Ты: <b>${esc(q)}</b></span>${askT ? '' : '<button class="ask-x" title="Закрыть (Esc)" aria-label="Закрыть">×</button>'}</div>`;
async function askSend(q) {
  const w = askWhere(); if (!w || askT) return;
  askT = Date.now(); askIn.value = ''; askGrow(); askReady(); askSug.hidden = true;
  if (!askUsed) { askUsed = true; store.set('ks-ask-used', '1'); askIn.setAttribute('placeholder', ''); }
  const wait = () => { askSlot.innerHTML = `<div class="ask-out">${askQ(q)}<div class="ask-wait"><i></i><span>${esc(brainName())} читает ${esc((w.t.split(' · ').pop() || '').toLowerCase())} · <b class="vel">${mmss(Math.round((Date.now() - askT) / 1000))}</b></span><button class="ghost" id="ask-stop">Стоп</button></div></div>`; };
  wait(); clearInterval(askTick); askTick = setInterval(() => { const v = askSlot.querySelector('.vel'); if (v) v.textContent = mmss(Math.round((Date.now() - askT) / 1000)); }, 1000);
  let r; try { r = await window.api.ask(q, { k: w.k, chapter: w.ch || '' }, window.KE_I18N ? window.KE_I18N.lang : 'ru'); } catch { r = null; }
  clearInterval(askTick); askT = 0; askReady();
  if (!r || !r.ok) { askDock.classList.add('open'); askSlot.innerHTML = `<div class="ask-out">${askQ(q)}<div class="ask-a err">${esc((r && r.why) || 'Не получилось. Попроси ещё раз')}</div></div>`; return; }
  askRes = { q, ...r };
  askShow();
}
const ASK_WHERE = { file: 'Текст', about: 'О тебе', voice: 'Мой голос', base: 'Основа · выключить' };
function askShow() {
  askDock.classList.add('open');   // ответ пришёл, пока строка была свёрнута: показать
  const r = askRes; if (!r) return;
  const card = (c) => `<div class="ask-ch${c.st ? ' done' : ''}" data-ci="${c.id}"><div class="ask-where">${esc(c.where || ASK_WHERE[c.target])}</div>
    <div class="ask-ba${c.was ? '' : ' one'}">${c.was ? `<div class="ask-was"><small>${c.target === 'base' ? 'Правило' : 'Было'}</small>${esc(c.was)}</div>` : ''}${c.target === 'base' ? '<div class="ask-now"><small>Стало</small>Не моё: нейросеть его больше не читает</div>' : `<div class="ask-now"><small>${c.was ? 'Стало' : 'Добавить'}</small>${esc(c.now)}</div>`}</div>
    <div class="ask-acts">${c.st ? `<span class="ask-where">${c.st === 'yes' ? 'Взял' : c.st === 'fail' ? 'Текст поменялся, не применил' : 'Не взял'}</span>` : `<button class="ghost" data-ask-no="${c.id}">Не надо</button><button class="main-btn" data-ask-yes="${c.id}">Беру</button>`}</div></div>`;
  const open = r.changes.filter((c) => !c.st);
  askSlot.innerHTML = `<div class="ask-out">${askQ(r.q)}<div class="ask-a">${esc(r.answer)}</div>${r.changes.map(card).join('')}
    ${r.lost ? `<div class="ask-all">${r.lost} ${plural(r.lost, 'правку', 'правки', 'правок')} не показал: нейросеть сослалась на текст, которого нет</div>` : ''}
    ${r.changes.length ? `<div class="ask-all">Без тебя ничего не меняется${open.length > 1 ? '<button class="main-btn" data-ask-yes="all">Беру всё</button>' : ''}</div>` : ''}</div>`;
}
askSlot.addEventListener('click', async (e) => {
  if (e.target.closest('.ask-x')) { askClose(); return; }
  if (e.target.closest('#ask-stop')) { window.api.aiStop(); return; }
  const y = e.target.closest('[data-ask-yes]'), n = e.target.closest('[data-ask-no]'), r = askRes;
  if (!r) return;
  if (n) { const c = r.changes.find((x) => x.id === +n.dataset.askNo); if (c) c.st = 'no'; askShow(); askDone(); return; }
  if (!y) return;
  const ids = y.dataset.askYes === 'all' ? r.changes.filter((c) => !c.st).map((c) => c.id) : [+y.dataset.askYes];
  const res = await window.api.askApply(ids);
  if (!res || !res.ok) { toast((res && res.why) || 'Не получилось'); return; }
  const took = r.changes.filter((c) => ids.includes(c.id));
  took.forEach((c) => { c.st = (res.done || []).includes(c.id) ? 'yes' : 'fail'; });
  askFx = { at: Date.now(), items: took.filter((c) => c.st === 'yes' && c.target === 'file' && c.now).map((c) => ({ was: c.was || '', now: c.now })) };   // окно перерисуется по сигналу файла: там и анимация
  if (cur === 'taste') { await loadTaste(); render(true); }
  askShow();
  if (res.applied) toast(took.some((c) => c.target === 'file' && c.was) ? 'Готово. Правка легла в «Свежее»: нейросеть на ней учится' : took.some((c) => c.target === 'about') ? 'Готово: «О тебе» обновлено' : took.some((c) => c.target === 'base') ? 'Готово: правило основы выключено' : 'Готово');
  else toast('Текст поменялся, пока ты смотрел. Попроси ещё раз');
  askDone();
});
window.KS_ASK = { idle: (ms) => { askAct = Date.now() - ms; }, send: (q) => askSend(q) };   // для ворот test/ask-bar.js: страница запрещает eval, а время бездействия иначе не подставить
function askDone() { if (askRes && askRes.changes.every((c) => c.st)) setTimeout(() => { if (askRes && askRes.changes.every((c) => c.st) && !askT) askClose(); }, 1800); }
askSync();

prefs(); setTheme(theme); setIcon(appIcon);
// сначала Pro: без него окно ничего не читает (main тоже не отдаёт)
async function boot() { if (PRO) await Promise.all([load(), loadHome(), loadSet()]); render(false); }
window.api.pro().then((v) => { PRO = !!v; return boot(); });

'use strict';
// KE Script: окно читалки. Данные приходят из main.js (все .md папки), разбор в parse.js.
const P = window.KEParse, K = window.KEIcons;
const tile = (k, cls = '') => `<span class="kt ${cls}${K.tone(k) ? ' t-' + K.tone(k) : ''}">${K.svg(k)}</span>`;
const $ = (s) => document.querySelector(s);
const LABEL = { screen: 'Экран', insert: 'Вставка', mine: 'Твоё', check: 'Проверь' };
const ICON = { screen: K.svg('screen'), insert: K.svg('insert'), mine: K.svg('mic'), check: K.svg('checklist') };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// «Подсказки для съёмки» (15.12): что из подсказок показывать и просить у нейросети. Файл не режем: включил обратно, старые подсказки на месте
const HINTS = [['all', 'Все'], ['voice', 'Голос'], ['off', 'Нет']];
let hints = store.get('ks-hints', 'all'); if (!HINTS.some(([k]) => k === hints)) hints = 'all';
function setHints(k) { hints = HINTS.some(([x]) => x === k) ? k : 'all'; store.set('ks-hints', hints); const L = document.documentElement.classList; L.toggle('cue-voice', hints === 'voice'); L.toggle('cue-off', hints === 'off'); if (window.api.uiHints) window.api.uiHints(hints); }
setHints(hints);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 16.12 «строка начинается с тире, мне не нравится… чтобы всё читалось легко»: тире не уходит в начало строки, предлог не висит в конце. Только на экране, в файле и при копировании обычные пробелы
const nb = (t) => String(t).replace(/ ([-–—]) /g, '\u00a0$1 ').replace(/(^|[\s(«])([а-яё]{1,2}) (?=\S)/giu, '$1$2\u00a0').replace(/(\u00a0)([а-яё]{1,2}) (?=\S)/giu, '$1$2\u00a0');
document.addEventListener('copy', (e) => { const t = String(getSelection() || ''); if (!/\u00a0/.test(t) || e.target.closest('textarea, input')) return; e.clipboardData.setData('text/plain', t.replace(/\u00a0/g, ' ')); e.preventDefault(); });
const EMS = /(^|[^*\wа-яё])\*(?![\s*])([^*\n]{1,300}?)(?<![\s*])\*(?![*\wа-яё])/gi;   // *курсив*
const md = (s) => esc(nb(s))
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(EMS, '$1<em>$2</em>')
  .replace(/🔴/gu, '<span class="dot mine"></span>').replace(/🟡/gu, '<span class="dot check"></span>');
function inl(segs) {
  return segs.map((x) => {
    if (x[0] === 't') return md(x[1]);
    if (x[1] === 'remark') return `<span class="rmk${P.isShot(P.plain(x[2])) ? ' shot' : ''}">${inl(x[2])}</span>`;
    if (x[1] === 'mine') return `<span class="fill" title="Впиши своё">${inl(x[2])}</span>`;   // пропуск в предложении: дописать своими словами
    return `<span class="ask k-${x[1]}"><b>${LABEL[x[1]]}:</b> ${inl(x[2])}</span>`;
  }).join('');
}
const cue = (k, html) => `<div class="dir k-${k}">${ICON[k]}<span><b>${LABEL[k]}</b><span class="dt">${html}</span></span></div>`;   // режиссёрская строка под абзацем, без карточки
// data-ed = строки файла блока: щелчок по блоку открывает правку прямо на месте (edOpen ниже)
const edA = (b) => (Number.isInteger(b.a) ? ` data-ed="${b.a}-${b.b}"` : '');
function blocks(bs) {
  let at = -1, n = 0;   // n = какая по счёту пометка в своём абзаце: её и правим (P.cueSet)
  return bs.map((b) => {
    const A = edA(b);
    if (b.k === 'p') { const T = b.v.filter((x) => x[0] === 'tag' || x[1].trim()), only = T.length && T.every((x) => x[1] === 'remark'); return `<p${A}${only ? ` class="${T.every((x) => P.isShot(P.plain(x[2]))) ? 'only-rmk only-shot' : 'only-rmk'}"` : ''}>${inl(b.v)}</p>`; }   // абзац из одной ремарки: выключена = нет и пустого места
    if (b.k === 'h') return `<h3${A}>${inl(b.v)}</h3>`;
    if (b.k === 'ul' || b.k === 'ol') return `<${b.k}${A}>${b.items.map((i) => `<li>${inl(i)}</li>`).join('')}</${b.k}>`;
    if (b.k === 'cue') { n = b.a === at ? n + 1 : 0; at = b.a; return cue(b.kind, inl(b.v)).replace('<div ', `<div${A} data-cue="${n}" `); }
    if (b.k === 'quote') return `<div class="say card"${A}><div class="top"><span class="lab">Пишешь нейросети</span><button class="main-btn" data-copy="${esc(P.plain(b.v))}">Скопировать</button></div><div class="q">${inl(b.v)}</div></div>`;
    if (b.k === 'table') return `<div class="tbl"${A}><table>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return '';
  }).join('');
}
// заголовок файла (# …) или главы (## …): правится без решёток, они остаются в файле
const edH = (at, pre) => (at >= 0 ? ` data-ed="${at}-${at}" data-pre="${pre}"` : '');

// ---- данные ----
// cur: 'home' = «Давай придумаем идею»; 'step:idea|hooks|script|shoot' = шаг проекта; иначе имя файла или 'todo'
let docs = [], dir = '', proj = null, H = { projects: [], recent: [] }, S = null, V = null, done = store.get('ks-done', {});
let cur = new URLSearchParams(location.search).get('tab') === 'settings' ? 'settings' : 'home';   // 08.12: после смены языка окно открывается снова в «Настройках»
let OKT = '';   // утверждённая версия открытого сценария
let AIT = '';   // сценарий проекта, как его написала нейросеть (_сценарий нейросети.md): опора времени и сравнение
let MK = [];   // оценки хуков проекта по номеру: good / ok / bad
const lessons = () => docs.filter((d) => d.kind === 'lesson');
const notes = () => docs.filter((d) => d.kind !== 'lesson');
const keyOf = (d, it) => dir + '|' + d.name + '|' + it.text.slice(0, 80);   // 08.12 аудит п. 15: с папкой проекта, у каждого проекта свои галочки
function todosOf(d) {
  const items = P.todos(d, hints);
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
  if (r.dir !== dir) { cOff = new Set(); for (const k of Object.keys(aiErr)) if (aiErr[k + 'Dir'] !== undefined && aiErr[k + 'Dir'] !== r.dir) { delete aiErr[k]; delete aiErr[k + 'Dir']; } }   // снятые выводы и ошибки относятся к своему проекту
  if (r.dir !== dir) { rvOn = ''; rvCur = -1; mode = 'speech'; }   // 08.12 Gemini: разбор не переезжает в другой проект
  dir = r.dir; RVF = r.review || null; proj = r.project || null; AIT = r.ai || ''; OKT = r.ok || ''; MK = r.marks || []; VARS = r.vars || {};
  docs = r.files.map((f) => Object.assign(P.parse(f.text, f.name), { mtime: f.mtime, raw: f.text }));
  return r;
}
// V = голос: сколько правок и выборов с прошлой сверки, предложения нейросети, история (показ в KE Studio: подставной api без голоса)
const loadV = async () => { V = window.api.voiceState ? (await window.api.voiceState()) || V : null; };
async function loadHome() { H = await window.api.home() || H; await loadV(); }
async function loadSet() { S = await window.api.settings() || S; await loadV(); if (cur === 'taste') await loadStyle(); }
// виды вне проекта: без шагов проекта, данные грузятся при заходе (go) и по кнопкам назад/вперёд (travel)
const FREE = (c) => c === 'home' || c === 'settings' || c === 'ready' || c === 'shot' || c === 'taste';
const loadFree = (c) => (c === 'home' || c === 'ready' || c === 'shot' ? loadHome() : c === 'settings' ? loadSet() : c === 'taste' ? loadTaste() : Promise.resolve());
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
const GEAR = K.svg('gear');
// 04.12 его слова: «в недавние нужно дать возможность удалить сценарий»: корзина у строки при наведении, проект уходит в Корзину Windows
const TRASH = K.svg('trash');
const delB = (d) => `<button class="del-b" data-del="${esc(d)}" title="Проект уйдёт в Корзину">${TRASH}<span>Удалить</span></button>`;   // 16.12 «кнопочкой удалить с мусоркой, красненькой, а не просто значком»
const PLUS = K.svg('plus');
// 16.12 «пока нейросеть переписывает, я не могу его найти… вкладка “в работе”»: чем она занята прямо сейчас, и что закончила, пока его не было рядом
let DONE = [], askJob = null;   // DONE: [{ dir, title, t }] готово, но ещё не открыто
const WK = { script: ['Пишет сценарий', 'Сценарий готов'], rewrite: ['Переписывает', 'Переписан'], hooks: ['Пишет хуки', 'Хуки готовы'], review: ['Разбирает', 'Разбор готов'], compare: ['Сравнивает', 'Сравнение готово'], ask: ['Правит по просьбе', 'Ответ готов'], result: ['Разбирает результат', 'Результат разобран'] };
const wkJobs = () => { const L = [], T = (d) => { const p = H.projects.find((x) => x.dir === d) || films().find((x) => x.dir === d); return (p && (p.name || p.title)) || ''; };
  if (busy) L.push({ dir: busy.dir, k: busy.wk || busy.kind, title: T(busy.dir) || busy.title, t: busy.t }); if (askT && askJob) L.push({ dir: askJob.dir, k: 'ask', title: T(askJob.dir) || askJob.title, t: askT }); if (shotRun) L.push({ dir: shotRun, k: 'result', title: T(shotRun), t: shotRunT }); return L; };
const wkGo = async (d, k) => { DONE = DONE.filter((x) => x.dir !== d); if (k === 'result') { shotOpen = d; go('shot'); return; } if (!proj || dir !== d) { const r = await window.api.open(d); if (!r) { toast('Папка не открылась'); nav(); return; } remember(); await load(r); await loadHome(); } if (k === 'review' && proj.approved) rvOn = d; cur = { hooks: 'step:hooks', compare: 'step:compare' }[k] || 'step:script'; render(false); };
const wkNav = () => { const J = wkJobs(), D = DONE.filter((x) => !J.some((j) => j.dir === x.dir) && H.projects.some((p) => p.dir === x.dir)); if (!J.length && !D.length) return '';
  const row = (x, s) => `<button class="it wk${s ? ' ok' : ''}" data-wk="${esc(x.dir)}" data-k="${x.k}"><i></i><span class="t"><b data-i18n-skip>${esc(x.title)}</b><small>${s || `<span>${WK[x.k][0]}</span> · <span class="wk-el" data-t="${x.t}">${mmss(Math.round((Date.now() - x.t) / 1000))}</span>`}</small></span></button>`;
  return '<h4>В работе</h4>' + J.map((x) => row(x)).join('') + D.map((x) => row(x, WK[x.k][1])).join(''); };
setInterval(() => document.querySelectorAll('.wk-el').forEach((e) => { e.textContent = mmss(Math.round((Date.now() - +e.dataset.t) / 1000)); }), 1000);
function nav() {
  const it = (attr, id, t, on, n = '', cnt) => `<button class="it" ${attr}="${esc(id)}" aria-current="${on}">${n ? `<span class="n">${esc(n)}</span>` : ''}<span class="t"${attr === 'data-open' ? ' data-i18n-skip' : ''}>${esc(t)}</span>${cnt === undefined ? '' : `<span class="cnt${cnt ? '' : ' zero'}">${cnt || '✓'}</span>`}</button>`;
  const L = proj ? [] : lessons(), N = proj ? [] : notes(), total = L.reduce((s, d) => s + openOf(d), 0), free = FREE(cur);
  const named = L.some((d) => d.num), RD = H.projects.filter(inReady).length, SH = films().length, W = H.projects.filter((p) => !p.approved);
  // утверждённые уходят из «Недавних» в «Сценарии» (его «после этого она бы перемещалась в раздел»)
  morph($('#nav'), `<button class="new" data-go="home" aria-current="${cur === 'home'}">${PLUS}Новая идея</button>`
    + (SHOT_OK ? `<button class="it rdy-it" data-go="shot" aria-current="${cur === 'shot' || (!free && !!proj && !!proj.approved && !!proj.approved.shot)}">${K.svg('trophy')}<span class="t">Снятые ролики</span>${SH ? `<span class="n">${SH}</span>` : ''}</button>` : '')
    + (window.api.readySet ? `<button class="it rdy-it" data-go="ready" aria-current="${cur === 'ready' || (!free && !!proj && !!proj.approved && !proj.approved.shot)}">${K.svg('clapper')}<span class="t">Сценарии</span>${RD ? `<span class="n">${RD}</span>` : ''}</button>` : '')
    + (window.api.tasteGet ? `<button class="it rdy-it" data-go="taste" aria-current="${cur === 'taste'}">${K.svg('target')}<span class="t">Мой стиль</span></button>` : '')
    + wkNav()
    + (W.length ? '<h4>Черновики</h4>' + W.slice(0, 30).map((p) => `<div class="rit">${it('data-open', p.dir, p.title, !free && !!proj && p.dir === dir)}<button class="del" data-del="${esc(p.dir)}" title="Удалить" aria-label="Удалить">${TRASH}</button></div>`).join('') : '')
    + (L.length ? `<h4>${named ? 'Уроки' : 'Сценарии'}</h4>` + L.map((d) => it('data-go', d.name, d.title, cur === d.name, d.num)).join('') + it('data-go', 'todo', 'Что нужно от тебя', cur === 'todo', '', total) : '')
    + (N.length ? '<h4>Заметки</h4>' + N.map((d) => it('data-go', d.name, d.title, cur === d.name)).join('') : '')
    + `<button class="foot" data-go="settings" aria-current="${cur === 'settings'}">${GEAR}Настройки</button>`);
  sceneSync();
}

// хук = глава с «хук» в названии, иначе первая; красный только у неё (цвет = смысл, круг 5)
const hookIx = (d) => { const i = d.chapters.findIndex((c) => /хук|hook/i.test(c.title)); return i < 0 ? 0 : i; };
const cap = (s) => s.replace(/^(\s*[«"]?)(\S)/u, (m, a, b) => a + b.toUpperCase());
const capSegs = (segs) => segs.map((x, i) => (i === 0 && x[0] === 't' ? ['t', cap(x[1])] : x));
const secOf = (tc) => { const [m, s] = tc.split(':').map(Number); return m * 60 + s; };

// шапка: одна тихая строка цифр, остальное под «О ролике» (круг 8: «куча непонятного мусора, очень громоздко»)
function subLine(d, short) {   // short: идёт разбор, остаются длина и главы
  const M = Object.fromEntries(d.meta.map(([k, v]) => [k.toLowerCase(), v]));
  const len = M['длина'] ? P.plain(M['длина']) : '';
  const mins = (len.match(/~?[\d,.–-]+\s*(?:мин|сек|min|sec)/i) || [''])[0], open = openOf(d);
  const n = d.chapters.length, gl = n % 10 === 1 && n % 100 !== 11 ? 'глава' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'главы' : 'глав';
  const parts = [mins, n + ' ' + gl].filter(Boolean).map(esc);
  if (short) return `<div class="sub">${parts.join('<i></i>')}</div>`;
  if (open) parts.push(`<button data-go="${proj ? 'step:shoot' : 'todo'}">${open} впиши своё</button>`);
  // 06.12 аудит: дата утверждения и «О ролике» живут в строке цифр, шапка сценария на строку ниже не растёт
  if (scriptOf(d) && proj.approved) parts.push(`<span>${esc('утверждён ' + dmy(proj.approved.at).slice(0, 5))}</span>`);
  if (d.meta.some(([k]) => !/^длина$/i.test(k))) parts.push('<button class="ab-tg" data-about aria-expanded="false">О ролике</button>');
  return `<div class="sub">${parts.join('<i></i>')}</div>`;
}
function aboutBox(d) {
  const keep = d.meta.filter(([k]) => !/^длина$/i.test(k) && !(hints !== 'all' && /^съёмка$/i.test(k)));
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
  const rv = rvShow(), own = scriptOf(d) && window.api.save;   // главы удаляются только в сценарии проекта (уроки из своей папки не трогаем)
  EDF = d.name;
  const col = `<header class="head">${scriptOf(d) ? '' : `<div class="eyebrow"><span>${d.num ? `Урок ${esc(d.num)} из ${L.length}` : 'Сценарий'}</span><span>·</span><button class="file" data-edit="${esc(d.name)}" title="Открыть файл в редакторе">${esc(d.name)}</button></div>`}
  <h1${edH(d.at, '# ')}>${esc(d.title)}</h1>${subLine(d, rv)}${d.chapters.length ? viewSw() : ''}</header>
  ${rv ? rvHead(rvList()) : aboutBox(d)}
  ${d.note.length ? `<div class="note">${cue('mine', d.note.map((b) => inl(b.v || [])).join(' ').replace(/^<span class="dot mine"><\/span>\s*/, ''))}</div>` : ''}
  <div class="rd card">${d.chapters.map((c, j) => `<section class="ch rch${j === hk ? ' hook' : ''}" id="c${j}"><div class="rd-h"><span class="tc">${esc(c.tc)}</span><h2${edH(c.at, '## ' + c.tc + ' ')}>${esc(c.title)}</h2>${j === hk && !/хук|hook/i.test(c.title) ? '<span class="hk-lab">Хук</span>' : ''}${own && d.chapters.length > 1 ? `<button class="ch-del" data-chdel="${j}" title="Удалить главу" aria-label="Удалить главу">${TRASH}</button>` : ''}</div><div class="body">${blocks(c.b)}</div></section>`).join('')}</div>
  ${d.extras.length && hints === 'all' ? `<details class="prep card"><summary>К съёмке: что снять, откуда, вопросы</summary>${d.extras.map((e) => `<h3>${esc(e.title)}</h3><div class="body">${blocks(e.b)}</div>`).join('')}</details>` : ''}
  ${rv ? rvInfo() : ''}${approveEnd(d)}
  ${scriptOf(d) ? `<div class="rd-foot"><button class="fl" data-edit="${esc(d.name)}" title="Откроется в программе для текста на твоём компьютере. Поправишь там, здесь обновится само">${K.svg('doc')}<span><b>Файл сценария</b><small>Открыть в текстовом редакторе</small></span><svg class="bi" viewBox="0 0 24 24"><path d="M8 16 16.500 7.500M9.500 7h7.500v7.500"/></svg></button>${window.api.trash && proj && !proj.example && dir ? delB(dir) : ''}</div>` : ''}
  ${prev || next ? `<div class="pager">${prev ? `<button class="card" data-go="${esc(prev.name)}"><small>← Урок ${esc(prev.num)}</small>${esc(prev.title)}</button>` : '<span></span>'}${next ? `<button class="card next" data-go="${esc(next.name)}"><small>Урок ${esc(next.num)} →</small>${esc(next.title)}</button>` : ''}</div>` : ''}`;
  return page(col, tocBtns(d.chapters), rv ? 'rv-c' : '');
}

// ---- студия ----
const MIC = K.svg('mic');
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
const noBrain = () => !!(S && S.brains && Object.keys(S.brains).length && !Object.values(S.brains).some((b) => b.ok));   // 08.12: ни одной нейросети на компьютере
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
    <div class="b-foot">${fresh && window.api.exampleOpen ? '<button class="b-under b-ex" data-example>Впервые здесь? Открой пример: из одной мысли в готовый сценарий</button>' : ''}${noBrain() ? '<button class="b-under b-nobrain" data-studio-setup>Нейросеть не установлена: поставь Claude, Codex или Antigravity в KE Studio, вкладка «Настройка»</button>' : `<button class="b-under" data-go="settings"><img src="${LOGO[brainKey()] || LOGO.claude}" alt="">Пишет ${esc(brainModel())}</button>`}
    ${V && !voiceT && (V.pending || V.due) ? `<div class="b-vrow"><button class="b-under b-voice" data-st-voice>${V.pending ? 'Голос обновился? Нейросеть предлагает изменения' : 'Голос мог измениться: сверь его с правками'} · Посмотреть</button>${V.pending ? '' : '<button class="b-under b-voice" id="v-later">Не сейчас</button>'}</div>` : ''}</div></div>`;
}
// настройки строками, как вкладка «Настройка» KE Studio
const SIZES = [[15, 'Мельче'], [17, 'Обычный'], [20, 'Крупнее']];   // 04.12 «интерфейс очень большой»: всё на ступень мельче
// темы как в KE Studio: те же цвета, фон окна уходит в main, чтобы при запуске не мигало
const THEMES = [['temnaya', 'Тёмная'], ['grafit', 'Графит'], ['sinyaya', 'Синяя'], ['svetlaya', 'Светлая'], ['rozovaya', 'Розовая'], ['bronza', 'Бронза'], ['bumaga', 'Бумага'],
  ['les', 'Лес'], ['okean', 'Океан'], ['vino', 'Вино'], ['myata', 'Мята'], ['nebo', 'Небо'], ['persik', 'Персик'], ['own', 'Свой цвет']];   // 16.12: из одного тона, look.js KS_PAINT
const THEME_BG = { temnaya: '#0e0e11', grafit: '#1f2226', sinyaya: '#0a1226', svetlaya: '#e8e9ed', rozovaya: '#f1e3e7', bronza: '#151311', bumaga: '#f3efe6' };
const isLight = (t) => { const o = window.KS_TONE(t); return o ? !!o[2] : ['svetlaya', 'rozovaya', 'bumaga'].includes(t); };   // светлые темы
let sched = store.get('ks-sched', null), theme = window.KS_SCHED(sched) || store.get('ks-theme', null) || window.KS_SYS_THEME();
const setSched = (o) => { sched = o; store.set('ks-sched', o); };
function setTheme(t, pick) {   // pick = выбрал сам; иначе идём за темой компьютера и ничего не запоминаем
  if (!THEMES.some(([k]) => k === t)) t = 'temnaya';
  theme = t; if (pick) store.set('ks-theme', t);
  window.KS_PAINT(t); window.api.bg(THEME_BG[t] || window.KS_HEX(t));
}
// 04.12 его слова: «чтобы иконка меняла цвет… как у Studio»: значок окна и ярлыков, те же пять цветов (main.js 'icon')
const ICONS = [['temnaya', 'Тёмный'], ['grafit', 'Графит'], ['sinyaya', 'Синий'], ['svetlaya', 'Светлый'], ['rozovaya', 'Розовый'], ['bronza', 'Бронзовый'], ['bumaga', 'Бумажный']];
let appIcon = store.get('ks-appicon', 'svetlaya');   // 04.12 его слова: «иконку keyscript по дефолту белой, а не черной»
function setIcon(v, pick) {
  if (!ICONS.some(([k]) => k === v)) v = 'svetlaya';
  appIcon = v; if (pick) store.set('ks-appicon', v);
  const tile = document.querySelector('.brand .tile');   // плитка в шапке тем же значком, как у KE Studio
  if (tile) { tile.classList.add('ic'); tile.innerHTML = `<img src="ic-${v}.png" alt="">`; }
  if (window.api.icon) window.api.icon(v);   // показ в KE Studio и на сайте: подставной api без значка
}
const SI = { voice: K.svg('wave'), text: K.svg('type'), own: K.svg('doc'), folder: K.svg('folder'), theme: K.svg('theme'), icon: K.svg('appicon'), key: K.svg('key'), me: K.svg('idcard'), brain: K.svg('notes'), lang: K.svg('lang') };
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
const VI = { new: PLUS, edit: K.svg('pencil'), old: K.svg('minus'), hist: K.svg('hist') };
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
  return row(SI.own, 'Мои тексты', n ? `${n} ${plural(n, 'текст', 'текста', 'текстов')}: по ним нейросеть знает твой тон, пока своих сценариев здесь мало` : 'Вставь свои сценарии или посты: нейросеть поймёт, как ты пишешь, и что из основы не твоё',
    (n && window.api.ownFolder ? '<button class="ghost" id="own-dir" title="Тексты лежат файлами: открыть, поправить или удалить">Открыть</button>' : '') + (ownOpen ? '' : `<button class="ghost" id="own-open">${n ? 'Добавить' : 'Вставить'}</button>`));
}
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const row = (ic, t, sub, right, cls = '', attr = '') => `<div class="row ${cls}"${attr}><span class="ic">${ic}</span><div class="rt"><b>${t}</b><small>${sub}</small></div><div class="r">${right}</div></div>`;
// 07.12 его слова: «вкладку в самом KE Script… персонализация, и там бы… настраивалось и цвета, и все вот эти вот колонки»; «важно, чтобы сразу
// можно было посмотреть… не переключаться бесконечно… с персонализацией на готовые сценарии»: две вкладки, справа живой просмотр «Готовых»
let setTab = store.get('ks-set-tab', 'main');
const SET_TABS = [['main', 'Основное'], ['look', 'Персонализация']];
const pzRow = (ic, t, sub, ctrl) => `<div class="pz-it"><div class="pz-ht"><span class="ic">${ic}</span><div class="rt"><b>${t}</b><small>${sub}</small></div></div>${ctrl}</div>`;
function pzSamples() {   // образцы для превью, пока своих готовых нет: сразу видно, что это пример, а не его сценарии
  const en = window.KE_I18N && window.KE_I18N.lang === 'en', T = en ? [['Ready to film', 'Here is the first line of your hook.'], ['Still in review', 'The AI points at weak spots, you fix them.'], ['Just a draft', 'A rough idea to come back to.']] : [['Готовый сценарий', 'Здесь первая строка твоего хука.'], ['Ещё на разборе', 'Нейросеть показала слабые места, ты правишь.'], ['Пока набросок', 'Сырая мысль, к которой вернёшься.']];
  return T.map(([name, hook], i) => { const dir = '~ex' + i; PEEK[dir] = { mt: 0, sc: P.parse(`# ${name}\n\n## 0:00 ${name}\n${hook}\n`, 'сценарий.md'), rv: null, raw: '', fx: null }; return { dir, name, title: name, hook, len: ['~60', '~45', '~80'][i] + (en ? ' sec' : ' сек'), format: i === 2 ? 'yt' : 'reels', mtime: 0, approved: { status: ST_ORD[i], rating: [5, 4, 0][i], at: 3 - i } }; });
}
function pzDoc() {   // какой сценарий показать в превью: открытый, иначе самый короткий из готовых, у новичка образец
  const own = proj && fileOf('сценарий.md'); if (own && own.kind === 'lesson') return { sc: own, proj, docs };
  const p = H.projects.filter((q) => q.approved && PEEK[q.dir] && PEEK[q.dir].sc && PEEK[q.dir].sc.kind === 'lesson').sort((a, b) => (parseInt(a.len.replace(/\D*/, ''), 10) || 999) - (parseInt(b.len.replace(/\D*/, ''), 10) || 999))[0];
  if (p) return { sc: PEEK[p.dir].sc, proj: p, docs: [PEEK[p.dir].sc] };
  const en = window.KE_I18N && window.KE_I18N.lang === 'en', C = en ? [['0:00', 'Hook', 'This is how your script will look. The first line grabs attention.'], ['0:05', 'The point', 'Then you explain what happened and why it matters. Change the text size on the left and watch this page.'], ['0:20', 'Example', 'One clear example works better than three vague ones. Short sentences are easier to say on camera.'], ['0:40', 'Ending', 'And at the end, one thing to do right now.']]
    : [['0:00', 'Хук', 'Так будет выглядеть твой сценарий. Первая строка цепляет внимание.'], ['0:05', 'Суть', 'Дальше объясняешь, что случилось и почему это важно. Меняй размер текста слева и смотри на эту страницу.'], ['0:20', 'Пример', 'Один понятный пример работает лучше трёх размытых. Короткие фразы легче говорить на камеру.'], ['0:40', 'Концовка', 'И в конце одно действие, которое можно сделать прямо сейчас.']];
  const sc = P.parse(`# ${en ? 'Sample script' : 'Пример сценария'}\n\n` + C.map(([t, h, x]) => `## ${t} ${h}\n${x}\n`).join('\n'), 'сценарий.md'); return { sc, proj: { name: sc.title, title: sc.title, format: 'reels', dir: '~ex' }, docs: [sc] };
}
const pzTurn = (k) => { if (pzShow !== k) store.set('ks-pz-show', pzShow = k); };   // что меняешь, то и показано
function pzPreview() {   // настоящий вид «Готовых» уменьшенным: в основном виде с открытой шторкой, чтобы видно было и её
  // 07.12 его «превью огромное, а готовые сценарии его не заполняют… куча пустого… обрезано»: пока готовых мало, свободные места
  // занимают серые строки-заготовки без текста (не выдуманные сценарии); что не влезает целиком, pzFit прячет, а не режет
  const real0 = H.projects.filter(inReady), real = real0.length ? real0 : pzSamples(), was = rdySel, keep = real0.length ? H.projects : H.projects.concat(real);
  const ghosts = Array.from({ length: real.length && (rdyLook === 'board' || rdyLook === 'cards') ? Math.max(0, 21 - real.length) : 0 }, (_, i) => ({ dir: '~pz' + i, name: '', hook: '', len: '', format: '', ghost: true, approved: { status: ST_ORD[i % 3], rating: 0, at: i } }));
  let html2;
  if (pzShow === 'script') {   // сценарий в превью: без id глав, иначе оглавление и «Только речь» настоящего окна находят его (Gemini)
    const e0 = EDF, t0 = TOP, p0 = proj, d0 = docs, x = pzDoc(); proj = x.proj; docs = x.docs; TOP = stepsBar() + (proj.approved ? readyBar() : '');   // как в окне: шаги и звёзды над текстом, иначе сжатие в превью не то
    try { html2 = lessonView(x.sc).replace(/ id="(c[0-9]+|m-[^"]*)"/g, '') + '<div class="pz-edge"><span>Край окна</span></div>'; } finally { EDF = e0; TOP = t0; proj = p0; docs = d0; }
  } else {
    const lp = rdyLastPane, H0 = H.projects; H.projects = keep.concat(ghosts);
    rdySel = '';
    try { html2 = readyView(); } finally { rdySel = was; H.projects = H0; rdyLastPane = lp; }
  }
  return `<div class="pz-p card"><div class="pz-lab"><div class="seg pz-sw">${[['ready', 'Список'], ['script', 'Сценарий']].map(([k, t]) => `<button data-pz-show="${k}" aria-pressed="${pzShow === k}">${t}</button>`).join('')}</div><small class="pz-st"></small></div><div class="pz-prev" aria-hidden="true" inert><div class="pz-in">${html2}</div></div></div>`;
}
function pzFit() {   // окно превью той же формы, что его место (без полей); строки и карточки, что не влезают целиком, прячем снизу вверх
  const box = document.querySelector('.pz-prev'), inn = box && box.querySelector('.pz-in'); if (!inn) return;
  // окно в превью не уже 1180 и не выше 900 «настоящих» пикселей: в узком месте не лента, в широком видна ширина колонки
  const W = box.clientWidth, Hh = box.clientHeight; if (!W || !Hh) return;   // окно свёрнуто или ещё не разложено
  // «Сценарий»: превью = настоящее окно сценария тех же размеров, уменьшенное целиком (сжатие видно таким, каким будет); «Готовые» как было
  const real = pzShow === 'script' && inn.querySelector('.rd'), mw = $('#main').clientWidth, mh = $('#main').clientHeight;
  const k = real ? W / mw : Math.min(W / 1180, Hh / 680), iw = real ? mw : Math.round(W / k), ih = Math.round(Hh / k);   // сценарий во всю высоту места, а где кончается настоящее окно, показывает линия
  const edge = inn.querySelector('.pz-edge'); if (edge) { edge.style.top = mh + 'px'; edge.hidden = mh >= ih - 40; }
  inn.style.width = iw + 'px'; inn.style.height = ih + 'px'; inn.style.transform = `scale(${k})`;
  const pp = inn.querySelector('.page'), prd = pp && pp.querySelector('.rd');   // превью «Сценарий»: сжатие как в окне (его «чтобы превью тоже показывало сжатие»)
  if (prd) { const o = pzDoc().proj, want = fitMode === 'on' || (fitMode === 'auto' && o.format !== 'yt'), room = mh - 84, fit = () => (prd.getBoundingClientRect().bottom - pp.getBoundingClientRect().top) / k <= room;
    fitClear(pp, prd); const own = fit(); if (want) fitPage(pp, prd, room, k);
    const st = document.querySelector('.pz-st'), t = own ? 'Влезает целиком' : !want ? 'Листается, текст не ужат' : fit() ? 'Чуть ужат, чтобы влез' : 'Длинный: не влез, листается'; if (st && st.textContent !== t) st.textContent = t; }
  const items = [...inn.querySelectorAll('.rb3-k, .rc9-k, .re-k')]; items.forEach((e) => { e.hidden = false; });
  const bk = [...inn.querySelectorAll('.rb3-k')], bh = Math.max(0, ...bk.map((e) => e.offsetHeight)); bk.forEach((e) => { e.style.minHeight = bh + 'px'; });   // доска: заготовки той же высоты, что настоящие
  const lim = inn.getBoundingClientRect().top + (ih - 24) * k;
  for (let i = items.length - 1; i >= 0; i--) if (items[i].getBoundingClientRect().bottom > lim) items[i].hidden = true;
}
let pzRO = null;   // место превью меняется и от окна, и от Ctrl+B (левая панель): следим за самим местом
function pzWatch() { if (pzRO) pzRO.disconnect(); const b = document.querySelector('.pz-prev'); if (!b || !window.ResizeObserver) return; pzRO = new ResizeObserver(() => pzFit()); pzRO.observe(b); }
const WIDTHS = [['narrow', 'Узкая'], ['auto', 'Обычная'], ['wide', 'Широкая']];
let icLook = store.get('ks-ic', 'color') === 'theme' ? 'theme' : 'color';   // «Иконки»: цветная плитка (основное) или в тон темы; класс до первого кадра ставит look.js
const CARDS = [['edge', 'Кромка'], ['line', 'Без палочки'], ['glow', 'Сияние'], ['haze', 'Дымка'], ['bar', 'Полоска'], ['gem', 'Заливка']];
let cardLook = store.get('ks-card', 'edge'); if (!CARDS.some(([k]) => k === cardLook)) cardLook = 'edge';   // «Подсветка» карточек «Готовых» (все виды) при цветах «Максимум»
const setCard = (k) => { cardLook = k; for (const [c] of CARDS) document.documentElement.classList.toggle('cd-' + c, c === k); }; setCard(cardLook);
let txtW = store.get('ks-width', 'auto');
function setWidth(k) { txtW = WIDTHS.some(([x]) => x === k) ? k : 'auto'; store.set('ks-width', txtW); const h = document.documentElement; h.classList.toggle('w-narrow', txtW === 'narrow'); h.classList.toggle('w-wide', txtW === 'wide'); }
setWidth(txtW);
const FONTS = [['std', 'Обычный'], ['book', 'Книжный'], ['mono', 'Машинка']];   // «Шрифт сценария»: только текст, который читают; окно и заголовки прежние
let txtF = store.get('ks-font', 'std');
function setFont(k) { txtF = FONTS.some(([x]) => x === k) ? k : 'std'; store.set('ks-font', txtF); const L = document.documentElement.classList; L.toggle('ft-book', txtF === 'book'); L.toggle('ft-mono', txtF === 'mono'); }
// весь внешний вид одним куском: готовые стили, «Сбросить вид» и «Вернуть» после сброса. theme null = тема компьютера
const LOOK0 = { theme: null, sched: null, own: '265,70,0', live: '', walk: 'off', crew: 'claude,codex', icon: 'svetlaya', colors: 'max', ic: 'color', fs: 17, fit: 'auto', width: 'auto', font: 'std', hints: 'all', look: 'steps', card: 'edge', dense: false, one: false };
const lookNow = () => ({ theme: store.get('ks-theme', null), sched: sched && { ...sched }, own: window.KS_TONE('own').join(), live: liveK, walk: walkM, crew: [...crewP].sort().join(), icon: appIcon, colors, ic: icLook, fs, fit: fitMode, width: txtW, font: txtF, hints, look: rdyLook, card: cardLook, dense: rdyDense, one: rdyOne });
const lookIs = (o) => { const n = lookNow(); return Object.keys(o).every((k) => (k === 'theme' && o.theme ? theme : n[k]) === o[k]); };
function lookSet(o) {
  if ('live' in o) { liveSet({ live: o.live, walk: o.walk, crew: o.crew === undefined ? undefined : o.crew.split(',').filter(Boolean) }); if (!o.live && o.walk === 'off') localStorage.removeItem('ks-walk'); }   /* сброс = как в первый раз: включит сцену, и выйдут его нейросети */ if (o.own) store.set('ks-own', o.own.split(',').map(Number)); if ('theme' in o) { setSched(o.sched || null); if (o.sched) { store.set('ks-theme', o.theme); setTheme(window.KS_SCHED(o.sched)); } else if (o.theme) setTheme(o.theme, true); else { store.set('ks-theme', null); setTheme(window.KS_SYS_THEME()); } }
  if (o.icon) setIcon(o.icon, true); if (o.colors) { setColors(o.colors); store.set('ks-colors3', colors); }
  if (o.ic) { store.set('ks-ic', icLook = o.ic); document.documentElement.classList.toggle('ic-col', icLook === 'color'); }
  if (o.fs) { fs = o.fs; prefs(); } if (o.fit) store.set('ks-fit', fitMode = o.fit); if (o.width) setWidth(o.width); if (o.font) setFont(o.font); if (o.hints) setHints(o.hints);
  if (o.look) store.set('ks-rdy-look', rdyLook = o.look); if (o.card) { setCard(o.card); store.set('ks-card', cardLook); } if ('dense' in o) store.set('ks-rdy-dense', rdyDense = o.dense); if ('one' in o) store.set('ks-open1', rdyOne = o.one);
  render(true);
}
// 16.12 «либо дополнительные интересные, либо убрать»: стиль = тема, список, шрифт и живая сцена разом; плитка показывает именно это
const STYLES = [['Книга', 'grid', { theme: 'bumaga', card: 'haze', look: 'cards', font: 'book', live: '' }], ['Рыбалка', 'cols', { theme: 'sinyaya', card: 'haze', look: 'board', font: 'std', live: 'night' }], ['Погоня в лесу', 'rows', { theme: 'les', card: 'edge', look: 'steps', font: 'std', live: 'chase' }],
  ['В облаках', 'grid', { theme: 'nebo', card: 'haze', look: 'cards', font: 'std', live: 'clouds' }], ['Праздник', 'cols', { theme: 'persik', card: 'gem', look: 'board', font: 'std', live: 'balloons' }], ['Дача', 'rows', { theme: 'myata', card: 'line', look: 'steps', font: 'std', live: 'garden' }], ['Камин', 'big', { theme: 'bronza', card: 'gem', look: 'focus', font: 'std', live: '' }]].map(([t, m, o], i) => ['s' + (i + 1), t, m, { ...o, colors: 'max', ic: 'color' }]);
// 16.12 «вместо “Студии” можно было сохранить свой»: первая плитка = весь нынешний вид целиком (lookNow), «Сбросить вид» её не трогает
let mine = store.get('ks-mine', null); if (!mine || typeof mine !== 'object' || !mine.look) mine = null;
const mineOn = () => !!mine && JSON.stringify({ ...LOOK0, ...mine }) === JSON.stringify({ ...LOOK0, ...lookNow() }), MINI = { steps: 'rows', board: 'cols', cards: 'grid', focus: 'big' };
const mineSave = () => { const was = mine; store.set('ks-mine', mine = lookNow()); render(true); toast('Сохранил как «Свой стиль»', was && { label: 'Вернуть', fn: () => { store.set('ks-mine', mine = was); render(true); } }); };
const mineTile = () => (mine ? `<button class="st-tile" data-style="mine" aria-pressed="${mineOn()}"><span class="st-win m-${MINI[mine.look] || 'rows'}" aria-hidden="true">${mine.live ? '<canvas></canvas>' : ''}<i></i><i></i><i></i><i></i></span><b>Свой стиль</b></button>`
  : '<button class="st-tile st-new" data-mine title="Запомнит тему, шрифт, фон, иконки и вид списка"><span class="st-win" aria-hidden="true"></span><b>Сохранить свой</b></button>');
let pzShow = store.get('ks-pz-show', 'ready');   // что в превью: «Готовые» или открытый сценарий
const pzLine = (ic, t, sub, ctrl) => `<div class="pz-l"><span class="ic">${ic}</span><div class="rt"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="r">${ctrl}</div></div>`;
// ---- Notion (15.12): вход кнопкой, выбор таблицы, обмен, вопросы. Состояние целиком держит main (lib/nlink.js), здесь только показ ----
let NTS = null, ntMore = false;   // ntMore: список статусов раскрыт
const NST = [['none', 'Ещё пишется'], ['draft', 'Набросок'], ['review', 'На разборе'], ['shoot', 'Готов к съёмке'], ['shot', 'Снят']], ntName = (k) => (NST.find((x) => x[0] === k) || ['', ''])[1];
const ntRun = (n) => (n.phase === 'table' ? 'Ищу твои таблицы…' : n.run && n.run.n ? `Сверяю ${n.run.i} из ${n.run.n}` : 'Сверяю…');
const ntBtn = (a, t, cls = 'ghost', x = '') => `<button class="${cls}" data-nt="${a}"${x !== '' ? ` data-x="${esc(String(x))}"` : ''}${NTS.run && !['cancel', 'stop', 'off'].includes(a) ? ' disabled' : ''}>${t}</button>`;
const ntSel = (name, cur0, opts, none) => `<select data-nt-set="${name}"${NTS.run ? ' disabled' : ''} data-i18n-skip>${none ? `<option value="">${esc(window.T ? T(none) : none)}</option>` : ''}${opts.map((o) => `<option${o === cur0 ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
const ntSeg = (key, cur0, L) => `<div class="seg">${L.map(([v, t]) => `<button data-nt-opt="${key}" data-x="${v}" aria-pressed="${cur0 === v}">${t}</button>`).join('')}</div>`;
function ntAsk(a, i) {   // поменяли и здесь, и в Notion: только разные строки, рядом
  const L = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean), A = L(a.here.text), B = L(a.there.text), txt = a.fields.includes('text'), only = (X, Y) => X.filter((l) => !Y.includes(l));
  const side = (v, mine, other) => `${a.fields.includes('title') ? `<p><b>${esc(v.title)}</b></p>` : ''}${a.fields.includes('st') ? `<p class="nt-st">${v.st ? `<span class="pill" data-st="${v.st}">${esc(window.T ? T(ntName(v.st)) : ntName(v.st))}</span>` : esc(v.opt || '—')}</p>` : ''}${a.fields.includes('rate') ? `<p>${'★'.repeat(v.rate || 0) || '—'}</p>` : ''}${txt ? (only(mine, other).slice(0, 8).map((l) => `<p>${esc(l.replace(/^#+ /, '').replace(/\*\*/g, ''))}</p>`).join('') || '<p>—</p>') + (only(mine, other).length > 8 ? '<p>…</p>' : '') : ''}`;
  return `<div class="nt-ask"><b class="nt-t" data-i18n-skip>${esc(a.title)}</b><div class="nt-two"><div><small>В KE Script</small><div data-i18n-skip>${side(a.here, A, B)}</div>${a.rich && txt ? '<p class="nt-no">В Notion на этой странице есть картинки или таблицы, поэтому текст туда не отправить</p>' : ntBtn('here', 'Оставить этот', 'ghost', i)}</div><div><small>В Notion</small><div data-i18n-skip>${side(a.there, B, A)}</div>${ntBtn('there', 'Взять этот', 'ghost', i)}</div></div></div>`;
}
function ntRow() {
  const n = NTS; if (!n) return '';
  if (n.phase === 'table' && !n.tables && !n.run && !n.why) setTimeout(() => { if (NTS === n) window.api.notion('find').then(ntTake); }, 0);   // открыл программу заново, не выбрав таблицу: список ищем сами
  const ic = '<img src="logo-notion.svg" alt="">', at = n.at ? new Date(n.at).toLocaleTimeString(window.KE_I18N && window.KE_I18N.lang === 'en' ? 'en' : 'ru', { hour: '2-digit', minute: '2-digit' }) : '', err = n.why ? `<span class="nt-why">${esc(n.why)}</span>` : '';
  const sub = n.run ? `<span class="nt-run">${ntRun(n)}</span>` : err || { off: 'Сценарии и статусы в обе стороны: поменял здесь, поменялось там', wait: 'Выбери свой Notion в браузере и разреши доступ', table: 'Подключён. Осталось выбрать таблицу', map: 'Подключён. Проверь, всё ли совпало', login: 'Notion просит войти заново', on: at ? `Подключён. Сверено в ${at}` : 'Подключён' }[n.phase];
  const right = { off: ntBtn('connect', 'Подключить'), wait: ntBtn('cancel', 'Отмена'), login: ntBtn('connect', 'Войти') + ntBtn('off', 'Отключить'), table: ntBtn('off', 'Отключить'), map: ntBtn('off', 'Отключить'), on: (n.run ? ntBtn('stop', 'Стоп') : ntBtn('sync', 'Сверить сейчас')) + ntBtn('open', 'Открыть') + ntBtn('off', 'Отключить') }[n.phase];
  let c = '';
  if (n.phase === 'table') c = `<div class="nt-h">Где хранить сценарии</div><div class="nt-l">${ntBtn('make', '<b>Создать новую таблицу</b><small>Название, статус, звёзды и длина. Появится в твоём Notion, видишь её только ты</small>', 'nt-i')}${(n.tables || []).map((t) => `<button class="nt-i" data-nt="pick" data-x="${esc(t.id)}" data-i18n-skip${n.run ? ' disabled' : ''}><b>${esc(t.name)}</b><small>${[t.path && esc(t.path), t.at && (T0 => T0 ? T0('Изменена') : 'Изменена')(window.T) + ' ' + new Date(t.at).toLocaleDateString(window.KE_I18N && window.KE_I18N.lang === 'en' ? 'en' : 'ru', { day: 'numeric', month: 'long' })].filter(Boolean).join(' · ')}</small></button>`).join('')}</div>
    <div class="sh-r5"><label class="sh-f"><input type="text" id="nt-url" autocomplete="off" placeholder="Нет в списке? Вставь ссылку на таблицу" aria-label="Ссылка на таблицу Notion"></label>${ntBtn('url', 'Выбрать')}${ntBtn('find', 'Обновить список')}</div>`;
  if (n.phase === 'map' && n.draft) { const d = n.draft, m = d.map, col = d.cols.find((x) => x.name === m.status);
    c = `<div class="nt-h">Таблица <span data-i18n-skip>«${esc(d.name)}»</span></div>${d.fresh ? '' : !d.cols.length ? '<p class="nt-p">Колонки со статусом в таблице нет: передавать буду только название и текст</p>'
      : col && !ntMore && NST.every(([k]) => m.st[k]) ? `<div class="nt-ok"><i><svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11.500l4.200 4.200L17 7"/></svg></i><div><b>Статусы совпали, настраивать ничего не нужно</b><small>Поменяешь статус здесь, такой же встанет в Notion. И наоборот</small></div><button class="ghost" data-nt-more>Посмотреть</button></div>`
      : `<p class="nt-p">Выбери, как каждый статус называется в твоей таблице</p>${d.cols.length > 1 || !col ? `<label class="nt-m"><span>Колонка со статусом</span>${ntSel('col', m.status, d.cols.map((x) => x.name), 'Не передавать')}</label>` : ''}
      ${col ? `<div class="nt-m nt-hd"><span>В KE Script</span><span>В Notion</span></div>` + NST.map(([k, t]) => `<label class="nt-m"><span>${t}</span>${ntSel(k, m.st[k], col.options, 'Не передавать')}</label>`).join('') + (NST.some(([k]) => !m.st[k]) ? ntBtn('guess', 'Подобрать нейросетью') : '') : ''}`}${d.fresh || m.rate ? '' : '<p class="nt-p">Звёзды останутся только здесь: в таблице Notion для них нет колонки</p>'}
      ${d.fresh ? '' : `<div class="nt-o"><span>Забрать из Notion</span>${ntSeg('pull', d.pull, [['all', 'Все'], ['fresh', 'Кроме снятых'], ['off', 'Не забирать']])}</div>`}<div class="nt-o"><span>Отправить в Notion</span>${ntSeg('push', d.push, [['all', 'Все'], ['ready', 'Без черновиков'], ['off', 'Не отправлять']])}</div>
      ${d.count ? `<p class="nt-c"><span>Придёт сюда: <b>${d.count.pull}</b></span><span>Уйдёт в Notion: <b>${d.count.push}</b></span><span>Уже есть и там, и там: <b>${d.count.same}</b></span></p>` : ''}
      <p class="nt-p">Удалённое не переносится: удалишь в одном месте, в другом сценарий останется</p><div class="nt-b">${ntBtn('back', 'Назад')}${ntBtn('begin', 'Начать обмен', 'main-btn')}</div>`; }
  if (n.phase === 'on' && n.asks.length) c = `<div class="nt-h">Здесь и в Notion разные варианты. Какой оставить?</div>${n.asks.length > 1 ? `<div class="nt-b">${ntBtn('here', 'Везде из KE Script', 'ghost', 'all')}${ntBtn('there', 'Везде из Notion', 'ghost', 'all')}</div>` : ''}${n.asks.map(ntAsk).join('')}`;
  else if (n.phase === 'on' && n.sum) { const g = n.sum.gone || [], q = n.sum.rich || [], li = (L) => L.map((t) => `«${esc(t)}»`).join(', '); c = (g.length ? `<p class="nt-p">В Notion удалены, здесь остались: <span data-i18n-skip>${li(g)}</span></p>` : '') + (q.length ? `<p class="nt-p">В Notion на этих страницах картинки или таблицы, текст туда не пишу, чтобы их не стереть: <span data-i18n-skip>${li(q)}</span></p>` : ''); }
  return row(ic, 'Notion', sub, right, 'nt-row') + (c ? `<div class="nt-f card">${c}</div>` : '');
}
async function ntClick(e) {
  if (e.target.closest('[data-nt-more]')) { ntMore = true; render(true); return true; }
  const o = e.target.closest('[data-nt-opt]'), b = e.target.closest('[data-nt]'); if (!o && !b) return false; if (o) { if (NTS && !NTS.run) ntTake(await window.api.notion('set', { [o.dataset.ntOpt]: o.dataset.x })); return true; }
  const a = b.dataset.nt, x = b.dataset.x;
  if (a === 'url') { const u = $('#nt-url').value.trim(); if (!u) { $('#nt-url').focus(); return true; } ntTake(await window.api.notion('pick', u)); return true; }
  ntTake(a === 'here' || a === 'there' ? await window.api.notion('solve', x === 'all' ? 'all' : +x, a) : await window.api.notion(a, x)); return true;
}
document.addEventListener('change', async (e) => { const q = e.target.closest('[data-nt-set]'); if (!q) return; ntTake(await window.api.notion('set', q.dataset.ntSet === 'col' ? { col: q.value } : { ke: q.dataset.ntSet, opt: q.value })); });
function ntTake(n) {
  if (!n) return; const w = NTS; NTS = n; if (n.phase !== 'map') ntMore = false; const on = cur === 'settings' && setTab === 'main', busyOnly = w && w.run && n.run && w.phase === n.phase;
  if (busyOnly) { const r = document.querySelector('.nt-run'); if (r) r.textContent = ntRun(n); return; }   // ход обмена меняет только строчку, без перерисовки
  if (on && JSON.stringify(w) !== JSON.stringify(n) && !(document.activeElement && document.activeElement.id === 'nt-url' && document.activeElement.value)) render(true);
  if (w && w.run && !n.run && n.phase === 'on') {
    loadHome().then(() => { if (cur === 'home' || cur === 'ready' || cur === 'shot') render(true); else nav(); });
    if (n.asks.length && n.asks.length !== (w.asks || []).length && !on) toast('Сценарий поменялся и здесь, и в Notion', { label: 'Выбрать', fn: () => { store.set('ks-set-tab', setTab = 'main'); go('settings'); } });
  }
}
if (window.api.notion) { window.api.onNotion(ntTake); window.api.notion('state').then(ntTake).catch(() => {}); }
let ytOpen = false;
const ytRow = (s) => row(K.svg('play'), 'YouTube', s.yt ? 'Подключён: просмотры и комментарии берутся по ссылке в «Снятых роликах»' : 'Просмотры и комментарии роликов по ссылке. Нужен бесплатный ключ от Google', s.yt ? '<button class="ghost" data-yt-off>Отключить</button>' : `<button class="ghost" data-yt-form>${ytOpen ? 'Свернуть' : 'Подключить'}</button>`)
  + (ytOpen && !s.yt ? `<div class="yt-f card"><ol><li>Открой <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank">YouTube Data API</a> и нажми «Включить»</li><li>На странице <a href="https://console.cloud.google.com/apis/credentials" target="_blank">«Учётные данные»</a> создай ключ API</li><li>Вставь его сюда. Он хранится только на этом компьютере, зашифрованным</li></ol><div class="sh-r5"><label class="sh-f"><input type="password" id="yt-key" autocomplete="off" placeholder="Ключ API" aria-label="Ключ YouTube"></label><button class="main-btn" data-yt-save>Сохранить</button></div></div>` : '');
// 16.12 живой фон (ui/scene.js): сцена и кто гуляет. auto = его нейросети: пишущая и та, что разбирает; pick = кого выбрал сам, даже если нейросеть не стоит
let liveK = store.get('ks-live', ''), walkM = store.get('ks-walk', 'off'), crewP = store.get('ks-crew', ['claude', 'codex']); if (!Array.isArray(crewP)) crewP = ['claude', 'codex'];
const WALK = [['off', 'Никто'], ['auto', 'Мои нейросети'], ['pick', 'Выбрать']], FACES = [['claude', 'Claude'], ['codex', 'Codex'], ['agy', 'Antigravity']];
const crewNow = () => { if (walkM === 'off') return []; if (walkM === 'pick') return FACES.map((x) => x[0]).filter((k) => crewP.includes(k)); const m = brainKey(), o = S && S.brains ? Object.keys(S.brains).filter((k) => k !== m && S.brains[k].ok) : []; return [m, S && S.rv && S.rv !== m && o.includes(S.rv) ? S.rv : o[0]].filter(Boolean); };
let scWas = '';
function sceneSync() { if (!window.SCENE || (!liveK && walkM === 'off' && !scWas)) return; const o = { kind: PRO ? liveK : '', crew: PRO ? crewNow() : [], main: brainKey(), home: cur === 'home' }, k = JSON.stringify(o); if (k !== scWas) { scWas = k; window.SCENE.set(o); } window.SCENE.busy(wkJobs().length > 0); window.SCENE.dirty(); }
const liveSet = (o) => { if ('live' in o) { liveK = o.live; store.set('ks-live', liveK); if (liveK && store.get('ks-walk', null) === null) store.set('ks-walk', walkM = 'auto'); } if (o.walk) store.set('ks-walk', walkM = o.walk); if (o.crew) store.set('ks-crew', crewP = o.crew); sceneSync(); };
const liveBoxS = () => (!window.SCENE ? '' : `<div class="pz-h">Живой фон</div><div class="pz-grp card"><div class="lv-t">${window.SCENE.KINDS.map(([k, t]) => `<button class="lv-i" data-live="${k}" aria-pressed="${liveK === k}"><span>${k ? '<canvas></canvas>' : ''}</span><b>${t}</b></button>`).join('')}</div>
    ${pzLine(K.svg('good'), 'Кто гуляет', '', `<div class="seg">${WALK.map(([k, t]) => `<button data-walk="${k}" aria-pressed="${walkM === k}">${t}</button>`).join('')}</div>${walkM === 'pick' ? `<div class="lv-f">${FACES.map(([k, t]) => `<button class="lv-c" data-face="${k}" aria-pressed="${crewP.includes(k)}"><canvas data-fc="${k}"></canvas>${t}</button>`).join('')}</div>` : ''}`)}</div>`);
const liveDraw = () => { if (!window.SCENE) return; document.querySelectorAll('.lv-i canvas').forEach((c) => { const k = c.closest('button').dataset.live, key = k + theme + (theme === 'own' ? window.KS_TONE('own').join() : ''); if (c.dataset.k !== key || !c.width) { c.dataset.k = key; window.SCENE.thumb(c, k); } }); document.querySelectorAll('[data-fc]').forEach((c) => window.SCENE.face(c, c.dataset.fc));
  document.querySelectorAll('.st-tile[data-style]').forEach((b) => { const o0 = b.dataset.style === 'mine' ? mine : STYLES.find((x) => x[0] === b.dataset.style)[3], o = { ...o0, theme: (o0.sched ? window.KS_SCHED(o0.sched) : o0.theme) || window.KS_SYS_THEME(), live: o0.live || '' }, w = b.querySelector('.st-win'), c = w.querySelector('canvas'), bg = THEME_BG[o.theme] || window.KS_HEX(o.theme), lt = isLight(o.theme); w.style.setProperty('--b', bg); w.style.setProperty('--c', lt ? `color-mix(in srgb, ${bg} 45%, #fff)` : `color-mix(in srgb, ${bg} 84%, #fff)`); w.style.setProperty('--m', lt ? '46%' : '48%'); if (c && c.dataset.k !== o.live) { c.dataset.k = o.live; window.SCENE.thumb(c, o.live, lt); } });
};
// 16.12 тема по времени: днём одна, вечером другая, часы ставит сам
const thSw = (at, v) => `<div class="sws">${THEMES.map(([k, t]) => `<button class="sw sw-${k}" ${at}="${k}" aria-pressed="${v === k}" title="${t}" aria-label="${t}"></button>`).join('')}</div>`,
  ownUsed = () => (sched ? sched.day === 'own' || sched.eve === 'own' : theme === 'own'), ownCol = () => { const o = window.KS_TONE('own'); return `<div class="own-b"><label><span>Цвет</span><input type="range" class="own-h" data-own="0" min="0" max="359" value="${o[0]}"></label><label><span>Сочность</span><input type="range" data-own="1" min="0" max="130" value="${o[1]}"></label><div class="seg">${[[0, 'Тёмная'], [1, 'Светлая']].map(([k, t]) => `<button data-own-lt="${k}" aria-pressed="${+o[2] === k}">${t}</button>`).join('')}</div></div>`; }, thName = (k) => THEMES.find((x) => x[0] === k)[1];
function thLine() {
  const sg = `<div class="seg">${[['', 'Одна'], ['1', 'По времени']].map(([v, t]) => `<button data-th-mode="${v}" aria-pressed="${!!sched === !!v}">${t}</button>`).join('')}</div>`;
  const tr = (k, t, f) => `<div class="th-r"><span>${t}</span><select data-th-at="${f}" aria-label="${t}: с какого часа" data-i18n-skip>${[...new Set([...Array(48)].map((_x, i) => String(i >> 1).padStart(2, '0') + (i % 2 ? ':30' : ':00')).concat(sched[f]))].sort().map((x) => `<option${x === sched[f] ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>${thSw('data-th-' + k, sched[k])}</div>`;
  return pzLine(SI.theme, 'Тема', sched ? 'Сейчас ' + thName(theme).toLowerCase() : thName(theme), sg + (sched ? `<div class="th-b">${tr('day', 'Днём с', 'from')}${tr('eve', 'Вечером с', 'to')}</div>` : thSw('data-theme-set', theme)) + (ownUsed() ? ownCol() : ''));
}
// свой цвет: ползунок красит окно сразу, без перерисовки; запоминаем каждое движение
const ownSet = (i, v) => { const o = [...window.KS_TONE('own')]; o[i] = v; store.set('ks-own', o); if (theme === 'own') setTheme('own'); };
document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.own; if (k !== undefined) ownSet(+k, +e.target.value); });
const schedTick = () => { const t = window.KS_SCHED(sched); if (t && t !== theme && !ED && !micOn && Date.now() - typedAt > 4000) swapLook(() => { setTheme(t); if (cur === 'settings') render(true); }, true); };
let typedAt = 0; document.addEventListener('input', () => { typedAt = Date.now(); }, true);   // печатает или диктует: тема подождёт, окно под рукой не замирает
setInterval(schedTick, 20000); window.addEventListener('focus', schedTick);
document.addEventListener('change', (e) => { const f = e.target.dataset && e.target.dataset.thAt; if (!f || !sched) return; if (!/^\d\d:\d\d$/.test(e.target.value)) { e.target.value = sched[f]; return; } setSched({ ...sched, [f]: e.target.value }); swapLook(() => { setTheme(window.KS_SCHED(sched)); render(true); }); });
function settingsView() {
  const s = S || { brains: {} };
  const tabs = `<div class="seg s-tabs" role="tablist">${SET_TABS.map(([k, t]) => `<button data-set-tab="${k}" aria-pressed="${setTab === k}">${t}</button>`).join('')}</div>`;
  if (setTab === 'look') return `<div class="s-page pz"><div class="s-top">${tabs}<button class="ghost" data-look-reset title="Тема, цвета, иконки, шрифт и вид карточек станут как при первой установке"${lookIs(LOOK0) ? ' disabled' : ''}>Сбросить вид</button></div><div class="pz-g"><div class="pz-c">
    <div class="pz-h">Внешний вид</div><div class="pz-grp card">
    ${thLine()}
    ${pzLine(SI.icon, 'Значок программы', ICONS.find(([k]) => k === appIcon)[1], `<div class="sws">${ICONS.map(([k, t]) => `<button class="sw ic-sw" data-icon-set="${k}" aria-pressed="${appIcon === k}" title="${t}" aria-label="${t}"><img src="ic-${k}.png" alt=""></button>`).join('')}</div>`)}
    ${pzLine(K.svg('colors'), 'Цвета', { min: 'Почти без цвета', more: 'Звёзды и разбор', max: 'Этапы и значки' }[colors], `<div class="seg">${[['min', 'Минимум'], ['more', 'Средне'], ['max', 'Максимум']].map(([k, t]) => `<button data-colors="${k}" aria-pressed="${colors === k}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('style'), 'Иконки', '', `<div class="seg">${[['color', 'Цветные'], ['theme', 'В тон темы']].map(([k, t]) => `<button data-ic-look="${k}" aria-pressed="${icLook === k}">${t}</button>`).join('')}</div>`)}</div>
    ${liveBoxS()}<div class="pz-h">Чтение</div><div class="pz-grp card">
    ${pzLine(SI.text, 'Размер текста', '', `<div class="seg">${SIZES.map(([v, t]) => `<button data-size="${v}" aria-pressed="${fs === v}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('doc'), 'Шрифт текста', '', `<div class="seg">${FONTS.map(([k, t]) => `<button data-font="${k}" aria-pressed="${txtF === k}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('fit'), 'Уместить в окно', fitMode === 'auto' ? 'Если влезает' : fitMode === 'on' ? 'Если влезает' : 'Листать', `<div class="seg">${FIT_MODES.map(([k, t]) => `<button data-fit="${k}" aria-pressed="${fitMode === k}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('screen'), 'Подсказки для съёмки', { all: 'Экран, вставки, паузы', voice: 'Пауза, акцент, эмоция', off: 'Чистая речь' }[hints], `<div class="seg">${HINTS.map(([k, t]) => `<button data-hints="${k}" aria-pressed="${hints === k}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('width'), 'Ширина текста', txtW === 'auto' ? 'Растёт с окном' : '', `<div class="seg">${WIDTHS.map(([k, t]) => `<button data-width="${k}" aria-pressed="${txtW === k}">${t}</button>`).join('')}</div>`)}</div>
    <div class="pz-h">Сценарии</div><div class="pz-grp card">
    ${pzLine(K.svg('clapper'), 'Вид', '', `<div class="seg">${LOOKS.map(([k, t]) => `<button data-rlook="${k}" aria-pressed="${rdyLook === k}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('cards'), 'Подсветка', colors !== 'max' ? 'При «Максимуме»' : '', `<div class="seg">${CARDS.filter(([k]) => k !== 'line').map(([k, t]) => `<button data-card-look="${k}" aria-pressed="${cardLook === k || (k === 'edge' && cardLook === 'line')}">${t}</button>`).join('')}</div>${/^(edge|line)$/.test(cardLook) ? `<div class="seg pz-sub">${[['edge', 'С палочкой'], ['line', 'Без палочки']].map(([k, t]) => `<button data-card-look="${k}" aria-pressed="${cardLook === k}">${t}</button>`).join('')}</div>` : ''}`)}
    ${pzLine(K.svg('rows'), 'Плотность', '', `<div class="seg">${[[0, 'Свободно'], [1, 'Плотно']].map(([v, t]) => `<button data-rdense="${v}" aria-pressed="${+rdyDense === v}">${t}</button>`).join('')}</div>`)}
    ${pzLine(K.svg('play'), 'Открывать', rdyOne ? 'Сразу сценарий' : 'Сначала превью', `<div class="seg">${[[0, 'Двойным щелчком'], [1, 'Одним']].map(([v, t]) => `<button data-open1="${v}" aria-pressed="${+rdyOne === v}">${t}</button>`).join('')}</div>`)}</div>
    
    <div class="pz-h st-h"><span>Готовые стили</span>${mine && !mineOn() ? '<button data-mine title="Заменит «Свой стиль» тем, что сейчас на экране">Обновить свой</button>' : ''}</div><div class="st-tiles">${mineTile()}${STYLES.map(([k, t, m, o]) => `<button class="st-tile st-${k}" data-style="${k}" aria-pressed="${lookIs(o)}"><span class="st-win m-${m}" aria-hidden="true">${o.live ? '<canvas></canvas>' : ''}<i></i><i></i><i></i><i></i></span><b>${t}</b></button>`).join('')}</div></div>${pzPreview()}</div></div>`;
  const brains = Object.entries(s.brains).map(([k, b]) => row(`<img src="${LOGO[k]}" alt="">`, esc(b.name), b.ok ? esc(b.model) : 'Не установлен: поставь в KE Studio, вкладка «Настройка»',
    (s.brain === k && b.ok ? '<span class="pill">Пишет</span>' : '') + '<span class="radio"></span>', 'brain b-' + k + (s.brain === k && b.ok ? ' on' : '') + (b.ok ? '' : ' off'), b.ok ? ` data-brain="${k}"` : '')).join('');   // 08.12: «Пишет» только у установленной
  // 08.12 аудит п. 2: язык окна и сценариев выбирает он сам (раньше только язык Windows); названия языков не переводятся
  const lg = (window.KE_I18N && window.KE_I18N.lang) || 'ru';
  // только в настоящем KE Script: в показе KE Studio (нет api.uiLang) ключ языка общий с самой KE Studio
  const langRow = window.KE_I18N && window.KE_I18N.set && window.api.uiLang ? row(SI.lang, 'Язык', 'Окно и текст, который пишет нейросеть', `<div class="seg" data-i18n-skip>${[['ru', 'Русский'], ['en', 'English']].map(([k, t]) => `<button data-lang-set="${k}" aria-pressed="${lg === k}">${t}</button>`).join('')}</div>`) : '';
  // 08.12 его «да»: кто разбирает готовый сценарий; одна нейросеть на компьютере = выбирать не из чего, строка говорит об этом
  const oth = Object.keys(s.brains).filter((k) => k !== s.brain && s.brains[k].ok), rvB = (k, t, oth) => `<button data-rv-who="${k}"${oth ? ' class="rv-oth"' : ''} aria-pressed="${k === 'same' ? s.rv === s.brain : s.rv === k}"><img src="${LOGO[k === 'same' ? s.brain : k]}" alt="">${t}</button>`;
  const rvRow = window.api.setRvWho ? row(K.svg('checklist'), 'Кто разбирает', !oth.length ? 'Разбирает та же, что пишет. Появится вторая, разбирать будет она' : s.rv === s.brain ? 'Та же, что пишет: свой текст судит мягче' : `Разбирает ${esc(s.brains[s.rv].name)}: чужой текст проверяет строже`,
    oth.length ? `<div class="seg">${oth.map((k) => rvB(k, esc(s.brains[k].name), 1)).join('')}${rvB('same', 'Та же')}</div>` : '', 'rv-row') : '';
  return `<div class="s-page">${tabs}${langRow}<div class="s-h">Кто пишет сценарии</div>${brains}${rvRow}
    <div class="s-h">Проекты</div>
    ${window.api.notion ? ntRow() : ''}${window.api.ytKey ? ytRow(s) : ''}${row(SI.folder, 'Папка проектов', esc(s.root || ''), '<button class="ghost" id="root">Открыть</button>')}
    <div class="s-h">Обучение</div>
    ${row(K.svg('style'), 'Мой стиль', 'Голос, факты о тебе, оценки и правки: всё, на чём учится нейросеть', '<button class="ghost" data-go="taste">Открыть</button>')}
    ${introOk() ? row(K.svg('doc'), 'Знакомство', 'Полминуты: что где лежит и как настроить вид под себя', '<button class="ghost" data-intro>Показать</button>') : ''}
    ${window.api.exampleOpen ? row(K.svg('play'), 'Пример проекта', 'Как из одной мысли получается сценарий, с подсказками на каждом шаге', '<button class="ghost" data-example>Открыть</button>') : ''}${proCard()}</div>`;
}
// без Pro в KE Script не пускаем (его слова 03.12: «если Pro нету, к нему не должно даваться доступа»)
function lockView() {   // 06.12 аудит: не тупик, сразу кнопка в KE Studio и где там ключ
  return `<div class="lock"><span class="ic big">${SI.key}</span><h1>KE Script работает в KE Studio Pro</h1>
    ${PRO_WHY ? `<p class="lock-why">${esc(PRO_WHY)}</p>` : ''}<p>Pro включается ключом в KE Studio: «Настройка», «Ключ». Потом нажми «Проверить ещё раз»</p><div class="lock-b"><button class="main-btn big" id="studio">Открыть KE Studio</button><button class="ghost big" id="recheck">Проверить ещё раз</button></div></div>`;
}
const STEPS = [['idea', 'Идея'], ['hooks', 'Хуки'], ['script', 'Сценарий'], ['shoot', 'К съёмке']];
function stepsBar() {   // шаги проекта сегментом, как вкладки KE Studio: без номеров
  return `<nav class="steps seg" aria-label="Шаги проекта">${STEPS.map(([k, t]) => `<button data-go="step:${k}" aria-pressed="${cur === 'step:' + k}">${t}</button>`).join('')}</nav>`;
}
// шаг, который делает нейросеть: кнопка запуска или ожидание с живым текстом
let PROI = null, PRO = null, busy = null, aiErr = {}, tick = null, starting = false;
const BTN = { hooks: 'Придумать хуки', script: 'Собрать сценарий', review: 'Найти слабые места', compare: 'Разобрать, что я поменял' };
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const since = () => (busy ? Math.round((Date.now() - busy.t) / 1000) : 0);
const liveFmt = (t) => esc(t).split('\n').map((l) => {
  const h = l.match(/^(#{1,3})\s+(.*)$/);
  l = (h ? h[2] : l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, (m, t) => (P.cueHid((P.inline(m)[0] || [])[1], t, hints) ? '' : `<span class="lc">${t}</span>`));
  return h ? `<span class="lh${h[1].length}">${l}</span>` : l;
}).join('\n');
const liveBox = (kind) => (busy && busy.kind === kind && busy.dir === dir ? `<div class="live${busy.live ? '' : ' empty-live'}" id="live">${busy.live ? liveFmt(busy.live) : esc(brainName()) + ' думает над идеей. Текст появится здесь, как только начнёт писать.'}</div>` : '');
const wTop = (txt, btn, key) => `<div class="w-top"><img src="${LOGO[key] || LOGO[brainKey()]}" alt="">${txt}<span class="grow"></span>${btn}</div>`;   // key: разбор идёт другой нейросетью
function stub(kind, t, s) {
  const run = busy && busy.kind === kind && busy.dir === dir;
  if (run) return wTop(`<span class="dot"></span><span>Пишет ${esc(brainName())} · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>') + liveBox(kind);
  return `<div class="empty-step"><p>${s}</p>${aiErr[kind] ? `<p class="err">${esc(aiErr[kind])}</p>` : ''}<button class="main-btn big" data-ai="${kind}"${busy ? ' disabled' : ''}>${BTN[kind]}</button></div>`;
}
// над готовым результатом: ещё вариант; 08.12 прежние лежат в «_варианты», «‹ 2 из 3 ›» ходит по ним (текущий с правками не теряется)
let VARS = {};
function varNav(kind) {
  const v = VARS[kind]; if (!v || v.n < 2) return '';
  const b = (s, t, off) => `<button class="ghost var-b" data-var="${s}" data-k="${kind}" data-off="${off ? 1 : 0}" title="${t}" aria-label="${t}"${off || busy || askT ? ' disabled' : ''}>${s < 0 ? '‹' : '›'}</button>`;
  return `<span class="var-nav">${b(-1, 'Прежний вариант', v.i <= 1)}<span>${v.i} / ${v.n}</span>${b(1, 'Следующий вариант', v.i >= v.n)}</span>`;
}
// «Попросить» не перерисовывает экран: стрелки гасим и включаем сами, когда он начинает и заканчивает (Gemini 08.12)
const varSync = () => document.querySelectorAll('.var-b').forEach((b) => { b.disabled = b.dataset.off === '1' || !!busy || !!askT; });
function aiBar(kind) {
  const run = busy && busy.kind === kind && busy.dir === dir;
  return wTop(run ? `<span class="dot"></span><span>${esc(brainName())} пишет новый вариант · <b class="el">${mmss(since())}</b></span>` : aiErr[kind] ? `<span class="err">${esc(aiErr[kind])}</span>` : `<span>Написал ${esc(brainName())}. Щёлкни по тексту, чтобы поправить</span>`,
    run ? '<button class="ghost" data-ai-stop>Стоп</button>' : varNav(kind) + `<button class="ghost" data-ai="${kind}"${busy ? ' disabled' : ''}>${kind === 'hooks' ? 'Ещё 5 хуков' : kind === 'review' ? 'Разобрать заново' : 'Новый вариант'}</button>`) + liveBox(kind);
}

// 04.12 его «справа сверху сценарий, только речь… выглядит, будто что-то важное»: переключатель вида над текстом, словами «что показать»
// id m-all / m-speech: на них жмёт знакомство KE Script в KE Studio (ClodexCut-Installer/ui/live.js)
const viewAll = () => hints !== 'off' && (cur === 'settings' ? pzAll : mode !== 'speech');   // видны ли подсказки; в превью «Персонализации» их показывает сама настройка
const viewSw = () => (hints === 'off' ? '<i data-vw hidden></i>' : `<div class="vw" data-vw><span>Показать</span><div class="seg"><button id="m-speech" data-mode="speech" aria-pressed="${!viewAll()}">Только речь</button><button id="m-all" data-mode="all" aria-pressed="${viewAll()}">${hints === 'voice' ? 'Речь и паузы' : 'Речь и экран'}</button></div></div>`);   // подсказок нет = выбирать не из чего
let pzAll = false;
// пример ведёт за руку: над каждым шагом одна карточка «что это и что сделать» и «Дальше». Без номеров: шаги и так видны сверху
const GUIDE = {
  'step:idea': ['Это пример', 'Сюда ты наговариваешь мысль как есть, даже сырую. Из неё нейросеть делает хуки и сценарий.', 'step:hooks', 'Дальше: хуки'],
  'step:hooks': ['Хуки: первые секунды ролика', 'Нейросеть дала 5 вариантов начала. Отметь, что нравится, а что нет: так она учится твоему вкусу. Лучший возьми в сценарий.', 'step:script', 'Дальше: сценарий'],
  'step:script': ['Сценарий: весь текст ролика', 'Это то, что ты говоришь в кадр. Что показать на экране и где вставки, включает «Речь и экран». Щёлкни по абзацу и поправь: нейросеть запомнит, как ты пишешь.', 'step:shoot', 'Дальше: к съёмке'],
  'step:shoot': ['К съёмке: что нужно от тебя', 'Что снять, что найти и что вспомнить до съёмки. Всё, что ты оценил и поправил, лежит в «Мой стиль».', 'home', 'Попробовать со своей идеей'],
};
const guideCard = () => { let g = proj && proj.example && GUIDE[cur]; if (g && hints !== 'all' && cur === 'step:script') g = [g[0], 'Это то, что ты говоришь в кадр. Щёлкни по абзацу и поправь: нейросеть запомнит, как ты пишешь.', ...g.slice(2)]; return g ? `<div class="guide card"><div><b>${g[0]}</b><p>${g[1]}</p></div><button class="main-btn" data-guide="${g[2]}">${g[3]}</button></div>` : ''; };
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
// 15.12 его слова: «чтобы сразу были видны звёздочки… 5 звёзд, 4, 3»: в списках звёзды только показывают (ставятся в шторке и в сценарии):
// кнопки здесь ловили бы щелчок, который открывает строку
const starsRo = (p) => { if (p.ghost) return '<span class="rst"></span>'; const n = p.approved.rating || 0, t = n ? `Оценка ${n} из 5` : 'Без оценки'; return `<span class="rst${n ? '' : ' none'}" role="img" aria-label="${t}" title="${t}">${[1, 2, 3, 4, 5].map((k) => (k <= n ? STAR.replace('<svg', '<svg class="on"') : STAR)).join('')}</span>`; };
const dmy = (t) => { const x = new Date(t); return String(x.getDate()).padStart(2, '0') + '.' + String(x.getMonth() + 1).padStart(2, '0') + '.' + x.getFullYear(); };
const scriptOf = (d) => !!proj && d.name === 'сценарий.md' && d.kind === 'lesson';
// 15.12 его слова: «после разбора… интуитивно хочется утвердить ещё раз… теперь ты уже точно утвердил»; «я его утвердил, чтобы работать мне
// было с ним удобнее, и потом же я его дорабатывал». Два шага: «Утвердить» = в «Готовые» на доработку, «Утвердить к съёмке» = последнее слово:
// статус «Готов к съёмке», и только с него нейросеть берёт образец тона (main.js isFinal)
// Готовый поправили после утверждения (его «слабые места верные, а кнопки «Утвердить» нет… „Внести правки“?»): он остаётся готовым, но на том же
// месте появляется «Утвердить правки»; до этого нейросеть учится на прежней утверждённой версии (main.js okText)
const isShoot = () => (proj.approved.status || 'shoot') === 'shoot';
const isEdited = () => { const d = fileOf('сценарий.md'); return !!(proj && proj.approved && d && P.edited(d.raw, d.mtime, proj.approved, OKT)); };
const inWork = () => !!(proj && proj.approved && window.api.readySet && (!isShoot() || isEdited()));
const toShoot = (c) => (inWork() ? `<button class="${c} ap-go" data-st="shoot">${isShoot() ? 'Утвердить правки' : 'Утвердить к съёмке'}</button>` : `<span class="sh-ok" title="Поправишь текст, и здесь появится «Утвердить правки»">${rdot('shoot')}Готов к съёмке</span>`);
// карточка внизу стоит всегда: черновик, в работе, готов; кнопки одной высоты в один ряд (15.12 его «неравномерно… пропорции ломаются»)
// 16.12 его выбор «А» из макета (`макеты/живой фон и переход 16.12`): карточка одна на все состояния, три статуса всегда на месте, выбранный закрашен.
// Готовый поправил = третья кнопка зовётся «Утвердить правки»
const AP_T = { draft: ['Набросок', 'Вернёшься к нему, когда будет время'], review: ['На разборе', 'Можно разобрать слабые места или поправить самому'], shoot: ['Готов к съёмке', 'Нейросеть учится стилю на этой версии'] };
function approveEnd(d) {
  if (!scriptOf(d) || !window.api.readySet || (busy && busy.kind === 'script' && busy.dir === dir)) return '';
  const a = proj.approved, st = a ? a.status || 'shoot' : '', ed = a && isShoot() && isEdited();
  if (a && a.shot) return `<div class="appr card"><div><b>${esc('Снят ' + dmy(a.shot).slice(0, 5))}</b><span>Просмотры и разбор результата лежат в «Снятых роликах»</span></div><button class="ghost big" data-unshot="${esc(dir)}">Вернуть в сценарии</button><button class="main-btn big" data-go="shot">К результату</button></div>`;
  const [t, sub] = !a ? ['Сценарий написан?', 'Выбери статус, и он уйдёт в «Сценарии». Поменять можно в любой момент'] : ed ? ['Ты поправил готовый сценарий', 'Пока нейросеть учится на прежней версии. Утверди, и возьмёт новую'] : AP_T[st];
  return `<div class="appr card"><div><b>${t}</b><span>${sub}</span>${a ? '<button class="ap-off" data-approve-off title="Сценарий вернётся в «Черновики», его снова можно переписать">Вернуть в черновики</button>' : ''}</div><div class="ap-3${a ? ' has' : ''}">${[['draft', 'Набросок'], ['review', 'На разбор'], ['shoot', 'Готов к съёмке']].map(([k, n]) => `<button class="ap-s s-${k}${st === k ? ' sel' : ''}${ed && k === 'shoot' ? ' ed' : ''}" ${a ? 'data-st' : 'data-approve'}="${k}" aria-pressed="${st === k}">${rdot(k)}<span>${ed && k === 'shoot' ? 'Утвердить правки' : n}</span></button>`).join('')}</div>${a && st === 'shoot' && !ed && SHOT_OK ? `<button class="main-btn big" data-shot="${esc(dir)}">Снят</button>` : ''}</div>`;
}
// переход глазами: текст не прыгает, выбранная кнопка закрашивается, лист на миг светится цветом статуса, слева видно, куда ушёл сценарий
function apBefore() {
  const c = document.querySelector('.appr'); if (!c || still() || store.get('ks-novt', 0)) return null; const cur0 = document.querySelector('#nav .rit:has(.it[aria-current="true"])');
  return { top: c.getBoundingClientRect().top, t: c.querySelector('b').textContent, has: !!(proj && proj.approved), B: Object.fromEntries([...c.querySelectorAll('.ap-s')].map((b) => { const q = getComputedStyle(b); return [b.dataset.st || b.dataset.approve, { background: q.background, color: q.color, borderColor: q.borderColor }]; })), row: cur0 && { html: cur0.outerHTML, i: [...cur0.parentElement.children].indexOf(cur0), h: cur0.offsetHeight } };
}
function apAfter(w) {
  const c = document.querySelector('.appr'), m = $('#main'); if (!w || !c) return; m.style.scrollBehavior = 'auto'; m.scrollTop += c.getBoundingClientRect().top - w.top; m.style.scrollBehavior = '';
  const k = proj && proj.approved ? proj.approved.status || 'shoot' : '', col = { draft: 'var(--st-draft)', review: 'var(--st-review)', shoot: 'var(--st-shoot)' }[k] || 'transparent', go = (e, f, o) => e && e.animate(f, { easing: EASE, ...o });
  c.querySelectorAll('.ap-s').forEach((b) => { const id = b.dataset.st || b.dataset.approve; if (w.B[id]) go(b, [w.B[id], {}], { duration: 460 }); if (id === k) go(b, [{ transform: 'none' }, { transform: 'scale(1.06)', offset: .4 }, { transform: 'none' }], { duration: 420 }); });
  if (c.querySelector('b').textContent !== w.t) go(c.firstElementChild, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380 });
  go(document.querySelector('.rd.card'), [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: `0 0 0 2px ${col}, 0 0 44px -10px ${col}`, offset: .3 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1500 });
  if (w.has === !!k) return; go(document.querySelector(k ? '.rb' : '.w-top'), [{ opacity: 0 }, { opacity: 1 }], { duration: 480 });
  const it = document.querySelector('#nav [data-go="ready"]'), n = it && it.querySelector('.n'); if (!k || !it) return;
  go(it, [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: `0 0 0 2px ${col}`, offset: .35 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1500 }); go(n, [{ transform: 'translateY(9px) scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460 });
  if (w.row) { const g = document.createElement('template'); g.innerHTML = w.row.html; const r = g.content.firstElementChild, nv = $('#nav'); r.inert = true; r.classList.add('gone'); nv.insertBefore(r, nv.children[w.row.i] || null); go(r, [{ height: w.row.h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 520, fill: 'forwards' }).finished.then(() => r.remove(), () => r.remove()); }
}
// 15.12 «сценарии, которые мне не подходят уже, а идея нравится… кнопки переписать нету»: что не так + своими словами, новый вариант рядом с прежним
let rwOn = '', rwText = '', rwSet = new Set();
const RW = ['Нужен другой заход', 'Слишком длинно', 'Звучит не как я'], RW_ANGLE = RW[0];
// чаще нажимает или пишет сам = стоит раньше; свои короткие пожелания становятся кнопками (до трёх). { текст: { n, t, own } }
let rwUse = store.get('ks-rw-use', {}); if (!rwUse || typeof rwUse !== 'object') rwUse = {};
const rwList = () => { const own = Object.keys(rwUse).filter((k) => rwUse[k].own).sort((a, b) => rwUse[b].n - rwUse[a].n || rwUse[b].t - rwUse[a].t).slice(0, 3), n = (k) => (rwUse[k] || { n: 0 }).n; return [...RW, ...own].map((k, i) => [k, i]).sort((a, b) => n(b[0]) - n(a[0]) || a[1] - b[1]).map((x) => x[0]); };
const rwCount = (L, own) => { for (const k of L) rwUse[k] = { n: ((rwUse[k] || {}).n || 0) + 1, t: Date.now() }; if (own) { const k = own.replace(/[.!\s]+$/, ''), was = Object.keys(rwUse).find((x) => x.toLowerCase() === k.toLowerCase()); if (was) { rwUse[was].n++; rwUse[was].t = Date.now(); } else if (k.length >= 4 && k.length <= 36 && !/\n/.test(k)) rwUse[k[0].toUpperCase() + k.slice(1)] = { n: 1, t: Date.now(), own: 1 }; } store.set('ks-rw-use', rwUse); };
const rwRun = () => busy && busy.kind === 'script' && busy.dir === dir;
function rwBox() {
  if (rwRun()) return `<div class="rw card">${wTop(`<span class="dot"></span><span>${esc(brainName())} переписывает · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>')}${liveBox('script')}</div>`;
  if (rwOn !== dir) return aiErr.script && aiErr.scriptDir === dir ? `<p class="err">${esc(aiErr.script)}</p>` : '';
  return `<div class="rw card"><b>Как переписать?</b><button class="rw-a" data-rw-t="" aria-pressed="${!rwSet.size && !rwText.trim()}"><i></i><span><b>Пусть решит нейросеть</b><small>Сама найдёт слабые места и перепишет в твоём стиле</small></span></button>
    <div class="rw-l">Или подскажи, что поменять</div><div class="rw-c">${rwList().map((t) => `<button class="rw-t" data-rw-t="${esc(t)}" aria-pressed="${rwSet.has(t)}"${RW.includes(t) ? '' : ' data-i18n-skip'}>${esc(t)}</button>`).join('')}</div>
    <div class="rw-x"><textarea id="rw-x" rows="2" placeholder="Своими словами: что оставить, что поменять" aria-label="Что поменять в сценарии">${esc(rwText)}</textarea><button class="ask-mic${micOn && micTo === 'rw' ? ' rec' : ''}" id="rw-mic" title="Надиктовать" aria-label="Надиктовать">${MIC}</button></div>
    <div class="rw-f"><span>Идея и факты останутся. Прежний вариант тоже: вернёшься к нему стрелкой ‹</span><button class="ghost" data-rw="no">Отмена</button><button class="main-btn" data-rw="go"${busy ? ' disabled' : ''}>Переписать</button></div></div>`;
}
document.addEventListener('input', (e) => { if (e.target.id === 'rw-x') { rwText = e.target.value; rwMark(); } });
function rwMark() { const a = document.querySelector('.rw-a'); if (a) a.setAttribute('aria-pressed', !rwSet.size && !rwText.trim()); }
function rwClick(e) {
  const c = e.target.closest('[data-rw-t]'), b = e.target.closest('[data-rw]'); if (c) { const t = c.dataset.rwT; if (!t) { rwSet.clear(); rwText = ''; const x = $('#rw-x'); if (x) x.value = ''; document.querySelectorAll('.rw-t').forEach((b) => b.setAttribute('aria-pressed', false)); rwMark(); return true; } if (rwSet.has(t)) rwSet.delete(t); else rwSet.add(t); c.setAttribute('aria-pressed', rwSet.has(t)); rwMark(); return true; } if (!b) return false;
  const stop = () => { if (micOn && micTo === 'rw') mic('rw'); };
  if (b.dataset.rw === 'open') { if (rwRun()) return true; stop(); rwOn = rwOn === dir ? '' : dir; rwText = ''; rwSet = new Set(); render(true); const x = $('#rw-x'); if (x) { x.closest('.rw').scrollIntoView({ block: 'nearest' }); x.focus({ preventScroll: true }); } return true; }
  if (b.dataset.rw === 'no') { stop(); rwOn = ''; render(true); return true; }
  (async () => { b.disabled = true; await micFinish('rw'); const own = rwText.trim(), wish = [...rwSet, own].filter(Boolean).join('. '), fresh = rwSet.has(RW_ANGLE); rwCount([...rwSet], own); if (ED) edClose(true); if (saving) await saving; rwOn = ''; startAI('script', { wish, fresh }); })(); return true;
}
function readyBar() {   // 06.12 аудит: одна строка (звёзды, статус, сравнение); «Убрать из готовых» внизу сценария, дата в строке цифр
  const a = proj.approved;
  return `<div class="rb">${stars(a.rating || 0, dir)}<div class="seg st-seg">${STATUS.map(([k, t]) => `<button data-st="${k}" aria-pressed="${(a.status || 'shoot') === k}">${t}</button>`).join('')}</div><span class="grow"></span>
    ${varNav('script')}${rvBtn()}${window.api.readySet && !proj.example ? `<button class="ghost" data-rw="open" aria-pressed="${rwOn === dir}" title="Идея нравится, текст нет: нейросеть напишет новый вариант"${rwRun() ? ' disabled' : ''}>Переписать</button>` : ''}<button class="ghost" data-copy-sc title="${hints === 'off' ? 'Весь текст по главам с таймкодами' : 'Весь текст по блокам: главы, таймкоды, экран. В режиме «Только речь» только речь'}">Скопировать</button>${AIT ? '<button class="ghost" data-go="step:compare" title="Сравнить с тем, что написала нейросеть">Сравнить</button>' : ''}</div>`;
}
// 06.12 его выбор из 10 макетов (`макеты/готовые 06.12`): основной вид «Шторка» (список, справа выезжает сценарий или разбор), ещё виды
// «Доска», «Карточки», «Главный» переключателем. Кружок статуса слева: зелёный готов, оранжевый на разборе, красный набросок (его слова:
// «готовый сценарий… кругляшок зелененький, на разборе… оранжевенький, набросок… красненьким»). Разбор и «Скопировать» у сценария прямо
// здесь («возможность разбора не отдельной вкладкой… кнопка «Отправить на разбор»… и там же… скопировать»). Двойной щелчок открывает
// сценарий целиком. Длина и кнопки делят одно место справа: без наведения пустоты нет (его «пространство справа пустое не очень нравится»)
// 07.12 его слова: «чтобы можно было настроить внешний вид в настройках… а в готовом сценарии по стандарту… 10-й макет»: переключатель в «Настройках», не в шапке
const LOOKS = [['steps', 'Этапы'], ['board', 'Доска'], ['cards', 'Карточки'], ['focus', 'Следующий']];   // 15.12: «убрать список»; кто на нём сидел, попадёт в «Этапы»
let rdyOne = !!store.get('ks-open1', false);   // 16.12 «сразу по одному клику заходить, если человеку это нужно, но по стандарту по двойному»
let rdyDense = !!store.get('ks-rdy-dense', false), rdyLastPane = '';   // 07.12 моя добавка в «Персонализацию» (он: «какую-то настройку… которую ты считаешь нужным»): плотные строки
let rdyTab = store.get('ks-rdy-tab', 'all'), rdyLook = store.get('ks-rdy-look', 'steps'), rdySel = '';
if (!LOOKS.some(([k]) => k === rdyLook)) rdyLook = 'steps';   // прежние «Обложки / Таблица» = основной вид
const STL = Object.fromEntries(STATUS), ST_ORD = STATUS.map(([k]) => k);
const rdot = (k) => `<i class="sdot s-${k}"></i>`;
const RIC = {
  copy: K.svg('copy'), rev: K.svg('checklist'),
  go: '<svg class="bi" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  x: '<svg class="bi" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
// текст сценария и разбора каждого готового: читается без открытия проекта (peek), заново, когда папка поменялась
const PEEK = {}; let peeking = false;
async function peekAll(R) {
  if (peeking || !window.api.peek) return;
  const todo = R.filter((p) => !p.ghost && (!PEEK[p.dir] || PEEK[p.dir].mt !== p.mtime)); if (!todo.length) return;
  peeking = true; let got = 0;
  try { for (const p of todo) {
    const o = await Promise.resolve(window.api.peek(p.dir)).catch(() => null), f = (n) => o && o.files && o.files.find((x) => x.name === n);
    if (!o || o.error) continue;   // 08.12 аудит п. 17: не прочиталось = не запоминаем, прочитаем при следующем заходе (иначе «Читаю сценарий…» навсегда)
    got++;
    PEEK[p.dir] = { mt: p.mtime, sc: f('сценарий.md') ? P.parse(f('сценарий.md').text, 'сценарий.md') : null, rv: f('разбор сценария.md') ? Object.assign(P.parse(f('разбор сценария.md').text, 'разбор сценария.md'), { raw: f('разбор сценария.md').text }) : null,
      raw: f('сценарий.md') ? f('сценарий.md').text.replace(/\r\n?/g, '\n') : '', fx: o && o.review };   // 08.12: текст для проверки «было» и правки разбора
  } } finally { peeking = false; }
  if (got && (cur === 'ready' || (cur === 'settings' && setTab === 'look'))) render(true);   // ничего не прочиталось = не перерисовываем (Gemini: иначе бесконечный круг)
}
// 15.12: в списке было «Разбор · 3», а в самом сценарии «Разбор · 2»: список считал и поправленное. Теперь один счёт на всё окно (rvState)
const weakN = (p) => { const d = PEEK[p.dir]; return d && d.rv ? rvState(d.rv, d.fx, d.raw).filter((x) => x.lvl === 'red' && !x.closed && !(x.f && x.f.fix && cueOnly(x.f.fix.was, x.f.fix.now))).length : 0; };
const hasRv = (p) => !!(PEEK[p.dir] && PEEK[p.dir].rv);   // 08.12: разбор бывает «чисто», 0 слабых мест не значит «разбора нет»
const rvLabel = (p, none) => (hasRv(p) ? 'Разбор' + (weakN(p) ? ' · ' + weakN(p) : '') : none);
const speechOf = (p, n) => { const d = PEEK[p.dir] && PEEK[p.dir].sc, out = []; if (d && d.chapters) for (const c of d.chapters) for (const b of c.b) if (b.k === 'p' && out.length < n) out.push(P.plain(b.v.filter((x) => x[0] === 't'))); return out.join(' '); };
const rlen = (p) => esc((p.len || '').split(',')[0]);
const rday = (t) => { const d = new Date(t), en = window.KE_I18N && window.KE_I18N.lang === 'en';   // 07.12 проверка английского: месяц был русским
  return en ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getDate() : d.getDate() + ' ' + ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.getMonth()]; };
const stOfP = (p) => p.approved.status || 'shoot';
// справа: разбор виден всегда (08.12 «в списке… нет разбора»), длина, по наведению на её месте «Скопировать»
// 09.12 его слова: «Отправить на разбор, написать, либо разобрать»: без разбора «Разобрать». «чтобы помечалось… горизонтальный это сценарий, либо рилс сценарий»: рамка кадра у длины, видна всегда
const fmtTag = (p) => { const y = p.format === 'yt'; return `<i class="ffm${y ? ' yt' : ''}" title="${y ? 'Горизонтальный, YouTube' : 'Вертикальный, Reels'}" aria-label="${y ? 'Горизонтальный, YouTube' : 'Вертикальный, Reels'}"></i>`; };
const reMeta = (p) => `${starsRo(p)}<span class="re-l">${fmtTag(p)}<span class="rs-len">${rlen(p)}</span></span>`;
const gl = (p) => `card rcard${p.ghost ? '' : ' gl s-' + stOfP(p)}${p.dir === rdySel ? ' on' : ''}" data-rsel="${esc(p.dir)}" tabindex="0" role="button" title="${rdyOne ? 'Открыть сценарий' : 'Двойной щелчок: открыть сценарий'}"`;   // общее у карточек всех видов: подсветка этапа, выбор, двойной щелчок
const reCard = (p) => `<div class="re-k ${gl(p)}><div class="re-t" data-i18n-skip><b>${esc(p.name)}</b>${p.hook ? `<p>${esc(p.hook)}</p>` : ''}</div><div class="re-m">${reMeta(p)}</div>${reNext(p)}</div>`;
// 07.12: ключи разбора нейросеть пишет по-русски на любом языке (main.js TASKS.review); в английском окне показываем их по-английски
const RV_KEYS = { 'Что работает': 'What works', 'Начни с этого': 'Start with this', 'Где': 'Where', 'Почему': 'Why', 'Как поправить': 'How to fix', 'Чисто': 'Clean', 'Стало': 'Becomes' };
const RV_EN = () => !!(window.KE_I18N && window.KE_I18N.lang === 'en');
// 15.12 его слова: «что-то меня в нём отталкивает… без вкладок «Экран», «с ухмылкой»… просто текст оставлять… убрать лишнее»: шторка = лист с речью.
// Сверху статус и название, снизу три действия, они на месте при прокрутке. Разбор открывается в самом сценарии, вкладок нет
function rdyPane(p) {
  const d = PEEK[p.dir], run = busy && busy.kind === 'review' && busy.dir === p.dir, k = stOfP(p), C = (d && d.sc && d.sc.chapters) || [];
  const st = `<span class="chip rp-st" data-chip>${rdot(k)}${esc(STL[k])}${DOWN}<span class="menu">${STATUS.map(([x, t]) => `<button data-st="${x}" data-sdir="${esc(p.dir)}" class="${x === k ? 'on' : ''}"><span>${rdot(x)}${t}</span></button>`).join('')}</span></span>`;
  const body = C.length ? C.map((c) => ({ c, b: c.b.filter((x) => x.k !== 'cue') })).filter((x) => x.b.length).map(({ c, b }) => `<section class="rp-ch"><h4>${esc(c.title)}</h4><div class="body">${blocks(b).replace(/ data-ed="[^"]*"/g, '')}</div></section>`).join('')
    : `<p class="rp-soft">${!d ? 'Читаю сценарий…' : d.sc ? 'В сценарии нет глав с таймкодами: открой его целиком' : 'Сценария в папке нет'}</p>`;
  const rv = run ? `<button class="ghost" data-ai-stop title="Остановить разбор">Разбирает · <b class="el">${mmss(since())}</b></button>`
    : hasRv(p) ? `<button class="ghost" data-rvopen="${esc(p.dir)}">${rvLabel(p)}</button>` : `<button class="ghost" data-rrev="${esc(p.dir)}"${busy ? ' disabled' : ''}>Разобрать</button>`;
  const still = rdyLastPane === p.dir; rdyLastPane = p.dir;   // та же шторка при перерисовке (звезда, статус, конец разбора): без повторного въезда
  return `<aside class="rpane card${still ? ' still' : ''}" data-d="${esc(p.dir)}" aria-label="Сценарий"><div class="rp-h">${st}<span class="grow"></span>${delB(p.dir)}<button class="rib" data-rx title="Закрыть (Esc)" aria-label="Закрыть">${RIC.x}</button></div>
    <h2 class="rp-t" data-i18n-skip>${esc(p.name)}</h2><div class="rp-m">${stars(p.approved.rating || 0, p.dir)}<span>${rlen(p)}</span></div>
    <div class="rp-body">${body}</div>
    ${aiErr.review && aiErr.reviewDir === p.dir && !run ? `<p class="err">${esc(aiErr.review)}</p>` : ''}<div class="rp-b"><button class="main-btn" data-ropen="${esc(p.dir)}">Открыть</button><button class="ghost" data-rcopy="${esc(p.dir)}">Скопировать</button>${canShot(p) ? shotBtn(p.dir) : rv}</div></aside>`;
}
// один следующий шаг карточки «Этапов»: готов = скопировать текст, на разборе = что осталось, без разбора = разобрать
function reNext(p) {
  const b = (attr, t, c = '') => `<button class="ghost re-b${c}" ${attr}="${esc(p.dir)}">${t}</button>`, n = weakN(p);
  if (p.ghost || !PEEK[p.dir]) return '<span class="re-b"></span>';
  if (busy && busy.kind === 'review' && busy.dir === p.dir) return '<span class="re-b">Разбирает…</span>';
  if (stOfP(p) === 'shoot') return p.changed ? b('data-ropen', 'Есть правки', ' left') : SHOT_OK ? b('data-shot', 'Снят', ' shot') : b('data-rcopy', 'Скопировать');
  return !hasRv(p) ? b('data-rrev', 'Разобрать') : b('data-rvopen', n ? `Поправить · ${n}` : 'Открыть', n ? ' left' : '');
}
// ---- «Снят» (15.12 его слова: «кнопочка “снят”… слева вкладка отснятые ролики… сколько просмотров, удачно, неудачно… смотреть выхлоп, и чтобы нейронка могла анализировать») ----
const SHOT_OK = !!window.api.resultAi;   // в показе KE Studio этого нет
const isShot = (p) => !!(p.approved && p.approved.shot), inReady = (p) => !!p.approved && !p.approved.shot;
const canShot = (p) => SHOT_OK && !p.ghost && stOfP(p) === 'shoot' && !p.changed;
const shotBtn = (d) => `<button class="ghost sh-b" data-shot="${esc(d)}" title="Ролик отснят: уйдёт в «Снятые ролики», там впишешь просмотры">${K.svg('good')}Снят</button>`;
const VERD = [['hit', 'Залетел'], ['ok', 'Нормально'], ['flop', 'Не зашёл']], VT = Object.fromEntries(VERD);
const numS = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
let worksOpen = false, shotOpen = '', shotRun = null, shotRunT = 0, shotErr = {}, shotAdd = false, shotYt = '', shotF = 'all', shotS = store.get('ks-shot-sort', 'new');   // раскрытый ролик; кого сейчас разбирает нейросеть ('' = все); фильтр и порядок
const mdBox = (t) => { const d = P.parse(t, 'x.md'); return (d.sections || []).map((s) => `<section><h4>${esc(s.title)}</h4><div class="body" data-i18n-skip>${blocks(s.b).replace(/ data-ed="[^"]*"/g, '')}</div></section>`).join(''); };
// все снятые одним видом: по сценариям KE Script и добавленные руками (id «~x…»)
const films = () => [...H.projects.filter((p) => isShot(p) && !p.example).map((p) => ({ dir: p.dir, name: p.name, hook: p.hook, format: p.format, len: p.len, shot: p.approved.shot, res: p.approved.res || {}, result: p.result })),
  ...(H.extra || []).map((x) => ({ dir: x.id, name: x.title, hook: x.hook || '', format: x.format || 'reels', len: x.len || '', shot: x.shot, res: x.res || {}, result: x.result, own: true, text: x.text || '' }))];
const midOf = (A) => { const v = A.slice().sort((a, b) => a - b), n = v.length; return n ? (n % 2 ? v[n >> 1] : (v[n / 2 - 1] + v[n / 2]) / 2) : 0; };
const whenF = (p) => p.res.pub || p.shot, hasV = (p) => Number.isFinite(p.res.views), hasRes = (p) => hasV(p) || !!p.res.verdict || !!p.res.note || !!p.res.comments;
const secF = (p) => { const m = String(p.len || '').match(/(\d+(?:[.,]\d+)?)\s*(мин|min|сек|sec)/i); return m ? parseFloat(m[1].replace(',', '.')) * (/^м|^min/i.test(m[2]) ? 60 : 1) : 0; };
const ytLink = (u) => /^https?:\/\/(?:[\w-]+\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?|shorts\/|live\/|embed\/))/i.test(u || '');
function shotChart(V, mid) {   // столбики по времени, цвет = оценка, пунктир = обычный результат; щелчок открывает ролик
  const L = V.slice().sort((a, b) => whenF(a) - whenF(b)).slice(-24), max = Math.max(...L.map((p) => p.res.views), 1);
  return `<section class="sh-g card"><div class="sh-gh"><b>Как менялись просмотры</b><span class="sh-lg">${VERD.map(([k, t]) => `<i class="v-${k}">${t}</i>`).join('')}</span></div><div class="sh-bars" data-mid="${(Math.min(1, mid / max) * 100).toFixed(1)}"><u><em>${esc('обычно ' + numS(Math.round(mid)))}</em></u>${L.map((p) => `<button class="v-${p.res.verdict || 'no'}" data-shot-go="${esc(p.dir)}" data-h="${Math.max(2, p.res.views / max * 100).toFixed(1)}" title="${esc(p.name + ' · ' + numS(p.res.views))}" aria-label="${esc(p.name + ', ' + numS(p.res.views))}"><s></s></button>`).join('')}</div></section>`;
}
// высоты ставит код: атрибут style в разметке запрещён правилами окна (CSP)
function shotSize() {
  document.querySelectorAll('.sh-bars button').forEach((b) => { b.firstElementChild.style.height = b.dataset.h + '%'; });
  const g = document.querySelector('.sh-bars'); if (g) g.querySelector('u').style.bottom = g.dataset.mid + '%';
  document.querySelectorAll('.sh-cut [data-w2]').forEach((b) => { b.style.width = b.dataset.w2 + '%'; });
}
function shotCuts(V) {   // что с чем сравнить: группа идёт в счёт с двух роликов, строка показывается, когда есть хотя бы две группы
  const by = (t, f) => { const G = new Map(); for (const p of V) { const k = f(p); if (k) G.set(k, [...(G.get(k) || []), p.res.views]); } const R = [...G].filter(([, a]) => a.length > 1).map(([k, a]) => ({ k, n: a.length, m: midOf(a) })); return R.length > 1 ? { t, R } : null; };
  const C = [by('Формат', (p) => (p.format === 'yt' ? 'YouTube' : 'Reels')), by('Длина', (p) => { const s = secF(p); return !s ? '' : s <= 45 ? 'до 45 сек' : s <= 75 ? '45–75 сек' : s <= 120 ? '75–120 сек' : 'дольше 2 мин'; }), by('День выхода', (p) => (p.res.pub ? (/[06]/.test(new Date(p.res.pub).getDay()) ? 'выходные' : 'будни') : ''))].filter(Boolean);
  if (!C.length) return ''; const max = Math.max(...C.flatMap((c) => c.R.map((x) => x.m)), 1);
  return `<section class="sh-cut card"><b>Что набирает больше</b>${C.map((c) => `<div class="sh-ct"><span>${c.t}</span><div>${c.R.sort((a, b) => b.m - a.m).map((x) => `<p><span>${x.k}</span><i><s data-w2="${(x.m / max * 100).toFixed(1)}"></s></i><b>${numS(Math.round(x.m))}</b><em>${x.n} ${plural(x.n, 'ролик', 'ролика', 'роликов')}</em></p>`).join('')}</div></div>`).join('')}</section>`;
}
const shField = (t, b) => `<label class="sh-f"><span>${t}</span>${b}</label>`;
function shotCard(p, V) {
  const r = p.res, D = esc(p.dir), open = shotOpen === p.dir, has = hasV(p), O = midOf(V.filter((x) => x !== p).map((x) => x.res.views)), k = has && O ? r.views / O : 0, any = hasRes(p), f = shField;
  const n = (key, t, ph = '') => f(t, `<input type="text" inputmode="numeric" data-res="${key}" value="${Number.isFinite(r[key]) ? numS(r[key]) : ''}" placeholder="${ph}">`);
  const rel = k ? `<em class="${k >= 1.3 ? 'up' : k <= .7 ? 'dn' : ''}">${k >= 1.05 ? `×${(k >= 10 ? Math.round(k) : k.toFixed(1)).toString().replace('.', ',')} к обычному` : k <= .95 ? `${Math.max(1, Math.round(k * 100))}% от обычного` : 'как обычно'}</em>` : '';
  const body = !open ? '' : `<div class="sh-b2"><div class="sh-r">${n('views', 'Просмотры', '12 500 или 12,5к')}<div class="sh-f"><span>Как зашёл</span><div class="seg">${VERD.map(([x, t]) => `<button data-verd="${x}" aria-pressed="${r.verdict === x}">${t}</button>`).join('')}</div></div></div>
    <div class="sh-r4">${n('likes', 'Лайки')}${n('saves', 'Сохранения')}${n('subs', 'Подписки')}${n('keep', 'Досмотр, %')}</div>
    <div class="sh-r5">${f('Ссылка на ролик', `<input type="text" data-res="link" value="${esc(r.link || '')}" placeholder="https://…">`)}${ytLink(r.link) ? `<button class="ghost" data-yt="${D}"${shotYt ? ' disabled' : ''}>${shotYt === p.dir ? 'Забираю…' : 'Взять с YouTube'}</button>` : ''}${r.link ? `<a class="ghost sh-l" href="${esc(r.link)}" target="_blank">Открыть</a>` : ''}</div>
    ${f('Что заметил сам', `<textarea data-res="note" rows="2" placeholder="Например: досматривали до примера, дальше уходили">${esc(r.note || '')}</textarea>`)}
    ${f('Комментарии зрителей', `<textarea data-res="comments" rows="4" placeholder="Скопируй комментарии под роликом и вставь сюда всё разом">${esc(r.comments || '')}</textarea>`)}
    ${p.own ? f('Текст ролика', `<textarea data-own="text" rows="3" placeholder="По нему нейросеть поймёт, что сработало">${esc(p.text)}</textarea>`) : ''}
    ${p.result ? `<div class="sh-md">${mdBox(p.result)}</div>` : ''}${shotErr[p.dir] ? `<p class="err">${esc(shotErr[p.dir])}</p>` : ''}
    <div class="sh-a">${p.own ? `<button class="ghost" data-shot-del="${D}">Убрать из базы</button>` : `<button class="ghost" data-unshot="${D}">Вернуть в сценарии</button>`}<span class="grow"></span>${p.own ? '' : `<button class="ghost" data-ropen="${D}">Сценарий</button>`}${shotRun === p.dir ? `<span class="sh-wait">${esc(brainName() + ' разбирает…')}</span><button class="ghost" data-ai-stop>Стоп</button>` : `<button class="main-btn" data-shot-ai="${D}"${any && shotRun === null && !busy ? '' : ' disabled'}${any ? '' : ' title="Сначала впиши просмотры, оценку или комментарии"'}>${p.result ? 'Повторный разбор' : 'Разобрать результат'}</button>`}</div></div>`;
  return `<article class="sh-k card v-${r.verdict || 'no'}${open ? ' on' : ''}" data-d="${D}"><button class="sh-h" data-shot-open="${D}" aria-expanded="${open}"><span class="sh-t"><b data-i18n-skip>${esc(p.name)}</b><small><span data-i18n-skip>${esc(dmy(whenF(p)))}</span><span>${FMT[p.format] || ''}</span>${r.verdict ? `<i class="sh-v">${VT[r.verdict]}</i>` : ''}</small></span><span class="sh-c">${has ? `<b>${numS(r.views)}</b>${rel || '<em>просмотров</em>'}` : '<em>Впиши просмотры</em>'}</span>${DOWN}</button>${body}</article>`;
}
function shotView() {
  const L = films(), V = L.filter(hasV), v = (p) => p.res.views, mid = midOf(V.map(v)), best = V.slice().sort((a, b) => v(b) - v(a))[0], J = L.filter((p) => p.res.verdict), hit = J.filter((p) => p.res.verdict === 'hit').length, f = shField;
  const ytAll = S && S.yt && L.some((p) => ytLink(p.res.link)) ? `<button class="ghost" data-yt-all${shotYt ? ' disabled' : ''}>${shotYt === 'all' ? 'Обновляю…' : 'Обновить с YouTube'}</button>` : '';
  const head = `<header class="rdy-h"><h1>Снятые ролики</h1>${L.length ? `<span class="rdy-n">${L.length}</span>` : ''}<span class="grow"></span>${ytAll}<button class="ghost" data-shot-add aria-expanded="${shotAdd}">Добавить ролик</button></header>`;
  const add = shotAdd ? `<form class="sh-add card" data-shot-form><div class="sh-r3">${f('Название', '<input type="text" name="title" maxlength="160" placeholder="О чём ролик">')}${f('Ссылка, если есть', '<input type="text" name="link" placeholder="https://…">')}</div>${f('Текст ролика, если есть', '<textarea name="text" rows="3" placeholder="По нему нейросеть поймёт, что сработало"></textarea>')}<div class="sh-a"><span class="sh-tip">Для роликов, которые ты снял раньше или без KE Script</span><span class="grow"></span><button type="button" class="ghost" data-shot-add>Отмена</button><button class="main-btn">Добавить</button></div></form>` : '';
  if (!L.length) return page(head + add + (shotAdd ? '' : `<div class="empty card">${tile('trophy')}<b>Здесь будет твоя база роликов</b>Нажми «Снят» у готового сценария или добавь старые ролики. Впишешь просмотры, и нейросеть поймёт, что у тебя заходит</div>`), '', 'rdy');
  const st = (b, t) => `<div class="sh-n"><b>${b}</b><span>${t}</span></div>`, run = shotRun === '', filled = L.filter(hasRes).length;
  const top = V.length || J.length ? `<div class="sh-top card">${V.length ? st(numS(Math.round(mid)), 'обычный результат') : ''}${J.length ? st(esc(`${hit} из ${J.length}`), 'залетели') : ''}${V.length ? st(numS(V.reduce((s, p) => s + v(p), 0)), 'всего просмотров') : ''}${V.length > 1 ? `<button class="sh-n sh-best" data-shot-go="${esc(best.dir)}"><b data-i18n-skip>${esc(best.name)}</b><span>лучший ролик</span></button>` : ''}</div>` : '';
  const works = filled >= 2 || H.works ? `<section class="sh-w card"><div class="sh-wh">${tile('trophy')}<div><b>Что у тебя заходит</b><span>${run ? esc(brainName() + ' сравнивает ролики…') : H.works ? 'Нейросеть помнит это, когда пишет новые хуки и сценарии' : 'Нейросеть сравнит ролики и найдёт, что общего у удачных'}</span></div>${run ? '<button class="ghost" data-ai-stop>Стоп</button>' : `${H.works ? `<button class="ghost" data-works aria-expanded="${worksOpen}">${worksOpen ? 'Свернуть' : 'Посмотреть'}</button>` : ''}<button class="${H.works ? 'ghost' : 'main-btn'}" data-shot-ai=""${shotRun !== null || busy ? ' disabled' : ''}>${H.works ? 'Обновить' : 'Найти'}</button>`}</div>${shotErr[''] ? `<p class="err">${esc(shotErr[''])}</p>` : ''}${H.works && worksOpen ? `<div class="sh-md">${mdBox(H.works)}</div>` : ''}</section>` : '';
  const cnt = (k) => L.filter((p) => (k === 'no' ? !hasRes(p) : p.res.verdict === k)).length; if (shotF !== 'all' && !cnt(shotF)) shotF = 'all';
  const bar = L.length > 2 ? `<div class="sh-bar"><div class="rdy-tabs">${[['all', 'Все', L.length], ...VERD.map(([k, t]) => [k, t, cnt(k)]), ['no', 'Без цифр', cnt('no')]].filter((x) => x[2]).map(([k, t, c]) => `<button class="v-${k}" data-shot-f="${k}" aria-pressed="${shotF === k}">${/hit|ok|flop/.test(k) ? '<span class="sh-d"></span>' : ''}${t}<i>${c}</i></button>`).join('')}</div><span class="grow"></span><div class="seg">${[['new', 'Свежие'], ['top', 'По просмотрам']].map(([k, t]) => `<button data-shot-s="${k}" aria-pressed="${shotS === k}">${t}</button>`).join('')}</div></div>` : '';
  const list = L.filter((p) => shotF === 'all' || (shotF === 'no' ? !hasRes(p) : p.res.verdict === shotF)).sort((a, b) => (shotS === 'top' ? (b.res.views ?? -1) - (a.res.views ?? -1) : whenF(b) - whenF(a)));
  return page(head + add + top + (V.length > 2 ? shotChart(V, mid) : '') + works + shotCuts(V) + bar + `<div class="sh-l2">${list.map((p) => shotCard(p, V)).join('')}</div>`, '', 'rdy');
}
async function shotSet(d, patch) {
  if (d[0] === '~') { const x = await window.api.shotExtra(d, patch); if (!x) { toast('Не получилось сохранить'); return null; } H.extra = (H.extra || []).map((y) => (y.id === d ? x : y)); return x; }
  const a = await window.api.readySet(d, patch); if (!a) { toast(a === false ? 'Не получилось: открой проект ещё раз' : 'Нужен KE Studio Pro'); return null; }
  const p = H.projects.find((x) => x.dir === d); if (p) p.approved = a; if (proj && d === dir) proj.approved = a; return a;
}
// данные YouTube в ролик: чего YouTube не отдал, то не затираем. -> '' или почему не вышло
async function ytFill(d, link) {
  const r = await Promise.resolve(window.api.ytGet(link)).catch(() => null); if (!r || !r.ok) return (r && r.why) || 'Не получилось';
  const res = { ytAt: Date.now() }; for (const [k, v] of [['views', r.views], ['likes', r.likes], ['comN', r.comN], ['pub', r.at]]) if (Number.isFinite(v)) res[k] = v; if (r.comments) res.comments = r.comments;
  const own = d[0] === '~' && r.sec ? { len: r.sec < 120 ? `~${r.sec} сек` : `~${Math.round(r.sec / 60)} мин`, format: /\/shorts\//i.test(link) || r.sec <= 180 ? 'reels' : 'yt' } : {};
  return await shotSet(d, { res, ...own }) ? '' : 'Не получилось сохранить';
}
const SHQ = '[data-shot], [data-unshot], [data-shot-open], [data-verd], [data-shot-ai], [data-works], [data-shot-go], [data-shot-f], [data-shot-s], [data-shot-add], [data-shot-del], [data-yt], [data-yt-all]';
async function shotClick(e) {
  let b; const t = (q) => e.target.closest(q);
  const needYt = () => { if (S && S.yt) return false; toast('Чтобы брать данные с YouTube, подключи его один раз', { label: 'Настройки', fn: () => { ytOpen = true; store.set('ks-set-tab', setTab = 'main'); go('settings'); } }); return true; };
  if ((b = t('[data-shot]'))) { const d = b.dataset.shot; if (saving) await saving; if (!await shotSet(d, { shot: true })) return; if (rdySel === d) rdySel = ''; shotOpen = d; await loadHome(); render(true); toast('Снят. Просмотры впишешь в «Снятых роликах»', { label: 'Вернуть', fn: async () => { await shotSet(d, { shot: false }); await loadHome(); render(true); } }); return; }
  if ((b = t('[data-unshot]'))) { if (await shotSet(b.dataset.unshot, { shot: false })) { await loadHome(); render(true); toast('Вернул в «Сценарии». Просмотры и заметки сохранил'); } return; }
  if ((b = t('[data-shot-del]'))) { const x = await window.api.shotExtra(b.dataset.shotDel, null); if (x) { await loadHome(); render(true); toast('Убрал ролик из базы', { label: 'Вернуть', fn: async () => { await window.api.shotExtra('', x); await loadHome(); render(true); } }); } return; }
  if (t('[data-shot-add]')) { shotAdd = !shotAdd; render(true); const i = document.querySelector('[data-shot-form] input'); if (i) i.focus(); return; }
  if ((b = t('[data-shot-f]'))) { shotF = b.dataset.shotF; render(true); return; }
  if ((b = t('[data-shot-s]'))) { store.set('ks-shot-sort', shotS = b.dataset.shotS); render(true); return; }
  if ((b = t('[data-shot-go]'))) { shotOpen = b.dataset.shotGo; shotF = 'all'; render(true); const k = document.querySelector('.sh-k.on'); if (k) k.scrollIntoView({ block: 'start', behavior: still() ? 'instant' : 'smooth' }); return; }
  if ((b = t('[data-shot-open]'))) { const d = b.dataset.shotOpen; shotOpen = shotOpen === d ? '' : d; render(true); const k = document.querySelector('.sh-k.on .sh-b2'); if (k && !still()) k.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE }); return; }
  if (t('[data-works]')) { worksOpen = !worksOpen; render(true); return; }
  if ((b = t('[data-verd]'))) { const d = b.closest('.sh-k').dataset.d, on = b.getAttribute('aria-pressed') === 'true'; if (await shotSet(d, { res: { verdict: on ? '' : b.dataset.verd } })) render(true); return; }
  if ((b = t('[data-yt]'))) { if (shotYt || needYt()) return; const d = b.dataset.yt; await shotSave; const p = films().find((x) => x.dir === d); if (!p) return; shotYt = d; render(true); const why = await ytFill(d, p.res.link); shotYt = ''; if (cur === 'shot') render(true); toast(why || 'Забрал просмотры, лайки и комментарии'); return; }
  if (t('[data-yt-all]')) {
    if (shotYt || needYt()) return; shotYt = 'all'; render(true); let n = 0, why = '';
    for (const p of films().filter((x) => ytLink(x.res.link))) { const w = await ytFill(p.dir, p.res.link); if (!w) n++; else { why = w; if (/Ключ|кончились|не ответил/.test(w)) break; } }
    shotYt = ''; if (cur === 'shot') render(true); toast(why || 'Обновил ролики с YouTube'); return;
  }
  if ((b = t('[data-shot-ai]'))) {
    const d = b.dataset.shotAi; if (shotRun !== null || busy) return; await shotSave; shotRun = d; shotRunT = Date.now(); delete shotErr[d]; render(true);
    const r = await Promise.resolve(window.api.resultAi(d, window.KE_I18N ? window.KE_I18N.lang : 'ru')).catch(() => null); shotRun = null;
    if (!r || !r.ok) { if (!r || r.why !== 'Остановлено') shotErr[d] = (r && r.why) || 'Нужен KE Studio Pro'; } else { await loadHome(); if (!d) worksOpen = true; }
    if (cur === 'shot') render(true); else toast(r && r.ok ? 'Разбор результата готов: он в «Снятых роликах»' : 'Разбор результата не получился');
  }
}
document.addEventListener('submit', async (e) => {   // «Добавить ролик»
  const f = e.target.closest('[data-shot-form]'); if (!f) return; e.preventDefault(); const g = (n) => f.querySelector(`[name="${n}"]`), text = g('text').value.trim();
  let link = g('link').value.trim(), title = g('title').value.trim(); if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link; const yt = ytLink(link) && S && S.yt;
  if (!title && yt) { const y = await Promise.resolve(window.api.ytGet(link)).catch(() => null); if (y && y.ok) title = y.title; else { toast((y && y.why) || 'Не получилось'); return; } }
  if (!title) { toast('Напиши название ролика'); g('title').focus(); return; }
  const x = await window.api.shotExtra('', { title, text, hook: text.split('\n')[0], format: 'reels', res: link ? { link } : {} }); if (!x) { toast('Не получилось сохранить'); return; }
  H.extra = [...(H.extra || []), x]; shotAdd = false; shotF = 'all'; shotOpen = x.id; const why = yt ? await ytFill(x.id, link) : ''; await loadHome(); render(true); toast(why || 'Добавил в базу');
});
let shotSave = Promise.resolve();
document.addEventListener('change', (e) => {   // поле само сохраняется, когда из него вышли
  const f = e.target.closest && e.target.closest('[data-res], [data-own]'); if (!f) return; const k = f.dataset.res, d = f.closest('.sh-k').dataset.d; let val = f.value.trim();
  if (f.dataset.own) { shotSave = shotSet(d, { text: val, hook: val.split('\n')[0] }); return; }
  if (/^(views|likes|saves|subs|keep)$/.test(k)) { val = val ? P.viewsOf(val) : NaN; if (val === null) { toast('Не понял число. Напиши, например, 12 500 или 12,5к'); return; } }
  if (k === 'link' && val && !/^https?:\/\//i.test(val)) val = 'https://' + val;
  shotSave = shotSet(d, { res: { [k]: val } }).then(() => { if (cur === 'shot' && !btnDown) render(true); else setTimeout(() => { if (cur === 'shot') render(true); }, 250); });   // щелчок по кнопке сразу после поля не теряется
});
function readyView() {
  const R = H.projects.filter(inReady), cnt = (k) => R.filter((p) => stOfP(p) === k).length;
  const head = `<header class="rdy-h"><h1>Сценарии</h1>${R.length ? `<span class="rdy-n">${R.length}</span>` : ''}</header>`;
  if (!R.length) return page(head + `<div class="empty card">${tile('clapper')}<b>Пока пусто</b>Открой сценарий, дочитай до конца и нажми «Утвердить»</div>`, '', 'rdy');
  peekAll(R);
  if (rdyTab !== 'all' && !cnt(rdyTab)) store.set('ks-rdy-tab', rdyTab = 'all');
  const byOrd = (a, b) => !!a.ghost - !!b.ghost || ST_ORD.indexOf(stOfP(a)) - ST_ORD.indexOf(stOfP(b)) || (b.approved.rating || 0) - (a.approved.rating || 0) || (a.ghost ? 0 : weakN(a) - weakN(b)) || b.approved.at - a.approved.at;   // 15.12 его «чем выше, тем лучше»: цвет, звёзды, меньше слабых мест, свежее.     // заготовки превью всегда после настоящих
  const L = R.filter((p) => rdyTab === 'all' || stOfP(p) === rdyTab).sort(byOrd);
  const tabs = `<div class="rdy-tabs">${[['all', 'Все', R.length], ...STATUS.map(([k, t]) => [k, t, cnt(k)])].map(([k, t, n]) => `<button data-rtab="${k}" aria-pressed="${rdyTab === k}"${n ? '' : ' disabled'}>${k === 'all' ? '' : rdot(k)}${t}<i>${n}</i></button>`).join('')}</div>`;
  let body, wide = false;
  if (rdyLook === 'steps') {   // 15.12 его «ещё какую-то вариацию карточек… на твой вкус»: по этапам сверху вниз, у карточки звёзды и один следующий шаг
    body = `<div class="re">${ST_ORD.map((k) => { const C = R.filter((p) => stOfP(p) === k).sort(byOrd);
      return C.length ? `<section class="re-s s-${k}"><h3>${rdot(k)}${esc(STL[k])}<i>${C.length}</i></h3>${C.map(reCard).join('')}</section>` : ''; }).join('')}</div>`;
  } else if (rdyLook === 'board') {   // макет 3: столбцы по статусу
    wide = true;
    body = `<div class="rb3">${ST_ORD.map((k) => { const C = R.filter((p) => stOfP(p) === k).sort(byOrd);
      return `<div class="rb3-c"><div class="rb3-h s-${k}">${rdot(k)}<b>${esc(STL[k])}</b><i>${C.length}</i></div>${C.map((p) => `<div class="rb3-k ${gl(p)}><b data-i18n-skip>${esc(p.name)}</b>${p.hook ? `<p data-i18n-skip>${esc(p.hook)}</p>` : ''}<div class="rb3-f">${reMeta(p)}</div>${reNext(p)}</div>`).join('') || '<div class="rb3-0">Пусто</div>'}</div>`; }).join('')}</div>`;
  } else if (rdyLook === 'cards') {   // макет 9: первые строки речи на карточке, кнопки словами
    wide = true;
    body = tabs + `<div class="rc9">${L.map((p) => `<div class="rc9-k ${gl(p)}><div class="rc9-t">${rdot(stOfP(p))}<div class="rc9-n"><b data-i18n-skip>${esc(p.name)}</b><div class="rc9-m">${reMeta(p)}</div></div></div><p class="rc9-p" data-i18n-skip>${esc(speechOf(p, 3))}</p>
      <div class="rc9-f"><button class="ghost" data-rcopy="${esc(p.dir)}">${RIC.copy}Скопировать</button>${canShot(p) ? shotBtn(p.dir) : `<button class="ghost" data-rrev="${esc(p.dir)}">${RIC.rev}${rvLabel(p, 'Разобрать')}</button>`}<span class="grow"></span><button class="ghost" data-ropen="${esc(p.dir)}">Открыть</button></div></div>`).join('')}</div>`;
  } else {   // «Следующий» (макет 6): ближайший к съёмке крупно, остальные карточками
    const A = R.slice().sort(byOrd), h = A[0];
    body = `<div class="rf6 ${gl(h)}><div class="rf6-l">${rdot(stOfP(h))}${stOfP(h) === 'shoot' ? 'Следующий к съёмке' : esc(STL[stOfP(h)])}<span class="grow"></span><span class="rf6-m">${starsRo(h)}<span class="rs-len">${rlen(h)}${FMT[h.format] ? `<em> · ${esc(FMT[h.format])}</em>` : ''}</span></span></div><h2 data-i18n-skip>${esc(h.name)}</h2>${h.hook ? `<p data-i18n-skip>«${esc(h.hook)}»</p>` : ''}
      <div class="rf6-f">${canShot(h) ? shotBtn(h.dir) : ''}<button class="ghost" data-rcopy="${esc(h.dir)}">${RIC.copy}Скопировать</button><button class="ghost" data-rrev="${esc(h.dir)}">${RIC.rev}${rvLabel(h, 'Разобрать')}</button><button class="ghost" data-ropen="${esc(h.dir)}">${RIC.go}Открыть</button></div></div>`
      + (A.length > 1 ? `<div class="re-s">${A.slice(1).map(reCard).join('')}</div>` : '');
  }
  const s = rdySel && R.find((p) => p.dir === rdySel);
  if (!s) rdyLastPane = '';
  return `<div class="page solo rdy rdy2${wide ? ' wide' : ''}${s ? ' dr' : ''}${rdyDense ? ' dense' : ''}"><article class="col">${head + body}</article></div>` + (s ? rdyPane(s) : '');
}
// 15.12: первый щелчок по правой карточке открывает шторку поверх неё, и второй щелчок двойного попадал в шторку (мог и в «Удалить»):
// сразу после выезда это всё ещё двойной щелчок по карточке
let rdyAt = 0, oneAt = 0;
// открыли одним щелчком, а рука по привычке щёлкнула дважды: второй не попадает в текст и кнопки открывшегося сценария
['mousedown', 'click', 'dblclick'].forEach((t) => document.addEventListener(t, (e) => { if (e.detail > 1 && Date.now() - oneAt < 700) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));
const overPane = (e) => !!rdySel && Date.now() - rdyAt < 800 && !!e.target.closest('.rpane');
// выбор строки и шторка без перерисовки списка: иначе первый щелчок пересоздаёт строку и двойной щелчок не срабатывает
// 15.12 его «при сворачивании уходит вниз и микрорывки… на маленьких ноутбуках проверять всё»: сколько места останется карточкам, решаем сразу.
// dr = карточки подвинулись, nar = узкая раскладка. Мало места для этого вида = не сжимаем, шторка ложится поверх
const GLIDE = 460, ROOM = { steps: 360, focus: 360, cards: 898, board: 690 };
function rdyPlan(pg, open) {
  const w = pg.clientWidth, pane = Math.min(Math.max(420, innerWidth * .34), 640), g = pg.querySelector('.rc9');
  // «Карточки»: столбцов стало бы меньше = карточки перескочили бы вниз, тогда не сжимаем. Меряем настоящую сетку
  const cols = (x) => { const k = pg.classList.contains('dr'), t = pg.style.transition; pg.style.transition = 'none'; pg.classList.toggle('dr', x); const n = getComputedStyle(g).gridTemplateColumns.split(' ').length; pg.classList.toggle('dr', k); void pg.offsetWidth; pg.style.transition = t; return n; };
  const left = w - 48 - pane - 40, dr = open && innerWidth > 1100 && left >= ROOM[rdyLook in ROOM ? rdyLook : 'steps'] && (!g || cols(true) === cols(false));
  return { dr, nar: Math.min(w - (dr ? 48 + pane + 40 : innerWidth <= 760 ? 32 : 96), 900) < 640 };
}
const rdyPut = (pg, p) => { pg.classList.toggle('dr', p.dr); pg.classList.toggle('nar', p.nar); };
const RT = '.re-t b, .re-t p, .rb3-k > b, .rb3-k > p, .rc9-n > b, .rc9-p, .rf6 h2, .rf6 p'; let glideT = 0;
function rdyFree(pg) { clearTimeout(glideT); pg.style.transition = pg.style.paddingRight = ''; pg.querySelectorAll(RT).forEach((e) => { e.style.width = ''; e.getAnimations().forEach((a) => a.cancel()); }); }
// текст сразу встаёт в конечную ширину и больше не переносится, а едет только край карточки
function rdyGlide(pg, open) {
  rdyFree(pg); const p = rdyPlan(pg, open), was = pg.classList.contains('dr'), nar = pg.classList.contains('nar');
  if (was === p.dr || still()) { rdyPut(pg, p); return; }
  const T = [...pg.querySelectorAll(RT)], A = T.map((e) => e.offsetWidth), pad = getComputedStyle(pg).paddingRight;
  pg.style.transition = 'none'; rdyPut(pg, p); const B = T.map((e) => e.offsetWidth); pg.style.paddingRight = pad;
  T.forEach((e, i) => { if (!B[i]) return; e.style.width = B[i] + 'px';
    if (!A[i]) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120, fill: 'backwards' });
    else if (B[i] > A[i]) e.animate([{ clipPath: `inset(-6px ${B[i] - A[i]}px -6px 0)` }, { clipPath: 'inset(-6px 0px -6px 0)' }], { duration: GLIDE, easing: getComputedStyle(pg).getPropertyValue('--pane') }); });
  if (nar !== p.nar) pg.querySelectorAll('.re-m').forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }));
  void pg.offsetWidth; pg.style.transition = ''; pg.style.paddingRight = ''; glideT = setTimeout(() => rdyFree(pg), GLIDE + 60);
}
function rdyFit() { const pg = document.querySelector('#view .page.rdy2'); if (!pg) return; pg.style.transition = 'none'; rdyPut(pg, rdyPlan(pg, !!document.querySelector('.rpane'))); void pg.offsetWidth; pg.style.transition = ''; }   // без движения: перерисовка и размер окна
window.addEventListener('resize', rdyFit);
function rdyPaint() {
  const pg = document.querySelector('.page.rdy2'); if (!pg) { render(true); return; }
  const s = rdySel && H.projects.find((p) => p.dir === rdySel && p.approved);
  document.querySelectorAll('[data-rsel]').forEach((e) => e.classList.toggle('on', e.dataset.rsel === rdySel));
  rdyGlide(pg, !!s);
  const old = document.querySelector('.rpane'), html = s ? rdyPane(s) : '';
  if (old && s && old.dataset.d === rdySel) { const t = document.createElement('div'); t.innerHTML = html; const y = old.querySelector('.rp-body').scrollTop; old.innerHTML = t.firstElementChild.innerHTML; old.querySelector('.rp-body').scrollTop = y; return; }   // та же шторка: без повторного въезда
  if (old && s) {   // другой сценарий в открытой шторке: лист на месте, меняется только содержимое
    const t = document.createElement('div'); t.innerHTML = html; old.dataset.d = rdySel; old.innerHTML = t.firstElementChild.innerHTML;
    if (!still()) old.querySelectorAll('.rp-t, .rp-m, .rp-body').forEach((e) => e.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE }));
    return;
  }
  if (old) { old.classList.remove('rpane'); old.classList.add('rpane-out'); old.inert = true; setTimeout(() => old.remove(), GLIDE); }   // закрыли: уезжает за край той же кривой, что раздвигаются карточки
  if (s) $('#view').insertAdjacentHTML('beforeend', html.replace(' still"', '"')); else rdyLastPane = '';
}
async function rdyOpen(d) {   // открыть сценарий целиком: как щелчок по проекту, сразу на шаг «Сценарий»
  const r = await window.api.open(d); if (!r) { toast('Папка не открылась'); return; }
  remember(); await load(r); await loadHome(); const go1 = () => { rdySel = ''; cur = 'step:script'; render(false); $('#main').scrollTop = 0; }; document.querySelector('.rpane') ? swapLook(go1, 'fast') : go1();
}
async function rdyReview(d) {   // разбор считает выбранная нейросеть по открытому проекту: сначала делаем его открытым, окно остаётся в «Готовых»
  if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
  rdySel = d;
  if (d !== dir) { const r = await window.api.open(d); if (!r) { toast('Папка не открылась'); return; } await load(r); }
  await startAI('review');
}
// ---- 08.12 разбор крупно в самом сценарии, кнопка разбора на виду, «Цвета» (сверка «разбор крупно и цвета 08.12») ----
// Его слова: «2 раза щёлкаешь… нету кнопки разбора… кнопка разбора должна как-то отличаться… в маленьком окошке разбор, который
// толком не видишь… трудно ориентироваться визуально». Его выбор из макетов `макеты/разбор 08.12`: В «под абзацем» (план Claude + Gemini):
// текст на месте, фраза находки подчёркнута, карточка находки под своим абзацем (неактивные в одну строку), сверху сводка и ‹ 1 / 3 ›
let RVF = null, rvOn = '', rvCur = -1;   // RVF = _разбор.json открытого проекта; rvOn = папка, у которой разбор показан
let colors = store.get('ks-colors3', 'max');
// «звёздочки… золотые… в настройке персонализации… одна как сейчас… второй, добавить цветов»; класс до первого кадра ставит look.js
function setColors(k) { colors = ['min', 'more', 'max'].includes(k) ? k : 'max'; const L = document.documentElement.classList; L.toggle('cl-more', colors !== 'min'); L.toggle('cl-max', colors === 'max'); }
setColors(colors);
const rvShow = () => !!(proj && proj.approved && rvOn && rvOn === dir && cur === 'step:script');
const RV_RE = { red: /^(Слабое место|Weak spot)/i, yellow: /^(Можно лучше|Could be better)/i, clean: /^(Чисто|Clean)$/i, start: /^(Начни с этого|Start with this)$/i };
// разделы разбора: уровень, цитата и «закрыта ли». Закрывает кнопка «Поправить» (done) или он сам поменял это место (цитаты в сценарии больше нет).
// 15.12: раньше закрывала только кнопка, поправленное руками висело слабым местом, пока не разберёшь заново
function rvState(d, fx, raw) {
  if (!d || !Array.isArray(d.sections)) return [];   // Gemini: разбор со «## 0:00» читается как урок без sections
  const nm = (x) => x.replace(/\s+/g, ' ').trim(), R = nm(raw || ''), parts = d.raw.replace(/\r\n?/g, '\n').split(/^## /m).slice(1), it = fx && Array.isArray(fx.items) ? fx.items : [];
  let k = -1;
  return d.sections.map((s, i) => {
    const lvl = RV_RE.red.test(s.title) ? 'red' : RV_RE.yellow.test(s.title) ? 'yellow' : RV_RE.clean.test(s.title) ? 'clean' : 'info', find = lvl === 'red' || lvl === 'yellow';
    const f = find ? it[++k] : null, m = (parts[i] || '').match(/\*\*(?:Где|Where):\*\*\s*«(.+)»/), q = m ? m[1] : '';   // жадно до последней » строки: цитата со своими «» внутри (Gemini)
    const gone = !!f && !!q && f.seen !== false && !R.includes(nm(q));   // seen false: цитаты не было и при разборе; разборы до 08.12 без списка находок не угадываем
    return { lvl, part: parts[i] || '', f, n: k, q, closed: !!(f && (f.done || f.skip)) || gone };
  });
}
// находки открытого проекта: уровень, название, цитата «Где», текст без строк «Где» и «Стало», правка «было → стало» (как rvBody)
function rvList() {
  const d = fileOf('разбор сценария.md'); if (!d || !Array.isArray(d.sections)) return null;
  const sc = fileOf('сценарий.md'), raw = sc ? sc.raw.replace(/\r\n?/g, '\n') : '', st = rvState(d, RVF, raw);
  const once = (w) => { const j = raw.indexOf(w); return j >= 0 && raw.indexOf(w, j + 1) < 0; };
  return d.sections.map((s, i) => {
    const { lvl, f, q, n, closed, part } = st[i];
    const t0 = s.title.replace(/^(Слабое место|Weak spot|Можно лучше|Could be better):\s*/i, ''), t = (RV_EN() && RV_KEYS[t0]) || t0;
    const fix = f && f.fix && !closed && once(f.fix.was) ? f.fix : null;
    const b = s.b.filter((x) => !(x.k === 'p' && (/^(Где|Where):/.test(P.plain(x.v || []).trim()) || (f && f.fix && /^(Стало|Becomes):/.test(P.plain(x.v || []).trim())))));
    const body = part.split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim();   // «Начни с этого» строкой как есть: с пометкой [ТВОЁ]
    return { i, lvl, title: noTag(t).charAt(0).toUpperCase() + noTag(t).slice(1), b, q, fix, closed, n, now: f && f.fix && f.done ? f.fix.now : '', can: !!f && !!q && !!window.api.reviewSkip, skip: !!(f && f.skip && !f.done), start: RV_RE.start.test(t0) ? body : '' };
  }).filter((x, i) => !(st[i].f && st[i].f.fix && cueOnly(st[i].f.fix.was, st[i].f.fix.now)));
}
const rvFinds = (L) => (L || []).filter((x) => x.lvl === 'red' || x.lvl === 'yellow');
const rvOpenL = (L) => rvFinds(L).filter((x) => !x.closed);   // ‹ 1 / 3 › ходит только по тому, что осталось (было «– / 5» рядом с «2 слабых места · 1 можно лучше»)
const RVI = () => K.svg('checklist');   // Gemini: лупа читалась как «поиск», у разбора знак списка с галочками
// кнопка в строке звёзд открытого целиком сценария: «Разбор · N» показывает и прячет разбор, разбора нет = «Отправить на разбор»
const rvBtn = () => { const L = rvList(), n = L ? L.filter((x) => x.lvl === 'red' && !x.closed).length : 0, run = busy && busy.kind === 'review' && busy.dir === dir;
  return run ? `<button class="ghost rv-btn" data-rvon aria-pressed="${rvShow()}">${RVI()}Разбирает…</button>`
    : L ? `<button class="ghost rv-btn" data-rvon aria-pressed="${rvShow()}" title="Показать разбор в тексте">${RVI()}${n ? 'Разбор · ' + n : 'Разбор'}</button>`
    : `<button class="ghost rv-btn" data-rvsend>${RVI()}Отправить на разбор</button>`; };
const noTag = (t) => String(t).replace(/\s*(?:метк[аиуе]|заглушк[аиуе])?\s*\[(?:ТВОЁ|ТВОЕ)\]/gi, ' «впиши своё»').replace(/\s*(?:метк[аиуе])?\s*\[ПРОВЕРЬ\]/gi, ' «проверь факт»').trim();
const rvTxt = (b) => { const h = blocks(b.map((x) => (x.v ? { ...x, v: x.v.map((y) => (y[0] === 'tag' && /^(mine|check)$/.test(y[1]) && !P.plain(y[2]).trim() ? ['t', y[1] === 'mine' ? '«впиши своё»' : '«проверь факт»'] : y)) } : x))).replace(/ data-ed="[^"]*"/g, ''); return RV_EN() ? h.replace(/<strong>(Где|Почему|Как поправить|Стало):<\/strong>/g, (m, x) => `<strong>${RV_KEYS[x]}:</strong>`) : h; };   // как rvBody
const rvDiff = (fx) => `<div class="rv-diff" data-i18n-skip>${(sayTxt(fx.was) !== sayTxt(fx.now) ? P.diff(sayTxt(fx.was), sayTxt(fx.now)) : P.diff(fx.was, fx.now)).map((l) => l.map(([k, x]) => (k === '=' ? esc(x) : `<${k === '-' ? 'del' : 'ins'}>${esc(x)}</${k === '-' ? 'del' : 'ins'}>`)).join(' ')).join('<br>')}</div>`;
const rvDot = (lvl) => `<i class="rv-d rv-${lvl}"></i>`;
const rvLab = (lvl) => (lvl === 'red' ? (RV_EN() ? 'Weak spot' : 'Слабое место') : lvl === 'yellow' ? (RV_EN() ? 'Could be better' : 'Можно лучше') : '');
// карточка находки; в тексте без data-ed, иначе щелчок по ней открыл бы правку не тех строк сценария
const rvCard = (x) => `<section class="rvc rv-c-${x.closed ? 'done' : x.lvl}${x.i === rvCur ? ' on' : ''}" data-rvi="${x.i}"><div class="rvc-h">${x.lvl === 'info' ? '' : rvDot(x.closed ? 'clean' : x.lvl)}${rvLab(x.lvl) ? `<span class="rvc-l">${x.skip ? (RV_EN() ? 'Not a mistake' : 'Не ошибка') : x.closed ? (RV_EN() ? 'Fixed' : 'Поправлено') : rvLab(x.lvl)}</span>` : ''}<h3 data-i18n-skip>${esc(x.title)}</h3></div>
  <div class="body" data-i18n-skip>${quo(rvTxt(x.b))}</div>${x.fix ? rvDiff(x.fix) : ''}${x.fix || (x.can && (!x.closed || x.skip)) ? `<div class="rvc-f">${x.fix ? `<button class="main-btn rv-fix" data-rfix="${esc(dir)}" data-n="${x.n}"${busy ? ' disabled' : ''}>Поправить</button>` : !x.closed && window.api.ask ? `<button class="main-btn rv-fix" data-rask="${x.n}" title="Готовой замены нет: нейросеть предложит, а ты решишь"${busy ? ' disabled' : ''}>Поправить</button>` : ''}${!x.can ? '' : x.skip ? `<button class="ghost" data-rskip="0" data-n="${x.n}">Вернуть в разбор</button>` : `<button class="ghost" data-rskip="1" data-n="${x.n}" title="Так и задумано. Повторный разбор это место пропустит">Не ошибка</button>`}</div>` : ''}</section>`;
// 15.12 его выбор А из макетов «разбор и готовые 15.12» (его «сверху очень много текста… каша»): пока идёт разбор, звёзды, статус и копирование
// уходят, остаётся одна строка под названием, она едет за текстом: сколько осталось, ‹ 1 / 3 ›, разобрать заново, утвердить, выйти
const AGAIN = '<svg class="bi" viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-4.9L19 9"/><path d="M19 4.5V9h-4.5"/></svg>';
// 15.12 «после разбора не “Утвердить к съёмке”, а “Внести правки”»: статус решается внизу сценария, здесь только правки. Готовый поправлен = «Утвердить правки»
const rvGo2 = (A) => { const n = A.filter((x) => x.fix).length; return n && window.api.reviewFixAll ? `<button class="main-btn ap-go" data-rvall title="Все готовые замены разом. Прежний текст останется по стрелке ‹"${busy ? ' disabled' : ''}>Внести правки · ${n}</button>` : isShoot() && inWork() ? toShoot('main-btn') : ''; };
function rvHead(L) {
  const x = `<button class="ghost rv-back" data-rvon title="Закрыть разбор и вернуться к сценарию"><svg class="bi" viewBox="0 0 24 24"><path d="M19 12H5.500M11 6l-6 6 6 6"/></svg>К сценарию</button>`, err = aiErr.review && aiErr.reviewDir === dir ? `<p class="err">${esc(aiErr.review)}</p>` : '';
  if (busy && busy.kind === 'review' && busy.dir === dir) return `<div class="rvh">${x}${wTop(`<span class="dot"></span><span>${esc(busy.who || brainName())} читает сценарий · <b class="el">${mmss(since())}</b></span>`, '<button class="ghost" data-ai-stop>Стоп</button>', busy.whoKey)}</div>`;
  if (!L) return `<div class="rvh">${x}<b>Разбора ещё нет</b><span class="grow"></span><button class="main-btn" data-rvsend${busy ? ' disabled' : ''}>Отправить на разбор</button></div>${err}`;
  const F = rvFinds(L), A = rvOpenL(L), red = A.some((z) => z.lvl === 'red'), at = A.findIndex((z) => z.i === rvCur);
  const sum = !F.length ? 'Чисто: поломок нет' : !A.length ? (F.some((z) => z.skip) ? 'Всё разобрано' : 'Всё поправлено') : `Осталось поправить: ${A.length}`;
  const nav = A.length ? `<span class="rvh-nav"><button class="rib" data-rvnav="-1" title="Предыдущее" aria-label="Предыдущее">‹</button><b data-i18n-skip>${at < 0 ? '–' : at + 1} / ${A.length}</b><button class="rib" data-rvnav="1" title="Следующее" aria-label="Следующее">›</button></span>` : '';
  return `<div class="rvh">${x}${rvDot(A.length ? (red ? 'red' : 'yellow') : 'clean')}<b${RVF && RVF.by ? ` title="Разбирал ${esc(RVF.by)}"` : ''}>${sum}</b>${nav}<span class="grow"></span>
    <button class="ghost rv-re" data-rvsend title="Нейросеть прочитает сценарий ещё раз, уже с твоими правками"${busy ? ' disabled' : ''}>${AGAIN}Повторный разбор</button>${rvGo2(A)}</div>${err}`;
}
// «Что работает»: под текстом, перед утверждением
// 16.12 «разделять на блоки, помечать жирным» и «микроанимация галочки, когда долистал»: мысль на строку, цитаты заметнее, значок рисуется, когда блок попал на экран
const GOOD = '<svg class="gd" viewBox="0 0 48 48" aria-hidden="true"><path class="gd-b" d="M24 3.500c2.600 0 4 2.800 6.400 3.600s5.400-.6 7.200 1.200.4 4.800 1.200 7.200 3.600 3.800 3.600 6.400-2.800 4-3.600 6.400.6 5.400-1.200 7.200-4.800.4-7.200 1.200-3.800 3.600-6.400 3.600-4-2.800-6.400-3.600-5.400.6-7.200-1.200-.4-4.800-1.200-7.200-3.600-3.800-3.600-6.400 2.800-4 3.600-6.400-.6-5.400 1.200-7.200 4.800-.4 7.200-1.200 3.800-3.600 6.400-3.600Z"/><path class="gd-c" d="m16 22.500 5.600 5.600L32.500 17"/></svg>';
const quo = (h) => h.replace(/«[^«»<>]{3,160}»/g, (q) => `<q>${q}</q>`);
let goodSeen = '';   // какой разбор уже показал галочку: перерисовка её не повторяет
const goodKey = () => dir + '|' + ((RVF && RVF.at) || '');
function rvGood(b) {
  const L = b.flatMap((x) => (x.items ? x.items.map((v) => P.plain(v)) : x.v ? P.plain(x.v).split(/(?<=[.!?…])\s+(?=[А-ЯЁA-Z«])/) : [])).map((t) => t.trim()).filter((t) => t && !/^Это оставить как есть\.?$/i.test(t));
  return L.length > 1 ? `<ul>${L.map((t) => `<li>${quo(esc(nb(t)))}</li>`).join('')}</ul>` : quo(rvTxt(b));
}
const rvInfo = () => (rvList() || []).filter((x) => x.lvl === 'info' && !x.start).map((x) => `<section class="rv-good${goodSeen === goodKey() ? ' in still' : ''}">${GOOD}<div><h3>${esc(x.title)}</h3><div class="body" data-i18n-skip>${rvGood(x.b)}</div></div></section>`).join('');
const goodIO = new IntersectionObserver((E) => { for (const e of E) if (e.isIntersecting) { goodIO.unobserve(e.target); goodSeen = goodKey(); setTimeout(() => e.target.classList.add('in'), 120); } }, { threshold: 0.55 });
const goodWatch = () => { goodIO.disconnect(); document.querySelectorAll('.rv-good:not(.in)').forEach((e) => goodIO.observe(e)); };
// место цитаты в тексте: пробелы схлопнуты, пометки [ТВОЁ: …] ищутся по их тексту, иначе по самому длинному куску без пометок
function rvRange(root, q) {
  const W = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), map = []; let txt = '';
  for (let nd; (nd = W.nextNode());) { if (nd.parentElement.closest('.rvc, .ch-del, .tc')) continue; const v = nd.nodeValue;
    for (let i = 0; i < v.length; i++) { const ch = /\s/.test(v[i]) ? ' ' : v[i]; if (ch === ' ' && (!txt || txt.endsWith(' '))) continue; if (/[.,!?;:»)]/.test(ch) && txt.endsWith(' ')) { txt = txt.slice(0, -1); map.pop(); } txt += ch; map.push([nd, i]); }
    if (!txt.endsWith(' ')) { txt += ' '; map.push([nd, v.length]); } }
  const nm = (x) => x.replace(/\*\*|`/g, '').replace(EMS, '$1$2').replace(/\s+/g, ' ').replace(/ ([.,!?;:»)])/g, '$1').trim();
  const tries = [nm(q.replace(/\[[^\]:]*:\s*([^\]]*)\]/g, '$1')), nm(q.replace(/\[[^\]]*\]/g, ' ')), ...q.split(/\[[^\]]*\]/).map(nm).filter((x) => x.length > 12).sort((a, b) => b.length - a.length)];
  for (const t of tries) { const j = t ? txt.indexOf(t) : -1; if (j < 0) continue;
    const a = map[j], b = map[j + t.length - 1], r = document.createRange(); r.setStart(a[0], Math.min(a[1], a[0].nodeValue.length)); r.setEnd(b[0], Math.min(b[1] + 1, b[0].nodeValue.length)); return r; }
  return null;
}
let RVR = {};
// после каждой отрисовки: подчеркнуть фразы (CSS Highlight, разметку текста не трогает), карточки под абзацами, точки у глав
function rvPaint() {
  const HL = window.CSS && CSS.highlights; if (HL) ['rv-red', 'rv-yellow', 'rv-cur'].forEach((k) => HL.delete(k));
  RVR = {};
  if (!rvShow()) return; goodWatch();
  const root = document.querySelector('#view .rd'), L = rvFinds(rvList()); if (!root || !L.length) return;
  const by = { red: [], yellow: [] }, lost = [];   // поправленную находку ищем по новому тексту: карточка остаётся под своим абзацем (Gemini)
  for (const x of L) { const r = (x.now && rvRange(root, x.now)) || (x.q && rvRange(root, x.q)); if (!r) { if (!x.closed) lost.push(x); continue; } RVR[x.i] = r; if (!x.closed) by[x.lvl].push(r);
    let host = r.endContainer.parentElement.closest('.body > *, .rd-h') || r.endContainer.parentElement;   // фраза в заголовке главы: карточка под заголовком, не внутри
    while (host.nextElementSibling && host.nextElementSibling.classList.contains('rvc')) host = host.nextElementSibling;
    host.insertAdjacentHTML('afterend', rvCard(x));
    const ch = r.startContainer.parentElement.closest('.ch[id^="c"]'), b = ch && document.querySelector(`.toc [data-toc="${ch.id.slice(1)}"]`);
    if (b && !x.closed && !b.classList.contains('rv-has-red')) { b.classList.remove('rv-has-yellow'); b.classList.add('rv-has-' + x.lvl); } }
  // фразу не нашёл (сценарий поправлен руками после разбора): находка не теряется, стоит под сводкой
  if (lost.length) document.querySelector('.rvh').insertAdjacentHTML('afterend', `<div class="rv-cards rv-lost">${lost.map(rvCard).join('')}</div>`);
  if (HL && window.Highlight) { for (const k of ['red', 'yellow']) if (by[k].length) HL.set('rv-' + k, new Highlight(...by[k])); if (RVR[rvCur]) HL.set('rv-cur', new Highlight(RVR[rvCur])); }
}
function rvGo(i, smooth = true) {
  rvCur = i; flow(() => document.querySelectorAll('.rvc').forEach((e) => e.classList.toggle('on', +e.dataset.rvi === i)));
  const HL = window.CSS && CSS.highlights; if (HL && window.Highlight) { HL.delete('rv-cur'); if (RVR[i]) HL.set('rv-cur', new Highlight(RVR[i])); }
  const rr = RVR[i] && RVR[i].getBoundingClientRect(), tgt = rr && rr.height ? RVR[i] : document.querySelector(`.rvc[data-rvi="${i}"]`); if (!tgt) return;
  const m = $('#main'), y = tgt.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - m.clientHeight * 0.3;
  m.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'instant' });
  const at = document.querySelector('.rvh-nav b'), F = rvOpenL(rvList()), j = F.findIndex((x) => x.i === i); if (at) at.textContent = (j < 0 ? '–' : j + 1) + ' / ' + F.length;
}
const rvOpenScript = (d) => { rvCur = -1; return rdyOpen(d).then(() => { if (dir === d && proj && proj.approved) { rvOn = dir; render(false); } }); };   // папка не открылась = разбор не включаем чужому проекту
// щелчки разбора: раньше всех (кнопка «Разбор» лежит внутри строки «Готовых», выбор строки её бы перехватил)
function rvShut() { rvCur = -1; flow(() => document.querySelectorAll('.rvc.on').forEach((e) => e.classList.remove('on'))); if (window.CSS && CSS.highlights) CSS.highlights.delete('rv-cur'); const at = document.querySelector('.rvh-nav b'); if (at) at.textContent = '– / ' + rvOpenL(rvList()).length; }
function rvClick(e) {
  const t = (s) => e.target.closest(s);
  let b;
  if (t('[data-rvon]')) { rvOn = rvShow() ? '' : dir; rvCur = -1; render(true); return true; }
  if (t('[data-rvsend]')) { if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return true; } rvOn = dir; rvCur = -1;
    (async () => { if (ED) edClose(true); if (saving) await saving; startAI('review'); })(); return true; }   // открытая правка абзаца сначала пишется (Gemini)
  if ((b = t('[data-rvopen]'))) { rvOpenScript(b.dataset.rvopen); return true; }
  if ((b = t('[data-rvnav]'))) { const F = rvOpenL(rvList()); if (!F.length) return true; const at = F.findIndex((x) => x.i === rvCur), st = +b.dataset.rvnav; rvGo(F[at < 0 ? (st > 0 ? 0 : F.length - 1) : (at + st + F.length) % F.length].i); return true; }
  if ((b = t('.rd .rvc, .rv-lost .rvc')) && !t('button')) { if (String(getSelection())) return true; if (+b.dataset.rvi !== rvCur) rvGo(+b.dataset.rvi); else rvShut(); return true; }   // второй щелчок сворачивает
  return false;
}

// ---- 08.12 ночь: «Весь сценарий в окне» (его слова: «чтобы подстраивалось под размер окна… не критично чуть что-то уменьшить, но чтобы я
// видел сразу на полном окне весь сценарий»). План Claude + Gemini: ужимается только сценарий, по ступеням: воздух между главами,
// интерлиньяж, заголовки глав и строки «Экран», шапка над текстом, и последним размер речи до 15 px. Не влезло и так = обычная прокрутка.
// Подбор в том же кадре, что отрисовка (без мигания); кнопки, звёзды и колонка не меняются (ворота ask-align)
let fitMode = store.get('ks-fit', 'auto');   // auto = Reels вписываем, YouTube листаем; on = всегда; off = никогда
const FIT_MODES = [['auto', 'Только Reels'], ['on', 'Все'], ['off', 'Нет']];
const fitWant = () => fitMode === 'on' || (fitMode === 'auto' && !!proj && proj.format !== 'yt');
const FIT_MIN = 15;
function fitScript() {
  if (ED || saving) return;   // идёт правка абзаца: мерить во время неё нельзя, пересчёт после неё (Gemini)
  const pg = document.querySelector('#view > .page'), rd = pg && pg.querySelector('.rd'); if (!rd) return;
  const m = $('#main'); fitWH = m.clientWidth + 'x' + m.clientHeight;
  fitClear(pg, rd);
  // разбор в тексте раскрывает и сворачивает карточки, пишущаяся нейросетью версия растёт на глазах: там не подбираем (Gemini)
  if (window.KE_I18N && window.KE_I18N.dom && window.KE_I18N.lang === 'en') window.KE_I18N.dom($('#view'));   // мерить уже переведённое (Gemini)
  if (!fitWant() || rd.classList.contains('cmp') || rvShow() || (busy && busy.kind === 'script' && busy.dir === dir)) return;
  fitPage(pg, rd, m.clientHeight - 84, 1);   // 84 = строка «Попросить» внизу (кружок и поля), живая высота её ответа не в счёт
}
const fitClear = (pg, rd) => { rd.classList.remove('fit'); pg.classList.remove('fit-pg'); ['--sp', '--lh', '--hk', '--dk', '--fs'].forEach((k) => rd.style.removeProperty(k)); };
// ступени подгонки; k = масштаб (превью в «Персонализации» уменьшено), room в настоящих пикселях окна
function fitPage(pg, rd, room, k) {
  const set = (v) => Object.entries(v).forEach(([n, x]) => rd.style.setProperty(n, x));
  const fits = () => (rd.getBoundingClientRect().bottom - pg.getBoundingClientRect().top) / k <= room;   // от верха страницы, не от прокрутки
  if (fits()) return;
  rd.classList.add('fit'); pg.classList.add('fit-pg');
  // 15.12 его «тексту неприлично тесно»: сжимаем чуть-чуть; не влезло и так = обычный вид с воздухом и листанием
  const steps = [0.9, 0.8, 0.7].map((sp) => ({ '--sp': sp })), tail = { '--sp': 0.7, '--lh': 1.6, '--hk': 0.92, '--dk': 0.96 };
  for (let f = fs; f >= Math.max(FIT_MIN, fs - 1.5); f -= 0.5) steps.push({ ...tail, '--fs': f + 'px' });
  for (const s of steps) { set(s); if (fits()) return; }
  fitClear(pg, rd);
}
let fitRO = null, fitRaf = 0, fitWH = '';
function fitWatch() {   // окно, Ctrl+B: один пересчёт на кадр и только когда размер правда поменялся
  if (fitRO || !window.ResizeObserver) return;
  fitRO = new ResizeObserver(() => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => { const m = $('#main'), wh = m.clientWidth + 'x' + m.clientHeight; if (wh === fitWH || ED) return; fitWH = wh; fitScript(); }); });
  fitRO.observe($('#main'));
}
document.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details') && !ED) setTimeout(() => { if (!ED) fitScript(); }, 330); }, true);   // «О ролике», «К съёмке» меняют высоту без перерисовки
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ED) fitScript(); });   // Manrope подгрузился = строки другой ширины

// 04.12 его выбор B после «„Мой вкус“ я не понимаю… почему туда не попадают сценарии, которые мне понравились?»: страница «Мой стиль».
// Всё, на чём учится нейросеть, в одном месте вкладками: Вкус (хуки кнопками + сценарии звёздами), Голос, О тебе, Правки
let TST = null, STY = null, stTab = store.get('ks-st-tab', 'taste'), stType = store.get('ks-st-type', 'all');
async function loadStyle() {
  STY = window.api.styleGet ? (await window.api.styleGet()) || STY : null;
  BASEL = window.api.baseGet ? (await window.api.baseGet()) || BASEL : null;
  GRW = window.api.growGet ? (await window.api.growGet()) || GRW : null;
}
// 05.12 его «мои установки по стандарту… а человек развивает свой стиль, приложение гибкое… визуально понятно»:
// «Основа» = правила KE Script (его стиль) строками с «Беру / Не моё»; карта сверху: основа → твой голос → свежее, правее главнее
let BASEL = null, GRW = null, ownOpen = false, vFrom = '', ownDraft = '';
const LOCKI = K.svg('lock');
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
  if (!P.length) return `<div class="mp-grow"><b>Попадание в тебя</b><span>Утверди первый сценарий к съёмке: здесь будет видно, сколько текста нейросети ты оставил без правок</span></div>`;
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
    + (mapOpen ? '' : `<span class="mp-hit"><b>Попадание в тебя</b>${P.length ? `<em>${P[P.length - 1].pct}%</em>` : '<span>пока нет</span>'}</span>`) + `<button class="mp-q" data-map-q aria-expanded="${mapOpen}" title="Как это работает" aria-label="Как это работает">?</button></div>`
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
function tasteTab(lead) {
  if (TST && TST.err) return `<div class="empty card">${tile('alert')}<b>Полки не читаются</b>${esc(RATE_ERR.broken)}</div>`;
  const all = tasteItems();
  if (!all.length) return lead + `<div class="empty card">${tile('target')}<b>Пока пусто</b>Оценивай хуки кнопками «Нравится», «Пойдёт», «Не то» и ставь звёзды сценариям: всё ляжет сюда${window.api.exampleOpen ? '<br><br><button class="main-btn" data-example>Открыть пример</button>' : ''}</div>`;
  const I = all.filter((x) => stType === 'all' || x.kind === stType);
  const types = `<div class="seg st-types" role="group" aria-label="Что показать">${STYPES.map(([k, t]) => `<button data-st-type="${k}" aria-pressed="${stType === k}">${t}</button>`).join('')}</div>`;
  return `<div class="st-bar">${lead}${types}</div>` + SHELF.map(([k, t, ic, why]) => {
    const L = I.filter((x) => x.mark === k).reverse();
    return `<section class="st-shelf"><h3>${K.svg(ic)}${t}<i>${L.length}</i><span>${why}</span></h3>${L.length ? `<div class="tss">${L.map(tasteRow).join('')}</div>` : '<p class="st-none">Пока ничего</p>'}</section>`;
  }).join('');
}
const listCard = (L) => `<div class="card st-list" data-i18n-skip>${L.map((r) => `<div class="st-rule">${esc(r)}</div>`).join('')}</div>`;
function tasteView() {
  const m = STY || { voice: [], about: [], edits: [], nEdits: 0 }, s = S || { brains: {} };
  const T = [['taste', 'Вкус', tasteItems().length], ['voice', 'Голос', m.voice.length], ['about', 'О тебе', m.about.length], ['edits', 'Правки', m.nEdits], ...(BASEL ? [['base', 'Основа', BASEL.filter((r) => !r.locked && r.on).length]] : [])];
  if (!T.some(([k]) => k === stTab)) stTab = 'taste';
  const map = mapCard();
  const head = '<header class="head"><h1>Мой стиль</h1><div class="w-meta">Всё, на чём учится нейросеть. Она читает это перед каждым текстом, всё можно поправить или убрать</div></header>' + map;
  const tabs = `<div class="seg st-tabs">${T.map(([k, t, n]) => `<button data-st-tab="${k}" aria-pressed="${stTab === k}">${t}<i>${n}</i></button>`).join('')}</div>`;
  let body;
  if (stTab === 'taste') body = tasteTab(`<p class="ts-lead">${K.svg('target')}Что ты оценил: хуки кнопками, сценарии звёздами</p>`);
  else if (stTab === 'voice') body = `<p class="ts-lead">${K.svg('chat')}Как ты пишешь. Одна строка = одно правило, нейросеть ставит их выше основы</p><div class="st-rows">${voiceRows(s)}${ownRow()}</div>`
    + (ownOpen ? ownBox() : '')
    + (m.voice.length ? listCard(m.voice) : `<div class="empty card">${tile('chat')}<b>Голоса пока нет</b>Вставь пару своих текстов в «Мои тексты», подключи папку заметок во вкладке «О тебе» или просто правь сценарии: голос соберётся сам</div>`);
  else if (stTab === 'base') body = baseTab();
  else if (stTab === 'about') body = `<p class="ts-lead">${K.svg('idcard')}Факты о тебе: нейросеть берёт их отсюда и не придумывает своих</p><div class="st-rows">${mindRow(s)}${row(SI.me, 'О тебе', s.about ? 'Кто ты и что делаешь: нейросеть берёт факты отсюда' : 'Напиши, кто ты и что делаешь, иначе нейросеть будет додумывать', `<button class="ghost" id="about">${s.about ? 'Открыть' : 'Заполнить'}</button>`)}</div>`
    + (m.about.length ? listCard(m.about) : '');
  else body = `<p class="ts-lead">${K.svg('pencil')}Что ты поправил за нейросетью. Свежие правки главнее старых правил</p>`
    + (m.edits.length ? `<div class="st-eds">${m.edits.map((e) => `<div class="card st-ed"><div class="st-ed-h"><span data-i18n-skip>${esc(e.where)}</span><span>${esc(e.at.slice(8, 10) + '.' + e.at.slice(5, 7))}</span></div><div class="cl-ex"><div class="was"><span>Нейросеть</span><p data-i18n-skip>${esc(sayTxt(e.was))}</p></div><div class="now"><span>Ты</span><p data-i18n-skip>${esc(sayTxt(e.now))}</p></div></div></div>`).join('')}</div>`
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
async function startAI(kind, opt) {
  if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
  busy = { kind, wk: opt && 'wish' in opt ? 'rewrite' : kind, t: Date.now(), live: '', dir, title: proj ? proj.title : '' }; DONE = DONE.filter((x) => x.dir !== dir); delete aiErr[kind]; if (kind === 'compare') cOff = new Set(); render(true);
  clearInterval(tick); tick = setInterval(() => document.querySelectorAll('.el').forEach((e) => { e.textContent = mmss(since()); }), 1000);
  // 04.12 баги: ошибка внутри main (папку удалили, нет места на диске) раньше оставляла «Пишет…» навсегда
  const r = await Promise.resolve(window.api.ai(kind, window.KE_I18N ? window.KE_I18N.lang : 'ru', opt)).catch((e) => ({ ok: false, why: 'Нейросеть остановилась с ошибкой: ' + String((e && e.message) || e).replace(/^Error invoking remote method '\w+': (Error: )?/, '').slice(0, 160) }))
    || { ok: false, why: 'KE Script работает в KE Studio Pro' };
  const was = busy; busy = null; clearInterval(tick); if (r.ok && (was.dir !== dir || FREE(cur))) DONE.push({ dir: was.dir, k: was.wk, title: was.title });
  // 08.12 аудит п. 13: ошибка живёт у своего проекта (в другом проекте = подсказка внизу); «Стоп» он нажал сам: не ошибка
  if (!r.ok) { if (r.why === 'Остановлено') toast('Остановлено'); else if (was.dir === dir) { aiErr[kind] = r.why; aiErr[kind + 'Dir'] = was.dir; } else toast('«' + was.title + '»: ' + r.why); }
  else { await load(); await loadHome(); toast(r.skip ? `Разобрал ${r.by}. ${r.skip}` : (kind === 'review' ? 'Разбор готов' : kind === 'hooks' ? 'Хуки готовы' : kind === 'compare' ? 'Сравнение готово' : opt && 'wish' in opt ? 'Новый вариант готов. Прежний по стрелке ‹' : 'Сценарий готов') + (was.dir !== dir ? ' в «' + was.title + '»' : '')); }   // loadHome: новое название в «Недавних» сразу (п. 16)
  render(true);
}
// 08.12: разбор идёт другой нейросетью (или запасной, если первая не ответила): её имя и знак в строке «читает сценарий»
if (window.api.onAiWho) window.api.onAiWho((d) => { if (!busy || busy.kind !== d.kind) return; busy.who = d.name; busy.whoKey = d.key; if (cur === 'ready') rdyPaint(); else render(true); });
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
  if (step === 'script' && sc && sc.kind === 'lesson') { TOP += rvShow() ? '' : proj.approved ? readyBar() + rwBox() : aiBar('script'); return lessonView(sc); }
  if (step === 'compare') return compareView();
  if (step === 'shoot' && sc && sc.kind === 'lesson') return todoView();
  const head = `<header class="head"><h1 data-i18n-skip>${esc(proj.title)}</h1><div class="w-meta">${esc(FMT[proj.format] || '')}</div></header>`;
  EDF = (step === 'hooks' ? hooks : step === 'idea' || !step ? idea : null)?.name || '';
  if (step === 'hooks' && hooks) {
    const S = hooks.sections;
    return page(head + aiBar('hooks') + (!proj.example && !MK.some(Boolean) && window.api.rate ? `<p class="hk-tip">${K.svg('target')}<span>Отметь, что нравится, а что нет: следующие хуки будут ближе к тебе. «Взять» отправит хук в сценарий</span></p>` : '') + (hooks.lead.length ? `<div class="pick">${blocks(hooks.lead)}</div>` : '') + `<div class="hks">${S.map((s, j) => `<div class="hk card${proj.hook === j ? ' taken' : ''}${MK[j] ? ' m-' + MK[j] : ''}"><div class="hk-top"><span class="hk-type"><b>${j + 1}</b>${esc(s.title || 'Хук')}</span><span class="grow"></span>${rateSeg(j)}<button class="ghost" data-take="${j}">${proj.hook === j ? 'Взят в сценарий' : 'Взять'}</button></div><div class="body">${blocks(s.b)}</div></div>`).join('')}</div>`);
  }
  if (step === 'hooks') return page(head + stub('hooks', 'Хуки придумает нейросеть', '5 вариантов по твоим правилам: 2 ясных, 2 с интригой, 1 горячий. Выберешь один, он уйдёт в сценарий.'));
  if (step === 'script') return page(head + stub('script', 'Сценарий соберёт нейросеть', (proj.format === 'yt' ? 'YouTube: хук, главы с хронометражем, что на экране, где нужна твоя история.' : 'Reels: хук, тело, концовка, что на экране. В среднем около минуты.').replace(', что на экране', hints === 'all' ? ', что на экране' : '') + (Number.isInteger(proj.hook) ? ' Начнёт со взятого хука.' : '')));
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
  if ($('#main').scrollTop > 0 && $('#main').scrollTop + $('#main').clientHeight >= $('#main').scrollHeight - 4) on = secs.length - 1;   // вписанный сценарий без прокрутки: не «Концовка» навсегда (Gemini)
  document.querySelectorAll('.toc [data-toc], .tl-bar [data-seg]').forEach((b) => b.classList.toggle('on', +(b.dataset.toc ?? b.dataset.seg) === on));
}
$('#main').addEventListener('scroll', () => requestAnimationFrame(markToc), { passive: true });

// 15.12 его «нажимается и потом моргает… хоть где»: окно пересобиралось целиком, и всё под мышкой загоралось заново.
// На том же экране меняем только то, что правда изменилось: кнопки, карточки и превью остаются теми же элементами
function morph(el, html) {
  const t = document.createElement('template'); t.innerHTML = html; el.querySelectorAll('.seg-th').forEach((e) => e.remove());
  const key = (n) => n.nodeName + '|' + (n.nodeType === 1 ? (n.getAttribute('class') || '').split(' ')[0] + '|' + n.id + '|' + (n.dataset ? JSON.stringify(n.dataset) : '') : '');
  const sync = (a, b) => {
    let x = a.firstChild; const skip = () => { while (x && x.nodeType === 1 && x.classList.contains('rpane-out')) x = x.nextSibling; };   // шторка ещё уезжает: не обрываем
    for (const n of [...b.childNodes]) {
      skip(); if (!x) { a.append(n); continue; } const nx = x.nextSibling;
      if (x.isEqualNode(n)) { /* то же самое */ } else if (key(x) !== key(n) || /^(INPUT|TEXTAREA|SELECT)$/.test(x.nodeName)) x.replaceWith(n);
      else if (x.nodeType !== 1) x.nodeValue = n.nodeValue;
      else { for (const k of [...x.attributes]) if (!n.hasAttribute(k.name)) x.removeAttribute(k.name); for (const k of n.attributes) if (x.getAttribute(k.name) !== k.value) x.setAttribute(k.name, k.value); sync(x, n); }
      x = nx;
    }
    for (skip(); x; skip()) { const nx = x.nextSibling; x.remove(); x = nx; }
  };
  sync(el, t.content);
}
let viewCur = '';   // что сейчас в #view: тот же экран обновляем, другой рисуем заново
function render(keepScroll) {
  if (PRO === null) return;   // ключ ещё проверяется: раньше при смене языка мелькало «нужен Pro» (15.12)
  if (ED) { ED.later = true; return; }   // идёт правка: перерисовка (нейросеть, файл, галочка) подождёт, иначе текст в поле пропадёт
  if (pzRO) { pzRO.disconnect(); pzRO = null; }   // превью настроек уходит со страницы: наблюдатель тоже (Gemini)
  const top = $('#main').scrollTop;
  EDF = '';
  document.body.classList.toggle('locked', !PRO);
  if (!PRO) { viewCur = ''; $('#view').innerHTML = lockView(); $('#nav').innerHTML = ''; return; }
  const free = FREE(cur);
  if (!free && proj && DONE.length) DONE = DONE.filter((x) => x.dir !== dir);   // открыл: видел
  if (!free && proj && !cur.startsWith('step:')) cur = firstStep();
  if (!free && !proj && cur.startsWith('step:')) cur = '';
  TOP = !free && proj ? stepsBar() + guideCard() : '';
  document.body.classList.toggle('at-home', cur === 'home');
  document.body.classList.toggle('at-set', cur === 'settings');
  const put = (html) => { if (keepScroll && viewCur === cur) morph($('#view'), html); else $('#view').innerHTML = html; };
  if (cur === 'home') $('#view').innerHTML = homeView();
  else if (cur === 'settings') { put(settingsView()); pzFit(); pzWatch(); liveDraw(); }
  else if (cur === 'ready') { const sc = (document.querySelector('.rpane .rp-body') || {}).scrollTop || 0; put(readyView()); const np = document.querySelector('.rpane.still .rp-body'); if (np) np.scrollTop = sc; rdyFit(); }
  else if (cur === 'shot') { put(shotView()); shotSize(); }
  else if (cur === 'taste') put(tasteView());
  else if (proj) $('#view').innerHTML = projectView();
  else if (!docs.length) {
    $('#view').innerHTML = page(`<div class="empty card"><b>В папке нет сценариев</b>Здесь пока нет файлов .md: ${esc(dir)}<br><br><button class="main-btn" id="pick2">Выбрать папку</button></div>`);
    nav(); return;
  } else {
    if (cur !== 'todo' && !docs.some((d) => d.name === cur)) cur = (lessons()[0] || docs[0]).name;
    const d = docs.find((x) => x.name === cur);
    $('#view').innerHTML = cur === 'todo' ? todoView() : d.kind === 'lesson' ? lessonView(d) : docView(d);
  }
  viewCur = cur; nav();
  document.body.classList.toggle('can-ed', !!(EDF && window.api.save));   // показ в KE Studio и на сайте: подставной api без сохранения
  document.body.classList.toggle('speech', speechOn());   // до подгонки и прокрутки: высота зависит от вида
  $('#main').style.scrollBehavior = 'auto';
  $('#main').scrollTop = keepScroll ? top : 0;
  $('#main').style.scrollBehavior = '';
  sizeTimeline();
  fitScript(); fitWatch();
  markToc();
  rvPaint();
  viewIn(!keepScroll);
  askSync();   // строка нейросети уходит и приходит вместе с экраном, а не через 400 мс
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
  if (Date.now() - navT < 300 || !PRO) return;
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
document.addEventListener('keydown', (e) => { if (e.altKey && !e.ctrlKey && !e.target.closest('input, textarea, [contenteditable]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); travel(e.key === 'ArrowLeft' ? -1 : 1); } });
function go(id, ch) {
  if (id && id !== cur) { remember(); cur = id; render(false); }
  if (FREE(id)) loadFree(id).then(() => cur === id && render(true));
  if (ch !== undefined && ch !== '') document.getElementById('c' + ch)?.scrollIntoView({ block: 'start' });
}

// ---- плавность (15.12 его «всё плавно, красивенько, дорого»): одна кривая на всё окно, двигаем только transform и opacity, ничего не ждём ----
// 15.12 его «при переключении стилей мигание кнопок»: фон менялся сразу, а кнопки доезжали 0,2 с со старым цветом. Теперь старое окно целиком перетекает в новое
function swapLook(fn, slow) {   // slow: сама сменилась по времени, растворяется дольше
  const H = document.documentElement; H.classList.add('no-tr'); H.classList.toggle('vt-slow', slow === true); H.classList.toggle('vt-fast', slow === 'fast'); const off = () => requestAnimationFrame(() => H.classList.remove('no-tr'));
  const run = () => { fn(); void H.offsetWidth; };
  if (!document.startViewTransition || still() || store.get('ks-novt', 0)) {   // ks-novt: в скрытых проверках кадров нет, переход не начинается
    run(); off(); return; }
  const v = document.startViewTransition(run); v.ready.catch(() => {}); v.finished.then(off, off);
}
const EASE = 'cubic-bezier(.32,.72,0,1)', still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// новый экран проявляется снизу; данные подгрузились следом = та же анимация продолжается с того же места, а не начинается снова
let viewT = 0;
function viewIn(fresh) {
  const v = $('#view'); if (fresh) viewT = Date.now();
  const gone = Date.now() - viewT; v.classList.remove('v-in'); if (gone > 320 || still()) return;
  v.style.setProperty('--vd', -gone + 'ms'); v.classList.add('v-in'); const t = viewT; setTimeout(() => { if (t === viewT) v.classList.remove('v-in'); }, 340 - gone);
}
// выбранная кнопка переключателя переезжает, а не перескакивает. Окно перерисовывается, поэтому новую ищем по её data-атрибутам
// 15.12: поставил нейросеть, пока KE Script открыт: вернулся в окно = нашли сами, без перезапуска
window.addEventListener('focus', async () => {
  if (!S || !S.brains || busy) return;
  const n = await Promise.resolve(window.api.settings()).catch(() => null); if (!n || !n.brains || busy) return;
  const add = Object.keys(n.brains).filter((k) => n.brains[k].ok && S.brains[k] && !S.brains[k].ok), ch = Object.keys(n.brains).some((k) => S.brains[k] && n.brains[k].ok !== S.brains[k].ok);
  if (!ch) return;
  S = n; if (add.length) toast('Появилась нейросеть ' + add.map((k) => n.brains[k].name).join(', '));
  if (cur === 'settings' || cur === 'home') render(true);
});
let segN = 0;
document.addEventListener('click', (e) => {
  const b = e.target.closest('.seg button'); if (!b || b.getAttribute('aria-pressed') !== 'false' || still()) return;
  const old = b.closest('.seg').querySelector('[aria-pressed="true"]'); if (!old) return;
  const key = JSON.stringify(b.dataset), x = old.offsetLeft, w = old.offsetWidth, id = ++segN, t0 = Date.now();
  const look = () => {
    if (id !== segN || Date.now() - t0 > 700) return;
    const n = [...document.querySelectorAll('#main .seg [aria-pressed="true"]')].find((z) => JSON.stringify(z.dataset) === key && z.offsetWidth);
    if (!n) { requestAnimationFrame(look); return; }
    old.style.transition = n.style.transition = 'none';   // иначе кнопка сама загорается 0,2 с: и под бегунком, и когда он уже убран
    const cs = getComputedStyle(n), th = document.createElement('span'); th.className = 'seg-th';
    Object.assign(th.style, { left: n.offsetLeft + 'px', top: n.offsetTop + 'px', width: n.offsetWidth + 'px', height: n.offsetHeight + 'px', background: cs.background, boxShadow: cs.boxShadow, borderRadius: cs.borderRadius });
    n.parentElement.prepend(th); n.classList.add('seg-mv');
    th.animate([{ transform: `translateX(${x - n.offsetLeft}px) scaleX(${w / n.offsetWidth})` }, { transform: 'none' }], { duration: 320, easing: EASE });
    setTimeout(() => { n.classList.remove('seg-mv'); th.remove(); void n.offsetWidth; requestAnimationFrame(() => { old.style.transition = n.style.transition = ''; }); }, 320);
  };
  requestAnimationFrame(look);
}, true);
// текст раздвигается и сдвигается плавно: запоминаем, где что стояло, меняем, доводим до нового места
function flow(run, fade) {
  const L = () => [...document.querySelectorAll('#view .rd .ch, #view .rd .rvc, #view .rd .body > *, #view .rv-good, #view .appr, #view .rd-foot')].filter((e) => e.offsetParent), A = new Map(L().map((e) => [e, e.getBoundingClientRect().top])), m = $('#main').scrollTop;
  run(); if (still()) return; const dy = $('#main').scrollTop - m, off = new Map();
  for (const e of L()) {
    const up = off.get(e.closest('.ch')) || 0;   // глава уже едет: внутри неё только своя разница
    if (!A.has(e)) { if (fade) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); continue; }
    const d = A.get(e) - e.getBoundingClientRect().top - dy; if (e.matches('.ch')) off.set(e, d);
    const own = e.matches('.ch') ? d : d - up; if (Math.abs(own) > 1) e.animate([{ transform: `translateY(${own}px)` }, { transform: 'none' }], { duration: 340, easing: EASE });
  }
}

// «О ролике», «К съёмке», «Весь текст с правками»: блок раздвигается и складывается, а не прыгает
function fold(d) {
  if (d.folding) return d.open; const open = !d.open, a = d.offsetHeight;
  d.open = open; if (still()) return open; const b = d.offsetHeight; d.open = true; d.folding = true; d.style.overflow = 'clip';
  d.animate([{ height: a + 'px' }, { height: b + 'px' }], { duration: 320, easing: EASE, fill: 'forwards' });
  setTimeout(() => { d.getAnimations().forEach((x) => x.cancel()); d.style.overflow = ''; d.open = open; d.folding = false; }, 320);
  return open;
}
document.addEventListener('click', (e) => { const s = e.target.closest('summary'); if (s && !e.target.closest('a, button')) { e.preventDefault(); fold(s.parentElement); } });

let toastT;
function toast(t, act) {   // act {label, fn}: кнопка в подсказке («Вернуть»), подсказка держится дольше
  const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT);
  if (!still()) el.animate([{ opacity: 0, transform: 'translateX(-50%) translateY(10px)' }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 260, easing: EASE });
  if (act) { const b = document.createElement('button'); b.className = 't-act'; b.textContent = act.label; b.onclick = () => { el.hidden = true; act.fn(); }; el.append(b); }
  el.classList.toggle('has-act', !!act);
  toastT = setTimeout(() => { if (!still()) el.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: 'translateX(-50%) translateY(8px)' }], { duration: 200, easing: 'ease-in' }); toastT = setTimeout(() => { el.hidden = true; }, still() ? 0 : 190); }, act || t.length > 70 ? 7000 : 2200);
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
    const f = pre.cloneContents(); if (speechOn()) f.querySelectorAll('.ask, .rmk').forEach((e) => e.remove());   // скрытое на экране в слова до щелчка не входит
    return f.textContent.replace(/\s+/g, ' ');
  } catch { return ''; }
}
function edAt(src, t) {   // shortcut: ищет по последним словам, правка с разметкой ** внутри них даст конец абзаца
  const flat = src.replace(/\s+/g, ' ');
  for (const n of [24, 12, 6]) { const tail = t.slice(-n).trimStart(); if (tail.length < 3) continue;
    let at = -1; for (let i = flat.indexOf(tail); i >= 0; i = flat.indexOf(tail, i + 1)) { const e = i + tail.length; if (at < 0 || Math.abs(e - t.length) < Math.abs(at - t.length)) at = e; }   // слова повторяются: ближайшее к щелчку
    if (at >= 0) return at; }
  return t.trim() ? src.length : 0;
}
function edSrc(el, d) {   // строки блока в файле без решёток заголовка
  const [a, b] = el.dataset.ed.split('-').map(Number);
  let pre = el.dataset.pre || '', src = P.srcOf(d.raw, a, b);
  if (pre && !src.startsWith(pre)) pre = (src.match(/^#+\s+/) || [''])[0];
  // 15.12 его слова: «включена только речь, при нажатии на текст… экран, вставка показывается… теряется нить»: в поле то же, что на экране,
  // скрытые пометки возвращает на место speechMerge при записи
  const full = src.slice(pre.length);
  return { a, b, pre, src: !pre && speechOn() ? P.speechText(full) : full, full };
}
const speechOn = () => !viewAll() && !!document.querySelector('#view [data-vw]');
// 15.12 его слова: «когда речь и экран, при нажатии раскрывается всё, и теряется то, куда я поставил курсор»: в этом виде поля нет, правится
// сам абзац или сама строка «Экран» на своём месте, остальное не шевелится. Ремарки и «Проверь» внутри целые: курсор через них проходит,
// Backspace убирает целиком. Вписал своё в пропуск «Твоё» = это уже речь, пометка снимается
function inRaw(n) {   // разметка на экране -> строки файла
  if (n.nodeType === 3) return n.nodeValue.replace(/\u00a0/g, ' ');
  if (n.nodeName === 'BR') return '\n';
  if (n.nodeName === 'B' && n.parentElement.classList.contains('ask')) return '';   // подпись «Проверь:»
  const t = [...n.childNodes].map(inRaw).join(''), has = (c) => n.classList && n.classList.contains(c);
  if (has('rmk')) return t.trim() && `[${t.trim()}]`;
  if (has('ask')) return t.trim() && `[ПРОВЕРЬ: ${t.trim()}]`;
  if (has('fill')) return n.dataset.was === t ? `[ТВОЁ: ${t}]` : t;
  if (has('dot')) return has('mine') ? '🔴' : '🟡';
  return n.nodeName === 'EM' ? t && `*${t}*` : n.nodeName === 'STRONG' ? t && `**${t}**` : n.nodeName === 'CODE' ? t && '`' + t + '`' : n.nodeName === 'A' ? t && `[${t}](${n.getAttribute('href')})` : n.nodeName === 'DIV' ? '\n' + t : t;
}
function edIn(el, x, y, t0, d, a, b, full) {
  const box = el.dataset.cue ? el.querySelector('.dt') : el, cue = el.dataset.cue ? +el.dataset.cue : -1, html0 = box.innerHTML;
  box.querySelectorAll('.fill').forEach((f) => { f.dataset.was = f.textContent.replace(/\u00a0/g, ' '); });
  const src = inRaw(box);
  if (cue < 0 && P.speechText(src, true).replace(/\s+/g, '') !== P.speechText(full, true).replace(/\s+/g, '')) return false;   // разметка не читается обратно один в один: обычным полем
  let at = document.caretRangeFromPoint(x, y);
  if (t0 !== undefined) { at = document.createRange(); at.selectNodeContents(box); at.collapse(false); const W = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let left = t0.length; for (let n; (n = W.nextNode());) { if (left <= n.nodeValue.length) { at.setStart(n, left); at.collapse(true); break; } left -= n.nodeValue.length; } }   // абзац после записи соседнего мог сдвинуться: то же слово
  box.contentEditable = 'plaintext-only'; box.classList.add('ed-in'); box.spellcheck = true;
  box.querySelectorAll('.rmk, .ask').forEach((c) => { c.contentEditable = 'false'; });
  ED = { d, a, b, pre: '', src, full, cue, mtime: d.mtime, raw0: d.raw, val: () => inRaw(box),
    put: (v) => (cue < 0 ? P.speechMerge(full, v, true) : P.cueSet(full, cue, v)),
    back: () => { box.innerHTML = html0; box.removeAttribute('contenteditable'); box.classList.remove('ed-in'); } };
  box.focus({ preventScroll: true });
  if (at && box.contains(at.startContainer)) { const c = at.startContainer.parentElement.closest('.rmk, .ask'); if (c && box.contains(c)) at.setStartAfter(c); at.collapse(true); const s = document.getSelection(); s.removeAllRanges(); s.addRange(at); }
  edKeys(box, false);
  return true;
}
function edKeys(box, oneLine) {
  if (box.edOn) return; box.edOn = true;   // тот же абзац открыли второй раз без перерисовки
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); edClose(false); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || oneLine)) { e.preventDefault(); edClose(true); }   // заголовок в одну строку: Enter = готово
  });
  // ушёл в другое окно (Alt+Tab, Dictator) = правка остаётся открытой; закрывает только щелчок или клавиша внутри окна
  box.addEventListener('blur', () => { if (ED && document.hasFocus()) edClose(true); });
}
function edOpen(el, x, y, t0) {
  const d = docs.find((z) => z.name === EDF);
  if (!d || !window.api.save) return;
  if (!speechOn() && (el.nodeName === 'P' || el.dataset.cue)) { const e = edSrc(el, d); if (edIn(el, x, y, t0, d, e.a, e.b, e.full)) return; }
  const { a, b, pre, src, full } = edSrc(el, d), speech = !pre && speechOn();
  const at = edAt(src, t0 ?? edPrefix(el, x, y));   // до того, как абзац спрячется под полем
  const ta = document.createElement('textarea'), cs = getComputedStyle(el);
  ta.className = 'ed' + (pre ? ' ed-h' : ''); ta.value = nb(src); ta.spellcheck = true; ta.rows = 1;   // по умолчанию 2 строки: заголовок вставал выше себя
  for (const k of ['fontSize', 'fontWeight', 'lineHeight', 'fontFamily', 'letterSpacing', 'color']) ta.style[k] = cs[k];
  const same = [...el.parentElement.querySelectorAll(`[data-ed="${a}-${b}"]`)];   // абзац и строки «Экран» под ним = одни строки файла
  same.forEach((x) => { x.hidden = true; });
  same[0].before(ta);
  ED = { d, a, b, pre, src, full, mtime: d.mtime, raw0: d.raw, val: () => ta.value.replace(/\u00a0/g, ' '),   // переносы в поле те же, что у абзаца, в файл обычные пробелы
   
    put: (v) => (speech ? P.speechMerge(full, v) : v),
    back: () => { ta.remove(); same.forEach((x) => { x.hidden = false; }); } };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
  grow(); ta.addEventListener('input', grow);
  ta.focus({ preventScroll: true });
  ta.setSelectionRange(at, at);
  edKeys(ta, !!pre);
}
// 15.12: закрыл окно (Alt+F4, панель задач), не выходя из поля: раньше набранное терялось
window.addEventListener('beforeunload', () => { if (ED) edClose(true); });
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
  const val = e.val().replace(/\s+$/, '');
  let res = { b: e.b, delta: 0 };
  if (save && e.pre && !val.trim() && /^## \d/.test(e.pre) && scriptOf(e.d)) toast('Чтобы убрать главу целиком, нажми корзину справа от её названия');
  if (save && val !== e.src.replace(/\s+$/, '') && !(e.pre && !val.trim())) {   // пустой заголовок не пишем: глава слилась бы с соседней
    const put = e.put(val);
    if (speechOn() && !val.trim() && put) toast(hints === 'all' ? 'Речь убрал. Пометки остались, они видны в «Речь и экран»' : 'Речь убрал');
    const text = retimeOf(e.d, P.replaceLines(e.d.raw, e.a, e.b, e.pre ? e.pre + val.replace(/\s*\n\s*/g, ' ') : put));
    const r = await Promise.resolve(window.api.save(e.d.name, text, e.mtime, { was: e.full, now: put })).catch(() => null);   // «было → стало»: нейросеть учится на его правках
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
  else { e.back(); if (typeof fitScript === 'function') fitScript(); }   // ничего не поменял: без перерисовки, иначе сбивалась прокрутка от щелчка по оглавлению; окно могло поменяться за время правки (Gemini)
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

// ---- знакомство (15.12 его «при первом запуске знакомило с интерфейсом немного, с основными настройками и показывало, что можешь подредактировать
// под себя по внешнему виду»): настоящее окно, вырез вокруг места и карточка рядом. Само открывается один раз и только у новичка (своих проектов нет);
// ещё раз: «Настройки» → «Основное» → «Знакомство». В показе KE Studio своё знакомство, там этого нет ----
const introOk = () => !/\/demo\//.test(location.pathname);
const INTRO = [
  { t: 'Это KE Script', s: 'Наговариваешь мысль, получаешь сценарий своим голосом. Покажу главное за полминуты', next: 'Показать', logo: true },
  { go: 'home', at: '.composer', t: 'Начни с мысли', s: 'Скажи или напиши, о чём ролик, даже криво. Нейросеть сделает из этого хуки и сценарий' },
  { at: '#nav [data-go="ready"]', t: 'Здесь лежат сценарии', s: 'Утвердил сценарий, и он попал сюда. Отсюда разбор слабых мест, правки и «Готов к съёмке»' },
  { at: '#nav [data-go="taste"]', t: 'Здесь твой стиль', s: 'Нейросеть учится на твоих правках и звёздах. Чем больше правишь, тем меньше остаётся править' },
  { go: 'settings', at: '.pz-g', live: true, t: 'Настрой под себя', s: 'Выбери готовый стиль или собери свой: тема, цвета, шрифт, карточки. Пощёлкай прямо сейчас, всё меняется сразу' },
  { go: 'home', t: 'Готово', s: 'Внешний вид живёт в «Настройках», вкладка «Персонализация». Знакомство можно открыть снова там же, в «Основном»', next: 'Начать с мысли', logo: true },
];
let IN = null;   // { i, veil, hole, card, timer }
function introOpen() {
  if (IN || !PRO) return; setSide(false); const mk = (c) => { const e = document.createElement('div'); e.className = c; document.body.append(e); return e; };
  IN = { i: -1, veil: mk('in-veil'), hole: mk('in-hole'), card: mk('in-card') }; IN.card.tabIndex = -1; IN.card.setAttribute('role', 'dialog'); IN.card.setAttribute('aria-label', 'Знакомство');
  IN.card.addEventListener('click', (e) => { const b = e.target.closest('[data-in]'); if (b) { e.stopPropagation(); b.dataset.in === 'x' ? introClose() : introGo(IN.i + +b.dataset.in); } });
  IN.timer = setInterval(introPlace, 150); introGo(0);
}
function introGo(i) {
  if (i >= INTRO.length) { introClose(); return; } if (i < 0) return;
  const s = INTRO[i], last = i === INTRO.length - 1; IN.i = i;
  if (s.go === 'settings') store.set('ks-set-tab', setTab = 'look');
  if (s.go && (cur !== s.go || s.go === 'settings')) go(s.go); if (s.at) document.querySelector(s.at)?.scrollIntoView({ block: 'nearest' });
  IN.veil.classList.toggle('soft', !!s.logo); for (const e of document.body.children) if (!/^in-|^bar$/.test(e.className) && e.tagName !== 'SCRIPT') e.inert = !s.live;   // под затемнением ничего не нажать и с клавиатуры
  IN.card.innerHTML = `<div class="in-in">${i && !last ? '<button class="in-x" data-in="x" title="Закрыть" aria-label="Закрыть">×</button>' : ''}${s.logo ? `<img class="in-logo" src="ic-${appIcon}.png" alt="">` : ''}<h2>${s.t}</h2><p>${s.s}</p><div class="in-f">${i ? `<span class="in-dots" aria-hidden="true">${INTRO.slice(1).map((_x, n) => `<i class="${n + 1 === i ? 'on' : ''}"></i>`).join('')}</span>` : ''}<span class="grow"></span>${i === 0 ? '<button class="in-skip" data-in="x">Сам разберусь</button>' : ''}${i > 0 && !last ? '<button class="ghost" data-in="-1">Назад</button>' : ''}<button class="main-btn" data-in="1">${s.next || 'Дальше'}</button></div></div>`;
  introPlace(); IN.card.focus({ preventScroll: true });
}
function introPlace() {   // место ищем заново: окно перерисовывается, меняет размер и тему
  if (!IN) return; const s = INTRO[IN.i], W = innerWidth, Hh = innerHeight, c = IN.card.getBoundingClientRect(), e = s.at && document.querySelector(s.at), q = e && e.getBoundingClientRect(), set = (el, o) => Object.entries(o).forEach(([k, v]) => { const x = Math.round(v) + 'px'; if (el.style[k] !== x) el.style[k] = x; });
  if (!q || !q.width) { set(IN.hole, { left: W / 2, top: Hh / 2, width: 0, height: 0 }); set(IN.card, { left: (W - c.width) / 2, top: (Hh - c.height) / 2 }); IN.veil.style.clipPath = ''; return; }
  const p = s.live ? 10 : s.at[0] === '#' ? 1 : 8, L = Math.max(6, q.left - p), T = Math.max(6, q.top - p), R = Math.min(W - 6, q.right + p), B = Math.min(Hh - 6, q.bottom + p), g = 22;
  set(IN.hole, { left: L, top: T, width: R - L, height: B - T });
  // внутри выреза щёлкать можно только там, где просим настраивать
  const y0 = IN.veil.offsetTop; IN.veil.style.clipPath = s.live ? `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${Hh}px, 0 ${Hh}px, 0 0, ${L}px ${T - y0}px, ${R}px ${T - y0}px, ${R}px ${B - y0}px, ${L}px ${B - y0}px, ${L}px ${T - y0}px)` : '';
  const fit = (x, y) => ({ left: Math.min(Math.max(16, x), W - c.width - 16), top: Math.min(Math.max(16, y), Hh - c.height - 16) });
  set(IN.card, R + g + c.width + 16 <= W ? fit(R + g, s.live ? Hh - c.height - 40 : T) : B + g + c.height + 16 <= Hh ? fit((L + R - c.width) / 2, B + g) : T - g - c.height >= 16 ? fit((L + R - c.width) / 2, T - g - c.height) : fit(W - c.width - 24, Hh - c.height - 24));
}
function introClose() {
  if (!IN) return; const x = IN; IN = null; for (const e of document.body.children) e.inert = false; clearInterval(x.timer); store.set('ks-intro', 1); for (const e of [x.veil, x.hole, x.card]) { e.classList.add('in-out'); setTimeout(() => e.remove(), 320); }
  if (cur === 'home') { const t = $('#idea'); if (t) t.focus(); }
}
document.addEventListener('keydown', (e) => { if (!IN) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); introClose(); } else if ((e.key === 'ArrowRight' || e.key === 'Enter') && !e.target.closest('button')) { e.preventDefault(); e.stopImmediatePropagation(); introGo(IN.i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); introGo(IN.i - 1); } }, true);

// ---- события ----
document.addEventListener('click', async (e) => {
  if (e.detail > 1 && overPane(e)) return;   // второй щелчок двойного не нажимает кнопки выехавшей шторки
  if (rvClick(e)) return;
  const c = e.target.closest('[data-copy]');
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Скопировано'; setTimeout(() => { c.textContent = 'Скопировать'; }, 1500); } catch { toast('Не скопировалось: выдели текст и Ctrl+C'); } return; }
  // «Готовые» (06.12): копия, разбор, открыть, шторка. Раньше выбора строки: кнопки лежат внутри неё
  if (e.target.closest(SHQ)) { shotClick(e); return; }
  const rc = e.target.closest('[data-rcopy]');
  if (rc) { const d = PEEK[rc.dataset.rcopy] && PEEK[rc.dataset.rcopy].sc; if (!d) { toast('Сценарий ещё читается'); return; }
    try { await navigator.clipboard.writeText(P.copyText(d, true, window.KE_I18N && window.KE_I18N.lang === 'en')); toast('Скопировал только речь'); } catch { toast('Не скопировалось: выдели текст и Ctrl+C'); } return; }
  const vb = e.target.closest('[data-var]');   // 08.12 «‹ ›»: прежний или следующий вариант сценария или хуков, текущий остаётся в истории
  if (vb) { if (!window.api.variantGo || vb.disabled || askT) return; vb.disabled = true; if (ED) edClose(true); if (saving) await saving;   // открытая правка абзаца сначала записывается
    const r = await Promise.resolve(window.api.variantGo(vb.dataset.k === 'hooks' ? 'хуки.md' : 'сценарий.md', +vb.dataset.var)).catch(() => null);
    if (!r || !r.ok) { toast((r && r.why) || 'Не получилось переключить'); vb.disabled = false; return; }
    if (askRes) { askRes = null; askSlot.innerHTML = ''; }   // карточки «было → стало» были про другой вариант
    await load(); render(true); toast(`Вариант ${r.i} / ${r.n}`); return; }
  const rq = e.target.closest('[data-rask]');
  if (rq) { if (ED) edClose(true); if (saving) await saving; if (askT || busy) { toast('Нейросеть уже работает: дождись ответа'); return; } const x = (rvList() || []).find((z) => z.n === +rq.dataset.rask); if (!x) return;
    const t = x.b.map((y) => P.plain(y.v || []).trim()).filter(Boolean).join(' '); askDock.classList.add('open'); askSend(`Поправь место «${x.q}». ${x.title}. ${t}`.replace(/\s+/g, ' ').slice(0, 900)); return; }
  if (e.target.closest('[data-rvall]')) { if (ED) edClose(true); if (saving) await saving; const ids = rvOpenL(rvList()).filter((x) => x.fix).map((x) => x.n), r = await Promise.resolve(window.api.reviewFixAll(dir, ids)).catch(() => null);
    if (!r || !r.ok) { toast((r && r.why) || 'Не получилось поправить'); return; } rvCur = -1; await load(); await loadHome(); render(true); toast(`Внёс правок: ${r.n}. Прежний текст по стрелке ‹`); return; }
  const rk = e.target.closest('[data-rskip]');
  if (rk) { if (saving) await saving; const on = rk.dataset.rskip === '1', x = (rvList() || []).find((z) => z.n === +rk.dataset.n), ok = x && await Promise.resolve(window.api.reviewSkip(dir, x.n, on, x.q)).catch(() => false);
    if (!ok) { toast('Не получилось: открой проект ещё раз'); return; } await load(); await loadHome(); if (on) rvCur = -1; render(true); toast(on ? 'Отмечено: не ошибка. Повторный разбор это место пропустит' : 'Вернул в разбор'); return; }
  const rf = e.target.closest('[data-rfix]');   // 08.12 «Поправить» у находки разбора: «было → стало» прямо в сценарии
  if (rf) { if (!window.api.reviewFix || rf.disabled) return; rf.disabled = true;
    if (ED) edClose(true); if (saving) await saving;   // 08.12 Gemini: правка абзаца и «Поправить» не пишут сценарий одновременно
    const d0 = rf.dataset.rfix, r = await Promise.resolve(window.api.reviewFix(d0, +rf.dataset.n)).catch(() => null);
    if (!r || !r.ok) { toast((r && r.why) || 'Не получилось поправить'); rf.disabled = false; return; }
    toast('Поправил в сценарии'); await loadHome(); if (d0 === dir) await load(); render(true); return; }
  const rr = e.target.closest('[data-rrev]');
  if (rr) { const d = rr.dataset.rrev; if (PEEK[d] && PEEK[d].rv) rvOpenScript(d); else rdyReview(d); return; }
  const ro = e.target.closest('[data-ropen]');
  if (ro) { rdyOpen(ro.dataset.ropen); return; }
  if (e.target.closest('[data-rx]')) { rdySel = ''; rdyPaint(); return; }
  const rs = e.target.closest('[data-rsel]');
  if (rs) {
    const d = rs.dataset.rsel; if (rdyOne) { if (e.detail < 2) { oneAt = Date.now(); rdyOpen(d); } return; }
    // 16.12 «с задержкой выезжает, не откликается сразу»: превью выезжает с первого щелчка, а второй мягко растворяет его в открытом сценарии (rdyOpen)
    if (rdySel !== d) rdyAt = Date.now(); rdySel = d; rdyPaint(); return;
  }
  if (e.target.closest('[data-copy-sc]')) {   // 06.12 «Скопировать» в готовом сценарии: простой текст по блокам (parse.js copyText)
    const sc = fileOf('сценарий.md'), b = e.target.closest('[data-copy-sc]');
    if (!sc || sc.kind !== 'lesson') { toast('Сценария нет'); return; }
    try { await navigator.clipboard.writeText(P.copyText(sc, !viewAll(), window.KE_I18N && window.KE_I18N.lang === 'en', hints)); b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать'; }, 1500); toast(hints === 'off' ? 'Скопировал сценарий' : !viewAll() ? 'Скопировал только речь' : 'Скопировал весь сценарий по блокам'); }
    catch { toast('Не скопировалось: выдели текст и Ctrl+C'); }
    return;
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) { window.api.edit(ed.dataset.edit); return; }
  const stt = e.target.closest('[data-st-tab], [data-st-type]');
  if (stt) { if (stt.dataset.stTab) store.set('ks-st-tab', stTab = stt.dataset.stTab); else store.set('ks-st-type', stType = stt.dataset.stType); render(true); return; }
  if (e.target.closest('[data-st-voice]')) { store.set('ks-st-tab', stTab = 'voice'); go('taste'); return; }
  const md = e.target.closest('[data-mode]');
  if (md) { mode = md.dataset.mode; flow(prefs, true); return; }
  const gd = e.target.closest('[data-guide]');
  if (gd) { go(gd.dataset.guide); $('#main').scrollTop = 0; return; }
  if (e.target.closest('[data-intro]')) { introOpen(); return; }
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
  if (rt) { if (rt.dataset.rtab) store.set('ks-rdy-tab', rdyTab = rt.dataset.rtab); else { store.set('ks-rdy-look', rdyLook = rt.dataset.rlook); pzTurn('ready'); } render(true); const f = document.querySelector(rt.dataset.rtab ? `[data-rtab="${rt.dataset.rtab}"]` : `[data-rlook="${rt.dataset.rlook}"]`); if (f) f.focus({ preventScroll: true }); return; }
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
    if (saving) await saving;   // последняя правка абзаца сначала записывается
    const inAp = sr.closest('.appr'); if (inAp && sr.dataset.st && sr.dataset.st === (a0.status || 'shoot') && !sr.classList.contains('ed')) return;   // этот статус уже стоит
    const was = inAp ? apBefore() : null;
    const patch = sr.dataset.star ? { rating: a0.rating === +sr.dataset.star ? 0 : +sr.dataset.star } : sr.dataset.st ? { status: sr.dataset.st } : sr.dataset.approve !== undefined ? { approve: true, ...(sr.dataset.approve ? { status: sr.dataset.approve } : {}) } : { approve: false };
    const r = await window.api.readySet(d0, patch);
    if (!r) { toast(r === false ? 'Не получилось: открой проект ещё раз' : 'Нужен KE Studio Pro'); return; }
    const a = r.off ? undefined : r;
    if (p0) p0.approved = a;
    if (proj && d0 === dir) proj.approved = a;
    if ('approve' in patch) { await loadHome(); toast(a ? 'Теперь он в «Сценариях»: ' + STATUS.find(([k]) => k === (a.status || 'shoot'))[1].toLowerCase() : 'Вернул в черновики: он снова в «Черновиках»'); }
    else if (patch.status) { const upd = patch.status === 'shoot' && (a0.status || 'shoot') === 'shoot'; if (proj && d0 === dir) await load(); await loadHome(); if (patch.status === 'shoot') toast(upd ? 'Правки утверждены: нейросеть учится на новой версии' : 'Готов к съёмке: нейросеть учится на этой версии'); }
    render(true); apAfter(was); return;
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
  const wk = e.target.closest('[data-wk]');
  if (wk) { await wkGo(wk.dataset.wk, wk.dataset.k); return; }
  const o = e.target.closest('[data-open]');
  if (o) { const r = await window.api.open(o.dataset.open); if (r) { remember(); await load(r); await loadHome(); cur = ''; render(false); } else toast('Папка не открылась'); return; }
  const f = e.target.closest('[data-fmt]');
  if (f) { store.set('ks-fmt', f.dataset.fmt); chipPick(f, FMT[f.dataset.fmt]); return; }
  if (e.target.closest('#mic')) { mic(); return; }
  if (e.target.closest('#rw-mic')) { mic('rw'); return; }
  const pk = e.target.closest('[data-pick]');
  if (pk) { store.set('ks-act', pk.dataset.pick); chipPick(pk, ACT_T[pk.dataset.pick]); return; }
  const ch = e.target.closest('[data-chip]');
  document.querySelectorAll('.chip.open').forEach((c) => c !== ch && c.classList.remove('open'));
  if (ch && !e.target.closest('.menu')) { ch.classList.toggle('open'); return; }
  if (e.target.closest('#start')) {   // «Начать»: проект из идеи, сразу пишет выбранное
    // 04.12 баги: двойной клик или зажатый Ctrl+Enter делали два проекта. Флаг ставим сразу: дальше ожидание диктовки и настроек (Gemini 08.12)
    if (starting) return;
    starting = true;
    try {   // флаг держим, пока startAI не поставит busy (он ставит его сразу): иначе автоповтор Ctrl+Enter успевал между ними
      await micFinish('idea');   // 08.12: идёт диктовка = останавливаем и берём весь надиктованный текст
      const ta = $('#idea'); if (!ta) return;   // пока ждали, ушёл с экрана: текст остался в черновике
      const idea = ta.value.trim(), act = actOf();
      if (!idea) { ta.focus(); toast('Сначала напиши или надиктуй идею'); return; }
      if (busy) { toast('Нейросеть ещё пишет в проекте «' + busy.title + '». Дождись или нажми «Стоп» там'); return; }
      // 08.12 аудит: без нейросети или пока она занята другим («Сверить», «Собрать «О тебе»») проект не создаём впустую
      if (voiceT || mindT || askT) { toast('Нейросеть ещё занята. Дождись ответа, потом начни'); return; }
      if (noBrain()) await loadSet().catch(() => {});   // мог только что поставить её в KE Studio: смотрим заново
      if (noBrain()) { toast('Сначала поставь нейросеть в KE Studio: вкладка «Настройка»'); return; }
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
  const rw = e.target.closest('[data-rv-who]');
  if (rw) { if (await window.api.setRvWho(rw.dataset.rvWho)) { await loadSet(); render(true); } return; }
  if (br) { if (await window.api.setBrain(br.dataset.brain)) { await loadSet(); render(true); toast('Теперь пишет ' + brainName()); } return; }
  const ftb = e.target.closest('[data-fit]');
  if (ftb) { store.set('ks-fit', fitMode = ftb.dataset.fit); pzTurn('script'); render(true); return; }
  if (e.target.closest('[data-nt], [data-nt-opt], [data-nt-more]')) { await ntClick(e); return; }
  if (e.target.closest('[data-yt-form]')) { ytOpen = !ytOpen; render(true); const i = $('#yt-key'); if (i) i.focus(); return; }
  if (e.target.closest('[data-yt-save]')) { const r = await window.api.ytKey($('#yt-key').value); if (!r || !r.ok) { toast((r && r.why) || 'Не получилось'); return; } ytOpen = false; await loadSet(); render(true); toast('YouTube подключён'); return; }
  if (e.target.closest('[data-yt-off]')) { await window.api.ytKey(''); await loadSet(); render(true); toast('YouTube отключён, ключ удалён'); return; }
  const hnb = e.target.closest('[data-hints]');
  if (hnb) { setHints(hnb.dataset.hints); pzAll = true; pzTurn('script'); render(true); return; }
  const fnb = e.target.closest('[data-font]');
  if (fnb) { setFont(fnb.dataset.font); pzTurn('script'); render(true); return; }
  if (e.target.closest('[data-mine]')) { mineSave(); return; }
  const stl = e.target.closest('[data-style]');
  if (stl && stl.dataset.style === 'mine') { swapLook(() => { pzTurn('ready'); lookSet({ ...LOOK0, ...mine }); }); return; }
  if (stl) { const x = STYLES.find(([k]) => k === stl.dataset.style); if (x) swapLook(() => { pzTurn('ready'); lookSet(x[3]); }); return; }
  if (e.target.closest('[data-look-reset]')) { const was = lookNow(); swapLook(() => { pzTurn('ready'); lookSet(LOOK0); }); toast('Вид как при первой установке', { label: 'Вернуть', fn: () => swapLook(() => lookSet(was)) }); return; }
  const wb = e.target.closest('[data-width]');
  if (wb) { setWidth(wb.dataset.width); pzTurn('script'); render(true); return; }
  const pzb = e.target.closest('[data-pz-show]');
  if (pzb) { store.set('ks-pz-show', pzShow = pzb.dataset.pzShow); render(true); return; }
  const cdl = e.target.closest('[data-card-look]');
  if (cdl) { swapLook(() => { setCard(cdl.dataset.cardLook); store.set('ks-card', cardLook); pzTurn('ready'); render(true); }); return; }
  const il = e.target.closest('[data-ic-look]');
  if (il) { store.set('ks-ic', icLook = il.dataset.icLook); document.documentElement.classList.toggle('ic-col', icLook === 'color'); render(true); return; }
  const clr = e.target.closest('[data-colors]');
  if (clr) { swapLook(() => { setColors(clr.dataset.colors); store.set('ks-colors3', colors); render(true); }); return; }
  const on1 = e.target.closest('[data-open1]');
  if (on1) { store.set('ks-open1', rdyOne = on1.dataset.open1 === '1'); render(true); return; }
  const dn = e.target.closest('[data-rdense]');
  if (dn) { store.set('ks-rdy-dense', rdyDense = dn.dataset.rdense === '1'); pzTurn('ready'); render(true); return; }
  const ls = e.target.closest('[data-lang-set]');   // 08.12: окно открывается заново на выбранном языке (перевод идёт при отрисовке)
  if (ls) { if (ls.getAttribute('aria-pressed') === 'true') return;
    if (busy || mindT || voiceT || askT) { toast('Нейросеть ещё пишет. Дождись, потом поменяй язык'); return; }
    if (saving) await saving; window.KE_I18N.set(ls.dataset.langSet, 'settings'); return; }
  const stb = e.target.closest('[data-set-tab]');
  if (stb) { store.set('ks-set-tab', setTab = stb.dataset.setTab); render(false); return; }
  const lvb = e.target.closest('[data-live]'), wkb = e.target.closest('[data-walk]'), fcb = e.target.closest('[data-face]');
  if (lvb) { liveSet({ live: lvb.dataset.live }); render(true); return; } if (wkb) { liveSet({ walk: wkb.dataset.walk }); render(true); return; }
  if (fcb) { const k = fcb.dataset.face; liveSet({ crew: crewP.includes(k) ? crewP.filter((x) => x !== k) : [...crewP, k] }); render(true); return; }
  if (e.target.closest('[data-studio]')) { window.api.studioOpen(); return; }
  const owl = e.target.closest('[data-own-lt]'); if (owl) { swapLook(() => { ownSet(2, +owl.dataset.ownLt); render(true); }); return; }
  const thM = e.target.closest('[data-th-mode]'), thD = e.target.closest('[data-th-day], [data-th-eve]');
  if (thM) { const on = !!thM.dataset.thMode; if (on === !!sched) return; if (on) setSched({ day: isLight(theme) ? theme : 'bumaga', eve: isLight(theme) ? 'sinyaya' : theme, from: '08:00', to: '19:00' }); else { store.set('ks-theme', theme); setSched(null); } swapLook(() => { setTheme(window.KS_SCHED(sched) || theme); render(true); }); return; }
  if (thD) { setSched({ ...sched, ...(thD.dataset.thDay ? { day: thD.dataset.thDay } : { eve: thD.dataset.thEve }) }); swapLook(() => { setTheme(window.KS_SCHED(sched)); render(true); }); return; }
  const th = e.target.closest('[data-theme-set]');
  if (th) { swapLook(() => { setTheme(th.dataset.themeSet, true); render(true); }); return; }
  const ic = e.target.closest('[data-icon-set]');
  if (ic) { setIcon(ic.dataset.iconSet, true); render(true); return; }
  const sz = e.target.closest('[data-size]');
  if (sz) { fs = +sz.dataset.size; prefs(); pzTurn('script'); render(true); return; }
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
  if (abt) { const d = document.querySelector('details.about'); if (d) abt.setAttribute('aria-expanded', String(fold(d))); return; }
  if (e.target.closest('[data-map-q]')) { mapOpen = !mapOpen; store.set('ks-map-open', mapOpen ? '1' : ''); render(true); return; }
  if (e.target.closest('#studio, [data-studio-setup]')) { if (!(window.api.studioOpen && await window.api.studioOpen())) toast('KE Studio на этом компьютере не нашлась. Открыл сайт, где её скачать'); return; }
  if (e.target.closest('#recheck')) { PRO = !!(await window.api.pro()); if (PRO) await boot(); else { PRO_WHY = (window.api.proWhy && await Promise.resolve(window.api.proWhy()).catch(() => '')) || ''; render(false); toast('Pro на этом компьютере пока нет'); } return; }
  if (e.target.closest('[data-rw], [data-rw-t]')) { rwClick(e); return; }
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
const MICS = { idea: ['#mic', '#idea', 'Надиктовать'], ask: ['#ask-mic', '#ask-in', 'Наговорить просьбу'], rw: ['#rw-mic', '#rw-x', 'Надиктовать'] };   // rw = «Как переписать?» (16.12)
const micBtn = () => $(MICS[micTo][0]), micField = () => $(MICS[micTo][1]);
const micMark = (on) => { for (const [id, , t] of Object.values(MICS)) { const m = $(id); if (m) { const mine = on && m === micBtn(); m.classList.toggle('rec', mine); m.title = mine ? 'Остановить' : t; } } };
const hint = (t) => { if (micTo === 'rw') { const x = $('#rw-x'); if (x) x.setAttribute('placeholder', /^Нажми и говори$/.test(t) ? 'Своими словами: что оставить, что поменять' : t); return; } if (micTo === 'ask') { askIn.setAttribute('placeholder', /^Нажми и говори$/.test(t) ? (askUsed ? '' : 'Попроси: короче, жёстче, убери мат, добавь факт о себе') : t); return; } const h = $('#mic-hint'); if (h) h.textContent = t; };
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
    hint('Запускаю Dictator. Нажми микрофон ещё раз через пару секунд'); if (micTo !== 'idea') toast('Запускаю Dictator. Нажми микрофон ещё раз через пару секунд'); return;
  }
  if (!r || !r.ok) { toast('Не нашёл диктовщик Dictator. Поставь его в KE Studio, вкладка «Программы»'); return; }
  if (on && r.live) dict = { pre, post };
  micOn = on;
  micMark(on); if (micTo === 'ask') askReady();   // 08.12: пока идёт запись, «отправить» активна (остановит и отправит)
  hint(on ? 'Слушаю. Нажми ещё раз, чтобы закончить' : 'Распознаю…');
  if (!on && dict) { const d0 = dict; setTimeout(() => { if (dict === d0) { dict = null; hint('Dictator не прислал текст. Нажми микрофон и скажи ещё раз'); } }, 45000); }   // done потерялся: не висим вечно
  if (!on && !r.live) setTimeout(() => { if (!micOn) hint('Нажми и говори'); }, 4000);
}
// 08.12 его слова: «нажимаешь на микрофончик… и сразу нажмёшь на начать… диктовка не прекратится… при отправке диктовка сама прекращалась».
// Отправка из поля, куда идёт запись: сначала останавливаем запись и ждём последний текст Dictator (у Whisper он приходит только в конце)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function micFinish(to) {
  for (let i = 0; micWait && i < 100; i++) await sleep(50);   // микрофон только что нажат и ещё включается: дождаться (Gemini)
  if (micTo !== to || (!micOn && !dict)) return;   // записи нет (или старый Dictator уже вставил сам)
  const before = (micField() || {}).value || '';
  if (micOn) { await mic(to); if (micOn) return; }   // остановить не вышло: не висим
  const live = !!dict, t0 = Date.now();   // live: ждём done (Whisper присылает текст только в конце), иначе ждём, пока старый Dictator вставит
  hint('Дописываю точный текст…');
  while (Date.now() - t0 < (live ? 25000 : 8000)) {
    if (live ? !dict : ((micField() || {}).value || '') !== before) break;
    await sleep(120);
  }
  if (live && dict) { dict = null; hint('Нажми и говори'); }   // так и не пришёл: поздний текст не перепишет поле после отправки
}
window.api.onDictateLive((d) => {
  if (!dict) return;
  if (!dict.session) dict.session = d.session; else if (d.session !== dict.session) return;   // только своя запись
  const sep = dict.pre && !/\s$/.test(dict.pre) && d.text ? ' ' : '';
  const val = dict.pre + sep + d.text + dict.post;
  if (micTo === 'rw') rwText = val; else if (micTo !== 'ask') store.set('ks-draft', val);   // поля нет (ушёл в настройки): текст ждёт в черновике
  const ta = micField();
  if (ta) { ta.value = val; const at = (dict.pre + sep + d.text).length; ta.setSelectionRange(at, at); ta.classList.toggle('live', d.state === 'recording');
    if (micTo === 'ask') { askGrow(); askReady(); askSync(); askTouch(); } else if (micTo === 'rw') rwMark(); else growIdea(); }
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
  if (e.target.closest('input, textarea, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || proj) return;
  const L = lessons(), i = L.findIndex((d) => d.name === cur);
  if (i < 0) return;
  if (e.key === 'ArrowRight' && L[i + 1]) go(L[i + 1].name);
  if (e.key === 'ArrowLeft' && L[i - 1]) go(L[i - 1].name);
});

// 15.12 его слова: «всегда показывать только речь… речь и экран должна включаться, если человек захочет»: каждый сценарий открывается речью, выбор не запоминаем.
// Вид касается только сценария с переключателем: у хуков «Экран» виден всегда
let mode = 'speech', fs = store.get('ks-fs3', 17);
function prefs() {
  document.body.classList.toggle('speech', speechOn());
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mode === 'speech') === !viewAll())));
  document.documentElement.style.setProperty('--fs', fs + 'px');
  document.body.classList.add('ic-tile');
  store.set('ks-fs3', fs);
  if (typeof fitScript === 'function' && !ED) fitScript();   // «Только речь» и размер текста меняют высоту без перерисовки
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
document.addEventListener('dblclick', (e) => { if (overPane(e)) { rdyOpen(rdySel); return; } const r = e.target.closest('[data-rsel]'); if (r && !e.target.closest('button')) rdyOpen(r.dataset.rsel); });
// 15.12 его «нажал куда-то в свободное пространство, и оно свернулось обратно»: мимо карточек, кнопок и самой шторки. Выделяет текст = не закрываем
document.addEventListener('click', (e) => {
  if (cur !== 'ready' || !rdySel || overPane(e) || !e.target.closest('.shell') || e.target.closest('.rpane, [data-rsel], button, a, input, textarea, .ask-wrap') || String(getSelection())) return;
  rdySel = ''; rdyPaint();
});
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
  if (had && proj && had.title !== proj.title) { await loadHome(); nav(); }   // 15.12: нейросеть дала название, а в «Недавних» оставались первые слова наговора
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
  const blocks = [...document.querySelectorAll('#view .rd p, #view .rd h2, #view .rd li, #view .ch p, #view .ch h2, #view .hook-t, #view .rd-b')].filter((x) => !x.closest('.rvc'));   // 08.12: не карточки разбора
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
  if (cur === 'shot') return films().length ? { k: 'shot', t: 'Снятые ролики', s: ['Какие хуки у меня заходят?', 'О чём снять дальше?', 'Что общего у неудачных?'] } : null;
  if (cur.startsWith('step:') || cur === 'ready') return { k: 'other', t: cur === 'ready' ? 'Сценарии' : 'Проект', s: [] };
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
const askFoldNow = () => { clearTimeout(askFold); if (askDock.contains(document.activeElement)) document.activeElement.blur(); clearTimeout(askFold); askDock.classList.remove('open'); askGrow(); askDock.querySelector('.ask-bar').setAttribute('title', window.KE_I18N && window.KE_I18N.lang === 'en' ? 'Ask the AI (Ctrl+K)' : 'Попросить нейросеть (Ctrl+K)'); };
askDock.addEventListener('focusin', () => { askTouch(); clearTimeout(askFold); askDock.classList.add('open'); askGrow(); askDock.querySelector('.ask-bar').removeAttribute('title'); });
askDock.querySelector('.ask-bar').addEventListener('click', (e) => { if (e.target.closest('.ask-logo') && askDock.classList.contains('open')) { askFoldNow(); return; } if (!e.target.closest('button')) { askTouch(); askDock.classList.add('open'); askIn.focus(); askGrow(); } });   // open сразу, не только по фокусу: в окне без фокуса событие фокуса не приходит
// 15.12 его слова: «нажимаешь «Новая идея», и оно не очень красиво пропадает… с небольшой задержкой»: задержку давал таймер 400 мс, теперь строка
// уходит вместе с экраном: её снимок растворяется и опускается поверх, а сама она места на новом экране уже не занимает
function askLeave() {
  const w = askDock.querySelector('.ask-wrap'), q = w.getBoundingClientRect(); if (!q.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = document.createElement('div'), c = w.cloneNode(true); g.className = askDock.className + ' ask-ghost'; g.setAttribute('aria-hidden', 'true');
  c.querySelectorAll('[id]').forEach((e) => { if (e.id === 'ask-in') { e.value = askIn.value; e.style.height = askIn.style.height; } e.removeAttribute('id'); });
  Object.assign(g.style, { left: q.left + 'px', top: q.top + 'px', width: q.width + 'px' }); g.append(c); document.body.append(g);
  g.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(22px)', filter: 'blur(5px)' }], { duration: 320, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  setTimeout(() => g.remove(), 340);   // по времени, а не по концу анимации: в свёрнутом окне она замирает
}
function askSync() {
  const w = askWhere(), off = document.body.classList.contains('ask-off');
  if (!w && !off) askLeave();
  document.body.classList.toggle('ask-off', !w);
  if (w && off && !matchMedia('(prefers-reduced-motion: reduce)').matches) askDock.querySelector('.ask-bar').animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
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
const askReady = () => { $('#ask-go').disabled = !(askIn.value.trim() || (micOn && micTo === 'ask')) || !!askT || askFin; };   // 08.12: во время диктовки отправка = стоп и отправить
let askFin = false;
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
askIn.addEventListener('input', () => { askReady(); askSync(); askGrow(); });
$('#ask-mic').addEventListener('mousedown', (e) => e.preventDefault());   // курсор остаётся в поле: старый Dictator вставляет текст туда сам
$('#ask-mic').addEventListener('click', () => { askDock.classList.add('open'); mic('ask'); });
askIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && (askIn.value.trim() || (micOn && micTo === 'ask'))) { e.preventDefault(); askSend(askIn.value.trim()); } if (e.key === 'Escape') askFoldNow(); });   // 06.12 проверка выпуска 45: Esc только сворачивает, набранное и карточки остаются (закрыть ответ: ×)
$('#ask-go').addEventListener('click', () => (askIn.value.trim() || (micOn && micTo === 'ask')) && askSend(askIn.value.trim()));
askSug.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { askIn.value = b.textContent; askSend(b.textContent); } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK' && askWhere()) { e.preventDefault(); askIn.focus(); } });
function askClose() { if (askT) return; askRes = null; askSlot.innerHTML = ''; askIn.value = ''; askGrow(); askReady(); askSync(); askArm(); }
const askQ = (q) => `<div class="ask-q"><span>Ты: <b>${esc(q)}</b></span>${askT ? '' : '<button class="ask-x" title="Закрыть (Esc)" aria-label="Закрыть">×</button>'}</div>`;
async function askSend(q) {
  if (askFin) return;   // уже ждём конец диктовки: второй Enter не шлёт обрывок
  if ((micOn || dict) && micTo === 'ask') { askFin = true; askReady(); try { await micFinish('ask'); } finally { askFin = false; } q = askIn.value.trim(); askReady(); if (!q) return; }   // 08.12: отправка останавливает диктовку
  const w = askWhere(); if (!w || askT) return;
  askT = Date.now(); askJob = proj && cur.startsWith('step:') ? { dir, title: proj.title } : null; nav(); varSync(); askIn.value = ''; askGrow(); askReady(); askSug.hidden = true;
  if (!askUsed) { askUsed = true; store.set('ks-ask-used', '1'); askIn.setAttribute('placeholder', ''); }
  const wait = () => { askSlot.innerHTML = `<div class="ask-out">${askQ(q)}<div class="ask-wait"><i></i><span>${esc(brainName())} читает ${esc((w.t.split(' · ').pop() || '').toLowerCase())} · <b class="vel">${mmss(Math.round((Date.now() - askT) / 1000))}</b></span><button class="ghost" id="ask-stop">Стоп</button></div></div>`; };
  wait(); clearInterval(askTick); askTick = setInterval(() => { const v = askSlot.querySelector('.vel'); if (v) v.textContent = mmss(Math.round((Date.now() - askT) / 1000)); }, 1000);
  let r; try { r = await window.api.ask(q, { k: w.k, chapter: w.ch || '' }, window.KE_I18N ? window.KE_I18N.lang : 'ru'); } catch { r = null; }
  clearInterval(askTick); askT = 0; if (askJob && askJob.dir !== dir && r && r.ok) DONE.push({ ...askJob, k: 'ask' }); askJob = null; nav(); varSync(); askReady();
  if (r && r.why === 'Остановлено') { askSlot.innerHTML = ''; askIn.value = q; askGrow(); askReady(); return; }   // сам нажал «Стоп»: не ошибка, просьба остаётся в поле
  if (!r || !r.ok) { askDock.classList.add('open'); askSlot.innerHTML = `<div class="ask-out">${askQ(q)}<div class="ask-a err">${esc((r && r.why) || 'Не получилось. Попроси ещё раз')}</div></div>`; return; }
  const all = r.changes; r.changes = all.filter((c) => c.target !== 'file' || !cueOnly(c.was, c.now)); r.hid = all.length - r.changes.length;
  askRes = { q, ...r };
  askShow();
}
// 15.12 его «не читается… две решётки… резкая склейка, экран, вставка отвлекают от самой правки… глаз путается»: в карточке только речь,
// новые слова подсвечены; заголовок и время наверху человеческими словами, подсказки для съёмки отдельно и свёрнуты
function sayOf(md) {   // кусок файла -> [{k:'h',tc,t} | {k:'p',w:[[слово, своё?]]} | {k:'cue',html,raw} | {k:'x',html,raw}]
  const out = []; let buf = [];
  const flush = () => { for (const b of P.blocks(buf)) {
    if (b.k === 'cue' && P.cueHid(b.kind, '', hints)) continue;
    if (b.k === 'cue') { out.push({ k: 'cue', html: cue(b.kind, inl(b.v)), raw: b.kind + P.plain(b.v) }); continue; }
    if (b.k !== 'p') { out.push({ k: 'x', html: blocks([b]).replace(/ data-ed="[^"]*"/g, ''), raw: JSON.stringify(b.v || b.items || b.rows) }); continue; }
    const w = [], rem = [];
    for (const x of b.v) { if (x[0] === 'tag' && x[1] === 'remark') { const t = P.plain(x[2]); if (!P.cueHid('remark', t, hints)) rem.push(t); } else for (const t of (x[0] === 't' ? x[1].replace(/\*\*|`/g, '').replace(EMS, '$1$2') : P.plain(x[2])).split(/\s+/)) if (t) w.push([t, x[0] === 'tag']); }
    if (w.length) out.push({ k: 'p', w }); for (const t of rem) out.push({ k: 'cue', html: `<div class="dir k-rem"><span>${esc(t)}</span></div>`, raw: 'rem' + t }); } buf = []; };
  for (const l of String(md || '').replace(/\r/g, '').split('\n')) { const h = l.match(/^#{1,2}\s+(?:(\d+:\d\d)\s+)?(.*)$/); if (h) { flush(); out.push({ k: 'h', tc: h[1] || '', t: h[2].trim() }); continue; }
    buf.push(l); const B = buf.join(' '), deep = B.split('[').length > B.split(']').length; if (!deep && !/^\s*([-*]|\d+\.) |^[>|]/.test(l)) flush(); }   // строка файла = абзац; метка на две строки не рвётся
  flush(); return out;
}
const cueOnly = (was, now) => hints !== 'all' && JSON.stringify(sayOf(was)) === JSON.stringify(sayOf(now));   // правка трогает только выключенные подсказки: её как будто нет
const sayTxt = (md) => { const A = sayOf(md), p = A.filter((x) => x.k === 'p').map((x) => x.w.map((w) => w[0]).join(' ')).join('\n'); return p || A.filter((x) => x.k === 'h').map((x) => x.t).join('\n') || String(md || '').trim(); };
function askEdit(c) {
  const A = sayOf(c.was), B = sayOf(c.now), one = !c.was, W = (X) => X.filter((x) => x.k === 'p').flatMap((x) => x.w), wa = W(A), wb = W(B);
  const ha = A[0] && A[0].k === 'h' ? A.shift() : null, hb = B[0] && B[0].k === 'h' ? B.shift() : null, wh = String(c.where || ASK_WHERE[c.target]).match(/^(?:(\d+:\d\d)\s+)?(.*)$/), tc = (hb || ha || {}).tc || wh[1] || '', name = (hb || ha || {}).t || wh[2];
  const fl = { a: [], b: [] }; if (!one) for (const l of P.diff(wa.map((x) => x[0]).join(' '), wb.map((x) => x[0]).join(' '))) for (const [k, t] of l) for (const _ of t.split(/\s+/)) { if (k !== '+') fl.a.push(k === '-'); if (k !== '-') fl.b.push(k === '+'); }
  const same = !one && wa.map((x) => x[0]).join(' ') === wb.map((x) => x[0]).join(' '), share = (f) => f.filter(Boolean).length / (f.length || 1), mark = !one && !same && fl.a.length === wa.length && fl.b.length === wb.length && share(fl.b) < .6;   // переписано почти всё: подсвечивать нечего, читается целиком
  const col = (X, f) => { let i = 0; return X.map((x) => { if (x.k === 'h') return `<h5>${esc(x.t)}</h5>`; if (x.k === 'x') return x.html; if (x.k === 'cue') return '';
    let h = '', on = false; for (const [t, own] of x.w) { const m = mark && f[i++]; h += (on && !m ? '</mark>' : '') + (h ? ' ' : '') + (m && !on ? '<mark>' : '') + (own ? `<span class="ask-own">${esc(t)}</span>` : esc(t)); on = m; } return `<p>${h}${on ? '</mark>' : ''}</p>`; }).join(''); };
  const cu = (X) => X.filter((x) => x.k === 'cue'), raw = (X) => X.filter((x) => x.k !== 'p').map((x) => x.raw || x.t).join('|'), ca = cu(A), cb = cu(B), cues = ca.map((x) => x.raw).join('|') !== cb.map((x) => x.raw).join('|');
  const two = (l, r2, cls = '') => `<div class="ask-ba${one ? ' one' : ''}${cls}">${one ? '' : `<div class="ask-was"><small>Было</small><div data-i18n-skip>${l}</div></div>`}<div class="ask-now"><small>${one ? 'Добавить' : 'Стало'}</small><div data-i18n-skip>${r2}</div></div></div>`;
  const ch = (X) => X.map((x) => x.html).join('') || '<p class="ask-none">Нет</p>', body = !same || raw(A.filter((x) => x.k !== 'cue')) !== raw(B.filter((x) => x.k !== 'cue')), la = col(A, fl.a), lb = col(B, fl.b);
  const head = `<div class="ask-h">${tc ? `<span class="tc">${ha && hb && ha.tc !== hb.tc ? `${esc(ha.tc)} → ` : ''}${esc(tc)}</span>` : ''}${ha && hb && ha.t !== hb.t ? `<s data-i18n-skip>${esc(ha.t)}</s><i>→</i>` : ''}<b${c.where || ha || hb ? ' data-i18n-skip' : ''}>${esc(name)}</b></div>`;
  if (body && (la || lb)) return head + two(la || '<p class="ask-none">Пусто</p>', lb || '<p class="ask-none">Убрать</p>') + (cues ? `<details class="ask-cue"><summary>${one ? 'Подсказки для съёмки' : 'Подсказки для съёмки тоже поменялись'}</summary>${two(ch(ca), ch(cb), ' cu')}</details>` : '');
  return head + (cues ? '<div class="ask-only">Речь та же, меняются подсказки для съёмки</div>' + two(ch(ca), ch(cb), ' cu') : `<div class="ask-only">Речь та же, меняется только ${ha && hb && ha.t !== hb.t ? 'название главы' : 'время'}</div>`);
}
const ASK_WHERE = { file: 'Текст', about: 'О тебе', voice: 'Мой голос', base: 'Основа · выключить' };
function askShow() {
  askDock.classList.add('open');   // ответ пришёл, пока строка была свёрнута: показать
  const r = askRes; if (!r) return;
  const card = (c) => `<div class="ask-ch${c.st ? ' done' : ''}" data-ci="${c.id}">${c.target === 'base' ? `<div class="ask-h"><b>${ASK_WHERE.base}</b></div><div class="ask-ba"><div class="ask-was"><small>Правило</small><p data-i18n-skip>${esc(c.was)}</p></div><div class="ask-now"><small>Стало</small><p>Не моё: нейросеть его больше не читает</p></div></div>` : askEdit(c)}
    <div class="ask-acts">${c.st ? `<span class="ask-st">${c.st === 'yes' ? 'Взял' : c.st === 'fail' ? 'Текст поменялся, не применил' : 'Не взял'}</span>` : `<button class="ghost" data-ask-no="${c.id}">Не надо</button><button class="main-btn" data-ask-yes="${c.id}">Беру</button>`}</div></div>`;
  const open = r.changes.filter((c) => !c.st);
  askSlot.innerHTML = `<div class="ask-out">${askQ(r.q)}<div class="ask-a" data-i18n-skip>${/(^|\n)\s*- /.test(r.answer) ? blocks(P.blocks(r.answer.split('\n'))).replace(/ data-ed="[^"]*"/g, '') : esc(r.answer)}</div>${r.changes.map(card).join('')}
    ${r.hid && !r.changes.length ? '<div class="ask-all">Меняться должны были только подсказки для съёмки, а они у тебя выключены</div>' : ''}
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
document.body.classList.add('ask-off');   // при запуске строке неоткуда уходить
askSync();

prefs(); setTheme(theme); setIcon(appIcon);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!sched && !store.get('ks-theme', null)) { setTheme(window.KS_SYS_THEME()); if (cur === 'settings') render(true); } });
// сначала Pro: без него окно ничего не читает (main тоже не отдаёт)
// 16.12 его слова: «чтобы это вызывало чувство, что он часть чего-то дорогого, нашей экосистемы… пользуется лицензированной программкой». Только правда из ключа: подписка до даты или лицензия навсегда
// знак KE Studio золотом (его «картинку KE Studio, не обычную, а золотую, с дорогими эффектами»): форма один в один с logo-mark.png студии. Фаска = светлый контур под полированной серединой, блик ходит только по знаку
const KE_GOLD = (() => {
  const k = 'M246 307V717M246 512L451 307M246 512L451 717', e = 'M573 307H799M573 512H696M573 717H799', p = (d, w, c, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  const g = (id, y1, y2, S) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="300" y1="${y1}" x2="560" y2="${y2}">${S.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  return `<svg class="ke-g" viewBox="62 62 900 900" aria-hidden="true"><defs>${g('keA', 250, 770, [[0, '#fffaf0'], [.45, '#e9c16a'], [1, '#7a4d12']])}${g('keB', 250, 770, [[0, '#fbe6b0'], [.34, '#eebf5e'], [.5, '#b97b22'], [.62, '#f6d88e'], [1, '#c48a2e']])}${g('keC', 250, 770, [[0, '#d7a64c'], [.5, '#8f5f1c'], [.66, '#c9973f'], [1, '#85561a']])}
    <linearGradient id="keS"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fffdf4" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="keM" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${p(k + e, 92, '#fff')}</mask></defs>
    ${p(k + e, 92, '#000', ' transform="translate(0 20)" opacity=".45"')}${p(e, 92, 'url(#keA)', ' opacity=".8"')}${p(e, 70, 'url(#keC)')}${p(k, 92, 'url(#keA)')}${p(k, 68, 'url(#keB)')}<g mask="url(#keM)"><rect class="ke-s" x="-420" y="100" width="300" height="824" fill="url(#keS)"/></g></svg>`;
})();
function proCard() {
  if (!PROI) return ''; const d = PROI.until && new Date(PROI.until + 'T12:00:00').toLocaleDateString(window.KE_I18N && window.KE_I18N.lang === 'en' ? 'en-US' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ г\.$/, '');
  return '<div class="s-h">Подписка</div>' + row(KE_GOLD, '<span data-i18n-skip>KE Studio Pro</span>', !d ? 'Лицензия навсегда. Открыты все программы студии' : `Активна до ${d}. Открыты все программы студии`, '<span class="pro-g">Подписчик</span><button class="ghost" data-studio>Открыть студию</button>', 'pro-r');
}
async function boot() { if (PRO && window.api.proInfo) PROI = await Promise.resolve(window.api.proInfo()).catch(() => null); if (PRO) await Promise.all([load(), loadHome(), loadSet()]); render(false); if (PRO && introOk() && cur === 'home' && !store.get('ks-intro', 0) && !H.projects.some((p) => !p.example)) setTimeout(introOpen, 700); }
if (window.api.platform === 'darwin') document.body.classList.add('mac');   // 08.12: Dictator на Mac нет, микрофон прячем
if (window.api.uiLang) window.api.uiLang((window.KE_I18N && window.KE_I18N.lang) || 'ru');   // 08.12: язык окна = язык заготовок, системных окон и ошибок в main.js
let PRO_WHY = '';
window.api.pro().then(async (v) => { PRO = !!v; if (!PRO && window.api.proWhy) PRO_WHY = await Promise.resolve(window.api.proWhy()).catch(() => '') || ''; return boot(); });

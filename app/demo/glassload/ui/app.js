'use strict';
/* Окно Glassload: рисует состояние из main (раз в секунду), выбор файлов и вкладки живут здесь. */
const $ = (id) => document.getElementById(id);
const THEMES = [   // appearance.cs: панель (3), акцент, текст на акценте, заливка кнопок, приглушённый
  ['Стекло', '#30363D', '#151A20', '#252E37', '#C4DBE8', '#18232D', '#303840', '#A7B0B9'],
  ['Обсидиан', '#1D1E24', '#0E0F13', '#17191F', '#B8C6E0', '#19202C', '#2D323E', '#9A9FAA'],
  ['Полночь', '#202A3B', '#0D1420', '#172333', '#ACC4E9', '#17253A', '#29364A', '#A0AEC2'],
  ['Титан', '#2D2B29', '#161514', '#232220', '#D9CCB9', '#2C261E', '#34312D', '#B0A99E'],
];
const SIZES = [['Компактный', 0.9], ['Обычный', 1], ['Крупный', 1.15]];
const ICONS = {
  video: '<svg viewBox="0 0 20 20"><rect x="2.5" y="5" width="11" height="10" rx="2"/><path d="M13.5 9l4-2.5v7l-4-2.5"/></svg>',
  audio: '<svg viewBox="0 0 20 20"><path d="M7.5 15V4.5l9-2V13"/><circle cx="5.5" cy="15" r="2"/><circle cx="14.5" cy="13" r="2"/></svg>',
  image: '<svg viewBox="0 0 20 20"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="M3 15l4.5-4.5 3 3 2-2 4.5 4.5"/></svg>',
  file: '<svg viewBox="0 0 20 20"><path d="M5 2.5h6.5l4 4v11H5z"/><path d="M11.5 2.5v4h4"/></svg>',
  pause: '<svg viewBox="0 0 16 16"><path d="M5.5 3.5v9M10.5 3.5v9"/></svg>',
  play: '<svg viewBox="0 0 16 16"><path d="M5 3.2l7.5 4.8L5 12.8z"/></svg>',
};

let S = { rows: [], health: {}, fresh: false, busy: false }, tab = 0, mode = 'video';
const selected = new Set(), seen = new Set(), inspecting = new Set();
let cards = new Map(), viewKey = '';

function applyTheme(i) {
  const t = THEMES[i] || THEMES[0], r = document.documentElement.style;
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)).join(', ');
  r.setProperty('--p0', t[1]); r.setProperty('--p1', t[2]); r.setProperty('--p2', t[3]); r.setProperty('--accent', t[4]); r.setProperty('--accent-rgb', rgb(t[4]));
  r.setProperty('--accentText', t[5]); r.setProperty('--controlFill', t[6]); r.setProperty('--muted', t[7]);
}

// ---- список ----
const inTab = (r) => (tab === 1 ? r.inbox : tab === 2 ? !r.inbox && r.finished : !r.inbox && !r.finished);
function fill(el, r) {
  el.classList.toggle('inbox', r.inbox); el.classList.toggle('done', !r.inbox && r.finished);
  el.classList.toggle('dismissable', r.video && r.failed);
  const q = (c) => el.querySelector(c);
  const g = GL.glyph(r); if (q('.glyph').dataset.g !== g) { q('.glyph').innerHTML = ICONS[g]; q('.glyph').dataset.g = g; }
  q('.name').textContent = r.name; q('.name').title = r.name;
  q('.detail').textContent = GL.detail(r);
  q('.bar i').style.width = GL.progress(r) + '%';
  const st = q('.status'); st.textContent = GL.status(r) || ''; st.title = r.rawStatus || '';
  st.className = 'status' + (GL.warn(r) ? ' warn' : r.finished ? ' ok' : '');
  q('.speed b').textContent = GL.speedText(r);
  const box = q('.sel input'); box.checked = selected.has(r.key); box.disabled = !GL.canSelect(r);
  const a = q('.action'), pause = GL.actionPause(r); a.innerHTML = pause ? ICONS.pause : ICONS.play; a.title = pause ? 'Поставить на паузу' : 'Продолжить / повторить';
}
function makeCard(key) {
  const el = $('card').content.firstElementChild.cloneNode(true);
  el.querySelector('.sel input').addEventListener('change', (e) => { if (e.target.checked) selected.add(key); else selected.delete(key); render(); });
  el.querySelector('.action').addEventListener('click', () => api.act('row', key));
  el.querySelector('.open').addEventListener('click', () => { const r = S.rows.find((x) => x.key === key); if (r) api.open('row', r.folder); });
  el.querySelector('.dismiss').addEventListener('click', () => api.act('dismiss', key));
  return el;
}
function render() {
  const rows = S.rows;
  // новые найденные файлы сразу выбраны (как в WPF); видео — после проверки ссылки
  for (const r of rows) {
    if (!seen.has(r.key) || (inspecting.has(r.key) && !r.inspecting)) { if (GL.canSelect(r)) selected.add(r.key); }
    seen.add(r.key); if (r.inspecting) inspecting.add(r.key); else inspecting.delete(r.key);
  }
  const keys = new Set(rows.map((r) => r.key));
  for (const k of [...selected]) if (!keys.has(k) || !GL.canSelect(rows.find((r) => r.key === k))) selected.delete(k);

  let list = rows.filter(inTab);
  if (tab === 2) list = list.slice().sort((a, b) => b.done - a.done);
  const nextKey = tab + ':' + list.map((r) => r.key).join(',');
  const box = $('files');
  if (nextKey !== viewKey) {
    const next = new Map();
    for (const r of list) next.set(r.key, cards.get(r.key) || makeCard(r.key));
    box.replaceChildren(...next.values()); cards = next; viewKey = nextKey;
  }
  for (const r of list) fill(cards.get(r.key), r);

  const active = rows.filter((x) => !x.inbox && !x.finished).length, found = rows.filter((x) => x.inbox).length, done = rows.filter((x) => !x.inbox && x.finished).length;
  const sel = rows.filter((x) => x.inbox && selected.has(x.key) && GL.canSelect(x)).length, avail = rows.filter(GL.canSelect).length;
  document.querySelectorAll('.tab').forEach((b, i) => { b.classList.toggle('on', i === tab); const n = [active, found, done][i]; b.innerHTML = ['Загрузки', 'Найдено', 'Готово'][i] + (n ? '<b>' + n + '</b>' : ''); });
  const g = $('global');
  g.style.visibility = (tab === 0 && active) || (tab === 1 && found) || (tab === 2 && done) ? 'visible' : 'hidden';
  g.textContent = tab === 2 ? 'Очистить' : tab === 1 ? (S.busy ? 'Добавляю…' : 'Скачать' + (sel ? ' · ' + sel : '')) : S.running ? 'Пауза' : 'Продолжить';
  g.title = tab === 2 ? 'Убрать все готовые из списка, файлы останутся' : tab === 1 ? 'Скачать выбранные файлы' : S.running ? 'Поставить загрузки на паузу' : 'Продолжить загрузки в очереди';
  g.disabled = !S.fresh || S.busy || !(tab === 2 ? done : tab === 1 ? sel : active);
  const rb = document.querySelector('.mode[data-mode=ref]'); if (rb) { rb.hidden = !S.refs; if (!S.refs && mode === 'ref') { mode = 'video'; paintModes(); } }
  $('add').disabled = !S.fresh || !S.folderWritable || S.busy; $('add').textContent = S.busy ? 'Подожди…' : 'Найти файлы';
  $('selbar').hidden = !(tab === 1 && found);
  $('discard').disabled = !S.fresh || S.busy || !rows.some((x) => x.inbox && selected.has(x.key));
  const all = $('selectAll'); all.checked = sel > 0 && sel === avail; all.indeterminate = sel > 0 && sel < avail;
  $('empty').style.display = list.length ? 'none' : 'flex';
  $('emptyTitle').textContent = tab === 1 ? (S.collecting ? 'Ищу файлы…' : 'Здесь появятся найденные файлы') : tab === 2 ? 'Пока нет готовых загрузок' : 'Место для твоих файлов';
  $('emptyDetail').textContent = tab === 1 && S.collecting ? 'Большую папку нужно немного подождать' : tab === 2 ? 'Готовые файлы останутся на диске' : 'Добавь ссылку сверху';
  $('summary').textContent = S.summary || '';
  const h = S.health || {}; $('dot').style.background = h.color || '#8D92A5'; $('connection').textContent = h.text || 'Подключение…'; $('connection').title = h.tip || '';
  $('folderLabel').textContent = S.folder || ''; $('chooseFolder').title = (S.folder || '') + '\nИзменить папку сохранения';
  $('notice').hidden = !S.notice; $('notice').textContent = S.notice || '';
}

api.on('state', (s) => {
  const first = !S.folder; S = s;
  if (first || document.documentElement.dataset.theme !== String(s.theme)) { applyTheme(s.theme); document.documentElement.dataset.theme = s.theme; }
  document.body.classList.toggle('mac', !!s.mac);
  render();
});
api.on('added', () => { $('url').value = ''; $('section').value = ''; tab = 1; render(); });
api.on('sound', () => { try { $('done').currentTime = 0; $('done').play(); } catch (e) {} });

async function add() {
  const r = await api.act('add', $('url').value, mode, $('section').value);
  if (r && r.tab !== undefined) { tab = r.tab; render(); }
}
$('add').onclick = add;
$('url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') { e.preventDefault(); $('url').focus(); $('url').select(); }
  if (e.key === 'Escape' && !$('dialog').hidden) $('dialog').hidden = true;
});
document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => { tab = +b.dataset.tab; render(); }));
document.querySelectorAll('[data-win]').forEach((b) => (b.onclick = () => api.win(b.dataset.win)));
$('titlebar').addEventListener('dblclick', (e) => { if (!e.target.closest('button')) api.win('max'); });
function paintModes() { document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode)); }
document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => { mode = b.dataset.mode; paintModes(); }));
paintModes();
$('global').onclick = async () => {
  if (tab === 1) { const r = await api.act('download', [...selected]); if (r && r.tab !== undefined) { tab = r.tab; render(); } }
  else if (tab === 2) api.act('clearDone'); else api.act('toggleAll');
};
$('discard').onclick = () => api.act('discard', [...selected]);
$('selectAll').onchange = (e) => { for (const r of S.rows) if (GL.canSelect(r)) { if (e.target.checked) selected.add(r.key); else selected.delete(r.key); } render(); };
$('chooseFolder').onclick = () => api.chooseFolder();
$('openFolder').onclick = () => api.open(mode === 'ref' ? 'refs' : 'downloads');

// ---- настройки ----
let draft = {};
function choices(box, items, current, onPick) {
  box.replaceChildren(...items.map(([label, value]) => {
    const b = document.createElement('button'); b.textContent = label; b.classList.toggle('on', value === current);
    b.onclick = () => { box.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); onPick(value); };
    return b;
  }));
}
$('settings').onclick = async () => {
  const p = await api.prefs(); draft = { concurrent: p.concurrent, chunks: p.chunks };
  choices($('themes'), THEMES.map((t, i) => [t[0], i]), p.theme, (i) => { p.theme = i; applyTheme(i); document.documentElement.dataset.theme = i; api.look(i, p.scale); });
  choices($('sizes'), SIZES, p.scale, (v) => { p.scale = v; api.look(p.theme, v); });
  choices($('concurrent'), [1, 2, 3, 4, 5, 6].map((n) => [String(n), n]), p.concurrent, (n) => (draft.concurrent = n));
  choices($('chunks'), [1, 2, 4, 8].map((n) => [String(n), n]), p.chunks, (n) => (draft.chunks = n));
  $('dialog').hidden = false;
};
$('dlgClose').onclick = () => ($('dialog').hidden = true);
$('dialog').onclick = (e) => { if (e.target === $('dialog')) $('dialog').hidden = true; };
$('dlgSave').onclick = async () => { $('dlgSave').disabled = true; const r = await api.act('engineSettings', draft.concurrent, draft.chunks); $('dlgSave').disabled = false; if (r && r.ok) $('dialog').hidden = true; };
$('diag').onclick = () => api.open('logs');
$('quit').onclick = () => { $('dialog').hidden = true; api.exit(); };

// ---- живой знак (ртуть) и фон: готовые атласы из WPF-версии, анимация только пока окно видно ----
const mercury = new Image(), ambient = new Image();
mercury.src = '../assets/mercury-atlas.png'; ambient.src = '../assets/ambient-atlas.png';
const t0 = performance.now(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(now) {
  const t = (now - t0) / 1000;
  if (mercury.complete && mercury.naturalWidth) {
    const i = reduce ? 0 : Math.floor(t * 30) % 240, sx = (i % 16) * 128, sy = Math.floor(i / 16) * 128;
    for (const id of ['headerMark', 'emptyMark']) { const c = $(id), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(mercury, sx, sy, 128, 128, 0, 0, c.width, c.height); }
  }
  if (ambient.complete && ambient.naturalWidth) {
    const pos = reduce ? 0 : ((t / 18) * 240) % 240, a = Math.floor(pos), b = (a + 1) % 240, f = pos - a, c = $('ambient'), x = c.getContext('2d');
    x.clearRect(0, 0, 192, 128);
    x.globalAlpha = 1 - f; x.drawImage(ambient, (a % 16) * 192, Math.floor(a / 16) * 128, 192, 128, 0, 0, 192, 128);
    x.globalAlpha = f; x.drawImage(ambient, (b % 16) * 192, Math.floor(b / 16) * 128, 192, 128, 0, 0, 192, 128);
    x.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

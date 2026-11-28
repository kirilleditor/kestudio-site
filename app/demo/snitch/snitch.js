'use strict';
/* Окно KE Snitch. Всё делает window.api (preload.js → main.js → fw.js). Переключатель показывает только подтверждённое системой:
   после окна UAC состояние перечитывается из брандмауэра, отмена или сбой возвращают переключатель на место. */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = window.api;
const key = (p) => String(p).toLowerCase();   // как fw.norm: пути приходят полными
const MAC = !!(A && A.os === 'darwin');   // Mac: запрет через фильтр FreeSnitch (fw-mac.js), программы .app

let apps = [], st = { blocked: {}, fwOn: true }, filter = 'all', q = '', loading = true, readErr = '';
const busy = new Map(), msg = new Map();   // путь → ждём UAC / текст под строкой
const isOn = (a) => { const b = st.blocked && st.blocked[key(a.exe)]; return !!(b && b.on); };

function draw() {
  const n = apps.filter(isOn).length;
  $('cnt').textContent = n ? String(n) : '';
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const vis = apps.filter((a) => (filter === 'all' || isOn(a) || busy.has(key(a.exe))) && words.every((w) => (a.name + ' ' + a.exe).toLowerCase().includes(w)));
  $('list').innerHTML = vis.map((a) => {
    const k = key(a.exe), on = busy.has(k) ? busy.get(k) : isOn(a), b = st.blocked[k], m = msg.get(k);
    const note = busy.has(k) ? `<span class="msg mid">${MAC ? 'Сохраняю правило…' : 'Подтверди в окне Windows'}</span>`
      : m ? `<span class="msg">${esc(m)}</span>` : on && b && !b.active ? '<span class="msg mid">Правило сохранено, но сейчас не действует</span>' : '';
    return `<div class="it${a.exists === false ? ' gone' : ''}" data-k="${esc(k)}">
      <span class="ai">${a.icon ? `<img src="${a.icon}" alt="">` : `<i>${esc(a.name.slice(0, 1).toUpperCase())}</i>`}</span>
      <span class="tx"><b>${esc(a.name)}</b><small><bdi>${esc(a.exe)}</bdi></small>${note}</span>
      <label class="tg${busy.has(k) ? ' busy' : ''}${on ? ' on' : ''}"><span>Блокировать</span><input type="checkbox" data-exe="${esc(a.exe)}"${on ? ' checked' : ''}${busy.has(k) ? ' disabled' : ''}><i></i></label>
    </div>`;
  }).join('');
  const e = $('empty');
  e.hidden = vis.length > 0;
  e.textContent = loading ? 'Ищу программы…' : filter === 'on' && !q ? 'Здесь появятся программы с запретом' : 'Программы не найдены';
  // предупреждение одно, по важности: не прочитали правила → (Mac) нет или не разрешён FreeSnitch → брандмауэр выключен → системный прокси
  const SET = { install: ['Для запрета на Mac нужен фильтр FreeSnitch, он в комплекте', 'Установить фильтр'], approve: ['Разреши фоновую службу и сетевой фильтр FreeSnitch в настройках macOS', 'Открыть FreeSnitch'] }[st.setup || ''];
  const w = $('fwWarn'), warn = readErr ? readErr : SET ? SET[0] : st.fwOn === false ? 'Брандмауэр Windows выключен: запреты сохранены, но не действуют'
    : st.proxy ? 'Включён системный прокси: программы, которые ходят через него, запрет не остановит' : '';
  w.hidden = !warn; w.innerHTML = warn ? `<span>${esc(warn)}</span>${SET && !readErr ? `<button class="ghost" id="fsGo">${SET[1]}</button>` : ''}` : '';
  $('fwDot').className = 'dot ' + (readErr || SET || st.fwOn === false ? 'off' : 'ok');
  for (const x of document.querySelectorAll('.tg input')) if (readErr || SET) x.disabled = true;   // состояние неизвестно или фильтр не готов: переключатели не врут
}

async function load(force) {
  if (!A) return;
  const r = await A.list(force);
  loading = false;
  if (r && r.apps) { apps = r.apps; if (r.st && r.st.ok) { st = r.st; readErr = ''; } else readErr = (r.st && r.st.why) || 'Не вышло прочитать правила брандмауэра'; }
  draw(); window.KS_READY = true;
}

async function toggle(exe, on) {
  const k = key(exe);
  if (busy.has(k)) return;
  busy.set(k, on); msg.delete(k); draw();
  let r; try { r = await A.set(exe, on); } catch (e) { r = { ok: false, why: 'Не применилось' }; }
  busy.delete(k);
  if (r && r.state && r.state.ok) { st = r.state; readErr = ''; }   // положение переключателя = то, что перечитано из брандмауэра
  if (r && !r.ok && r.why) msg.set(k, r.why);
  draw();
  if (r && r.why) setTimeout(() => { if (msg.get(k) === r.why) { msg.delete(k); draw(); } }, 5000);
}

document.addEventListener('change', (e) => { const x = e.target; if (x.matches && x.matches('.tg input')) { const on = x.checked; x.checked = !on; toggle(x.dataset.exe, on); } });
$('q').addEventListener('input', (e) => { q = e.target.value; draw(); });
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f;
  for (const x of $('tabs').children) x.classList.toggle('on', x === b); draw(); });
$('pick').addEventListener('click', async () => { const r = await A.pick(); if (r && r.ok) { q = ''; $('q').value = ''; await load(false);
  const el = document.querySelector(`[data-k="${CSS.escape(key(r.exe))}"]`); if (el) el.scrollIntoView({ block: 'center' }); } });
$('refresh').addEventListener('click', async (e) => { const b = e.currentTarget; b.textContent = 'Обновляю…'; await load(true); b.textContent = 'Обновить список'; });
if (MAC) { $('pick').lastChild.textContent = 'Выбрать .app'; $('foot').textContent = 'Запрет действует до снятия переключателя. Чтобы закрыть старые соединения, перезапусти выбранную программу.'; $('foot').removeAttribute('title'); }
$('fwWarn').addEventListener('click', async (e) => { const b = e.target.closest('#fsGo'); if (!b) return; b.disabled = true; b.textContent = 'Секунду…';
  const r = await A.setup(); if (r && !r.ok && r.why) { readErr = r.why; draw(); setTimeout(() => { readErr = ''; load(false); }, 4000); } else load(false); });
window.addEventListener('focus', () => { if (MAC && st.setup && !loading) load(false); });   // вернулся из настроек macOS: перечитать
$('wMin').onclick = () => A && A.win('min'); $('wClose').onclick = () => A && A.win('close');

// «Вид»: тема и значок для всех (20.11 его слова: «Про не должно быть… это просто приложение бесплатное внутри KE Studio»)
const TH = { temnaya: 'Тёмная', grafit: 'Графит', sinyaya: 'Синяя', svetlaya: 'Светлая', rozovaya: 'Розовая' };
function drawLook() {
  const L = window.KE_LOOK, t = L.theme(), i = L.icon();
  $('look').innerHTML = `<h4>Вид</h4><div class="lk">
    <span class="lk-n">Тема</span><div class="lk-o">${L.TH.map((k) => `<button class="lk-b${k === t ? ' on' : ''}" data-look="theme:${k}"><i class="sw sw-${k}"></i>${TH[k]}</button>`).join('')}</div>
    <span class="lk-n">Значок</span><div class="lk-o">${L.IC.map((k) => `<button class="lk-b${k === i ? ' on' : ''}" data-look="icon:${k}"><i class="li ln"><img src="ic-${k}.png" alt=""></i>${TH[k]}</button>`).join('')}</div></div>`;
}
$('wLook').onclick = (e) => { e.stopPropagation(); const p = $('look'); p.hidden = !p.hidden; if (!p.hidden) drawLook(); };
$('look').addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-look]'); if (!b) return; const [k, v] = b.dataset.look.split(':'); KE_LOOK.set(k, v); drawLook(); });
document.addEventListener('click', () => { $('look').hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('look').hidden = true; });

// для снимков проверки: показать строки включёнными без записи в брандмауэр (main.js --js)
window.KS = { refresh: () => load(false), fake(names) { for (const a of apps) if (names.some((n) => a.name.startsWith(n))) st.blocked[key(a.exe)] = { on: true, active: true }; draw(); },
  look(theme, icon) { KE_LOOK.set('theme', theme); if (icon) KE_LOOK.set('icon', icon); } };

draw(); load(false);

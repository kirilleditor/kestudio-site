/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
/* Выбор режима. Грузится последним: к этому моменту каждый режим уже добавил себя в TASKS (main.js — «Рилсы»,
 * sbor.js — «Сборка»). Режим = запись { id, name, icon, tip, theme?, chat?(text), show?() } + блоки [data-task="id"].
 * Режимы не видны сразу: логотип — кнопка, по клику список (монтажёр, 13.10.2026: вкладки под шапкой сдвигали панель).
 * У каждого режима свой чат: свой журнал и своя сессия Claude (taskKey в main.js). */

function setTask(id) {
  if (running) return;
  const t = TASKS.find((x) => x.id === id) || TASKS[0];
  if (t.id !== task) swapChat(() => { task = t.id; });   // журнал режима, пока открыт другой, — в main.js
  for (const el of document.querySelectorAll('[data-task]')) el.hidden = el.dataset.task !== task;
  for (const b of $('modeMenu').children) b.classList.toggle('on', b.dataset.id === task);
  $('modeBtn').title = 'Режим: ' + t.name + ' — нажми, чтобы сменить';
  if (!look[themeKey()]) look[themeKey()] = t.theme || look.theme;
  applyLook(look[themeKey()], look.size);
  loadMeter();
  try { localStorage.setItem('chk.task', task); } catch (e) {}
  if (t.show) t.show();
}

for (const t of TASKS) {
  const b = document.createElement('button');
  b.className = 'menu-item mode-item';
  b.dataset.id = t.id;
  b.innerHTML = t.icon + '<span><b>' + esc(t.name) + '</b><small>' + esc(t.tip || '') + '</small></span>';
  b.addEventListener('click', () => { $('modeMenu').hidden = true; setTask(t.id); });
  $('modeMenu').appendChild(b);
}
controls.push($('modeBtn'));          // во время работы режим не переключается
$('modeBtn').addEventListener('click', () => { $('modeMenu').hidden = !$('modeMenu').hidden; });
document.addEventListener('click', (e) => { if (!e.target.closest('#modeBtn')) $('modeMenu').hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('modeMenu').hidden = true; });

let savedTask = null;
try { savedTask = localStorage.getItem('chk.task'); } catch (e) {}
setTask(savedTask);

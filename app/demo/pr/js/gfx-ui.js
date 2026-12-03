/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* «Графика» (27.10.2026): форма → 4 превью входа (Remotion) → ProRes 4444 на свободную дорожку в плейхед.
   Выделенная на таймлайне наша графика открывается для правки: новый файл встаёт вместо старого, монтаж монтажёра остаётся. */
(() => {
  'use strict';
  const gx = require(path.join(EXT_DIR, 'mcp', 'gfx.js'));
  const menu = $('gfxMenu'), btn = $('gfxBtn'), status = $('gfxStatus');
  const COLORS = [['#ff2a2a', 'Красный'], ['#2a7bff', 'Синий'], ['#2ad46a', 'Зелёный'], ['#ffffff', 'Белый']];
  const SECS = [2, 3, 4, 5];
  const ICONS = path.join(os.homedir(), 'Desktop', 'ClaudeHub', 'Cl - Графика', 'Иконки');
  let where = null, busy = false;
  let form = { kind: 'words', text: '', value: '', logo: '', accent: '#ff2a2a', seconds: 3, enter: 'slide' };   // «По очереди»: его выбор в двух парах 11–12.11
  try { Object.assign(form, JSON.parse(localStorage.getItem('chk.gfx.last') || '{}')); } catch (e) {}

  const say = (t, err) => { const h = err && window.KE_ERR ? window.KE_ERR.human(t) : null; status.textContent = h ? h.text + (h.code ? ' · ' + h.code : '') : (t || ''); status.title = h && h.code ? h.raw : ''; status.classList.toggle('err', !!err); };   // 03.12 понятные ошибки (js/oshibki.js)
  const hide = () => { menu.hidden = true; btn.classList.remove('open'); };
  const chips = (box, list, key, cls) => {
    box.textContent = '';
    for (const [v, title] of list) {
      const b = document.createElement('button');
      b.className = cls; b.dataset.v = v; b.title = title;
      if (cls === 'pc') b.textContent = title; else b.style.background = v;
      b.addEventListener('click', () => { form[key] = key === 'seconds' ? +v : v; paint(); });
      box.appendChild(b);
    }
  };
  chips($('gfxColors'), COLORS, 'accent', 'gfx-sw');
  chips($('gfxSecs'), SECS.map(s => [s, String(s)]), 'seconds', 'pc');

  function paint() {
    for (const b of $('gfxKinds').children) b.classList.toggle('on', b.dataset.k === form.kind);
    for (const b of $('gfxColors').children) b.classList.toggle('on', b.dataset.v === form.accent);
    for (const b of $('gfxSecs').children) b.classList.toggle('on', +b.dataset.v === form.seconds);
    for (const b of $('gfxVars').children) b.classList.toggle('on', b.dataset.e === form.enter);
    $('gfxCounter').hidden = form.kind !== 'counter';
    $('gfxLogo').hidden = form.kind !== 'logo';
    $('gfxMogrtRow').hidden = form.kind !== 'words';
    $('gfxMogrt').checked = !!form.mogrt;
    const mg = form.kind === 'words' && form.mogrt;
    $('gfxPreview').hidden = mg; $('gfxSecs').parentElement.hidden = mg;
    $('gfxTextLab').textContent = form.kind === 'counter' ? 'Подпись под числом' : 'Текст · строка с * — цветная';
    $('gfxLogoName').textContent = form.logo ? path.basename(form.logo) : '';
    $('gfxGo').textContent = where && where.selected && !mg ? 'Обновить выбранную' : 'Вставить';
  }
  function read() {
    form.text = $('gfxText').value; form.value = $('gfxValue').value;
    localStorage.setItem('chk.gfx.last', JSON.stringify(form));
    return form;
  }
  for (const b of $('gfxKinds').children) b.addEventListener('click', () => { form.kind = b.dataset.k; $('gfxVars').textContent = ''; paint(); });
  $('gfxMogrt').addEventListener('change', () => { form.mogrt = $('gfxMogrt').checked; $('gfxVars').textContent = ''; paint(); });
  $('gfxLogoBtn').addEventListener('click', () => {
    const pick = window.cep.fs.showOpenDialogEx(false, false, 'Логотип или иконка', form.logo ? path.dirname(form.logo) : ICONS, ['png', 'jpg', 'jpeg', 'webp']);
    if (pick && pick.data && pick.data[0]) { form.logo = pick.data[0]; paint(); }
  });

  // 23.11 его слова: «пишу запрос, ничего не делается… непонятно, как она работает… показать статус». Первый рендер после правки шаблона
  // собирает Remotion ~35 с, и всё это время висела одна строка без движения: теперь идут секунды, чтобы было видно, что работа идёт
  async function work(label, fn) {
    if (busy) return;
    busy = true; btn.classList.add('busy'); say(label);
    const t0 = Date.now(), tick = setInterval(() => { if (busy && status.textContent.startsWith(label)) say(label + ' ' + Math.round((Date.now() - t0) / 1000) + ' с'); }, 1000);
    for (const b of menu.querySelectorAll('button')) b.disabled = true;
    try { await fn(); } catch (e) { say('Не сделано: ' + String(e.message || e).replace(/^Не сделано: /, ''), true); }
    finally { clearInterval(tick); busy = false; btn.classList.remove('busy'); for (const b of menu.querySelectorAll('button')) b.disabled = false; }
  }
  // Ctrl/Cmd+Enter в поле текста = «Вставить» (Enter сам по себе переносит строку: строка с * цветная)
  $('gfxText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('gfxGo').click(); } });

  $('gfxPreview').addEventListener('click', () => work('Рендерю 4 варианта…', async () => {
    const t0 = Date.now(), pv = await gx.previews(read()), box = $('gfxVars');
    box.textContent = '';
    for (const e of gx.ENTERS) {
      const b = document.createElement('button');
      b.className = 'gfx-var'; b.dataset.e = e; b.title = 'Выбрать: ' + gx.ENTER_NAMES[e];
      const v = document.createElement('video');
      v.src = require('url').pathToFileURL(pv[e]).href; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      const n = document.createElement('span'); n.textContent = gx.ENTER_NAMES[e];
      b.append(v, n);
      b.addEventListener('click', () => { form.enter = e; paint(); });
      box.appendChild(b);
    }
    paint();
    say('Готово за ' + ((Date.now() - t0) / 1000).toFixed(1) + ' с. Выбери вход и жми «' + $('gfxGo').textContent + '».');
  }));

  $('gfxGo').addEventListener('click', () => work('Рендерю в полном качестве…', async () => {
    const f = read();
    where = await host('gfx_where');
    if (f.kind === 'words' && f.mogrt) {
      const r = await host('gfx_mogrt', Object.assign({ id: where.id }, gx.mogrtArgs(f)));
      say('Вставил шаблон на ' + r.track + ' в ' + timecodeOf(r.at) + '. Текст и цвет — в Essential Graphics.');
      return;
    }
    if (!where.project_dir) throw new Error('Сохрани проект: графика кладётся в папку рядом с ним.');
    const out = await gx.finalRender(f, where.project_dir);
    const title = gx.parseLines(f.text).map(l => l.text).join(' ') || (f.kind === 'counter' ? String(f.value) : path.basename(f.logo || ''));
    if (where.selected) {
      await host('gfx_replace', { old: where.selected, new: out.path, title });
      say('Обновил: ' + title + '. Позиция, масштаб и обрезка остались твои.');
      where.selected = out.path;
    } else {
      const r = await host('gfx_insert', { id: where.id, path: out.path, seconds: out.seconds, title });
      say('Вставил на ' + r.track + ' в ' + timecodeOf(r.at) + ': ' + title);
    }
  }));

  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!menu.hidden) { hide(); return; }
    showMenu(false); hideCheckMenu();
    try { where = await host('gfx_where'); } catch (err) { add('msg err', esc(err.message || err)); return; }
    const saved = where.selected && gx.formOf(where.selected);
    if (saved) Object.assign(form, saved);
    else if (where.selected) where.selected = null;   // чужой gfx-файл без формы — вставляем новую
    $('gfxText').value = form.text || ''; $('gfxValue').value = form.value || '';
    $('gfxSeq').textContent = (saved ? 'Правка выбранной графики · ' : '') + where.sequence;
    $('gfxVars').textContent = '';
    // сразу видно, если на этом компьютере «Графика» работать не может (шаблон MOGRT для слов работает и без Remotion)
    const why = gx.ready();
    say(why && !(form.kind === 'words' && form.mogrt) ? 'Не сделано: ' + why : 'Напиши текст, выбери вид и жми «Вставить» (Ctrl или ⌘ + Enter). «Варианты входа» покажут 4 анимации.', !!why && !(form.kind === 'words' && form.mogrt));
    paint();
    btn.classList.add('open'); menu.hidden = false;
    $('gfxText').focus();
  });
  for (const b of menu.querySelectorAll('button')) b.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => { if (!busy) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) hide(); });
  for (const b of [$('menuBtn'), $('priceBtn'), ...document.querySelectorAll('#checksBar .hbtn')]) b.addEventListener('click', hide);
  paint();
})();

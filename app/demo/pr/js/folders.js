/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* ≡ → «Мои папки» (23.11, его слова: «давай сделаем в меню, чтобы можно было выбрать папку, откуда брать SFX, и папку, откуда брать музыку…
   во все, где нужна дополнительная информация с папками… стили субтитров… поместить в какую-то вкладку в меню»).
   «В сборке новой… не было моих папок… чтобы он сам выбрал»: в сборке (window.ccBuild) папок по умолчанию нет, только привязанные.
   «Уведомление… микропревьюшка, куда человеку нужно жать… в отдельный блок… эстетично, пропорционально»: отдельная карточка поверх панели.
   Шаги читают свои ключи сами (main.js musicDirNow, sfxDirNow, stylesDir; broll-ui.js libraryRoot). */
(() => {
  'use strict';
  const BUILD = !!window.ccBuild;
  const BROLL_DEF = path.join(os.homedir(), 'Desktop', 'ClaudeHub', 'Cl - Broll');
  const AUDIO = /\.(mp3|wav|m4a|aac|flac|ogg|aiff?)$/i;
  const pl = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);   // 1 стиль, 4 стиля, 5 стилей
  const KINDS = {
    music: { name: 'Музыка', key: 'chk.musicDir', def: () => music.LIB, what: 'mp3, wav, m4a… и подпапки',
      need: 'Музыке нужна папка', why: 'Привяжи папку с треками, и подбор пойдёт из неё.',
      count: (d) => pl(music.ownTracks(d).length, 'трек', 'трека', 'треков') },
    sfx: { name: 'SFX', key: 'chk.sfxDir', def: () => SFX_ROOT, what: 'короткие звуки до 8 с',
      need: 'Звукам нужна папка', why: 'Привяжи папку с короткими звуками, и акценты расставятся из неё.',
      count: (d) => { try { return pl(fs.readdirSync(d).filter((f) => AUDIO.test(f)).length, 'звук', 'звука', 'звуков'); } catch (e) { return ''; } } },
    styles: { name: 'Стили субтитров', key: 'chk.stylesDir', def: () => stylesDirDefault(), what: 'файлы .prtextstyle',
      need: 'Стилям нужна папка', why: 'Привяжи папку со стилями .prtextstyle.',
      count: (d) => { try { return pl(fs.readdirSync(d).filter((f) => /\.prtextstyle$/i.test(f)).length, 'стиль', 'стиля', 'стилей'); } catch (e) { return ''; } },
      changed: () => { fillStyles(); writeStyleChoice(); } },
    broll: { name: 'B-roll', key: 'chk.broll.library', def: () => BROLL_DEF, what: 'картинки и видео для перебивок',
      need: 'B-roll нужна папка', why: 'Привяжи папку с картинками и видео для перебивок.',
      changed: (d) => { const f = $('brollLibrary'); if (f) f.value = d || (BUILD ? '' : BROLL_DEF); } },
  };
  const get = (k) => { try { return localStorage.getItem(KINDS[k].key) || null; } catch (e) { return null; } };
  const def = (k) => (BUILD && k !== 'styles' ? null : KINDS[k].def());   // в сборке у человека нет папок монтажёра; стили KE Studio идут в комплекте (30.11)
  const has = (d) => { try { return !!d && fs.existsSync(d); } catch (e) { return false; } };
  const short = (d) => { const h = os.homedir(); return d.startsWith(h) ? '~' + d.slice(h.length) : d; };
  const FOLDER = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M1.8 4.4c0-.6.5-1.1 1.1-1.1h3.1l1.5 1.6h5.6c.6 0 1.1.5 1.1 1.1v6c0 .6-.5 1.1-1.1 1.1H2.9c-.6 0-1.1-.5-1.1-1.1z"/></svg>';

  const box = $('menuDirs');
  box.innerHTML = '<button class="menu-item back" id="dirsBack">← Мои папки</button>' +
    '<div class="exp-note">Откуда панель берёт файлы. Привяжи свои папки, и шаги возьмут файлы из них.</div>' +
    Object.keys(KINDS).map((k) => `<button class="menu-item dir-item" data-dir="${k}"><span class="nm"><b></b><small></small></span>` +
      `<span class="dir-x" role="button" title="${BUILD ? 'Отвязать' : 'Вернуть по умолчанию'}">×</span><span class="pr"></span></button>`).join('');
  const css = document.createElement('style');
  css.textContent = `#menuDirs .dir-item { display: flex; gap: 8px; align-items: center; }
  #menuDirs .dir-item .nm { flex: 1; min-width: 0; }
  #menuDirs .dir-item .nm b { display: block; font-weight: 600; }
  #menuDirs .dir-item .nm small { display: block; font: 10px var(--mono); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #menuDirs .dir-item.miss .nm small { color: var(--muted); }
  #menuDirs .dir-item .pr { flex: none; font-size: 11px; color: var(--accent); }
  #menuDirs .dir-x { flex: none; width: 18px; height: 18px; display: grid; place-items: center; border-radius: 5px; color: var(--muted); }
  #menuDirs .dir-x:hover { color: var(--text); background: var(--tint); }
  #menuDirs .dir-item:not(.own) .dir-x { display: none; }
  #menuDirs .dir-item.ping, #menuBtn.ping { animation: dirPing 1.1s ease-in-out 3; }
  @keyframes dirPing { 50% { box-shadow: 0 0 0 2px var(--accent); background: rgba(var(--a-rgb), .12); } }
  /* карточка «нужна папка»: отдельный блок поверх панели, под шапкой */
  .dn-stack { position: fixed; left: 50%; transform: translateX(-50%); width: min(340px, calc(100% - 24px)); z-index: 60; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
  .dn-card { pointer-events: auto; padding: 14px; border-radius: 14px; background: rgba(var(--f-rgb), 0.98); border: 1px solid var(--line-strong);
    box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55), 0 0 24px rgba(var(--g-rgb), 0.12);   /* как у меню ≡ */ animation: dnIn .32s cubic-bezier(.2,.9,.3,1.15) both; }
  .dn-card.out { animation: dnOut .2s ease-in both; }
  @keyframes dnIn { from { opacity: 0; transform: translateY(-10px) scale(.97); } }
  @keyframes dnOut { to { opacity: 0; transform: translateY(-6px) scale(.98); } }
  .dn-top { display: flex; gap: 10px; align-items: flex-start; }
  .dn-ico { flex: none; width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; color: var(--accent); background: rgba(var(--a-rgb), .1); }
  .dn-ico svg { width: 16px; height: 16px; }
  .dn-tx { flex: 1; min-width: 0; }
  .dn-tx b { display: block; font-size: 13px; font-weight: 600; color: var(--text); }
  .dn-tx span { display: block; margin-top: 2px; font-size: 11.5px; line-height: 1.35; color: var(--muted); }
  .dn-close { flex: none; width: 22px; height: 22px; margin: -4px -4px 0 0; border: 0; border-radius: 6px; background: transparent; color: var(--muted); font-size: 15px; line-height: 1; cursor: pointer; }
  .dn-close:hover { color: var(--text); background: var(--tint); }
  .dn-map { display: flex; align-items: center; gap: 5px; margin: 12px 0; padding: 8px 10px; border-radius: 10px; background: rgba(var(--a-rgb), .04); font-size: 11px; }
  .dn-k { padding: 3px 7px; border-radius: 6px; border: 1px solid var(--line); color: var(--soft); white-space: nowrap; }
  .dn-k.on { color: var(--accent); border-color: var(--accent); animation: dirPing 1.6s ease-in-out infinite; }
  .dn-arr { color: var(--muted); }
  .dn-row { display: flex; align-items: center; gap: 12px; }
  .dn-go { flex: 1; height: 32px; border: 0; border-radius: 9px; background: var(--accent); color: var(--bg); font: 600 12px var(--sans); cursor: pointer; transition: transform .12s; }
  .dn-go:active { transform: scale(.97); }
  .dn-where { flex: none; border: 0; background: transparent; color: var(--soft); font: 11.5px var(--sans); cursor: pointer; padding: 0; }
  .dn-where:hover { color: var(--text); }`;
  document.head.appendChild(css);

  function paint() {
    for (const el of box.querySelectorAll('.dir-item')) {
      const k = el.dataset.dir, K = KINDS[k], own = get(k), d = own || def(k), ok = has(d);
      el.classList.toggle('own', !!own); el.classList.toggle('miss', !ok);
      el.querySelector('b').textContent = K.name;
      el.querySelector('small').textContent = ok ? path.basename(d) + (K.count ? ' · ' + K.count(d) : '') : (own ? 'папки больше нет: ' + short(own) : 'не привязана');   // что класть в папку — в подсказке, в узком меню подпись обрезалась
      el.querySelector('.pr').textContent = ok ? 'Сменить' : 'Привязать';
      el.title = (ok ? short(d) + '\n' : '') + K.what;   // полный путь в подсказке, в строке только имя папки
    }
  }
  function choose(k) {
    if (typeof running !== 'undefined' && running) return false;
    const K = KINDS[k], cur = get(k) || def(k);
    const pick = window.cep.fs.showOpenDialogEx(false, true, K.name, has(cur) ? cur : os.homedir());
    const d = pick && pick.data && pick.data[0];
    if (!d) return false;
    const dd = def(k);
    try { if (dd && path.resolve(d) === path.resolve(dd)) localStorage.removeItem(K.key); else localStorage.setItem(K.key, d); } catch (e) {}
    if (K.changed) K.changed(get(k));
    paint();
    return true;
  }
  box.addEventListener('click', (e) => {
    if (e.target.id === 'dirsBack') { $('menuMain').hidden = false; box.hidden = true; return; }
    const it = e.target.closest('.dir-item'); if (!it) return;
    const k = it.dataset.dir;
    if (e.target.closest('.dir-x')) { try { localStorage.removeItem(KINDS[k].key); } catch (er) {} if (KINDS[k].changed) KINDS[k].changed(null); paint(); return; }
    choose(k);
  });
  $('openDirs').addEventListener('click', () => { $('menuMain').hidden = true; paint(); box.hidden = false; });
  paint();

  function showIn(k) {
    showMenu(true); $('menuMain').hidden = true; paint(); box.hidden = false;
    const it = box.querySelector(`[data-dir="${k}"]`);
    if (it) { it.classList.remove('ping'); void it.offsetWidth; it.classList.add('ping'); it.scrollIntoView({ block: 'nearest' }); }
  }

  // Карточка «нужна папка»: значок, что и зачем, мини-схема «≡ › Мои папки › Музыка», одна главная кнопка и тихая ссылка.
  // Висит, пока не закрыли или не привязали; на один вид папки одна карточка
  const stack = document.createElement('div');
  stack.className = 'dn-stack';
  document.body.appendChild(stack);
  const place = () => { const h = document.querySelector('header.top'); stack.style.top = ((h ? h.getBoundingClientRect().bottom : 56) + 8) + 'px'; };
  const close = (card) => { card.classList.add('out'); setTimeout(() => card.remove(), 200); };
  window.ccFolderNeeded = (k) => {
    const K = KINDS[k]; if (!K || stack.querySelector(`[data-dn="${k}"]`)) return;
    place();
    const card = document.createElement('div');
    card.className = 'dn-card'; card.dataset.dn = k; card.setAttribute('role', 'alert');
    card.innerHTML = `<div class="dn-top"><div class="dn-ico">${FOLDER}</div><div class="dn-tx"><b>${esc(K.need)}</b><span>${esc(K.why)}</span></div>` +
      `<button class="dn-close" title="Закрыть" aria-label="Закрыть">×</button></div>` +
      `<div class="dn-map"><span class="dn-k">≡</span><span class="dn-arr">›</span><span class="dn-k">Мои папки</span><span class="dn-arr">›</span><span class="dn-k on">${esc(K.name)}</span></div>` +
      `<div class="dn-row"><button class="dn-go">Привязать папку</button><button class="dn-where">Где это в меню</button></div>`;
    card.querySelector('.dn-close').addEventListener('click', () => close(card));
    card.querySelector('.dn-where').addEventListener('click', (e) => { e.stopPropagation(); close(card); showIn(k); });
    card.querySelector('.dn-go').addEventListener('click', (e) => { e.stopPropagation(); if (choose(k)) close(card); });
    card.addEventListener('click', (e) => e.stopPropagation());
    stack.appendChild(card);
    const b = $('menuBtn'); b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping');
  };
  window.addEventListener('resize', place);
  window.ccFolders = { get, choose, showIn, paint };
})();

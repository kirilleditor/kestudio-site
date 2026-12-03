'use strict';
/* Язык KE Script: русский и английский (03.12, все приложения KE с английской версией). Механизм как у KE Snitch и KE Studio:
   код пишет строки по-русски, этот файл переводит их прямо в DOM (текст, title, aria-label, placeholder). {} в ключе = подставленное значение.
   Язык: ?lang= (показ в KE Studio, снимок проверки) → localStorage ke.lang → язык системы (?sys= из main.js) → английский.
   Сценарий, который пишет нейросеть, не переводится: на английском окне она сразу пишет по-английски (main.js runAI). */
(function () {
  const DICT = {
    // ---- KE Script (03.12.2026): новая строка в app.js / index.html / ответах main.js = строка здесь ----
    "Что показывать": "What to show",
    "Сценарий целиком: текст, экран, вставки, пометки": "The whole script: text, screen, inserts, notes",
    "Только то, что ты говоришь в кадр": "Only what you say on camera",
    "Только речь": "Speech only",
    "Свернуть": "Minimize",
    "Развернуть": "Maximize",
    "Закрыть": "Close",
    "Сценарии": "Scripts",
    "Новая идея": "New idea",
    "Недавние": "Recent",
    "Уроки": "Lessons",
    "Что нужно от тебя": "What you need to add",
    "Заметки": "Notes",
    "Настройки": "Settings",
    "Что снимаем?": "What are we filming?",
    "О чём ролик? Наговори или напиши, даже сырую мысль": "What's the video about? Say it or type it, even a rough thought",
    "Идея ролика": "Video idea",
    "Надиктовать": "Dictate",
    "Нажми и говори": "Click and speak",
    "Начать (Ctrl+Enter)": "Start (Ctrl+Enter)",
    "Начать": "Start",
    "Пишет {}": "Written by {}",
    "Пишет {} ·": "{} is writing ·",
    "Пишет": "In use",
    "Сценарий": "Script",
    "Хуки": "Hooks",
    "Разбор идеи": "Idea breakdown",
    "Хук": "Hook",
    "Хук, главы, хронометраж, что на экране": "Hook, chapters, timing, what's on screen",
    "5 вариантов: ясные, с интригой, дерзкий": "5 options: clear, intriguing, bold",
    "Для кого, что поймёт, 3 подачи": "Who it's for, the takeaway, 3 angles",
    "Вертикальный, в среднем около минуты": "Vertical, about a minute on average",
    "Горизонтальный, длинный, с экраном": "Horizontal, long, with screen recording",
    "Кто пишет сценарии": "Who writes the scripts",
    "Не установлен: поставь в KE Studio, вкладка «Настройка»": "Not installed: set it up in KE Studio, Setup tab",
    "Под тебя": "Made for you",
    "Твой голос": "Your voice",
    "Твои правила письма, нейросеть ставит их выше общих": "Your writing rules, the AI puts them above the general ones",
    "Открыть": "Open",
    "Создать": "Create",
    "Тема": "Theme",
    "Цвета как в KE Studio: {}": "Colors like in KE Studio: {}",
    "Тёмная": "Dark",
    "Графит": "Graphite",
    "Синяя": "Blue",
    "Светлая": "Light",
    "Розовая": "Pink",
    "Текст сценария": "Script text",
    "Размер при чтении": "Reading size",
    "Мельче": "Smaller",
    "Обычный": "Normal",
    "Крупнее": "Larger",
    "Папка проектов": "Projects folder",
    "KE Script работает в KE Studio Pro": "KE Script works with KE Studio Pro",
    "Подключи Pro в KE Studio, потом нажми «Проверить ещё раз».": "Activate Pro in KE Studio, then click “Check again”.",
    "Проверить ещё раз": "Check again",
    "Теперь пишет {}": "{} writes now",
    "Pro на этом компьютере пока нет": "No Pro on this computer yet",
    "Шаги проекта": "Project steps",
    "Идея": "Idea",
    "К съёмке": "For the shoot",
    "Твоими словами": "In your words",
    "Файла идея.md нет": "The idea file is missing",
    "Придумать хуки": "Come up with hooks",
    "Собрать сценарий": "Build the script",
    "Разобрать идею": "Break down the idea",
    "Хуки придумает нейросеть": "The AI will come up with hooks",
    "Сценарий соберёт нейросеть": "The AI will build the script",
    "Разбор сделает нейросеть": "The AI will break it down",
    "5 вариантов по твоим правилам: 2 ясных, 2 с интригой, 1 горячий. Выберешь один, он уйдёт в сценарий.": "5 options by your rules: 2 clear, 2 intriguing, 1 hot. Pick one and it goes into the script.",
    "YouTube: хук, главы с хронометражем, что на экране, где нужна твоя история.": "YouTube: hook, timed chapters, what's on screen, where your story goes.",
    "YouTube: хук, главы с хронометражем, что на экране, где нужна твоя история. Начнёт со взятого хука.": "YouTube: hook, timed chapters, what's on screen, where your story goes. It starts from the hook you picked.",
    "Reels: хук, тело, концовка, что на экране. В среднем около минуты.": "Reels: hook, body, ending, what's on screen. About a minute on average.",
    "Reels: хук, тело, концовка, что на экране. В среднем около минуты. Начнёт со взятого хука.": "Reels: hook, body, ending, what's on screen. About a minute on average. It starts from the hook you picked.",
    "Для кого ролик, что зритель поймёт после него, 3 разные подачи одной мысли.": "Who the video is for, what the viewer takes away, 3 different angles on one idea.",
    "Сначала сценарий": "Script first",
    "Когда он будет, здесь появится всё, что нужно от тебя перед съёмкой.": "Once it's ready, everything you need to add before the shoot will show up here.",
    "Взят в сценарий": "In the script",
    "Взять": "Use this",
    "{} думает над идеей. Текст появится здесь, как только начнёт писать.": "{} is thinking about the idea. Text will appear here as soon as it starts writing.",
    "Стоп": "Stop",
    "{} пишет новый вариант ·": "{} is writing a new version ·",
    "Написал {}. Проверь и поправь под себя": "Written by {}. Check it and make it yours",
    "Ещё 5 хуков": "5 more hooks",
    "Новый вариант": "New version",
    "Нейросеть ещё пишет в проекте «{}». Дождись или нажми «Стоп» там": "The AI is still writing in “{}”. Wait or press Stop there",
    "Готово: {}": "Done: {}",
    "Готово: {} в «{}»": "Done: {} in “{}”",
    "хуки": "hooks",
    "сценарий": "script",
    "разбор": "breakdown",
    "Экран": "Screen",
    "Вставка": "Insert",
    "Твоё": "Yours",
    "Проверь": "Check",
    "Экран:": "Screen:",
    "Вставка:": "Insert:",
    "Проверь:": "Check:",
    "Твоё:": "Yours:",
    "Впиши своё": "Fill in your own",
    "{} впиши своё": "{} to fill in",
    "{} сек": "{} sec",
    "{} мин": "{} min",
    "{} глава": "{} chapter",
    "{} главы": "{} chapters",
    "{} глав": "{} chapters",
    "О ролике": "About the video",
    "Главы": "Chapters",
    "Для кого": "Who it's for",
    "Что унесёт": "Takeaway",
    "Съёмка": "Shooting",
    "Длина": "Length",
    "Урок {} из {}": "Lesson {} of {}",
    "← Урок {}": "← Lesson {}",
    "Урок {} →": "Lesson {} →",
    "Открыть файл в редакторе": "Open the file in an editor",
    "К съёмке: что снять, откуда, вопросы": "For the shoot: what to film, sources, questions",
    "Заметка": "Note",
    "Пишешь нейросети": "You write to the AI",
    "Скопировать": "Copy",
    "Скопировано": "Copied",
    "Не скопировалось: выдели текст и Ctrl+C": "Didn't copy: select the text and press Ctrl+C",
    "Ничего не ждёт": "Nothing pending",
    "В сценариях нет пометок «Твоё» и «Проверь».": "No “Yours” or “Check” marks in the scripts.",
    "Перед съёмкой": "Before the shoot",
    "твоя история или цифра, без неё глава не готова": "your story or number, the chapter isn't ready without it",
    "факт, который надо проверить. Галочки помнит этот компьютер.": "a fact to check. This computer remembers the checkmarks.",
    "вопрос к тебе": "a question for you",
    "начало урока": "start of the lesson",
    "В папке нет сценариев": "No scripts in this folder",
    "Здесь пока нет файлов .md: {}": "No .md files here yet: {}",
    "Выбрать папку": "Choose a folder",
    "Открыта папка: {}": "Opened folder: {}",
    "Папка не открылась": "The folder didn't open",
    "Обновлено: {}": "Updated: {}",
    "Сначала напиши или надиктуй идею": "Write or dictate an idea first",
    "Нужен KE Studio Pro": "KE Studio Pro is required",
    "Не нашёл диктовщик Dictator. Поставь его в KE Studio, вкладка «Инструменты»": "Couldn't find Dictator. Install it in KE Studio, Tools tab",
    "Остановить": "Stop",
    "Слушаю. Нажми ещё раз, чтобы закончить": "Listening. Click again to finish",
    "Распознаю…": "Transcribing…",
    "Dictator не прислал текст. Нажми микрофон и скажи ещё раз": "Dictator didn't send any text. Click the mic and say it again",
    "Дописываю точный текст…": "Finishing the exact text…",
    "Напиши или надиктуй идею": "Write or dictate an idea",
    "Открой проект": "Open a project",
    "Нейросеть уже работает": "The AI is already working",
    "Не нашёл {}. Поставь его в KE Studio во вкладке «Настройка» или выбери другой мозг в настройках KE Script": "Couldn't find {}. Install it in KE Studio on the Setup tab or pick another AI in KE Script settings",
    "Остановлено": "Stopped",
    "Нейросеть не ответила за 10 минут": "The AI didn't answer within 10 minutes",
    "Нет связи с нейросетью: проверь интернет или VPN": "Can't reach the AI: check your internet or VPN",
    "{} не вошёл в аккаунт: открой KE Studio → «Настройка» → {} → «Войти»": "{} isn't signed in: open KE Studio → Setup → {} → Sign in",
    "У {} кончился лимит на сейчас. Подожди или выбери другой мозг в настройках": "{} has hit its limit for now. Wait or pick another AI in settings",
    "{} не ответил: {}": "{} didn't answer: {}",
    "Нейросеть ответила не по форме. Нажми ещё раз": "The AI's answer was in the wrong format. Try again",
    "Не получилось создать проект: {}": "Couldn't create the project: {}",
    "Папка не открывается": "The folder won't open",
    "KE Script работает в KE Studio Pro.": "KE Script works with KE Studio Pro.",
  };
  const RU = /^(ru|be|kk|ky|tg|uz)\b/i, WEB = typeof document !== 'undefined';
  const ok = (l) => l === 'ru' || l === 'en';
  let q = new URLSearchParams(''), saved = null;
  if (WEB) { try { q = new URLSearchParams(location.search); } catch (e) {} try { saved = localStorage.getItem('ke.lang'); } catch (e) {} }
  // ?sys= нет (страница открыта не из main.js): языки браузера, русский, если он есть среди них
  const sys = () => (ok(q.get('sys')) ? q.get('sys') : [].concat(navigator.languages || navigator.language || []).some((l) => RU.test(l)) ? 'ru' : 'en');
  const lang = !WEB ? 'ru' : ok(q.get('lang')) ? q.get('lang') : ok(saved) ? saved : sys();

  const reEsc = (s) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
  const map = new Map(), pats = [];
  for (const k in DICT) {
    if (k.indexOf('{}') < 0) { map.set(k, DICT[k]); continue; }
    pats.push([new RegExp('^' + k.split('{}').map(reEsc).join('([\\s\\S]*?)') + '$'), DICT[k], k.length]);
  }
  pats.sort((a, b) => b[2] - a[2]);
  const CYR = /[А-Яа-яЁё]/;
  function look(c) {
    if (map.has(c)) return map.get(c);
    for (const [re, t] of pats) { const g = c.match(re); if (g) { let k = 1; return t.replace(/\{\}/g, () => tr(g[k++] || '', 'en')); } }   // подставленное тоже переводим («Тема «Тёмная»»)
    if (c.length > 1 && c.endsWith('…')) { const r = look(c.slice(0, -1)); if (r != null) return r + '…'; }
    return null;
  }
  function tr(s, l) {
    if ((l || lang) === 'ru' || !s || !CYR.test(s)) return s;
    const m = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/), nb = m[2].replace(/ /g, ' ');
    const r = look(m[2]) ?? (nb !== m[2] ? look(nb) : null);   // в описаниях продуктов неразрывные пробелы после коротких слов («для монтажа»)
    return r == null ? s : m[1] + r + m[3];
  }
  const API = { lang, tr, DICT };
  if (typeof module === 'object' && module.exports) { module.exports = API; return; }   // test/i18n.test.js

  const ATTRS = ['title', 'aria-label', 'placeholder'], SKIP = '[data-i18n-skip], script, style, textarea, canvas';   // у textarea переводим только подсказку (placeholder)
  function doText(n) { const p = n.parentElement; if (!p || p.closest(SKIP)) return; const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; }
  function doAttr(el, a) { const v = el.getAttribute(a); if (v == null || el.closest('[data-i18n-skip]')) return; const t = tr(v); if (t !== v) el.setAttribute(a, t); }
  function dom(root) {
    if (lang === 'ru' || !root) return root;
    if (root.nodeType === 3) { doText(root); return root; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return root;
    if (root.nodeType === 1) for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) doText(n); else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a); }
    return root;
  }
  API.dom = dom;
  // выбор в «Настройке»: запоминаем и открываем окно заново на нужном языке (без заставки, на той же вкладке)
  API.set = (l, tab) => {
    if (!ok(l)) return; try { localStorage.setItem('ke.lang', l); } catch (e) {}
    const p = new URLSearchParams(location.search); p.delete('lang'); p.set('nointro', '1'); if (tab) p.set('tab', tab); else p.delete('tab');
    location.replace(location.pathname + '?' + p.toString());
  };
  window.KE_I18N = API; window.T = tr;
  document.documentElement.lang = lang;
  if (lang === 'ru') return;
  // всё, что код вставляет потом (innerHTML, textContent, title), переводится до отрисовки: наблюдатель срабатывает до кадра
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else for (const n of m.addedNodes) dom(n);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  addEventListener('DOMContentLoaded', () => dom(document.body));
})();

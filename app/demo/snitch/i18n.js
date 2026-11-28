'use strict';
/* Язык KE Studio: русский и английский (19.11, его слова: «два варианта на английском и на русском… мы будем его и на англоязычную
   аудиторию продавать в моем англоязычном аккаунте»). Как i18n.js панелей ClodexCut: код пишет строки по-русски, этот файл переводит их
   прямо в DOM (текст, title, aria-label, placeholder), поэтому русские строки остаются ключами и логика не меняется. В русском ничего не
   переводится. {} в ключе = подставленное значение (имя, число), оно само переводится тоже.
   Язык: ?lang= (снимок проверки, не запоминается: main.js --lang) → выбор в «Настройке» (localStorage ke.lang) → язык системы (?sys=, его
   считает main.js: формат региона или первый язык Windows / macOS; русский для ru, be, kk, ky, tg, uz) → английский.
   Подключается в <head> первым: язык известен до первой отрисовки. Новая строка в интерфейсе = строка в DICT ниже (test/i18n.test.js). */
(function () {
  const DICT = {
    // ---- KE Snitch (20.11.2026): новая строка в snitch.js / index.html = строка здесь (test/fw.test.js сверяет) ----
    'Все': 'All', 'С запретом': 'Blocked', 'Вид': 'Look', 'Свернуть': 'Minimize', 'Закрыть': 'Close',
    'Найти программу': 'Find an app', 'Выбрать .exe': 'Choose .exe', 'Блокировать': 'Block',
    'Обновить список': 'Refresh list', 'Обновляю…': 'Refreshing…', 'Ищу программы…': 'Looking for apps…',
    'Здесь появятся программы с запретом': 'Blocked apps will show up here', 'Программы не найдены': 'No apps found',
    'Подтверди в окне Windows': 'Confirm in the Windows prompt', 'Правило сохранено, но сейчас не действует': 'Rule saved but not in effect right now',
    'Отменено в окне Windows': 'Cancelled in the Windows prompt', 'Файл программы не найден': 'App file not found',
    'Правило с таким именем чужое, его не трогаю': 'A rule with this name belongs to someone else, leaving it alone', 'Не применилось': "Didn't apply",
    'Брандмауэр Windows выключен: запреты сохранены, но не действуют': 'Windows Firewall is off: blocks are saved but not in effect',
    'Запрет действует до снятия переключателя. Программу, которая ходит в сеть через прокси, он не остановит.': "A block stays until you switch it off. It won't stop an app that goes online through a proxy.",
    'Тема': 'Theme', 'Значок': 'Icon', 'Выбрать .app': 'Choose .app', 'Сохраняю правило…': 'Saving the rule…', 'Секунду…': 'One sec…',
    'Для запрета на Mac нужен фильтр FreeSnitch, он в комплекте': 'Blocking on Mac needs the FreeSnitch filter, it comes included', 'Установить фильтр': 'Install the filter',
    'Разреши фоновую службу и сетевой фильтр FreeSnitch в настройках macOS': 'Allow the FreeSnitch background service and network filter in macOS Settings', 'Открыть FreeSnitch': 'Open FreeSnitch',
    'Запрет действует до снятия переключателя. Чтобы закрыть старые соединения, перезапусти выбранную программу.': 'A block stays until you switch it off. Restart the chosen app to close its old connections.',
    'FreeSnitch не ответил. Проверь фоновую службу': "FreeSnitch didn't answer. Check its background service", 'Разреши фоновую активность FreeSnitch в настройках macOS': 'Allow FreeSnitch background activity in macOS Settings',
    'Не удалось изменить правила': "Couldn't change the rules", 'Не удалось подтвердить подпись FreeSnitch': "Couldn't verify the FreeSnitch signature", 'Сначала разреши сетевой фильтр FreeSnitch': 'Allow the FreeSnitch network filter first',
    'Программа не найдена': 'App not found', 'В комплекте нет FreeSnitch': 'FreeSnitch is missing from the package', 'Не удалось распаковать FreeSnitch': "Couldn't unpack FreeSnitch", "Не вышло положить FreeSnitch в «Программы»": "Couldn't put FreeSnitch into Applications",
    'Правило сохранено. FreeSnitch пока не подтвердил применение: открой FreeSnitch и проверь его сетевое расширение': "Rule saved, but FreeSnitch hasn't confirmed it yet: open FreeSnitch and check its network extension", 'Не вышло прочитать правила брандмауэра': "Couldn't read the firewall rules", 'Windows не дал прав администратора': "Windows didn't grant admin rights",
    'Включён системный прокси: программы, которые ходят через него, запрет не остановит': "System proxy is on: apps that go through it won't be stopped by the block",
    'Перезапусти программу, чтобы закрыть её старые соединения': 'Restart the app to close its old connections', 'Тёмная': 'Dark', 'Графит': 'Graphite', 'Синяя': 'Blue', 'Светлая': 'Light', 'Розовая': 'Pink',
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

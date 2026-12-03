/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
/* Понятные ошибки (03.12.2026, его слова: «все ошибки не должны быть непонятными… как для человека, чтобы оно объяснялось, что вот произошло,
   что сделать… код ошибки писать… чтобы нейронки… понять, что это за ошибка»). Сырой текст программы (fetch failed, ECONNRESET, EPERM, 503…)
   превращается в одну-две строки «что случилось и что сделать»; настоящий код (ECONNRESET, HTTP 503) остаётся маленькой подписью, а сырой
   текст лежит в подсказке и копируется по клику (для нейросети или автора). Уже понятный русский текст возвращается как есть.
   Один файл в трёх местах, копии одинаковые (test/oshibki.test.js): apps/ClodexCut-Installer/ui/oshibki.js (оригинал),
   .claude/premiere-panel/js/oshibki.js, .claude/ae-panel/js/oshibki.js. Новая сырая ошибка = строка в R и строка в тесте. */
(function (root) {
  // [сырой текст, id, что случилось и что сделать по-русски, по-английски]; порядок важен: первая подходящая строка
  const R = [
    [/ENOSPC|no space left|disk (is )?full|not enough space/i, 'DISK-FULL', 'Не хватает места на диске. Освободи место и нажми ещё раз', 'Not enough disk space. Free some up and try again'],
    [/EBUSY|resource busy|being used by another process|locked by another/i, 'BUSY', 'Файл занят другой программой. Закрой Premiere, After Effects и папку с файлами, потом нажми ещё раз', 'A file is in use by another app. Close Premiere, After Effects and the folder, then try again'],
    [/EACCES|EPERM|permission denied|access is denied|operation not permitted/i, 'ACCESS', 'Нет доступа к папке: её держит другая программа или антивирус. Закрой Premiere и After Effects и нажми ещё раз', 'No access to the folder: another app or antivirus holds it. Close Premiere and After Effects and try again'],
    [/usage limit|limit reached|hit your .{0,20}limit|out of .{0,12}usage|RESOURCE_EXHAUSTED|quota/i, 'AI-LIMIT', 'Лимиты нейросети на сейчас кончились. Подожди сброса или переключи нейросеть', 'The AI usage limit is used up for now. Wait for the reset or switch the AI'],
    [/credit balance|billing|insufficient_quota|payment required|\b402\b/i, 'AI-BILLING', 'На аккаунте нейросети кончилась оплата. Проверь подписку на её сайте', 'The AI account is out of credit. Check the subscription on its site'],
    [/not logged in|please run \/login|invalid api key|authentication_error|\b401\b|unauthori[sz]ed|oauth token/i, 'AI-LOGIN', 'Нейросеть не видит вход в аккаунт. Войди заново: KE Studio → «Настройка» → «Войти»', 'The AI is not signed in. Sign in again: KE Studio → Setup → Sign in'],
    [/prompt is too long|context (length|window)|maximum context/i, 'AI-TOO-LONG', 'Задание слишком большое для нейросети за раз. Раздели ролик на части или начни новый чат', 'The task is too big for the AI at once. Split the video or start a new chat'],
    [/\b429\b|rate.?limit|too many requests/i, 'RATE', 'Слишком много запросов подряд. Подожди минуту и нажми ещё раз', 'Too many requests in a row. Wait a minute and try again'],
    [/overloaded|internal server error|bad gateway|service unavailable|gateway timeout|\(5\d\d\)|(?:HTTP|status|API Error:?)\s*5\d\d/i, 'SERVER', 'Сервер сейчас перегружен. Подожди пару минут и нажми ещё раз', 'The server is overloaded right now. Wait a couple of minutes and try again'],
    [/\(403\)|(?:HTTP|status)\s*403|forbidden/i, 'HTTP-403', 'Сервер не пустил к файлу: VPN или провайдер режет адрес. Смени VPN или попробуй позже', 'The server refused the file: VPN or provider blocks the address. Switch VPN or try later'],
    [/\(404\)|(?:HTTP|status)\s*404|not found \(404\)/i, 'HTTP-404', 'Файла нет на сервере: скорее всего, вышла новая версия. Нажми «Проверить обновления» и попробуй ещё раз', 'The file is gone from the server: a new version is likely out. Click Check for updates and try again'],
    [/CERT_|certificate|self[- ]signed|SSL routines|\bTLS\b|ERR_SSL/i, 'NET-SSL', 'Не получилось безопасно подключиться: мешает антивирус, прокси или неверное время на компьютере. Проверь дату и VPN', 'Could not connect securely: antivirus, proxy or a wrong clock gets in the way. Check the date and VPN'],
    [/ETIMEDOUT|ESOCKETTIMEDOUT|TimeoutError|timed? ?out|_TIMEOUT\b/i, 'NET-TIMEOUT', 'Сервер долго не отвечал: интернет медленный или VPN тормозит. Проверь связь и нажми ещё раз', 'The server took too long: slow internet or VPN. Check the connection and try again'],
    [/ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|getaddrinfo|could not resolve host/i, 'NET-OFFLINE', 'Нет интернета или сайт не открывается. Проверь интернет или VPN и нажми ещё раз', 'No internet or the site is unreachable. Check the internet or VPN and try again'],
    [/ECONNRESET|ECONNABORTED|ECONNREFUSED|EPIPE|socket hang up|other side closed|\bterminated\b|UND_ERR|premature close|network ?error|ERR_NETWORK|ERR_CONNECTION|fetch failed|failed to fetch|AbortError|operation was aborted/i, 'NET-DROP', 'Связь оборвалась: пропал интернет или переключился VPN. Нажми ещё раз', 'The connection dropped: internet or VPN went away. Try again'],
    [/^Не распаковалось|unexpected end of (archive|file)|truncated|damaged|\btar(\.exe)?:|\bditto:/i, 'UNZIP', 'Архив не распаковался: скачался не целиком или его держит антивирус. Нажми ещё раз', 'The archive did not unpack: incomplete download or antivirus holds it. Try again'],
    [/spawn \S+ ENOENT|is not recognized as an internal|command not found/i, 'NO-APP', 'Нужная программа не найдена на компьютере. KE Studio → «Настройка»: поставь недостающее', 'A required program is missing. KE Studio → Setup: install what is missing'],
    [/ENOENT|no such file/i, 'NO-FILE', 'Файл или папка не найдены: их переместили или удалили. Проверь и нажми ещё раз', 'File or folder not found: it was moved or deleted. Check and try again'],
    [/EvalScript error|ExtendScript/i, 'HOST', 'Программа Adobe не ответила: она занята (рендер, открытое окно). Закрой окна в ней и нажми ещё раз', 'The Adobe app did not respond: it is busy (render, open dialog). Close its dialogs and try again'],
    [/Unexpected (token|end of JSON)|is not valid JSON|JSON\.parse/i, 'BAD-REPLY', 'Пришёл непонятный ответ, обычно это сбой связи. Нажми ещё раз', 'Got an unreadable reply, usually a network hiccup. Try again'],
  ];
  const GEN = ['Что-то пошло не так. Нажми ещё раз; не помогло: напиши в поддержку (Telegram @KEPrivateBot, /support) и приложи код', 'Something went wrong. Try again; if it persists, message support (Telegram @KEPrivateBot, /support) with the code'];
  const CYR = /[А-Яа-яЁё]/;
  // настоящий код из сырого текста: системный (ECONNRESET), undici (UND_ERR_SOCKET), Chromium (ERR_…), HTTP-статус; нет = id строки
  function realCode(s, id) {
    const m = /\b(E[A-Z]{3,}|UND_ERR_[A-Z_]+|ERR_[A-Z_]+)\b/.exec(s); if (m) return m[1];
    const h = /\((\d{3})\)|(?:HTTP|status|API Error:?)\s*(\d{3})/i.exec(s); if (h) return 'HTTP ' + (h[1] || h[2]);
    return id;
  }
  // текст ошибки → { text, code, raw }; code пустой = текст уже понятный, показывать как есть
  function human(raw, lang) {
    const s = String(raw == null ? '' : (raw.message || raw)).trim(), en = (lang || (root.document && root.document.documentElement.lang) || 'ru') !== 'ru';
    if (!s) return { text: '', code: '', raw: '' };
    // русская приставка «что делали» сохраняется: «Резка — не получилось: ECONNRESET» → «Резка — не получилось. Связь оборвалась…»
    const i = s.indexOf(': '), pre = i > 0 && i <= 70 && CYR.test(s.slice(0, i)) ? s.slice(0, i) : '', tail = pre ? s.slice(i + 2) : s;
    const keepPre = pre && !/^(Не скачалось|Ошибка|Не получилось)$/.test(pre);
    // хвост уже по-русски (ручной диагноз «напрямую: нет (ECONNRESET)», «Облако Pro не открывается… (ECONNRESET)»): текст свой, код меткой.
    // Исключение: «Не скачалось (503). Проверь интернет…» из cloud.js, там по статусу понятнее
    if (CYR.test(tail) && !/^Не скачалось \(\d{3}\)/.test(s)) {
      const c = realCode(s, '');
      return { text: c ? s.replace(/\s*\((E[A-Z]{3,}|UND_ERR_[A-Z_]+|ERR_[A-Z_]+)\)\s*$/, '') : s, code: c, raw: s.slice(0, 600) };
    }
    const r = R.find((x) => x[0].test(s));
    let text;
    if (r) text = r[en ? 3 : 2];
    else if (!CYR.test(tail) && /[A-Za-z]{3}/.test(tail) && (tail.length > 24 || /error|exception|failed|undefined|null/i.test(tail))) text = GEN[en ? 1 : 0];   // английский хвост без нашей строки
    else return { text: s, code: '', raw: s };   // уже человеческий текст
    if (keepPre && !en) text = pre + '. ' + text;
    return { text, code: realCode(s, r ? r[1] : 'KE'), raw: s.slice(0, 600) };
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // для мест, где ошибка вставляется разметкой (журнал панелей): понятный текст и маленький код; сырой текст в подсказке, клик копирует
  function html(raw, lang) {
    const h = human(raw, lang);
    return h.code ? esc(h.text) + ' <span class="ke-ecode" title="' + esc(h.raw) + '" data-raw="' + esc(h.code + ' · ' + h.raw) + '">' + esc(h.code) + '</span>' : esc(h.text);
  }
  // клик по коду = копия «код · сырой текст» в буфер (вставить нейросети или автору)
  if (root.document) root.document.addEventListener('click', (e) => {
    const c = e.target && e.target.closest && e.target.closest('.ke-ecode'); if (!c) return;
    const t = c.getAttribute('data-raw') || c.textContent;
    try { if (root.navigator && root.navigator.clipboard) root.navigator.clipboard.writeText(t); else throw 0; } catch (x) {
      const a = root.document.createElement('textarea'); a.value = t; root.document.body.appendChild(a); a.select(); try { root.document.execCommand('copy'); } catch (y) {} a.remove();
    }
    c.classList.add('copied'); setTimeout(() => c.classList.remove('copied'), 1200);
  });
  const API = { human, html, R };
  if (root.document) root.KE_ERR = API;   // в панелях CEP есть и module (Node), и окно: ставим в окно всегда
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

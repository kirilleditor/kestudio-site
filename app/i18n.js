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
    'Получить в Telegram': 'Get in Telegram', 'Через Telegram': 'Via Telegram', 'Открыл Telegram': 'Opened Telegram',
    // 01.12 вечер: Telegram значком, «Обучение» дороже, знакомство первого запуска и папка KE Hub
    'Antigravity теперь мозг панелей: в «Настройке» «Поставить», «Войти» и «Связь», в ClodexCut ≡ → «Мозг»': 'Antigravity can now be the AI behind the panels: Install, Sign in and Test in Setup, then ≡ → Brain in ClodexCut',
    'Antigravity теперь можно подключить мозгом панелей: в «Настройке» есть «Поставить», «Войти» и «Связь»': 'You can now connect Antigravity as the AI behind the panels: Setup has Install, Sign in and Test',
    'ClodexCut для Premiere и After Effects: в ≡ → «Мозг» третий вариант, Antigravity': 'ClodexCut for Premiere and After Effects: a third option in ≡ → Brain, Antigravity',
    'ClodexCut для Premiere: ≡ → «Состояние» показывает, что работает, а чего не хватает': 'ClodexCut for Premiere: ≡ → Status shows what works and what is missing',
    'ClodexCut для After Effects: вотермарка с твоим ником, повторное нажатие её убирает': 'ClodexCut for After Effects: watermark with your own nickname; press again to remove it',
    'ClodexCut для After Effects: ≡ → «Состояние» показывает, что работает, а чего не хватает': 'ClodexCut for After Effects: ≡ → Status shows what works and what is missing',
    'Вотермарка в Premiere с твоим ником, повторное нажатие её убирает': 'Watermark in Premiere with your own nickname; press again to remove it',
    'Графика, ускорение голоса и синхрон видео теперь в ≡ → «Экспериментальное»': 'Graphics, voice speed-up and video sync now live in ≡ → Experimental',
    'Таймер идёт сразу, окно цены влезает целиком, меню не закрываются при выделении текста': 'The timer starts at once, the price window fits, menus stay open while you select text',
    '«Материалы»: KE SFX и KE Fonts теперь бесплатно, без ключа, а KE Music можно скачать через Telegram': '“Materials”: KE SFX and KE Fonts are now free, no key needed, and KE Music can be downloaded via Telegram',
    'Новое скачанное лежит в одной папке KE Hub на рабочем столе, каждое в своём разделе': 'New downloads go into one KE Hub folder on your desktop, each in its own section',
    'Скачивание без рывков: кнопка не прыгает, видно кольцо и проценты': 'Smooth downloads: the button stays put and shows a ring and percent',
    'Со второго запуска KE Studio открывается сразу, без «Смотрю облако…» и перерисовки карточек': 'From the second launch KE Studio opens right away, without “Checking the cloud…” and cards redrawing',
    'В Telegram': 'In Telegram', 'Скоро · отдельный курс': 'Soon · separate course', 'Обучение KE Studio': 'KE Studio Learning',
    'Шесть уроков: KE Studio, нейросети, логика монтажа, первые деньги и клиенты': 'Six lessons: KE Studio, AI, editing logic, first money and clients',
    'уроков': 'lessons', 'Урок {}': 'Lesson {}', 'Добро пожаловать в KE Studio': 'Welcome to KE Studio', 'Всё для монтажа в одном окне': 'Everything for editing in one window',
    'Плагины для Premiere и After Effects и программы': 'Plugins for Premiere and After Effects, and apps',
    'Звуки, шрифты, музыка и скиллы': 'Sounds, fonts, music and skills', 'Уроки по монтажу и нейросетям': 'Lessons on editing and AI',
    'Папка KE Hub': 'KE Hub folder', 'Всё скачанное ляжет сюда, каждое в свою папку': 'Everything you download goes here, each into its own folder',
    'Изменить': 'Change', 'Позже': 'Later', 'Создать KE Hub': 'Create KE Hub', 'Готово: лежит в KE Hub': 'Done: it is in KE Hub', 'Где будет папка KE Hub': 'Where to put the KE Hub folder',
    'Такой папки нет': 'No such folder', 'В KE Hub уже есть папка «{}», не от KE Studio: переименуй её или выбери другую папку KE Hub': 'KE Hub already has a folder “{}” that is not from KE Studio: rename it or choose another KE Hub folder',
    'Не получилось создать папку: {}': 'Could not create the folder: {}',
    'В «Материалах» KE Studio Pro: пак звуков KE SFX, 309 звуков под графику и переходы': 'New in KE Studio Pro “Materials”: the KE SFX pack, 309 sounds for graphics and transitions',
    'В «Материалах» KE Studio Pro: KE Fonts, 457 бесплатных шрифтов для субтитров и графики, с лицензиями': 'New in KE Studio Pro “Materials”: KE Fonts, 457 free fonts for subtitles and graphics, licenses included',
    'Новая вкладка «Материалы»: скилл монтажа для нейросетей (Claude, Codex, Antigravity) скачивается в KE Studio Pro': 'New “Materials” tab: an editing skill for AI (Claude, Codex, Antigravity) to download with KE Studio Pro',
    'Скоро в «Материалах»: музыка, звуки, пресеты, графика и шрифты': 'Coming soon to Materials: music, sound effects, presets, graphics and fonts',
    'Новая вкладка «Обучение»: ролики по шагам, первые появятся скоро': 'New “Lessons” tab: step-by-step videos, the first ones are coming soon',
    '«Настройка»: скоро мозгом панелей можно будет подключить Antigravity': 'Setup: Antigravity is coming soon as the AI behind the panels',
    'Переустановка начисто больше не удаляет панели, если облако не ответило': 'Clean reinstall no longer removes the panels if the cloud does not answer',
    'Карточка ClodexCut без ключа: «Нужен Pro» и кнопка ключа вместо зелёного «Установлено»': 'ClodexCut card without a key: «Needs Pro» and a key button instead of a green «Installed»',
    'Значок KE Studio без скачка цвета при запуске, когда подписка закончилась': 'The KE Studio icon no longer changes colour at launch when the subscription has ended',
    'Ползунок прокрутки в стиле KE Studio': 'Scrollbar in the KE Studio style',
    'ClodexCut: старые субтитры в After Effects не стираются, если новый SRT не подходит к композиции': 'ClodexCut: old subtitles in After Effects are kept if a new SRT does not fit the composition',
    'ClodexCut: копии проектов с одинаковым именем больше не путаются, звук обновлённого файла подхватывается сразу': 'ClodexCut: backups of projects with the same name no longer mix up, the sound of an updated file is picked up at once',
    'Безопасность: права файлов на Mac и установка эффектов с паролем': 'Security: file permissions on Mac and installing effects with a password',
    'Кнопка «Получить Pro» справа сверху: оплата в Telegram, ключ встанет сам': 'A “Get Pro” button at the top right: pay in Telegram, the key sets itself',
    '«Настройка»: строка «KE Studio Pro» с кнопкой «Получить Pro», ключ вручную по ссылке «У меня есть ключ»': 'Setup: a “KE Studio Pro” row with a “Get Pro” button; paste a key by hand via “I have a key”',
    'Telegram открывается сразу в приложении, если оно стоит, а не через браузер': 'Telegram opens right in the app if it is installed, not through the browser',
    'Окно KE Studio стало выше: продукты помещаются без обрезки': 'The KE Studio window is taller: products fit without being cut off',
    'ClodexCut: нейросеть подключается к Premiere и After Effects только с ключом Pro': 'ClodexCut: the AI connects to Premiere and After Effects only with a Pro key',
    '«Ключ»: кнопка «Получить Pro через Telegram». Бот KE PRIVATE оформит подписку и выдаст ключ, он встанет сам': 'Key: a new “Get Pro via Telegram” button. The KE PRIVATE bot handles the subscription and issues your key, and it sets itself',
    'Ключ подписки KE PRIVATE продлевается сам, пока ты в приватке: и в KE Studio, и в панелях ClodexCut': 'Your KE PRIVATE subscription key renews itself while you stay in the channel: in KE Studio and in the ClodexCut panels',
    'Glassload снова открывается после установки и качает папки с Google Диска, если интернет через VPN: сам находит рабочий прокси. И у него новый значок: бриллиант, уходящий в сапфир': 'Glassload opens again after installing and downloads Google Drive folders when your internet goes through a VPN: it finds a working VPN proxy itself. Plus a new icon: a diamond fading into sapphire',
    '«Знакомство» стало короче и понятнее: стрелка видна на любой кнопке, а «Референс» показывает, как кадр превращается в анимацию, и встаёт ровно при любом масштабе панели': 'The tour is shorter and clearer: the pointer is visible on every button, and Reference shows a frame turning into an animation and stays aligned at any panel scale',
    'ClodexCut: в меню появились «Мои папки»: музыку, звуки, стили субтитров и B-roll панель берёт из твоих папок. Если шаг не получился, панель пишет, какой и почему': 'ClodexCut: the menu now has My folders: the panel takes music, sounds, subtitle styles and B-roll from your own folders. If a step fails, the panel says which one and why',
    'ClodexCut на Mac: плитки и карточки перетаскиваются зажатием, список секвенций и ленты листаются тачпадом. Двойной клик по шагу оставляет только его': 'ClodexCut on Mac: tiles and cards move with press and hold, the sequence list and strips scroll with the trackpad. Double-click a step to keep only that one',
    '«Нейросетью»: KE Studio сам видит, когда установка в терминале закончилась, обновляет список и честно пишет, если какой-то шаг не встал': 'With AI: KE Studio sees by itself when the install in the terminal has finished, refreshes the list and tells you plainly if a step failed',
    // ---- шапка, вкладки, низ окна ----
    "Сообщение уже ушло. Следующее можно через сутки": "Your message has been sent. You can send the next one in 24 hours",
    "Кнопка внизу скрыта. Вернуть: «написать автору» в «Настройке»": "The button at the bottom is hidden. To bring it back: “write to the author” in “Setup”",
    "Кнопка снова внизу окна": "The button is back at the bottom of the window",
    "KE Studio Pro: «Написать автору» внизу окна: ошибка или идея уходит мне напрямую. За лучшую идею месяц Pro бесплатно": "KE Studio Pro: “Write to the author” at the bottom of the window: a bug or an idea goes straight to me. The best idea earns a month of Pro for free",
    "ClodexCut: несохранённый проект не режется без копии, субтитры в After Effects не теряются при сбое": "ClodexCut: an unsaved project is not cut without a backup, After Effects subtitles are not lost if something fails",
    "Эффекты на Mac не пропадают, если обновление прервалось": "Effects on Mac no longer disappear if an update is interrupted",
    "KE Studio не ставит поверх более старую версию и не зависает, если облако или Telegram не отвечают": "KE Studio no longer installs an older version over a newer one and does not hang if the cloud or Telegram does not respond",
    "Свежий движок программы: безопаснее и быстрее": "A fresh app engine: safer and faster",
    "«Написать автору» видна только с ключом KE Studio Pro": "«Write to the author» shows only with a KE Studio Pro key",
    "Эффекты в Windows ставятся безопаснее: запрос прав администратора без временных файлов": "Effects on Windows install more safely: the administrator prompt uses no temporary files",
    "Ключ подписки не теряет оплаченные дни и сам продлевается снова, если интернет пропадал": "Your subscription key keeps its paid days and renews again by itself if the internet dropped",
    "Зависшая загрузка не висит вечно: через полторы минуты можно нажать ещё раз": "A stalled download no longer hangs forever: after a minute and a half you can click again",
    "Если KE Studio стоит на старом движке, кнопка обновления скачает полный установщик": "If KE Studio runs on the old engine, the update button downloads the full installer",
    "Некорректные размер или сумма в каталоге": "Wrong size or checksum in the catalog",
    "Загрузка остановилась: проверь интернет и нажми ещё раз": "The download stalled: check your internet and click again",
    "Скачано больше заявленного размера": "Downloaded more than the declared size",
    "Написать автору": "Write to the author",
    "написать автору": "write to the author",
    "Нашёл ошибку или есть идея для KE Studio Pro? Напиши мне": "Found a bug or have an idea for KE Studio Pro? Write to me",
    "Напиши как можно конкретнее: в каком продукте KE Studio ошибка, что делал и что случилось. Так я быстрее найду и исправлю это в следующих обновлениях.": "Be as specific as you can: which KE Studio product has the bug, what you did and what happened. That way I can find it faster and fix it in the next updates.",
    "Напиши как можно конкретнее: в каком продукте KE Studio ошибка (например, ClodexCut для Premiere Pro или KE Glow), что делал, что ожидал и что случилось вместо этого. Так я быстрее найду и исправлю это в следующих обновлениях.": "Please be as specific as you can: which KE Studio product has the bug (for example, ClodexCut for Premiere Pro or KE Glow), what you did, what you expected and what happened instead. That way I can find it faster and fix it in the next updates.",
    "Например: ClodexCut для After Effects, «Субтитры из SRT». Выбрал файл, нажал «Поставить», появилась ошибка «…», субтитров нет": "For example: ClodexCut for After Effects, “Subtitles from SRT”. I picked a file, clicked “Place”, got the error “…”, no subtitles",
    "Идея или ошибка": "Idea or bug",
    "идея или ошибка": "idea or bug",
    "Ошибка": "Bug",
    "Идея": "Idea",
    "Нашёл ошибку или есть идея для KE Studio Pro? Напиши": "Found a bug or have an idea for KE Studio Pro? Write to me",
    "Напиши как можно конкретнее: в какой программе (KE Studio, Premiere, After Effects), что делал, что ожидал и что случилось вместо этого. Так я быстрее найду и исправлю это в следующих обновлениях.": "Please be as specific as you can: which app (KE Studio, Premiere, After Effects), what you did, what you expected and what happened instead. That way I can find it faster and fix it in the next updates.",
    "Чего не хватает в KE Studio Pro? Опиши идею и как она помогла бы в монтаже.": "What is missing in KE Studio Pro? Describe your idea and how it would help your editing.",
    "Автор лучшей идеи, которую мы добавим в KE Studio Pro, получит месяц Pro бесплатно.": "The author of the best idea we add to KE Studio Pro gets a month of Pro for free.",
    "Например: хочу, чтобы панель Premiere сама подбирала музыку под настроение ролика": "For example: I want the Premiere panel to pick music for the mood of the video by itself",
    "Пожалуйста, без спама: одно подробное сообщение лучше десяти коротких. Вместе с текстом уйдут версия KE Studio, система, код компьютера и, если Pro через Telegram, твой ник.": "Please no spam: one detailed message is better than ten short ones. Your text is sent with the KE Studio version, your system, the computer code and, if you got Pro via Telegram, your username.",
    "Скрыть кнопку": "Hide the button",
    "Показывать кнопку внизу": "Show the button at the bottom",
    "Идеи и ошибки принимаются от KE Studio Pro": "Ideas and bug reports are accepted from KE Studio Pro",
    "Уже стоит версия новее, чем в облаке: назад не ставлю": "A newer version than the one in the cloud is already installed: not rolling back",
    "Не удалось проверить запреты сети KE Snitch: нажми «Удалить» ещё раз": "Couldn't check the KE Snitch network blocks: click “Remove” again",
    "Обратная связь пока не подключена": "Feedback is not connected yet",
    "Опиши чуть подробнее: что делал и что случилось": "Please add a bit more detail: what you did and what happened",
    "Сообщение уже ушло. Следующее можно через пару минут": "Your message has been sent. You can send another one in a couple of minutes",
    "Не отправилось: нет связи. Проверь интернет или VPN": "Not sent: no connection. Check your internet or VPN",
    "На сегодня сообщений уже достаточно: напиши завтра": "That's enough messages for today: please write tomorrow",
    "Не отправилось, попробуй позже": "Not sent, please try again later",
    "Спасибо! Сообщение ушло": "Thank you! Your message has been sent",
    "Не хватает места на диске: освободи место и нажми ещё раз": "Not enough disk space: free some up and click again",
    "Сообщить об ошибке": "Report a bug",
    "Нашёл ошибку? Напиши, что случилось: исправлю в следующих обновлениях": "Found a bug? Tell me what happened: I will fix it in the next updates",
    "Нашёл баг или что-то работает не так? Напиши как можно конкретнее: в какой программе (KE Studio, Premiere, After Effects), что делал, что ожидал и что случилось вместо этого. Так я быстрее найду и исправлю это в следующих обновлениях.": "Found a bug or something not working right? Please be as specific as you can: which app (KE Studio, Premiere, After Effects), what you did, what you expected and what happened instead. That way I can find it faster and fix it in the next updates.",
    "Пожалуйста, без спама: одно подробное сообщение лучше десяти коротких.": "Please no spam: one detailed message is better than ten short ones.",
    "Например: After Effects, «Субтитры из SRT». Выбрал файл, нажал «Поставить», появилась ошибка «…», субтитров нет": "For example: After Effects, “Subtitles from SRT”. I picked a file, clicked “Place”, got the error “…”, no subtitles",
    "Как с тобой связаться (Telegram, почта): необязательно": "How to reach you (Telegram, email): optional",
    "Отмена": "Cancel",
    "Отправить": "Send",
    "Вместе с текстом уйдут версия KE Studio, система, код компьютера и, если Pro через Telegram, твой ник.": "Your text is sent with the KE Studio version, your system, the computer code and, if you got Pro via Telegram, your username.",
    'Продукты': 'Products', 'Настройка': 'Setup', 'Свернуть': 'Minimize', 'Закрыть': 'Close',
    "Следующие обновления KE Studio доделываются сами, если прервались на середине": "Future KE Studio updates finish by themselves if interrupted halfway", "Без интернета установленные программы видны и удаляются; если обновления не проверились, так и написано": "Offline, installed apps stay visible and removable; if updates couldn't be checked, it says so", "«Знакомство» в маленьком окне показывает сам эффект, приветствие панели не встаёт поверх показа": "\"Tour\" shows the effect itself in a small window, and the panel greeting no longer covers it", "Окно в покое почти не нагружает компьютер, карточки открываются с клавиатуры": "The idle window barely loads the computer, and cards open from the keyboard", "В «Настройке» видно, какой у тебя Pro: навсегда или подписка до даты": "Settings show which Pro you have: forever or a subscription until a date", "Glassload для Mac: убраны чужие настройки сети, из-за которых он мог не качать": "Glassload for Mac: removed leftover network settings that could stop downloads",
    'Ключ не введён': 'No key yet', 'Ключ активен': 'Key active', 'Доступ Pro отключён': 'Pro access turned off', 'KE Studio Pro навсегда': 'KE Studio Pro forever', 'Подписка Pro до': 'Pro subscription until', 'Ошибки теперь понятные: что случилось и что сделать; код ошибки маленькой меткой, клик копирует его для нейросети': 'Errors are now plain: what happened and what to do; the error code is a small tag, click to copy it for an AI', 'Светлая и Розовая темы: «Обучение» больше не бледное, значки и номера уроков видны': 'Light and Pink themes: Learning no longer looks washed out, icons and lesson numbers are visible', '«Ключ» в «Настройке»: «Подписка Pro до …» вместо KE PRIVATE': 'Key in Setup: “Pro subscription until …” instead of KE PRIVATE', '«Что нового»: кнопка «Понятно» шире и больше не сжимается': "What's new: the Got it button is wider and no longer gets squeezed", 'KE Studio Pro до': 'KE Studio Pro until',
    'Вышла новая версия · Обновить': 'New version out · Update', 'Вышла новая версия · Скачать': 'New version out · Download',
    'KE Studio обновит сам себя и перезапустится': 'KE Studio will update itself and restart',
    'Проверить обновления': 'Check for updates', 'Спросить облако о новых версиях и заново проверить установленное': 'Ask the cloud for new versions and recheck what is installed',
    'Переустановить начисто': 'Clean reinstall', 'Проверяю…': 'Checking…', 'Проверено': 'All checked', 'Не вышло проверить': "Couldn't check",
    'Понятно': 'Got it', 'Что нового в версии {}': "What's new in {}", 'Версия {}': 'Version {}',
    // ---- карточки продуктов (engine.js APPS: sub, desc, kind; состояния) ----
    'Плагины': 'Plugins', 'Программы': 'Apps', 'Паки': 'Packs',
    'для Premiere Pro': 'for Premiere Pro', 'для After Effects': 'for After Effects', 'Загрузчик': 'Downloader',
    'Нейропомощник для монтажа: нарезка, зумы, субтитры, музыка': 'AI editing assistant: cuts, zooms, subtitles, music',
    'Полезные инструменты и графика с нейросетью': 'Handy tools and graphics made with AI',
    'Мягкое свечение для текста и графики: радиус и экспозиция': 'Soft glow for text and graphics: radius and exposure',
    'Длинная мягкая тень: направление, длина, мягкость': 'Long soft shadow: direction, length, softness',
    'Виньетка: форма, мягкий край, цвет и размытие краёв': 'Vignette: shape, soft edge, color and edge blur',
    'Качает почти всё по ссылке, даже огромные исходники': 'Downloads almost anything from a link, even huge source files',
    'Установлено': 'Installed', 'Нужен Pro': 'Needs Pro', 'Срок Pro вышел': 'Pro expired', 'Есть обновление': 'Update available', 'Не установлено': 'Not installed', 'Не установлено · {}': 'Not installed · {}',
    'Недоступно': 'Unavailable', 'Из мозга (разработчик)': 'From the developer folder',
    'Обновить': 'Update', 'Установить': 'Install', 'Удалить': 'Remove', 'Скачиваю {}%': 'Downloading {}%', 'Скачиваю…': 'Downloading…', 'Устанавливаю…': 'Installing…', 'Удалить {}?': 'Remove {}?',
    // 01.12 «Материалы» (платное для Pro)
    'Материалы': 'Materials', 'Навыки Claude': 'Claude skills', 'Музыка': 'Music', 'Наработки': 'Presets', 'Обучение': 'Lessons', 
    'Новые навыки': 'New skills', 'Для Claude Code': 'For Claude Code', 'Пак музыки': 'Music pack', 'Музыка, которую я ставлю в ролики': 'The music I use in my videos',
    'Папки на русском': 'Russian folder names', 'Папки на английском': 'English folder names',
    'Пресеты и заготовки': 'Presets and templates', 'Для Premiere и After Effects': 'For Premiere and After Effects', 'Ролики обучения': 'Lesson videos', 'По шагам, как курс': 'Step by step, like a course',
    'Монтаж блога': 'Blog Reel Edit', 'Навык Claude Code': 'Claude Code skill', 'Рилс с хромакея от исходника до MP4: нарезка, планы, субтитры, графика': 'A green-screen reel from raw footage to MP4: cuts, framing, subtitles, graphics',
    // круг 2
    'Скиллы для нейросетей': 'Skills for AI', 'Пресеты': 'Presets', 'Графика': 'Graphics', 'Новые скиллы': 'New skills', 'Для Claude, Codex и Antigravity': 'For Claude, Codex and Antigravity',
    'Мои пресеты для Premiere и After Effects': 'My presets for Premiere and After Effects', 'Иконки, картинки и референсы': 'Icons, images and references',
    'Скилл монтажа': 'Editing skill', 'Нейросеть монтирует ролик: нарезка, субтитры и графика на основе моего опыта': 'The AI edits your video: cuts, subtitles and graphics built on my experience',
    'Недоступно в бесплатной версии': 'Not available in the free version', 'Как пользоваться KE Studio': 'How to use KE Studio', 'Скилл монтажа в Claude, Codex и Antigravity': 'The editing skill in Claude, Codex and Antigravity',
    'Как правильно пользоваться нейросетями': 'How to use AI the right way', 'Логика мышления монтажёра': 'How an editor thinks', 'Куда вложить первые деньги': 'Where to put your first money', 'Где искать клиентов': 'Where to find clients',
    'Не хватает места на диске: освободи место и нажми ещё раз': 'Not enough disk space: free some space and try again',
    'Звуки': 'Sound effects', 'Пак звуков': 'SFX pack', 'Звуки, которые я ставлю под графику и переходы': 'The sounds I put under graphics and transitions', 'SFX для роликов': 'SFX for your videos',
    'Шрифты, которыми я делаю субтитры и графику': 'The fonts I use for subtitles and graphics', 'Для субтитров и графики': 'For subtitles and graphics',
    'Для моушна': 'For motion design', 'Для роликов': 'For your videos', 'Premiere и After Effects': 'Premiere and After Effects', 'Скоро новые скиллы': 'More skills coming soon',
    'Скачано': 'Downloaded', 'Не скачано': 'Not downloaded', 'Не скачано · {}': 'Not downloaded · {}', 'Скачать': 'Download', 'Открыть': 'Open', 'Сохраняю…': 'Saving…',
    'Готово: лежит в Загрузках, папка KE Studio': 'Done: it is in Downloads, KE Studio folder', 'Сначала скачай': 'Download it first', 'Нет такого материала': 'No such item',
    'Не сохранилось: закрой файлы из папки «{}» и нажми ещё раз': 'Not saved: close the files from the «{}» folder and try again',
    'Смотрю облако…': 'Checking the cloud…', 'Нет в каталоге': 'Not in the catalog', 'Нет в этой сборке': 'Not in this build',
    'Пока только Windows': 'Windows only for now', 'Нужен After Effects 2025 или новее': 'Needs After Effects 2025 or newer',
    // ---- итог установки и ошибки движка (engine.js why / note) ----
    'Готово. Перезапусти программу Adobe': 'Done. Restart your Adobe app', 'Удалено': 'Removed',
    'Готово. Перезапусти After Effects: эффект {} в разделе KE Studio': 'Done. Restart After Effects: {} is in the KE Studio category',
    'Готово. Перезапусти {}: Окно → Расширения → ClodexCut': 'Done. Restart {}: Window → Extensions → ClodexCut',
    'Готово. Ярлык Glassload на рабочем столе': 'Done. The Glassload shortcut is on your desktop',
    'Готово. Glassload в папке «Программы» твоей домашней папки (~/Applications)': 'Done. Glassload is in the Applications folder inside your home folder (~/Applications)',
    'Готово. Glassload в папке «Программы» твоей домашней папки (~/Applications). Если не откроется: правый клик → Открыть': "Done. Glassload is in the Applications folder inside your home folder (~/Applications). If it won't open: right-click → Open",
    'Шрифтов: {}. Перезапусти Premiere и After Effects': 'Fonts installed: {}. Restart Premiere and After Effects',
    'Заново поставлено: {}': 'Reinstalled: {}', 'Нечего переставлять': 'Nothing to reinstall', 'Не вышло, прежняя версия на месте: {}': 'Failed, the previous version is still in place: {}',
    'Не найден After Effects 2025 или новее': "Couldn't find After Effects 2025 or newer",
    'Нет {} для Mac в этой сборке': 'No Mac version of {} in this build',
    'Не встало в папку After Effects: нажми ещё раз и введи пароль Mac в запросе': "Couldn't copy it into the After Effects folder: click again and enter your Mac password when asked",
    'Закрой After Effects и нажми ещё раз: файл эффекта занят': 'Close After Effects and click again: the effect file is in use',
    'Нужно разрешение Windows: нажми «Да» в запросе и попробуй ещё раз': 'Windows needs your permission: click "Yes" in the prompt and try again',
    'Не удалилось: нажми ещё раз и введи пароль Mac в запросе': "Couldn't remove it: click again and enter your Mac password when asked",
    'Нет такой программы': 'No such app',
    'Здесь панель работает из «второго мозга» разработчика: не трогаю': "This panel runs from the developer's own folder: leaving it alone",
    'Не скопировалось: {}': "Couldn't copy: {}", 'Закрой {} и нажми ещё раз: его файлы сейчас заняты': 'Close {} and click again: its files are in use',
    'Не встало на место: {}': "Couldn't put it in place: {}", 'Не распаковался Glassload: {}': "Couldn't unpack Glassload: {}", 'Не распаковался {}, прежняя версия осталась на месте: {}': "Couldn't unpack {}, the previous version is still in place: {}",
    'Запреты сети KE Snitch не сняты: нажми «Удалить» ещё раз и ответь «Да» на запрос Windows': 'KE Snitch network blocks were not removed: click Remove again and answer Yes to the Windows prompt',
    'Сначала поставь {}': 'Install {} first',
    'Нет Claude Code и Codex: сначала поставь нейросеть (строки выше) или возьми «Промпт» и «Сам»': 'No Claude Code or Codex yet: install one (rows above) or use "Prompt" or "By hand"',
    'Нужен вход: нажми «Войти»': 'You need to sign in: click "Sign in"',
    'Обновление на месте недоступно: скачай свежий KE Studio': "Can't update in place: download a fresh KE Studio",
    'Не получилось обновить на месте ({}): скачай свежий KE Studio': "Couldn't update in place ({}): download a fresh KE Studio",
    // cloud.js
    'в архиве не программа': "the archive isn't the app", 'Защищённый запуск недоступен; прямой запуск запрещён.': "Protected launch isn't available, so direct launch is blocked.",
    'Странное имя файла в каталоге': 'Odd file name in the catalog', 'Не скачалось ({}). Проверь интернет и нажми ещё раз': 'Download failed ({}). Check your internet and click again',
    'Файл больше, чем в каталоге: не ставлю': 'The file is bigger than the catalog says: not installing',
    'Файл не сошёлся с каталогом (скачался не полностью или подменён): не ставлю': "The file doesn't match the catalog (incomplete or tampered with): not installing",
    'Не распаковалось: {}': "Couldn't unpack: {}", 'Не скачалось: {}': 'Download failed: {}', 'Каталог не открылся ({})': "Couldn't open the catalog ({})",
    'Подпись каталога не сошлась: ничего не ставлю': "The catalog signature doesn't match: installing nothing",
    'Каталог другой версии: обнови KE Studio': 'The catalog is from a different version: update KE Studio',
    'Нет связи с облаком: проверь интернет или VPN': "Can't reach the cloud: check your internet or VPN",
    // license-core.js (ключ)
    'Ключ неполный: вставь его целиком': 'The key is incomplete: paste all of it', 'Ключ от другой версии': 'This key is for a different version',
    'Ключ не подходит': "This key doesn't work", 'На компьютере неверная дата: поставь точное время и открой снова': 'The computer date is wrong: set the correct time and open again', 'Ключ старого вида: попроси новый': 'This is an old-style key: ask for a new one',
    'Ключ от другого компьютера: пришли код этого компьютера и получи новый': "This key is for another computer: send this computer's code to get a new one",
    'Ключ отключён': 'This key has been turned off',
    'Панели ClodexCut скачиваются только с ключом Pro': 'ClodexCut panels download only with a Pro key',
    'Если облако Pro не открывается, KE Studio прямо пишет: проверь интернет или включи VPN': 'If the Pro cloud does not open, KE Studio says so: check the internet or turn on a VPN',
    'Неверная дата на компьютере больше не выглядит как «ключ не подходит»': 'A wrong computer date no longer looks like "this key doesn\'t work"',
    'Ключ после «Получить Pro через Telegram» встаёт, даже если бот ответил с задержкой': 'The key from "Get Pro via Telegram" is applied even if the bot answers late',
    'ClodexCut: ролики с длинными именами больше не ломают расшифровку': 'ClodexCut: clips with long names no longer break transcription',
    'ClodexCut для After Effects: превью стилей субтитров снова светлые, и в проектах 32 бит тоже': 'ClodexCut for After Effects: subtitle style previews are bright again, in 32-bit projects too',
    'Новые условия: что бесплатно, что Pro, сколько компьютеров и какие данные уходят': 'New terms: what is free, what is Pro, how many computers and what data is sent',
    'Ключ Pro не подошёл: проверь его в «Ключ»': "The Pro key didn't work: check it under Key",
    'С этим ключом сегодня скачивали слишком часто: попробуй завтра': 'This key has downloaded too often today: try again tomorrow',
    'Этот материал в этом месяце уже скачан 5 раз: следующий раз можно с 1-го числа': 'This material has been downloaded 5 times this month: you can download it again from the 1st',
    'Облако Pro не открывается: проверь интернет или включи VPN и нажми ещё раз': "The Pro cloud won't open: check your internet or turn on a VPN and click again",
    'Вместо файла пришла страница: сеть или VPN режет адрес. Проверь интернет и нажми ещё раз': 'A web page came instead of the file: your network or VPN is blocking the address. Check your internet and click again',
    'Облако Pro сейчас не отвечает: попробуй через несколько минут': "The Pro cloud isn't responding right now: try again in a few minutes",
    'Срок ключа вышел: продли подписку и получи новый ключ': 'The key has expired: renew the subscription and get a new key',
    // platform.js netReport (связь с нейросетью)
    'Связь с сервером {} есть, но соединение оборвалось. Нажми ещё раз. Если повторится: перезапусти VPN и пришли файл {}': 'The {} server is reachable, but the connection dropped. Click again. If it happens again, restart your VPN and send the file {}',
    'Нет связи с {}: программа не достаёт до {}. Включи VPN (или смени в нём сервер) и нажми ещё раз. Подробности: {}': "Can't reach {}: the app can't get to {}. Turn on your VPN (or switch its server) and click again. Details: {}",
    'Нет связи с {}: программа не достаёт до {}. Включи VPN и нажми ещё раз': "Can't reach {}: the app can't get to {}. Turn on your VPN and click again",
    // ---- «Настройка» ----
    'Мозг панелей': 'The AI behind the panels', 'Скоро': 'Soon', 'В разработке, скоро можно будет подключить': 'In the works, you can connect it soon','Нет': 'Missing', 'Есть': 'Installed', 'Нужен вход': 'Sign-in needed', 'Нет связи': 'No connection',
    'Связь есть': 'Connected', 'Вошёл': 'Signed in', 'Поставить': 'Install', 'Сам': 'By hand', 'Войти': 'Sign in', 'Связь': 'Test', 'Сменить': 'Switch',
    'Инструменты': 'Tools', 'Для субтитров, пауз и зумов': 'For subtitles, pauses and zooms', '{} из {}': '{} of {}', 'Проверяю': 'Checking',
    'Связь панели с нейросетью': 'Connects the panel to the AI', 'Нарезка, паузы и зумы': 'Cuts, pauses and zooms', 'Звук и видео роликов': 'Audio and video processing',
    'Пакеты Python': 'Python packages', 'Не хватает: {}': 'Missing: {}', 'Модель Whisper': 'Whisper model', 'Распознавание речи, около 3 ГБ': 'Speech recognition, about 3 GB',
    'Нейросетью': 'With AI', 'Поставит всё сама': 'Installs everything for you', 'Промпт': 'Prompt',
    'Скопировать для своей нейросети': 'Copy it for your own AI', 'Команды по шагам': 'Step-by-step commands', 'Сначала поставь Claude Code или Codex': 'Install Claude Code or Codex first',
    'Шрифты': 'Fonts', 'Для стилей субтитров': 'For subtitle styles',
    'Вид': 'Look', 'Темы и значок': 'Themes and icon', 'В KE Studio Pro': 'In KE Studio Pro', 'Только в KE Studio Pro': 'KE Studio Pro only', 'Нужен ключ KE Studio Pro': 'Needs a KE Studio Pro key', 'Тема, значок и надпись KE Studio Pro': 'Theme, icon and the KE Studio Pro badge',
    'Тема': 'Theme', 'Значок': 'Icon', 'Надпись': 'Badge', 'Свой текст': 'Custom text', 'вместо «Pro», до 12 знаков, в выбранном виде': 'instead of "Pro", up to 12 characters, in the chosen style',
    'Тема «{}»': 'Theme "{}"', 'Значок «{}»': 'Icon "{}"', 'Надпись «{}»': 'Badge "{}"',
    'Тёмная': 'Dark', 'Графит': 'Graphite', 'Синяя': 'Blue', 'Светлая': 'Light', 'Розовая': 'Pink',
    'Тёмный': 'Dark', 'Синий': 'Blue', 'Светлый': 'Light', 'Розовый': 'Pink',
    'Титан': 'Titanium', 'Золото': 'Gold', 'Тихая': 'Quiet', 'Метка': 'Tag', 'Без': 'None',
    'Показать список': 'Show list', 'Скрыть список': 'Hide list',
    'Язык': 'Language', 'Язык окна KE Studio': 'App language',
    'Ключ': 'Key', 'Полный доступ: KE Studio Pro': 'Full access: KE Studio Pro', 'Активен': 'Active', 'Доступ к продуктам': 'Access to the products', 'Нужен': 'Needed', 'Ввести': 'Enter',
    'последняя версия': 'latest version', 'обновления проверить не удалось': "couldn't check for updates", 'Уже идёт установка или удаление: подожди, пока закончится': 'Already installing or removing: wait until it finishes', 'Обновить до новой версии': 'Update to the new version', 'Скачать новую версию': 'Download the new version', 'что нового': "what's new",
    'Код этого компьютера:': "This computer's code:", 'Нажми, чтобы скопировать': 'Click to copy',
    'Вставь ключ CLDX-…': 'Paste your CLDX-… key',
    'Получить Pro через Telegram': 'Get Pro via Telegram', 'Получить Pro': 'Get Pro', 'Telegram → оплата → ключ встанет сам': 'Telegram → payment → the key sets itself', 'У меня есть ключ': 'I have a key', 'или вставь ключ вручную': 'or paste the key by hand', 'Жду ключ из Telegram…': 'Waiting for the key from Telegram…',
    'Вход через Telegram пока не подключён: вставь ключ вручную': "Telegram sign-in isn't set up yet: paste the key by hand",
    'У тебя уже действует ключ Pro: входить через Telegram не нужно': 'You already have an active Pro key: no need to sign in with Telegram',
    'Ты пока не в приватке KE PRIVATE. Оформи подписку: ключ встанет сам, просто открой KE Studio': "You're not in KE PRIVATE yet. Subscribe and the key will arrive by itself: just open KE Studio", 'Ключ пока не пришёл. Когда бот его выдаст, он встанет сам: просто открой KE Studio': "The key hasn't arrived yet. Once the bot issues it, it sets itself: just open KE Studio", 'Активировать': 'Activate', 'Ключ открывает полный доступ к продуктам KE Studio': 'The key unlocks full access to KE Studio products', 'Ключ принят': 'Key accepted', 'Код скопирован': 'Code copied',
    'Поставить самому · {}': 'Install by hand · {}', '{}: выполняй команды по порядку, сверху вниз.': '{}: run the commands in order, top to bottom.',
    'Скопировать': 'Copy', 'Скопировано': 'Copied',
    'В конце закрой и снова открой Premiere Pro или After Effects и нажми здесь «Проверить обновления».': 'When you\'re done, close and reopen Premiere Pro or After Effects, then click "Check for updates" here.',
    'Открыл терминал: ставлю всё по шагам. Спросит пароль от компьютера или разрешение: подтверди сам. Когда закончит, список обновится сам': 'Opened a terminal: installing step by step. If it asks for your computer password or permission, confirm it yourself. When it finishes, the list refreshes by itself',
    // 23.11: подсказка над «Нейросетью» (чистовой отчёт Codex с Mac: человек не знал, что откроется терминал, спросят пароль и скачается 3 ГБ)
    'Откроется Терминал и поставит инструменты для панелей. Mac может попросить пароль администратора': 'Terminal will open and install the tools for the panels. Your Mac may ask for the administrator password',
    'Откроется окно команд и поставит инструменты для панелей. Windows может спросить разрешение': 'A command window will open and install the tools for the panels. Windows may ask for permission',
    'Модель для распознавания речи займёт около 3 ГБ': 'The speech recognition model takes about 3 GB',
    'Идёт установка в терминале. Если он ждёт пароль или ответ «y», ответь там. Модель качается долго, бывает до часа': 'Installing in the terminal. If it waits for a password or a "y", answer there. The model takes a while to download, sometimes up to an hour',
    'Не получилось: {}. Нажми «Нейросетью» ещё раз': 'Failed: {}. Click With AI again',
    'Все 5 инструментов готовы': 'All 5 tools are ready',
    '«Настройка»: блок «Шрифты панели» просто показывает, какие шрифты используются, без «Есть» и «Нет»': 'Settings: the Panel fonts block just lists the fonts in use, without Installed or Missing',
    'Mac: кнопка «Нейросетью» больше не ставит заново то, что уже стоит': 'Mac: the With AI button no longer reinstalls what is already installed',
    'ClodexCut: нейросеть в панели больше не зовёт тебя чужим именем': 'ClodexCut: the AI in the panel no longer calls you by someone else\'s name',
    'ClodexCut: подсказки и сообщения без лишних имён, архив панели After Effects стал легче': 'ClodexCut: hints and messages without stray names, the After Effects panel archive is lighter',
    'ClodexCut: условия лицензии лежат в папке панели, ключ проверяется при каждом запуске': 'ClodexCut: license terms are in the panel folder, the key is checked on every launch',
    'KE Glow: край свечения уходит в фон плавно, как у Deep Glow, без видимого овала вокруг текста': 'KE Glow: the glow edge now fades smoothly into the background, like Deep Glow, with no visible oval around text',
    'ClodexCut: карточки, шаги и пункты меню переносятся при любом масштабе панели, в том числе на Mac': 'ClodexCut: cards, steps and menu items can be moved at any panel scale, including on Mac',
    'After Effects: «Покачивание» снова включается и выключается, старые ползунки убираются сами': 'After Effects: Drift turns on and off again, old sliders are removed automatically',
    '«Графика» в Premiere работает у всех: Remotion ставится в «Настройке» → «Инструменты»': 'Graphics in Premiere works for everyone: Remotion installs from Setup → Tools',
    'В «Настройке» список платных шрифтов: видно, какие стоят, ставишь их сам': 'Setup lists the paid fonts: you can see which are installed, you install them yourself',
    'Все 6 инструментов готовы': 'All 6 tools are ready', 'Платные, в комплект не входят: ставишь сам. Без них графика и стили берут похожий шрифт из системы': 'Paid, not included: you install them yourself. Without them, graphics and styles use a similar system font', 'Именно в эту папку: панель ищет его там. Проверка: вторая команда печатает путь к браузеру': 'Into this exact folder: the panel looks for it there. Check: the second command prints the browser path', 'Remotion для «Графики» в Premiere': 'Remotion for Graphics in Premiere', 'Графика в Premiere': 'Graphics in Premiere', 'Мои шрифты': 'My fonts', 'Шрифты панели': 'Panel fonts', 'Используются в графике и стилях. Платные, в комплект не входят: без них берётся похожий шрифт из системы': 'Used in graphics and styles. Paid, not included: without them a similar system font is used', 'Платные, ставишь сам': 'Paid, you install them yourself',
    // 30.11: «Шрифты панели» со всеми шрифтами и кнопкой «Установить все бесплатные»
    'Бесплатные ставятся вместе с панелью. Без остальных берётся похожий шрифт из системы': 'Free fonts install with the panel. Without the others, a similar system font is used',
    'Установить все бесплатные': 'Install all free fonts', 'бесплатный': 'free', 'скачать самому': 'download yourself', 'платный': 'paid', 'есть на Mac': 'built into Mac',
    'Стиль «KE Studio 1», стили текста в AE': 'Style «KE Studio 1», text styles in AE', 'Стиль «KE Studio 2», стили текста в AE': 'Style «KE Studio 2», text styles in AE',
    'Стиль «KE Studio 3»': 'Style «KE Studio 3»', 'Стиль «KE Studio 4»': 'Style «KE Studio 4»', 'Графика в After Effects': 'Graphics in After Effects',
    'Стили текста в AE': 'Text styles in AE', 'Графика в Premiere и AE': 'Graphics in Premiere and AE',
    'Бесплатные шрифты поставлены: {}. Перезапусти Premiere и After Effects': 'Free fonts installed: {}. Restart Premiere and After Effects',
    'Бесплатные шрифты уже стоят': 'Free fonts are already installed', 'Шрифты не поставились: {}': 'The fonts did not install: {}',
    '«Настройка» → «Инструменты»: все шрифты панелей списком, бесплатные ставятся вместе с панелью и кнопкой «Установить все бесплатные»': 'Setup → Tools: all panel fonts in one list; free fonts install with the panel and with an “Install all free fonts” button',
    'Стили субтитров': 'Subtitle styles', 'В комплект не входят. Без них графика и стили берут похожий шрифт из системы': "Not included. Without them, graphics and styles use a similar system font",
    'Установка уже идёт в терминале. Начать заново? Если терминал закрыт, нажми «ОК»': 'Installation is already running in the terminal. Start over? If the terminal is closed, click OK',
    // 23.11: «что нового» 17 (Glassload), строки из news.js
    'Glassload снова качает папки и файлы с Google Диска, если интернет у тебя через VPN: программа сама находит рабочий прокси VPN. Каждый файл качается целиком, без архивов': 'Glassload downloads Google Drive folders and files again when your internet goes through a VPN: the app finds the working VPN proxy by itself. Every file downloads whole, without archives',
    'Glassload снова открывается после установки (раньше на части компьютеров не запускался)': 'Glassload opens again after installing (before, it did not start on some computers)',
    'Новый значок Glassload: бриллиант, уходящий в сапфир': 'New Glassload icon: a diamond fading into sapphire',
    'Промпт скопирован. Вставь его в свою нейросеть (Claude, ChatGPT, Codex, любую): она поставит всё сама или проведёт по шагам': 'Prompt copied. Paste it into your AI (Claude, ChatGPT, Codex, any of them): it will install everything or walk you through it',
    'Открыл официальную страницу установки': 'Opened the official install page',
    'Открыл терминал с официальным установщиком. Когда закончит, нажми «Проверить обновления»': 'Opened a terminal with the official installer. When it finishes, click "Check for updates"',
    'Спрашиваю {}, это до двух минут': 'Asking {}, this can take up to two minutes', '{} ответил: связь есть': '{} replied: connected',
    'Обновляю…': 'Updating…', 'Перезапускаюсь…': 'Restarting…',
    'Удалить все продукты KE Studio и поставить заново? Ключ и твои стили сохранятся.': 'Remove all KE Studio products and install them again? Your key and styles stay.',
    // ---- подробности продукта, «Знакомство» (live.js, tour.js, fxdemo.js) ----
    'Закрыть подробности': 'Close details', 'Короткий показ: за что отвечают главные инструменты': 'A quick tour of the main tools', 'Знакомство': 'Tour', 'Стоп': 'Stop',
    'Дальше': 'Next', 'Назад': 'Back', 'Закончить': 'Finish', 'Эффект': 'Effect', 'Показать всё': 'Show all', 'Показать всё по порядку': 'Show everything in order',
    'Нейропомощник для монтажа': 'AI editing assistant', 'Инструменты и графика с нейросетью': 'Tools and graphics made with AI', 'Качает почти всё по ссылке': 'Downloads almost anything from a link',
    'Это настоящая панель: нажимай что угодно. Задачи в показе никуда не уходят': 'This is the real panel: click anything. Nothing you send here leaves the preview',
    'Это настоящая панель: вкладки, меню и настройки работают. Задачи в показе никуда не уходят': 'This is the real panel: tabs, menus and settings all work. Nothing you send here leaves the preview',
    'Это настоящее окно Glassload: вставь ссылку и нажми «Найти файлы». В показе ничего не скачивается': 'This is the real Glassload window: paste a link and click «Найти файлы» (Find files). Nothing downloads in the preview',
    'Чат с нейросетью': 'Chat with the AI', 'Скажи голосом или напиши, что сделать или поправить: она сделает прямо в {}': 'Say it or type what to do or fix: the AI does it right in {}',
    'Под себя': 'Make it yours', 'Язык, размер, мозг Claude или Codex. Лишнее убрать, порядок поменять': "Language, size, Claude or Codex as the brain. Hide what you don't need, reorder the rest",
    'Свой цвет панели': 'Your panel color', 'Роза, Рубин, Лазурь и ещё семь цветов или свой. Тут же масштаб и профили': 'Rose, Ruby, Azure and seven more colors, or your own. Scale and profiles are here too',
    'Этот ролик': 'This video', 'Монтаж в открытой секвенции, она подписана ниже: «{}»': 'Edits the open sequence, named below: "{}"',
    'Монтаж в секвенции, открытой на таймлайне: она подписана ниже': 'Edits the sequence open on the timeline, named below',
    'Все открытые': 'All open', 'По очереди каждая секвенция во всех открытых проектах': 'Every sequence in every open project, one after another',
    'Выбрать нужные': 'Pick the ones you need', 'Потяни «Все открытые» влево: откроется список секвенций': 'Drag "All open" to the left to see the list of sequences',
    'Свой порядок': 'Your order', 'Зажми плитку на 2 секунды и перетащи: шаги встанут в твоём порядке': 'Hold a tile for 2 seconds and drag it: the steps line up in your order',
    // выпуск 22
    'В KE Studio и ClodexCut добавлены условия лицензии: ключ личный и привязан к одному компьютеру': 'KE Studio and ClodexCut now include license terms: a key is personal and bound to one computer',
    'ClodexCut для After Effects, «Инструменты»: Баунс (перелёт и отскок для позиции, масштаба, поворота), новый счётчик и жидкое стекло с формой и оттенком': 'ClodexCut for After Effects, Tools: Bounce (overshoot and bounce for position, scale, rotation), a new counter and liquid glass with shape and tone',
    'Ещё шесть инструментов: нуль-родитель, обрезать слой по ключам, круглые концы обводок, нули из пути, разбить текст на буквы, слова и строки, покачивание': 'Six more tools: null parent, trim layer to keys, round stroke caps, nulls from path, split text into letters, words and lines, drift',
    'У новых кнопок предпоказ при наведении: видно, что сделает баунс, разбивка текста, стекло и повтор анимации': 'New buttons preview on hover: see what bounce, text split, glass and loops will do',
    'Знакомство стало плавнее: подсветка идёт за панелью без рывков, нажатия видно, кнопка «Запустить» отзывается': 'The tour is smoother: the highlight follows the panel without jumps, clicks are visible, the Run button responds',
    'В знакомстве показано, как собрать свой стиль панели из двух цветов': 'The tour shows how to build your own panel style from two colors',
    'ClodexCut для After Effects: скрыл карточку в «Инструментах», остальные растут и занимают место без пустот': 'ClodexCut for After Effects: hide a card in Tools and the rest grow to fill the space',
    'KE Snitch на Mac: вернулась кнопка «Вид», а в знакомстве видны все кнопки окна, как на Windows': 'KE Snitch on Mac: the Look button is back, and the tour shows all window buttons, like on Windows',
    'KE Snitch: переключатель больше не сдвигается, пока Windows спрашивает подтверждение': 'KE Snitch: the switch no longer shifts while Windows asks for confirmation',
    'Вкладка стала ровнее: карточки без пустот, края на одной линии, текст в кнопках чётче и по центру, сообщения больше не сдвигают инструменты': 'A cleaner tab: no empty gaps, aligned edges, crisper centred button text, messages no longer shift the tools',
    // выпуск 21
    'ClodexCut для Premiere Pro и After Effects теперь ставится с ключом KE Studio Pro. Без ключа можно посмотреть предпоказ и знакомство': 'ClodexCut for Premiere Pro and After Effects now installs with a KE Studio Pro key. Without a key you can still try the preview and the tour',
    'Новое окно ввода ключа: ключ сам раскладывается по группам и показывает, вставлен ли он целиком': 'A new key window: the key splits into groups by itself and shows whether it was pasted in full',
    // выпуск 20
    'На Маке перетаскивание плиток и карточек в ClodexCut теперь правда работает: проверено на живом Маке в Premiere и After Effects': 'On Mac, dragging ClodexCut tiles and cards now really works: checked on a real Mac in Premiere and After Effects',
    // выпуск 19
    'На Маке плитки и карточки в ClodexCut снова перетаскиваются мышью и тачпадом, в Premiere и After Effects': 'On Mac, ClodexCut tiles and cards can be dragged again with a mouse or trackpad, in Premiere and After Effects', 'В знакомстве с Premiere показано, как переставить шаги: зажми плитку и перетащи': 'The Premiere tour now shows how to reorder the steps: hold a tile and drag it',
    // выпуск 18
    '«Знакомство» с ClodexCut для Premiere переделано: пять шагов вместо одиннадцати, одна область на шаг, подсказка прямо под действием, курсор больше не прячется под карточкой': 'The ClodexCut for Premiere tour is rebuilt: five steps instead of eleven, one area per step, the hint right under the action, the cursor no longer hides under the card', 'KE Snitch и Glassload теперь показывают себя так же: курсор сам ищет, печатает и нажимает': 'KE Snitch and Glassload now show themselves the same way: the cursor searches, types and clicks by itself', 'Знакомство не съезжает, если во время показа менять окно, а в After Effects переставленные плитки остаются там, куда их поставили': 'The tour stays in place if you resize the window during it, and in After Effects the tiles you rearranged stay where you put them', 'Подсказки на кнопках панели Premiere стали короче: одна строка вместо инструкции': 'Button hints in the Premiere panel are shorter: one line instead of instructions',
    // 23.11 «Знакомство»: одна область на шаг (Premiere, Glassload, KE Snitch)
    'Какие ролики монтировать': 'Which videos to edit', 'Этот ролик, все открытые или потяни влево и отметь нужные': 'This video, all open ones, or drag left and check the ones you need', 'Черновой монтаж в одну кнопку': 'Rough cut in one click', 'Отметь шаги и стиль субтитров, нажми «Запустить»: панель смонтирует сама': 'Check the steps and subtitle style, press Run: the panel edits it for you', 'Ролик или субтитры: панель найдёт ошибки, а ты отметишь исправленные': 'Video or subtitles: the panel finds the mistakes, you mark the fixed ones', 'Готовый цвет или свой из двух цветов, масштаб, свои папки и мозг Claude или Codex': 'A ready color or your own from two colors, scale, your folders and the Claude or Codex brain', 'Вставь ссылку': 'Paste a link', 'YouTube, Instagram, облака и сайты. Выбери видео или звук и нажми «Найти файлы»': 'YouTube, Instagram, clouds and sites. Pick video or audio and press «Найти файлы»', 'Скачай и забери': 'Download and grab it', 'Качает в несколько потоков, даже огромные папки. Готовое ждёт во вкладке «Готово»': 'Downloads in parallel, even huge folders. Finished files wait in the «Готово» tab', 'Найди и запрети': 'Find and block', 'Найди программу и включи переключатель: она больше не выходит в интернет': 'Find the app and flip the switch: it no longer goes online',
    'Отметь нужные': 'Tick the ones you want', 'Галочкой отметь, какие монтировать. Потянешь вправо: снова все открытые': 'Tick the ones to edit. Drag right to go back to all open',
    'Черновой монтаж по шагам': 'Rough cut, step by step', 'Отметь, что сделать с роликом: паузы, дубли, субтитры, зумы, музыка': 'Pick what to do with the video: pauses, takes, subtitles, zooms, music',
    'Субтитры в твоём стиле': 'Subtitles in your style', 'Выбери стиль: по нему панель делит текст на строки и ставит субтитры': 'Pick a style: the panel splits the text into lines and places the subtitles to match',
    'Наведи на кнопку, чтобы узнать, что она делает. Отметь нужные шаги.': 'Hover over a button to see what it does. Select the steps you need.',
    'Выбери стиль Premiere. По его шрифту панель рассчитает разбивку на строки.': 'Choose a Premiere style. The panel uses its font to calculate line breaks.',
    'Выбери ролик или субтитры. Здесь на примере ролика показано, как отметить замечание исправленным.': 'Choose video or subtitles. The video example shows how to mark an issue as resolved.',
    'Одна кнопка': 'One button', 'Нажми «Запустить»: дальше панель режет и собирает ролик в Premiere сама': 'Click "Run": the panel cuts and assembles the video in Premiere on its own',
    'Проверка перед сдачей': 'Check before you deliver', 'Найдёт спорные резы, дыры между кусками и ошибки в субтитрах': 'Finds questionable cuts, gaps between clips and subtitle mistakes',
    'Субтитры': 'Subtitles', 'Текст со звука сам встанет в композицию. Выбери готовый стиль или собери свой': 'Text from the audio lands in your comp by itself. Pick a ready style or build your own',
    'Референс': 'Reference', 'Брось кадр или ролик, который нравится: панель повторит графику, а если нужно, и анимацию': 'Drop in a frame or clip you like: the panel recreates the graphics, and the animation too if you want',
    'Перетащи кадр в панель. Посмотри, как его графика оживает в After Effects.': 'Drop a frame into the panel. Watch its graphics come to life in After Effects.',
    'Меняй размер, расстояние между буквами, высоту и свечение субтитров. Смотри результат в превью.': 'Adjust subtitle size, letter spacing, vertical position and glow. See the changes in the preview.',
    'Выбери цвет панели и подложку карточек. Или собери свой стиль из двух цветов.': 'Choose a panel color and a card background. Or build your own style from two colors.',
    'Настроить инструменты': 'Customize tools', 'Скрой лишнее глазком. Зажми карточку и перетащи на новое место.': 'Hide a tool with the eye button. Hold a card and drag it into place.',
    'Рутина в один клик': 'Routine work in one click', 'Наведи на инструмент, чтобы увидеть, что он делает. Кликни по числу, чтобы проиграть счётчик.': 'Hover over a tool to preview what it does. Click the number to play the counter.',
    'Просто вставь ссылку': 'Just paste a link', 'YouTube, Instagram, TikTok, облака и сайты: видео, отдельный файл или целая папка': 'YouTube, Instagram, TikTok, cloud drives and websites: a video, a single file or a whole folder',
    'Что скачать': 'What to download', 'Видео в лучшем качестве или только звук в WAV': 'Video in the best quality or audio only as WAV',
    'Найти файлы': 'Find files', 'Покажет всё, что лежит по ссылке: отметишь нужное и скачаешь': 'Shows everything behind the link: tick what you need and download it',
    'Загрузки и готовое': 'Downloads and finished', 'Качает в несколько потоков, даже огромные папки. Скорость и сколько осталось видно сразу': 'Downloads in parallel, even huge folders. Speed and time left are right there',
    'Куда сохранять': 'Where to save', 'Своя папка для видео, звука и рефов. Готовые файлы ждут во вкладке «Готово»': 'Separate folders for video, audio and references. Finished files wait in the «Готово» (Done) tab',
    'Ставится из KE Studio одной кнопкой': 'Installs from KE Studio in one click', 'Тяни и смотри на кадр': 'Drag it and watch the frame',
    'До и после': 'Before and after', 'Выключи эффект и сравни с исходником': 'Turn the effect off and compare with the original',
    '{}. Это показ принципа: в After Effects считает сам эффект': '{}. This is a preview: the real effect renders in After Effects',
    'Мягкое свечение для текста и графики': 'Soft glow for text and graphics', 'Покрути ручки: свет растёт и окрашивается, как в After Effects': 'Turn the knobs: the light grows and takes on color, just like in After Effects',
    'Как далеко уходит свет: мало, и светятся только края букв, много, и свет заливает всё вокруг': 'How far the light spreads: low, and only the letter edges glow; high, and the light floods everything around',
    'Сила света: от лёгкой дымки до яркого сияния': 'Light strength: from a soft haze to a bright glow',
    'Насколько свет окрашен: у букв в Color (тёплый), по краю в Color Outer (оранжевый). 0 %: белый свет. Цвета меняются в группе Tint': 'How colored the light is: Color near the letters (warm), Color Outer at the edge (orange). 0 %: white light. Change the colors in the Tint group',
    'Длинная мягкая тень': 'Long soft shadow', 'Направление, длина и мягкость: тень тянется от каждой буквы': 'Direction, length and softness: the shadow trails from every letter',
    'Откуда светит свет: тень уходит в обратную сторону': 'Where the light comes from: the shadow falls the other way',
    'Длина тени: от короткой подложки до длинного шлейфа': 'Shadow length: from a short drop to a long trail',
    'Мягкость: резкий край, как от солнца, или мягкий, как от окна': 'Softness: a hard edge like sunlight, or a soft one like window light',
    'Насколько тень плотная у самих букв': 'How dense the shadow is right at the letters',
    'Насколько плотная тень на конце: 0 %, и она тает к краю, больше, и тянется ровной полосой': 'How dense the shadow is at the end: at 0 % it fades out, higher and it stays an even band',
    'Виньетка: форма, мягкий край, цвет': 'Vignette: shape, soft edge, color', 'Затемни края и собери взгляд в центре кадра': 'Darken the edges and pull the eye to the center',
    'Сила: насколько темнеют края кадра': 'Strength: how dark the frame edges get',
    'Размер светлого центра: маленький собирает взгляд в точку, большой темнит только углы': 'Size of the bright center: small pulls the eye to one point, large darkens only the corners',
    'Переход: чёткая граница или плавное затемнение': 'Falloff: a crisp edge or a smooth fade', 'Форма: от овала к прямоугольнику по кадру': 'Shape: from an oval to a rectangle that fits the frame',
    // ---- сводка обновлений (news.js): у каждой новой строки должен быть перевод, иначе test/i18n.test.js не пройдёт ----
    'Кнопка «Нейросетью» снова ставит инструменты: Node, Python, ffmpeg, пакеты и модель Whisper ставятся по шагам сами, нейросеть подключается, только если шаг не прошёл. Работает и без нейросети': 'The With AI button installs the tools again: Node, Python, ffmpeg, the packages and the Whisper model install step by step on their own, and the AI only steps in if a step fails. It works without an AI too',
    'Установка Codex больше не обрывается на вопросе «Start Codex now?», а «Готово» пишется только когда всё правда поставилось': 'Installing Codex no longer breaks at the "Start Codex now?" question, and "Done" only shows when everything really installed',
    'Недокачанная модель распознавания речи больше не считается установленной': 'A half-downloaded speech recognition model no longer counts as installed',
    'В панелях везде одно имя ClodexCut, от выбранной нейросети меняется только значок': 'The panels are called ClodexCut everywhere, and only the icon changes with the AI you pick',
    'KE Studio на английском: язык берётся из системы, сменить можно в «Настройке» → «Язык»': 'KE Studio in English: it follows your system language, and you can switch it in Setup → Language',
    'ClodexCut для Premiere: кнопка «Синхрон». Выдели в окне Project видео и отдельные записи голоса, нажми: панель сама найдёт по звуку, что к чему, и соберёт секвенции в синхроне': 'ClodexCut for Premiere: a new Sync button. Select the videos and separate voice recordings in the Project panel and click it: the panel matches them by sound and builds synced sequences',
    'Сейф-зона Reels растягивается под размер кадра: в 4K больше не маленькая посередине': 'The Reels safe zone now scales to the frame size: no more tiny box in the middle of a 4K frame',
    'Mac: после сейф-зоны, вотермарки и стиля субтитров панель возвращается вперёд, а не остаётся на вкладке Project (нужен «Универсальный доступ» для Premiere)': 'Mac: after the safe zone, watermark or subtitle style, the panel comes back to the front instead of staying behind the Project tab (Premiere needs Accessibility access)',
    'ClodexCut для After Effects больше не рисует превью стилей в твоём проекте: стили берутся готовыми, композиции «_ClodexCut превью» убираются сами': 'ClodexCut for After Effects no longer renders style previews inside your project: the styles come ready-made, and the old preview comps clean themselves up',
    'Mac: выбранный значок записывается в саму программу, а не только в Dock, пока она открыта': 'Mac: the icon you pick is written into the app itself, not just the Dock while it runs',
    'Запуск без тёмного моргания на светлых и цветных темах, окно сразу открывается в цвете темы': 'No dark flash on launch with light and color themes: the window opens in your theme color right away',
    '«Знакомство» с эффектами показывает каждую ручку и объясняет, что она делает. KE Glow в показе с ручками как в After Effects': 'The effects tour shows every knob and explains what it does. KE Glow in the preview has the same knobs as in After Effects',
    '«Знакомство» ClodexCut: курсор сам нажимает разделы, видно, куда перешли': 'ClodexCut tour: a cursor clicks through the sections, so you see where you went',
    'Windows: KE Studio снова запускается (раньше у части компьютеров закрывался сразу после заставки)': 'Windows: KE Studio starts again (on some computers it used to close right after the splash screen)',
    'KE Studio Pro: выбранный значок такого же размера, как обычный, и остаётся на ярлыках после закрытия программы': 'KE Studio Pro: the icon you pick is the same size as the regular one and stays on your shortcuts after you close the app',
    'Mac: выбранный значок ставится и самой программе, а не только в Dock, пока она открыта': 'Mac: the icon you pick goes on the app itself, not just the Dock while it runs',
    'KE Studio Pro: значок «Светлый» теперь правда светлый, «Синяя» тема стала сапфировой, «Графит» холодным стальным': 'KE Studio Pro: the Light icon is actually light now, the Blue theme is sapphire and Graphite is a cool steel',
    '«Инструменты» и «Вид» в «Настройке» сворачиваются: нажми на иконку или название строки': 'Tools and Look in Setup now collapse: click the icon or the row name',
    'KE Studio Pro: выбранный значок ставится и на ярлык на рабочем столе, в «Пуске» и на панели задач (Windows)': 'KE Studio Pro: the icon you pick also goes on the desktop, Start menu and taskbar shortcuts (Windows)',
    'С активным ключом в «Настройке» написано «KE Studio Pro»': 'With an active key, Setup says "KE Studio Pro"',
    'KE Studio Pro: надпись «Pro» можно сменить: Титан, Золото, Тихая, Метка, без неё или свой текст': 'KE Studio Pro: you can change the "Pro" badge: Titanium, Gold, Quiet, Tag, none or your own text',
    'KE Studio Pro: с активным ключом в шапке титановое «Pro» и графитовый значок': 'KE Studio Pro: with an active key the header shows a titanium "Pro" and a graphite icon',
    'В Pro можно сменить вид: пять тем (Тёмная, Графит, Синяя, Светлая, Розовая) и четыре значка, в «Настройке» → «Вид»': 'In Pro you can change the look: five themes (Dark, Graphite, Blue, Light, Pink) and four icons, in Setup → Look',
    'Знакомство с эффектами: кадр не закрыт карточкой и не затемнён, видно, как ручки меняют картинку': 'Effects tour: the card no longer covers or darkens the frame, so you see how the knobs change the picture',
    'Шаги знакомства сменяются ровно и без пауз': 'Tour steps change smoothly, without pauses',
    'На Mac снова видно живой предпоказ ClodexCut для Premiere Pro, After Effects и Glassload': 'On Mac the live previews of ClodexCut for Premiere Pro, After Effects and Glassload show up again',
    '«Знакомство» в ClodexCut для Premiere Pro объясняет «Этот ролик» и «Все открытые» и показывает, как свайпом выбрать нужные секвенции': 'The ClodexCut for Premiere Pro tour explains "This video" and "All open" and shows how to swipe to pick sequences',
    '«Знакомство» показывает, как сменить цвет панели: Роза, Рубин, Лазурь и другие': 'The tour shows how to change the panel color: Rose, Ruby, Azure and more',
    '«Знакомство» начинается сразу, без мигания панели': 'The tour starts right away, without the panel flashing',
    'Кнопка «Знакомство» в каждом продукте: короткий показ, за что отвечают главные инструменты': 'A Tour button in every product: a quick look at what the main tools do',
    'Glassload в предпоказе теперь живой: вставь ссылку и посмотри, как он находит и качает': 'Glassload in the preview is live now: paste a link and watch it find and download',
    'ClodexCut: «Мельче» и «Крупнее» больше не прячут меню, «Настроить» в After Effects справа': 'ClodexCut: Smaller and Larger no longer hide the menu, Customize in After Effects is on the right',
    'Внизу «Проверить обновления»: пока идёт проверка, видно, что она идёт': '"Check for updates" at the bottom: you can see when a check is running',
    'Предпоказы в окне с ровным полем, в чате подсказка «напиши привет», окно KE Studio посередине экрана': 'Previews sit in a window with even margins, the chat suggests typing "hello", and KE Studio opens in the middle of the screen',
    'Нажми на знак KE Studio в шапке: имя раскрывается в KirillEditor Studio': 'Click the KE Studio logo in the header: the name unfolds into KirillEditor Studio',
    'Обновления проверяются сами: жать «Проверить снова» больше не нужно': 'Updates are checked automatically: no more clicking "Check again"',
    'ClodexCut для Premiere Pro здоровается при первом открытии и коротко объясняет, что за что отвечает': 'ClodexCut for Premiere Pro says hi the first time you open it and briefly explains what does what',
    'Предпоказ: на «привет» и «пока» панель отвечает тем же, показ стоит с полями со всех сторон': 'Preview: the panel answers "hello" and "bye" in kind, and the preview has margins on every side',
    'ClodexCut для After Effects: превью в подсказке больше не начинается заново, пока курсор на кнопке': 'ClodexCut for After Effects: the tooltip preview no longer restarts while your cursor is on the button',
    'В архиве для Mac только сама программа: лицензии Electron внутри неё': 'The Mac archive holds just the app: the Electron licenses are inside it',
    'Запуск стал легче: заставка начинается, когда всё загружено, фон не нагружает видеокарту в первые секунды': 'Lighter launch: the splash starts once everything is loaded, and the background spares the GPU in the first seconds',
    'Живой предпоказ ClodexCut для Premiere Pro и After Effects: всё нажимается, как в самой панели': 'Live preview of ClodexCut for Premiere Pro and After Effects: everything clicks just like in the panel',
    'Предпоказы эффектов KE Glow, KE Shadow и KE Vignette: покрути настройки и посмотри результат': 'Previews of KE Glow, KE Shadow and KE Vignette: turn the settings and see the result',
    'Сводка обновлений: это окно': 'Update notes: this window', 'Кнопка «Обновить» больше не вылезает за край карточки': 'The Update button no longer sticks out of the card',
    'KE Studio обновляется сам: кнопка «Обновить» внизу окна, скачивать заново не нужно': 'KE Studio updates itself: the Update button is at the bottom of the window, no need to download it again',
    'Инструменты ставятся тремя способами: нейросетью, готовым промптом или по шагам': 'Three ways to install the tools: with AI, with a ready prompt or step by step',
    'Проверка связи с Claude Code и Codex и понятное сообщение, если её нет': 'Connection test for Claude Code and Codex, with a clear message when there is none',
    'ClodexCut для After Effects: «Инструменты» занимают всю панель на ноутбуке': 'ClodexCut for After Effects: Tools fill the whole panel on a laptop',
    'Исправлено распознавание речи и поиск Python на Mac': 'Fixed speech recognition and finding Python on Mac',
    // ---- KE Snitch в каталоге (20.11): карточка, живой показ, знакомство, сводка ----
    'Запрет сети': 'Network block', 'Запрещает выбранной программе выходить в интернет напрямую': 'Blocks the chosen app from going online directly',
    'Запрет сети для любой программы': 'Network block for any app', 'Это настоящее окно KE Snitch: ищи, переключай, меняй вид. В показе запреты никуда не записываются': 'This is the real KE Snitch window: search, toggle, change the look. Nothing is blocked in the preview',
    'Найди программу': 'Find the app', 'Все программы компьютера в одном списке, путь под названием: версии не спутать': "All the computer's apps in one list, path under the name: versions won't get mixed up",
    'Один переключатель': 'One switch', 'Включил: программа больше не выходит в интернет. Выключил: снова выходит': 'On: the app stops going online. Off: it goes online again',
    'Все запреты на виду': 'Every block in sight', 'Вкладка «С запретом»: только то, что ты закрыл': 'The Blocked tab: only what you closed off',
    'В твоём стиле': 'In your style', 'Пять тем и пять значков, как в KE Studio': 'Five themes and five icons, like KE Studio',
    'Любая программа': 'Any app', 'Нет в списке: выбери её файл сам': 'Not in the list: pick its file yourself',
    'Готово. Ярлык KE Snitch на рабочем столе': 'Done. KE Snitch shortcut is on the desktop', 'Готово. KE Snitch в папке «Программы» твоей домашней папки (~/Applications)': 'Done. KE Snitch is in the Applications folder of your home folder (~/Applications)',
    'Новая программа KE Snitch: запрещает выбранной программе выходить в интернет, тем же переключателем запрет снимается. Бесплатно, на Windows и Mac': 'New app KE Snitch: blocks the chosen app from going online, the same switch lifts the block. Free, on Windows and Mac',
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

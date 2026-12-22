'use strict';
/* Показ KE Script в KE Studio: настоящее окно, вместо Electron заглушка window.api. Ничего не пишет на диск, нейросеть не зовёт.
   Обновлено 06.12 под сегодняшний интерфейс: проекты и «Готовые сценарии» (обложки/таблица, звёзды, статусы),
   «Мой стиль» (вкус, голос, факты о тебе, правки, отключаемые правила «Основы», замер попадания) и кружок «Попросить» («Было → Стало»).
   Метки и имена файлов всегда русские: их ищут parse.js и app.js. Знакомство ведёт live.js (PANELS.script.tour), KE_DEMO_RESET = как было. */
(function () {
  const EN = new URLSearchParams(location.search).get('lang') === 'en';
  const IDEA = EN
    ? 'A YouTube video on how I edit twice as fast with AI. What I hand over to it and what I always keep for myself'
    : 'Хочу ролик на ютуб, как я монтирую в два раза быстрее с нейросетью. Что я отдаю ей, а что всегда оставляю себе';
  const TITLE = EN ? 'Editing twice as fast with AI' : 'Монтаж в два раза быстрее с нейросетью';
  const OLD_END = EN
    ? "Speed isn't about pressing buttons faster. It's about pressing fewer of them. Tell me in the comments what you'd hand over first."
    : 'Скорость не в том, чтобы быстрее нажимать кнопки. А в том, чтобы нажимать их меньше. Напиши в комментариях, что отдал бы первым.';
  const NEW_END = EN
    ? 'Stop pressing buttons a machine can press. Hand over one boring step today, and see how much time you get back tonight.'
    : 'Перестань нажимать кнопки за машину. Отдай ей один скучный шаг сегодня, и увидишь разницу уже вечером.';
  const SCRIPT = EN ? `# ${TITLE}

**Who it's for:** editors who drown in routine and cut by hand
**Takeaway:** which tasks to give the AI today and which ones never to give
**Length:** ~8 min, ~1050 words
**Shoot:** at the desk, the editing screen behind you

## 0:00 Hook
Last week I cut a 20-minute interview in two hours. A year ago that took me a whole day. [pause] I didn't start working faster. I stopped doing what a machine does better.
[ЭКРАН: timeline before and after, 8:00 → 2:00]

## 0:25 Where the time really goes
Count it honestly: the cut itself is half the job. The rest is pauses, takes, subtitles, searching for music.
[ВСТАВКА: pie chart of an editing day]
[ТВОЁ: your own day by the hour, from last week]

## 1:40 What I hand over to the AI
Pauses and bad takes: one button. Subtitles: in my style, I only fix the names. Music: it suggests three tracks by mood.
[ЭКРАН: the ClodexCut panel in Premiere, rough cut in one click]

## 3:30 What I always keep for myself
Rhythm, the first two seconds, where the joke lands. The AI doesn't feel the viewer, I do.
[ВСТАВКА: the same cut, machine vs mine, side by side]

## 5:10 How to start tomorrow
Pick one routine task and give it away for a week. Just one.
[ПРОВЕРЬ: panel prices on the release day]

## 7:20 Ending
${OLD_END}
` : `# ${TITLE}

**Для кого:** монтажёры, которые тонут в рутине и режут руками
**Что унесёт:** что отдать нейросети сегодня и что не отдавать никогда
**Длина:** ~8 мин, ~1050 слов
**Съёмка:** за столом, за спиной экран с монтажом

## 0:00 Хук
На прошлой неделе я смонтировал двадцатиминутное интервью за два часа. Год назад на это уходил весь день. [пауза] Я не стал работать быстрее. Я перестал делать то, что машина делает лучше.
[ЭКРАН: таймлайн до и после, 8:00 → 2:00]

## 0:25 Куда на самом деле уходит время
Посчитай честно: сам монтаж это половина работы. Остальное паузы, дубли, субтитры, поиск музыки.
[ВСТАВКА: круговая диаграмма дня монтажёра]
[ТВОЁ: свой день по часам, с прошлой недели]

## 1:40 Что я отдаю нейросети
Паузы и плохие дубли: одна кнопка. Субтитры: в моём стиле, я только правлю имена. Музыка: она предлагает три трека под настроение.
[ЭКРАН: панель ClodexCut в Premiere, черновой монтаж в один клик]

## 3:30 Что всегда оставляю себе
Ритм, первые две секунды, где встанет шутка. Нейросеть не чувствует зрителя, а я чувствую.
[ВСТАВКА: один и тот же фрагмент, монтаж машины и мой, рядом]

## 5:10 Как начать завтра
Выбери одну рутинную задачу и отдай её на неделю. Только одну.
[ПРОВЕРЬ: цены панелей в день выхода ролика]

## 7:20 Концовка
${OLD_END}
`;

  const DAY = 864e5;
  const seedProjects = () => {
    const now = Date.now();
    if (EN) {
      return [
        {
          dir: 'demo-p1', title: 'Three seconds decide everything', format: 'reels', len: '~45 sec, ~110 words',
          hookText: 'The first three seconds decide everything. Here is what to say in them.',
          approved: { at: now - DAY * 2, rating: 5, status: 'shoot' }, mtime: now - DAY * 2, hookIdx: 1,
          marks: ['ok', 'good', 'good', null, 'bad'],
          ai: '# Three seconds decide everything\n\n## 0:00 Hook\nHi everyone! Today I will show you how to hook viewers.\n',
          files: [
            { name: 'идея.md', text: '# Three seconds decide everything\n\nWhy viewers scroll past reels at second three and how to move the strongest thought first.\n', mtime: now - DAY * 2 },
            { name: 'хуки.md', text: '# Hooks\n\n## Clear\nYour reel gets skipped at second three.\n\n## Clear\nThe first three seconds decide everything. Here is what to say in them.\n', mtime: now - DAY * 2 },
            { name: 'сценарий.md', text: '# Three seconds decide everything\n\n**Who it is for:** creators whose reels get skipped\n**Takeaway:** move your strongest line to second one\n**Length:** ~45 sec, ~110 words\n\n## 0:00 Hook\nThe first three seconds decide everything. Here is what to say in them.\n[ЭКРАН: big 0:03 timer over the shot]\n\n## 0:15 How to fix it\nStart with the conclusion, not with a warm-up.\n', mtime: now - DAY * 2 },
          ],
        },
        {
          dir: 'demo-p2', title: 'Color grade in five minutes', format: 'yt', len: '~6 min, ~780 words',
          hookText: 'Stop dragging every slider blindly: one curve fixes half the shot.',
          approved: { at: now - DAY * 5, rating: 4, status: 'review' }, mtime: now - DAY * 5, hookIdx: 0,
          marks: ['good', null, null, null, null],
          ai: '# Color grade in five minutes\n\n## 0:00 Hook\nToday let us talk about color grading.\n',
          files: [
            { name: 'идея.md', text: '# Color grade in five minutes\n\nSimple repeatable color workflow without heavy LUT packs.\n', mtime: now - DAY * 5 },
            { name: 'сценарий.md', text: '# Color grade in five minutes\n\n**Who it is for:** editors who waste hours on color\n**Takeaway:** clean three-step curve workflow\n**Length:** ~6 min, ~780 words\n\n## 0:00 Hook\nStop dragging every slider blindly: one curve fixes half the shot.\n[ЭКРАН: split screen before and after]\n', mtime: now - DAY * 5 },
          ],
        },
        {
          dir: 'demo-p3', title: 'Sound under motion graphics', format: 'reels', len: '~50 sec',
          hookText: '', mtime: now - DAY, hookIdx: null, marks: [],
          files: [
            { name: 'идея.md', text: '# Sound under motion graphics\n\nWhy clean animation still feels empty without real whooshes and hits.\n', mtime: now - DAY },
          ],
        },
      ];
    }
    return [
      {
        dir: 'demo-p1', title: 'Три секунды решают всё', format: 'reels', len: '~45 сек, ~110 слов',
        hookText: 'Первые три секунды решают всё. Покажу, что в них говорить.',
        approved: { at: now - DAY * 2, rating: 5, status: 'shoot' }, mtime: now - DAY * 2, hookIdx: 1,
        marks: ['ok', 'good', 'good', null, 'bad'],
        ai: '# Три секунды решают всё\n\n## 0:00 Хук\nВсем привет, сегодня расскажу, почему люди пролистывают рилсы.\n',
        files: [
          { name: 'идея.md', text: '# Три секунды решают всё\n\nПочему люди листают ролик на третьей секунде и как переставить сильную мысль в начало.\n', mtime: now - DAY * 2 },
          { name: 'хуки.md', text: '# Хуки\n\n## Ясный\nТвой рилс листают на третьей секунде. И дело не в монтаже.\n\n## Ясный\nПервые три секунды решают всё. Покажу, что в них говорить.\n', mtime: now - DAY * 2 },
          { name: 'сценарий.md', text: '# Три секунды решают всё\n\n**Для кого:** авторы, чьи рилсы не досматривают\n**Что унесёт:** переставит сильную мысль в первую секунду\n**Длина:** ~45 сек, ~110 слов\n\n## 0:00 Хук\nПервые три секунды решают всё. Покажу, что в них говорить.\n[ЭКРАН: таймер 0:03 крупно поверх кадра]\n\n## 0:15 Как надо\nНачни с вывода, а не с разогрева.\n', mtime: now - DAY * 2 },
        ],
      },
      {
        dir: 'demo-p2', title: 'Свой цвет за пять минут', format: 'yt', len: '~6 мин, ~780 слов',
        hookText: 'Хватит крутить ползунки вслепую: одна кривая чинит половину кадра.',
        approved: { at: now - DAY * 5, rating: 4, status: 'review' }, mtime: now - DAY * 5, hookIdx: 0,
        marks: ['good', null, null, null, null],
        ai: '# Свой цвет за пять минут\n\n## 0:00 Хук\nСегодня разберём, как красить видео в Premiere.\n',
        files: [
          { name: 'идея.md', text: '# Свой цвет за пять минут\n\nПростая схема цвета из трёх шагов без десятков тяжёлых лутов.\n', mtime: now - DAY * 5 },
          { name: 'сценарий.md', text: '# Свой цвет за пять минут\n\n**Для кого:** монтажёры, которые по часу крутят цвет\n**Что унесёт:** быстрая схема из одной кривой и баланса\n**Длина:** ~6 мин, ~780 слов\n\n## 0:00 Хук\nХватит крутить ползунки вслепую: одна кривая чинит половину кадра.\n[ЭКРАН: кадр до и после одной кривой]\n', mtime: now - DAY * 5 },
        ],
      },
      {
        dir: 'demo-p3', title: 'Звук под графику', format: 'reels', len: '~50 сек',
        hookText: '', mtime: now - DAY, hookIdx: null, marks: [],
        files: [
          { name: 'идея.md', text: '# Звук под графику\n\nПочему красивая анимация без живых звуков выглядит пустой.\n', mtime: now - DAY },
        ],
      },
    ];
  };

  const seedTaste = () => (EN ? [
    { dir: 'demo-p1', project: 'Three seconds decide everything', text: 'The first three seconds decide everything. Here is what to say in them.', mark: 'good', at: '2026-12-04', taken: true },
    { dir: 'demo-p1', project: 'Three seconds decide everything', text: 'I cut one sentence from my video, and twice as many people watched it to the end.', mark: 'good', at: '2026-12-04', taken: false },
    { dir: 'demo-p1', project: 'Three seconds decide everything', text: 'Your reel gets skipped at second three. And it is not the editing.', mark: 'ok', at: '2026-12-04', taken: false },
    { dir: 'demo-p1', project: 'Three seconds decide everything', text: 'Stop saying hello at the start of your reel. Nobody was waiting for your “hi everyone”.', mark: 'bad', at: '2026-12-04', taken: false },
  ] : [
    { dir: 'demo-p1', project: 'Три секунды решают всё', text: 'Первые три секунды решают всё. Покажу, что в них говорить.', mark: 'good', at: '2026-12-04', taken: true },
    { dir: 'demo-p1', project: 'Три секунды решают всё', text: 'Я убрал из ролика одну фразу, и его стали досматривать вдвое чаще.', mark: 'good', at: '2026-12-04', taken: false },
    { dir: 'demo-p1', project: 'Три секунды решают всё', text: 'Твой рилс листают на третьей секунде. И дело не в монтаже.', mark: 'ok', at: '2026-12-04', taken: false },
    { dir: 'demo-p1', project: 'Три секунды решают всё', text: 'Хватит здороваться в начале рилса. Никто не ждал твоего «всем привет».', mark: 'bad', at: '2026-12-04', taken: false },
  ]);

  const seedVoice = () => (EN ? [
    'Speak directly using "you", crisp and conversational, no long intros.',
    'Short punchy sentences that sound natural out loud. Caps on one accent word at most.',
    'Start right away with the core insight or pain point, never with "hi everyone".',
    'Use concrete editing examples or numbers instead of generic advice.',
    'One clear call to action at the end, no motivational fluff.',
  ] : [
    'Обращаюсь на «ты», живо и по делу, без длинных вступлений.',
    'Короткие рубленые фразы, как говорят вслух. Капс только на одном акценте.',
    'Начинать сразу с сильной мысли или боли, а не с «всем привет».',
    'Вместо общих советов давать конкретный случай из монтажа или цифры.',
    'Один призыв в самом конце, без пафоса и прощаний.',
  ]);

  const seedAbout = () => (EN ? [
    'Video editor and creator making reels and YouTube videos on editing, pacing and AI.',
    'Film at the desk with the editing screen in frame.',
    'Show real timeline before-and-after examples, sound design and rhythm.',
  ] : [
    'Монтажёр и автор роликов про монтаж, темп и работу с нейросетями.',
    'Снимаю у стола с экраном монтажа за спиной.',
    'Показываю реальные приёмы: до и после на таймлайне, звуки, ритм.',
  ]);

  const seedEdits = () => (EN ? [
    { at: '2026-12-05 18:20', where: 'Three seconds decide everything · Hook', was: 'Hi everyone! Today I want to tell you why people scroll past your reels.', now: 'The first three seconds decide everything. Here is what to say in them.' },
    { at: '2026-12-06 11:05', where: 'Color grade in five minutes · Ending', was: 'I hope this video was useful for you, please subscribe.', now: 'Open an old project and adjust one curve. You will see the difference at once.' },
  ] : [
    { at: '2026-12-05 18:20', where: 'Три секунды решают всё · Хук', was: 'Всем привет! Сегодня расскажу, почему люди пролистывают рилсы.', now: 'Первые три секунды решают всё. Покажу, что в них говорить.' },
    { at: '2026-12-06 11:05', where: 'Свой цвет за пять минут · Концовка', was: 'Надеюсь, ролик был полезным, подписывайтесь на канал.', now: 'Открой старый проект и покрути одну кривую. Разницу увидишь сразу.' },
  ]);

  const seedBase = () => (EN ? [
    { id: 'b1', section: 'Voice', text: "The author's words matter more than yours: keep their phrasing and cut the fluff.", locked: true, on: true },
    { id: 'b2', section: 'Voice', text: 'Facts, numbers and client cases only from the idea: never invent, place a [MINE: ...] tag.', locked: true, on: true },
    { id: 'b3', section: 'Voice', text: 'Bold ironic tone and sharp turns are welcome; no fake modesty like "I have no experience".', locked: false, on: true },
    { id: 'b4', section: 'Hooks', text: 'Always 5 hooks: 2 clear, 2 with intrigue, 1 hot, each with a different angle.', locked: true, on: true },
    { id: 'b5', section: 'Hooks', text: 'One short line without "Not X, but Y" or generic motivation.', locked: false, on: true },
    { id: 'b6', section: 'Script', text: 'Reading pace 2.2 words/sec to estimate video length accurately.', locked: true, on: true },
    { id: 'b7', section: 'Script', text: 'Keep intrigue open until the call to action; leave light conversational roughness.', locked: false, on: true },
    { id: 'b8', section: 'Avoid', text: 'No em dashes, formal bookish words or three-item lists just for rhythm.', locked: false, on: true },
  ] : [
    { id: 'b1', section: 'Голос', text: 'Слова автора важнее твоих: сохраняй его фразы, меняй порядок и режь лишнее.', locked: true, on: true },
    { id: 'b2', section: 'Голос', text: 'Факты, цифры и случаи только из идеи: не выдумывать, ставить пометку [ТВОЁ: …].', locked: true, on: true },
    { id: 'b3', section: 'Голос', text: 'Дерзость и ирония допустимы; без принижения себя вроде «я начинающий».', locked: false, on: true },
    { id: 'b4', section: 'Хук', text: 'Пачка всегда 5: 2 ясных, 2 с интригой, 1 горячий, все по разным формулам.', locked: true, on: true },
    { id: 'b5', section: 'Хук', text: 'Одна короткая фраза, без «не X, а Y» и мотивационного пафоса.', locked: false, on: true },
    { id: 'b6', section: 'Сценарий', text: 'Темп чтения 2,2 слова в секунду: по нему считается длина ролика.', locked: true, on: true },
    { id: 'b7', section: 'Сценарий', text: 'Держать интригу до призыва, не выглаживать живую речь в учебник.', locked: false, on: true },
    { id: 'b8', section: 'Чёрный список', text: 'Никаких длинных тире, книжных слов и тройных перечислений ради ритма.', locked: false, on: true },
  ]);

  const BRAINS = { claude: { name: 'Claude', model: 'Claude Opus 5.6', ok: true }, codex: { name: 'Codex', model: 'GPT-6.3 Astra', ok: true }, agy: { name: 'Antigravity', model: 'Gemini 4 Neon', ok: true } };
  let S, live = {}, timers = [];
  // быстрый прогон ворот (test/tour-gate.js, KE_TOUR_FAST в окне KE Studio): шаг 0,9 с, диктовка и «письмо» сразу
  const fast = () => { try { return !!window.parent.KE_TOUR_FAST; } catch (e) { return false; } };
  const later = (fn, ms) => { const t = setTimeout(fn, fast() ? 0 : ms); timers.push(t); return t; };

  function reset() {
    timers.forEach(clearTimeout); timers = [];
    S = {
      brain: 'agy', curDir: null, rec: null, session: 0, aiStop: null,
      projects: seedProjects(), taste: seedTaste(), voice: seedVoice(),
      about: seedAbout(), edits: seedEdits(), base: seedBase(), pendingAsk: null,
    };
  }
  reset();

  const curProj = () => S.projects.find((p) => p.dir === S.curDir) || null;
  const read = () => {
    const p = curProj();
    if (!p) return { dir: EN ? 'Projects' : 'Проекты', project: null, files: [] };
    return {
      dir: p.dir,
      project: { title: p.title, format: p.format, hook: p.hookIdx ?? null, approved: p.approved ? { ...p.approved } : undefined },
      files: p.files.map((f) => ({ ...f })),
      ai: p.ai || '',
      marks: (p.marks || []).slice(),
    };
  };
  const home = () => ({
    root: EN ? 'Projects' : 'Проекты',
    projects: S.projects.map((p) => ({
      dir: p.dir, title: p.title, name: p.title, format: p.format, len: p.len || '',
      hook: p.hookText || '', approved: p.approved ? { ...p.approved } : undefined,
      ai: !!p.ai, mtime: p.mtime || Date.now(), has: p.files.map((f) => f.name),
    })),
    recent: [],
  });

  // диктовка: слова идут по одному, как у настоящего Dictator (dictate-live: recording → transcribing → done)
  function dictate() {
    const send = (state, text) => live.dictate && live.dictate({ session: S.session, state, text });
    if (!S.rec) {
      const words = IDEA.split(' '); let n = 0; S.session++;
      S.rec = { words };
      const step = () => { if (!S.rec) return; n++; send('recording', words.slice(0, n).join(' ')); if (n < words.length) S.rec.t = later(step, 140 + Math.random() * 60); };
      S.rec.t = later(step, 300);
      return Promise.resolve({ ok: true, live: true });
    }
    clearTimeout(S.rec.t); S.rec = null;
    send('transcribing', IDEA);
    later(() => send('done', IDEA), 450);
    return Promise.resolve({ ok: true, live: true });
  }

  function newProject(a) {
    S.projects = S.projects.filter((p) => p.dir !== 'demo-new');
    const p = {
      dir: 'demo-new', title: TITLE, format: (a && a.format) || 'yt', len: EN ? '~8 min, ~1050 words' : '~8 мин, ~1050 слов',
      hookText: EN ? 'Last week I cut a 20-minute interview in two hours.' : 'На прошлой неделе я смонтировал двадцатиминутное интервью за два часа.',
      mtime: Date.now(), hookIdx: null, marks: [],
      files: [{ name: 'идея.md', text: '# ' + TITLE + '\n\n' + ((a && a.idea) || IDEA) + '\n', mtime: Date.now() }],
    };
    S.projects.unshift(p);
    S.curDir = p.dir;
    return Promise.resolve({ ok: true, read: read() });
  }

  // «пишет» кусками по 3–6 слов: текст растёт в окне живого вывода, в конце файл сценария в проекте
  // 07.12 проверка выпуска 46: «Отправить на разбор» в показе не должен заменять сценарий; разбор = заготовленный текст
  const reviewText = (p) => (EN
    ? `# Script review\n\n## Что работает\nThe hook names the pain in the first second and the ending is short.\n\n## Слабое место: the middle repeats the hook\n**Где:** the second chapter.\n\n**Почему:** the viewer already got this from the hook.\n\n**Как поправить:** cut the repeat and go straight to the first step.\n\n## Начни с этого\nCut the repeat in the second chapter.\n`
    : `# Разбор сценария\n\n## Что работает\nХук с первой секунды называет боль, концовка короткая.\n\n## Слабое место: середина повторяет хук\n**Где:** вторая глава.\n\n**Почему:** зритель уже понял это из хука.\n\n**Как поправить:** убрать повтор и сразу перейти к первому шагу.\n\n## Начни с этого\nУбери повтор во второй главе.\n`);
  function ai(kind) {
    const p = curProj();
    if (kind === 'review') return new Promise((done) => setTimeout(() => {
      if (p) { p.files = p.files.filter((f) => f.name !== 'разбор сценария.md'); p.files.push({ name: 'разбор сценария.md', text: reviewText(p), mtime: Date.now() }); p.mtime = Date.now(); }
      done({ ok: true, file: 'разбор сценария.md' });
    }, 1400));
    return new Promise((done) => {
      const parts = SCRIPT.match(/\S+\s*/g) || []; let n = 0, text = '';
      const finish = (ok) => {
        S.aiStop = null;
        if (ok && p) {
          p.files = p.files.filter((f) => f.name !== 'сценарий.md');
          p.files.push({ name: 'сценарий.md', text: SCRIPT, mtime: Date.now() });
          p.ai = SCRIPT;
          p.mtime = Date.now();
        }
        done(ok ? { ok: true, file: 'сценарий.md' } : { ok: false, why: EN ? 'Stopped' : 'Остановлено' });
      };
      S.aiStop = () => finish(false);
      S.aiFinish = () => { if (!S.aiStop) return; if (live.ai) live.ai({ kind, text: SCRIPT }); finish(true); };
      // 06.12 его слова: «оказываешься снизу всего этого текста, происходит рывок вверх, когда карточка уже готова». В показе нейросеть
      // пишет один экран (LIVE_WORDS слов, окно за текстом не едет), потом на том же месте встаёт готовый сценарий
      const LIVE_WORDS = window.KE_DEMO_FULL ? 1e9 : 34;   // KE_DEMO_FULL: проверка test/script-scroll.js пишет весь сценарий, как настоящая нейросеть
      const step = () => {
        if (!S.aiStop) return;
        const k = 2 + Math.floor(Math.random() * 2); text += parts.slice(n, n + k).join(''); n += k;
        if (live.ai) live.ai({ kind, text });
        if (n < Math.min(parts.length, LIVE_WORDS)) later(step, 150); else later(() => finish(true), 900);
      };
      later(step, 600);
    });
  }

  function readySet(d, patch) {
    const p = S.projects.find((x) => x.dir === (d || S.curDir));
    if (!p || !patch || typeof patch !== 'object') return Promise.resolve(false);
    if (patch.approve === true && !p.approved) p.approved = { rating: 0, status: 'review', at: Date.now() };   // 15.12 как в KE Script: первое «Утвердить» = на доработку
    if (patch.approve === false && p.approved) { delete p.approved; return Promise.resolve({ off: true }); }
    if (p.approved) {
      if (Number.isInteger(patch.rating) && patch.rating >= 0 && patch.rating <= 5) p.approved.rating = patch.rating;
      if (['shoot', 'review', 'draft'].includes(patch.status)) p.approved.status = patch.status;
    }
    return Promise.resolve(p.approved ? { ...p.approved } : { off: true });
  }

  function ask(q, scr) {
    return new Promise((done) => {
      let active = true;
      S.aiStop = () => { active = false; S.aiStop = null; done({ ok: false, why: EN ? 'Stopped' : 'Остановлено' }); };
      later(() => {
        if (!active) return;
        S.aiStop = null;
        const text = String(q || '').trim();
        const k = (scr && scr.k) || 'script';
        let res;
        if (/\?/.test(text)) {
          res = {
            ok: true,
            answer: EN ? 'The hook opens with a clear before/after contrast: two hours instead of a full day, with no warm-up.' : 'Хук сразу даёт контраст: два часа вместо целого дня, без разогрева и приветствия.',
            changes: [],
          };
        } else if (k === 'voice' || k === 'about' || k === 'style') {
          const rule = EN ? 'Keep sentences crisp and never add filler openings.' : 'Пиши короткими фразами без воды и дежурных вступлений.';
          res = {
            ok: true,
            answer: EN ? 'Added a rule to your style.' : 'Добавил правило в твой стиль.',
            changes: [{ id: 1, target: k === 'about' ? 'about' : 'voice', where: EN ? 'My voice' : 'Мой голос', was: '', now: rule }],
          };
        } else {
          const p = curProj(), sc = p && p.files.find((f) => f.name === 'сценарий.md');
          const hasOld = sc && sc.text.includes(OLD_END);
          res = {
            ok: true,
            answer: EN ? 'Made the ending tighter and more direct, without a soft question.' : 'Сделал концовку жёстче и короче: убрал мягкий вопрос и поставил прямой вызов.',
            changes: hasOld ? [{
              id: 1, target: 'file', where: EN ? 'Ending' : 'Сценарий · Концовка',
              was: OLD_END, now: NEW_END,
            }] : [],
          };
        }
        S.pendingAsk = { q: text, dir: S.curDir, changes: res.changes };
        done(res);
      }, 650);
    });
  }

  function askApply(ids) {
    const p = S.pendingAsk;
    if (!p || !Array.isArray(ids)) return Promise.resolve({ ok: false, why: EN ? 'Nothing to apply' : 'Нечего применить' });
    const done = [];
    let applied = 0;
    for (const c of p.changes) {
      if (!ids.includes(c.id)) continue;
      if (c.target === 'file') {
        const pr = S.projects.find((x) => x.dir === p.dir), sc = pr && pr.files.find((f) => f.name === 'сценарий.md');
        if (sc && c.was && sc.text.includes(c.was)) {
          sc.text = sc.text.replace(c.was, c.now);
          sc.mtime = Date.now();
          S.edits.unshift({ at: '2026-12-06 14:15', where: pr.title, was: c.was, now: c.now });
          applied++; done.push(c.id);
        }
      } else if (c.target === 'voice') {
        S.voice.push(c.now); applied++; done.push(c.id);
      } else if (c.target === 'about') {
        S.about.push(c.now); applied++; done.push(c.id);
      }
    }
    if (applied && live.changed) later(() => live.changed(), 30);
    return Promise.resolve({ ok: true, applied, skipped: ids.length - applied, done });
  }

  const none = async () => null;
  window.api = {
    pro: async () => true,
    read: async () => read(),
    home: async () => home(),
    settings: async () => ({ brain: S.brain, brains: BRAINS, voice: true, root: EN ? 'Projects' : 'Проекты', about: true, edits: S.edits.length, mind: null, mindRun: false }),
    setBrain: async (b) => { if (!BRAINS[b]) return false; S.brain = b; return true; },
    bg: () => {}, win: none, platform: 'win32',
    onChanged: (fn) => { live.changed = fn; },
    onAiLive: (fn) => { live.ai = fn; },
    onDictateLive: (fn) => { live.dictate = fn; },
    dictate, newProject, ai,
    aiStop: async () => { if (S.aiStop) S.aiStop(); return true; },
    open: async (d) => { const p = S.projects.find((x) => x.dir === d); if (!p) return null; S.curDir = p.dir; return read(); },
    peek: async (d) => { const p = S.projects.find((x) => x.dir === d); return p ? { dir: p.dir, files: p.files.map((f) => ({ ...f })) } : null; },   // 06.12 «Готовые»: шторка читает сценарий, не открывая проект
    projSet: async (patch) => { const p = curProj(); if (!p) return false; if ('hook' in (patch || {})) p.hookIdx = patch.hook; return { ok: true, marks: (p.marks || []).slice() }; },
    readySet,
    rate: async (n, mark) => { const p = curProj(); if (!p) return { err: 'empty' }; p.marks = p.marks || []; p.marks[n] = mark; return { marks: p.marks.slice(), hook: p.hookIdx ?? null }; },
    tasteGet: async () => ({ items: S.taste.map((x) => ({ ...x })) }),
    tasteSet: async (d, text, mark) => {
      if (!mark) S.taste = S.taste.filter((x) => !(x.dir === d && x.text === text));
      else { const it = S.taste.find((x) => x.dir === d && x.text === text); if (it) it.mark = mark; }
      return { items: S.taste.map((x) => ({ ...x })) };
    },
    styleGet: async () => ({ voice: S.voice.slice(), about: S.about.slice(), edits: S.edits.slice(), nEdits: S.edits.length }),
    baseGet: async () => S.base.map((r) => ({ ...r })),
    baseSet: async (id, on) => { const r = S.base.find((x) => x.id === id); if (!r || r.locked) return false; r.on = !!on; return true; },
    growGet: async () => ({
      pts: [
        { title: EN ? 'First script' : 'Первый сценарий', pct: 46 },
        { title: EN ? 'Color grade in five minutes' : 'Свой цвет за пять минут', pct: 64 },
        { title: EN ? 'Three seconds decide everything' : 'Три секунды решают всё', pct: 79 },
      ],
      rules: S.voice.length,
      baseOff: S.base.filter((r) => !r.locked && !r.on).length,
      baseAll: S.base.filter((r) => !r.locked).length,
      versions: 1, edits: S.edits.length, own: 3,
    }),
    voiceState: async () => ({
      rules: S.voice.length, since: 4, due: false, pending: null, run: false, from: '', own: 3,
      history: [{ file: 'мой голос 2026-12-04 14-00.md', at: '04.12.2026, 14:00', rules: 3 }],
    }),
    exampleOpen: async () => ({ ok: true, dir: 'demo-p1' }),
    ask, askApply,
    reviewFix: async () => ({ ok: false, why: EN ? 'In the demo the script does not change' : 'В показе сценарий не меняется' }),   // 08.12 KE Script «Поправить» у находки разбора
    pick: none, reveal: none, edit: none, voiceOpen: none, rootOpen: none,
  };
  window.KE_DEMO_RESET = reset;
  window.KE_DEMO_FINISH_AI = () => { if (S && S.aiFinish) { const f = S.aiFinish; S.aiFinish = null; f(); } };
  window.KE_DEMO_ENSURE_SCRIPT = () => {
    let p = S.projects.find((x) => x.dir === 'demo-new');
    if (!p) {
      p = {
        dir: 'demo-new', title: TITLE, format: 'yt', len: EN ? '~8 min, ~1050 words' : '~8 мин, ~1050 слов',
        hookText: EN ? 'Last week I cut a 20-minute interview in two hours.' : 'На прошлой неделе я смонтировал двадцатиминутное интервью за два часа.',
        mtime: Date.now(), hookIdx: null, marks: [],
        files: [{ name: 'идея.md', text: '# ' + TITLE + '\n\n' + IDEA + '\n', mtime: Date.now() }],
      };
      S.projects.unshift(p);
    }
    if (!p.files.some((f) => f.name === 'сценарий.md')) {
      p.files.push({ name: 'сценарий.md', text: SCRIPT, mtime: Date.now() });
      p.ai = SCRIPT;
      p.mtime = Date.now();
    }
    S.curDir = p.dir;
    if (S && S.aiFinish) { const f = S.aiFinish; S.aiFinish = null; f(); }
  };
  window.KE_DEMO_IDEA = IDEA;
})();

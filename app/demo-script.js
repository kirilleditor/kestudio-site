'use strict';
/* Показ KE Script в KE Studio: настоящее окно, вместо Electron заглушка window.api. Ничего не пишет на диск, нейросеть не зовёт.
   04.12 его слова: «начать знакомство… нажимаешь „Нажми и говори“… пишет Gemini Antigravity… диктуется текст, и потом выдаётся
   какой-то сценарий большой под YouTube со всеми фишками… как у нас для After Effects… небольшой предпоказ». Поэтому заглушка живая:
   dictate() по словам шлёт текст в поле (как Dictator), newProject() заводит проект в памяти, ai() по кускам «пишет» готовый
   сценарий YouTube (главы, экран, вставки, твоё, проверь). Метки и имена файлов всегда русские: их ищут parse.js и app.js. Знакомство ведёт live.js (PANELS.script.tour), KE_DEMO_RESET = как было. */
(function () {
  const EN = new URLSearchParams(location.search).get('lang') === 'en';
  const IDEA = EN
    ? 'A YouTube video on how I edit twice as fast with AI. What I hand over to it and what I always keep for myself'
    : 'Хочу ролик на ютуб, как я монтирую в два раза быстрее с нейросетью. Что я отдаю ей, а что всегда оставляю себе';
  const TITLE = EN ? 'Editing twice as fast with AI' : 'Монтаж в два раза быстрее с нейросетью';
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
Speed isn't about pressing buttons faster. It's about pressing fewer of them. Tell me in the comments what you'd hand over first.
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
Скорость не в том, чтобы быстрее нажимать кнопки. А в том, чтобы нажимать их меньше. Напиши в комментариях, что отдал бы первым.
`;
  const BRAINS = { claude: { name: 'Claude', model: 'Claude Opus 5.5', ok: true }, codex: { name: 'Codex', model: 'GPT-6.2 Sol', ok: true }, agy: { name: 'Antigravity', model: 'Gemini 4 Neon', ok: true } };
  let S, live = {}, timers = [];
  // быстрый прогон ворот (test/tour-gate.js, KE_TOUR_FAST в окне KE Studio): шаг 0,9 с, диктовка и «письмо» сразу
  const fast = () => { try { return !!window.parent.KE_TOUR_FAST; } catch (e) { return false; } };
  const later = (fn, ms) => { const t = setTimeout(fn, fast() ? 0 : ms); timers.push(t); return t; };
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    S = { brain: 'agy', project: null, files: [], rec: null, session: 0, aiStop: null };
  }
  reset();
  const read = () => ({ dir: S.project ? 'demo' : (EN ? 'Projects' : 'Проекты'), project: S.project, files: S.files.slice() });
  // диктовка: слова идут по одному, как у настоящего Dictator (dictate-live: recording → transcribing → done)
  function dictate() {
    const send = (state, text) => live.dictate && live.dictate({ session: S.session, state, text });
    if (!S.rec) {
      const words = IDEA.split(' '); let n = 0; S.session++;
      S.rec = { words };
      const step = () => { if (!S.rec) return; n++; send('recording', words.slice(0, n).join(' ')); if (n < words.length) S.rec.t = later(step, 150 + Math.random() * 70); };
      S.rec.t = later(step, 350);
      return Promise.resolve({ ok: true, live: true });
    }
    clearTimeout(S.rec.t); S.rec = null;
    send('transcribing', IDEA);
    later(() => send('done', IDEA), 550);
    return Promise.resolve({ ok: true, live: true });
  }
  function newProject(a) {
    S.project = { title: TITLE, format: (a && a.format) || 'yt' };
    S.files = [{ name: 'идея.md', text: '# ' + TITLE + '\n\n' + ((a && a.idea) || IDEA) + '\n', mtime: Date.now() }];
    return Promise.resolve({ ok: true, read: read() });
  }
  // «пишет» кусками по 3–6 слов: текст растёт в окне живого вывода, в конце файл сценария в проекте
  function ai(kind) {
    return new Promise((done) => {
      const parts = SCRIPT.match(/\S+\s*/g) || []; let n = 0, text = '';
      const finish = (ok) => { S.aiStop = null; if (ok) S.files.push({ name: 'сценарий.md', text: SCRIPT, mtime: Date.now() }); done(ok ? { ok: true, file: 'сценарий.md' } : { ok: false, why: EN ? 'Stopped' : 'Остановлено' }); };
      S.aiStop = () => finish(false);
      const step = () => {
        if (!S.aiStop) return;
        const k = 3 + Math.floor(Math.random() * 4); text += parts.slice(n, n + k).join(''); n += k;
        if (live.ai) live.ai({ kind, text });
        if (n < parts.length) later(step, 55); else later(() => finish(true), 450);
      };
      later(step, 900);   // «думает» меньше секунды, потом пишет
    });
  }
  const none = async () => null;
  window.api = {
    pro: async () => true, read: async () => read(), home: async () => ({ root: '', projects: S.project ? [{ dir: 'demo', title: S.project.title, format: S.project.format, mtime: Date.now(), has: [] }] : [], recent: [] }),
    settings: async () => ({ brain: S.brain, brains: BRAINS, voice: false, root: '' }), setBrain: async (b) => { if (!BRAINS[b]) return false; S.brain = b; return true; },
    bg: () => {}, win: none, platform: 'win32',
    onChanged: () => {}, onAiLive: (fn) => { live.ai = fn; }, onDictateLive: (fn) => { live.dictate = fn; },
    dictate, newProject, ai, aiStop: async () => { if (S.aiStop) S.aiStop(); return true; },
    open: async () => read(), projSet: async () => true,
    pick: none, reveal: none, edit: none, voiceOpen: none, rootOpen: none,
  };
  window.KE_DEMO_RESET = reset; window.KE_DEMO_IDEA = IDEA;
})();

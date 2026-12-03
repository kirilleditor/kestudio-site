'use strict';
/* 03.12 Показ KE Script в KE Studio: настоящее окно, вместо Electron заглушка window.api. Ничего не пишет на диск, нейросеть не зовёт. */
(function () {
  const EN = new URLSearchParams(location.search).get('lang') === 'en';
  const MD = EN ? `# Lesson 01. Dictation instead of typing

**Who it's for:** editors who write a lot of messages and briefs

> Keep it short: one idea per chapter.

## 0:00 Hook
Typing a client brief takes ten minutes. Saying it takes one. [ЭКРАН: timer 10:00 → 1:00]

## 0:15 How it works
Hold the key, speak, let go: the text lands where the cursor is. [ВСТАВКА: screen recording of Dictator in Telegram]
[ТВОЁ: your own example from today's work]

## 0:45 Ending
Try it on your next brief and tell me how much time you saved. [ПРОВЕРЬ: the link is in the description]
` : `# Урок 01. Диктовка вместо печати

**Для кого:** монтажёры, которые много пишут клиентам и в ТЗ

> Коротко: одна мысль на главу.

## 0:00 Хук
Напечатать клиенту ТЗ: десять минут. Наговорить: одна. [ЭКРАН: таймер 10:00 → 1:00]

## 0:15 Как это работает
Держишь клавишу, говоришь, отпускаешь: текст встаёт туда, где курсор. [ВСТАВКА: запись экрана, Dictator в Telegram]
[ТВОЁ: свой пример из сегодняшней работы]

## 0:45 Концовка
Попробуй на следующем ТЗ и напиши, сколько времени сэкономил. [ПРОВЕРЬ: ссылка в описании]
`;
  const now = Date.now(), none = async () => null;
  const files = [{ name: EN ? 'Lesson 01. Dictation.md' : 'Урок 01. Диктовка.md', text: MD, mtime: now - 3600e3 }];
  const brains = { claude: { name: 'Claude', model: 'Opus', ok: true }, codex: { name: 'Codex', model: 'GPT', ok: true }, agy: { name: 'Antigravity', model: 'Gemini', ok: true } };
  window.api = { pro: async () => true, read: async () => ({ dir: EN ? 'Lessons' : 'Уроки', files }), home: async () => ({ projects: [], recent: [] }),
    settings: async () => ({ brain: 'claude', brains, voice: false, root: '' }), setBrain: none, bg: () => {}, win: none, platform: 'win32',
    onChanged: () => {}, onAiLive: () => {}, onDictateLive: () => {},
    pick: none, reveal: none, edit: none, newProject: none, open: none, projSet: none, ai: none, aiStop: none, dictate: none, voiceOpen: none, rootOpen: none };
})();

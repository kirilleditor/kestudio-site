'use strict';
// Значки глав и уроков: по одной картинке понятно, о чём глава (его слова 03.12: «говорится про ключ, показать ключик… чтобы не выглядело нейрослопно, а красиво, как у нас обычно»).
// Вид как у значков «Материалов» KE Studio: тонкие белые линии и одна деталь цветом урока. Без 3D, глянца и смайликов.
(function (root) {
  const W = (b) => `<svg viewBox="0 0 24 24" class="ki">${b}</svg>`;
  const G = 'class="a"', GF = 'class="af"';   // 03.12 круг 4: деталь цветом урока (CSS --acc), а не одним золотом везде
  const I = {
    hook: W(`<circle cx="15" cy="4.2" r="1.7" ${G}/><path d="M15 5.9V14a5 5 0 0 1-10 0v-2.6l3 2.4"/>`),
    app: W(`<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18"/><circle cx="6.2" cy="6.8" r=".9" ${GF}/><circle cx="8.9" cy="6.8" r=".9" ${GF}/><path d="M7 13h6M7 16h4"/>`),
    box: W(`<path d="M12 3 20 7.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3 12 11.6l8-4.3M12 11.6V21"/><path d="m8 5.1 8 4.3" ${G}/>`),
    gear: W(`<circle cx="12" cy="12" r="3" ${G}/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.3"/>`),
    folder: W(`<path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 11h18" ${G}/>`),
    refresh: W(`<path d="M19.5 11A7.5 7.5 0 0 0 6 7.3M4.5 13A7.5 7.5 0 0 0 18 16.7"/><path d="M6 3.5v4h4M18 20.5v-4h-4" ${G}/>`),
    flag: W(`<path d="M5 21V4"/><path d="M5 4.5h11l-2.2 3.7L16 12H5" ${G}/>`),
    notebook: W(`<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/><path d="M15.5 3v6l1.75-1.4L19 9V3" ${G}/>`),
    install: W(`<path d="M4 14v3.5A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V14"/><path d="M12 4v10m-4-4 4 4 4-4" ${G}/>`),
    // 04.12 круг 2: «Готовые сценарии»: хлопушка, верх с золотыми полосами
    clapper: W(`<path d="M4 10h16v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="m4 10-.6-3.2a1.6 1.6 0 0 1 1.3-1.9l12.6-2.3a1.6 1.6 0 0 1 1.9 1.3l.4 2.1L4 10z"/><path d="m8.6 5.2 2.6 3.3M13.6 4.3l2.6 3.3" ${G}/><path d="M8 14h8"/>`),
    camera: W(`<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.5" r="3.6" ${G}/>`),
    play: W(`<circle cx="12" cy="12" r="9"/><path d="M10 8.6v6.8l5.4-3.4z" ${GF}/>`),
    pencil: W(`<path d="M15.5 4.5 19.5 8.5 9 19H5v-4z"/><path d="m13.5 6.5 4 4" ${G}/><path d="M13 19h6"/>`),
    alert: W(`<path d="M10.3 4.2 2.9 17.2A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.8L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4" ${G}/><circle cx="12" cy="16.6" r=".9" ${GF}/>`),
    wrench: W(`<path d="M14.7 6.3a4 4 0 0 0 5 5L13 18l-2.9 2.9a2.1 2.1 0 0 1-3-3L10 15l6.7-6.7"/><path d="M14.7 6.3a4 4 0 0 1 5-2l-2.6 2.6.6 2.6 2.6.6 2.6-2.6" ${G}/>`),
    idcard: W(`<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2" ${G}/><path d="M5.8 16.2a3.6 3.6 0 0 1 6.4 0M14.5 10h3.5M14.5 13.5h3.5"/>`),
    mic: W(`<rect x="9" y="3" width="6" height="11" rx="3" ${G}/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>`),
    ruler: W(`<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="1.6" transform="rotate(-30 12 12)"/><path d="m7.5 13.2-1-1.7M10.6 11.4l-1.5-2.6M13.7 9.6l-1-1.7M16.8 7.8l-1.5-2.6" ${G}/>`),
    checklist: W(`<path d="M11 6.5h9M11 12h9M11 17.5h9"/><path d="m3.8 6.4 1.4 1.4 2.6-2.8M3.8 11.9l1.4 1.4 2.6-2.8M3.8 17.4l1.4 1.4 2.6-2.8" ${G}/>`),
    shield: W(`<path d="M12 3 19 6v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.4-4.6" ${G}/>`),
    funnel: W(`<path d="M4 5h16l-6.2 7.6V19l-3.6-1.8v-4.6z"/><circle cx="12" cy="21.2" r=".1"/><path d="M8 8.5h8" ${G}/>`),
    target: W(`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.8" ${GF}/>`),
    eye: W(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" ${G}/>`),
    stopwatch: W(`<circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 2.5v3.5M18.5 7l1.3-1.3"/><path d="M12 13.5V9.6" ${G}/><circle cx="12" cy="13.5" r="1.1" ${GF}/>`),
    scissors: W(`<circle cx="6.3" cy="6.5" r="2.6" ${G}/><circle cx="6.3" cy="17.5" r="2.6" ${G}/><path d="M8.5 8 20 18M8.5 16 20 6"/>`),
    image: W(`<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m6 17 4.5-4.8 3 3 2-2 3 3.8"/><circle cx="16" cy="9" r="1.7" ${GF}/>`),
    sliders: W(`<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="14.5" r="2.2" ${GF}/><circle cx="12" cy="8.5" r="2.2" ${GF}/><circle cx="18" cy="12.5" r="2.2" ${GF}/>`),
    trophy: W(`<path d="M7 4h10v5a5 5 0 0 1-10 0z" ${G}/><path d="M7 6H4.5v1.5A3.5 3.5 0 0 0 7.5 11M17 6h2.5v1.5a3.5 3.5 0 0 1-3 3.5M12 14v3.5M8 20.5h8M9.5 17.5h5"/>`),
    gauge: W(`<path d="M3.5 16a8.5 8.5 0 0 1 17 0"/><path d="M6.4 9.6l1.1 1.1M12 6.5V8M17.6 9.6l-1.1 1.1"/><path d="M12 16l4.2-4.6" ${G}/><circle cx="12" cy="16" r="1.4" ${GF}/>`),
    clock: W(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2" ${G}/>`),
    drive: W(`<rect x="3" y="7" width="18" height="10" rx="2.5"/><path d="M6.5 12h6"/><circle cx="16.8" cy="12" r="1.3" ${GF}/>`),
    headphones: W(`<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.6" ${G}/><rect x="16.5" y="14" width="4" height="6" rx="1.6" ${G}/>`),
    desk: W(`<rect x="5" y="3.5" width="14" height="9" rx="1.8"/><path d="M12 12.5v3" ${G}/><path d="M3 15.5h18M5.5 15.5V21M18.5 15.5V21"/>`),
    ban: W(`<circle cx="12" cy="12" r="8.5"/><path d="M6 18 18 6" ${G}/>`),
    showcase: W(`<rect x="3" y="4" width="8" height="7" rx="1.8" ${G}/><rect x="13" y="4" width="8" height="7" rx="1.8"/><rect x="3" y="13" width="8" height="7" rx="1.8"/><rect x="13" y="13" width="8" height="7" rx="1.8"/>`),
    store: W(`<path d="M4 9.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5"/><path d="M3 9.5 4.6 4h14.8L21 9.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z" ${G}/><path d="M10 20v-5h4v5"/>`),
    send: W(`<path d="M21 3 3 10.5l7 3 3 7z"/><path d="m21 3-11 10.5" ${G}/>`),
    building: W(`<rect x="5" y="3" width="14" height="18" rx="1.8"/><path d="M9 7h1.5M13.5 7H15M9 11h1.5M13.5 11H15M9 15h1.5M13.5 15H15"/><path d="M10.5 21v-3h3v3" ${G}/>`),
    chat: W(`<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><circle cx="8.6" cy="10" r=".95" ${GF}/><circle cx="12" cy="10" r=".95" ${GF}/><circle cx="15.4" cy="10" r=".95" ${GF}/>`),
    phone: W(`<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.6 9.6v4.8l4-2.4z" ${GF}/><path d="M10.5 18.5h3"/>`),
    tag: W(`<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-7.1 7.1a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.7" ${G}/>`),
    calendar: W(`<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h3M8 17h6" ${G}/>`),
    key: W(`<circle cx="8" cy="15" r="4.2" ${G}/><path d="M11 12 20 3M16.5 6.5l2.3 2.3M14.3 8.7l1.8 1.8"/>`),
    chip: W(`<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.2" ${G}/>`),
    compass: W(`<circle cx="12" cy="12" r="8.5"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z" ${G}/>`),
    coins: W(`<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5"/><ellipse cx="15" cy="13" rx="5.5" ry="2.5" ${G}/><path d="M9.5 13v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4"/>`),
    people: W(`<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.6" ${G}/><path d="M15.5 14.2a4.6 4.6 0 0 1 5.5 4.5" ${G}/>`),
    doc: W(`<path d="M6.5 3h7.5L19 8v11.5A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z"/><path d="M14 3v5h5" ${G}/><path d="M8.5 12.5h7M8.5 16h5"/>`),
    speech: W(`<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8" ${G}/><path d="M8 12h5"/>`),
  };

  // глава -> значок: порядок важен, первое совпадение по названию главы
  const RULES = [
    [/хук|hook/i, 'hook'], [/что такое ke studio/i, 'app'], [/продукт/i, 'box'], [/настройк/i, 'gear'], [/материал|ke hub|папк/i, 'folder'],
    [/обновлен|сломал/i, 'refresh'], [/план на|недел/i, 'calendar'], [/итог|задани/i, 'flag'], [/правк/i, 'pencil'], [/скилл|навык/i, 'notebook'],
    [/ставим|установ/i, 'install'], [/звук/i, 'headphones'], [/сня|съём|съем|исходник/i, 'camera'], [/запуск/i, 'play'], [/ограничен/i, 'alert'],
    [/инструмент/i, 'wrench'], [/контекст|не знает/i, 'idcard'], [/голос/i, 'mic'], [/замечани/i, 'ruler'], [/сверк/i, 'checklist'],
    [/готово|не верь|проверк/i, 'shield'], [/фильтр/i, 'funnel'], [/вкус/i, 'sliders'], [/зритель|понять/i, 'target'], [/внимани/i, 'eye'],
    [/секунд/i, 'stopwatch'], [/перфекц|результат/i, 'trophy'], [/ритм|рез|склейк/i, 'scissors'], [/график/i, 'image'], [/потолк/i, 'gauge'],
    [/врем/i, 'clock'], [/тормоз|диск|памят/i, 'drive'], [/рабочее место|стол|кресл/i, 'desk'], [/не тратить|ошибк/i, 'ban'], [/витрин|портфол/i, 'showcase'],
    [/бирж/i, 'store'], [/написать|сообщени|подарк/i, 'send'], [/агентств/i, 'building'], [/telegram|телеграм|чат|ваканс/i, 'chat'], [/блог/i, 'phone'],
    [/дешёв|дешев|цен/i, 'tag'], [/ключ|\bpro\b/i, 'key'], [/нейросет|ии\b|ai\b/i, 'chip'], [/деньг|денег|оплат/i, 'coins'], [/клиент/i, 'people'],
    [/логик|мышлен|думает/i, 'compass'], [/пометк|читать|как устроен/i, 'doc'],
  ];
  const pick = (title, fallback) => { for (const [re, k] of RULES) if (re.test(title)) return k; return fallback || 'speech'; };
  // урок целиком: по главной теме названия
  const LESSON = [[/ke studio/i, 'app'], [/скилл|навык/i, 'notebook'], [/нейросет/i, 'chip'], [/логик|мышлен/i, 'compass'], [/деньг/i, 'coins'], [/клиент/i, 'people']];
  const lessonIcon = (title) => { for (const [re, k] of LESSON) if (re.test(title)) return k; return pick(title, 'doc'); };

  // смысл значка = цвет (палитра KE Script): красный хук и внимание, золото нейросеть и деньги, синий экран и монтаж; остальные графит
  const TONE = { hook: 'hook', alert: 'hook', target: 'hook', flag: 'hook', ban: 'hook',
    chip: 'ai', key: 'ai', coins: 'ai', trophy: 'ai', sliders: 'ai', compass: 'ai', gauge: 'ai', tag: 'ai',
    camera: 'screen', image: 'screen', eye: 'screen', play: 'screen', phone: 'screen', scissors: 'screen', showcase: 'screen', app: 'screen', desk: 'screen', headphones: 'screen' };
  const api = { I, pick, lessonIcon, tone: (k) => TONE[k] || '', svg: (k) => I[k] || I.speech };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KEIcons = api;
})(typeof window !== 'undefined' ? window : globalThis);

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

  // 15.12 его слова про прежние контуры: «не в моём стиле… дёшево… дефолтно… чтобы откликались, запоминались». Язык «Материалов» KE Studio: предмет
  // с заливкой в два тона и одна светящаяся деталь, при наведении деталь двигается. f = основной тон, d = приглушённый, a = деталь (--ia);
  // с приставкой s то же линией. m* = что двигается при наведении (app.css «значки»). Новый значок рисовать здесь же, этим же набором
  const g = (b) => `<svg viewBox="0 0 24 24" class="gi" aria-hidden="true">${b}</svg>`;
  const N = {
    plus: g('<rect class="f" x="10.6" y="4" width="2.8" height="16" rx="1.4"/><rect class="f" x="4" y="10.6" width="16" height="2.8" rx="1.4"/>'),
    clapper: g('<rect class="d" x="3" y="10.4" width="18" height="10.6" rx="2.6"/><rect class="f" x="6.4" y="14" width="7.4" height="1.9" rx=".95"/><rect class="d" x="6.4" y="17.1" width="4.6" height="1.6" rx=".8"/><g class="mclap"><path class="f" d="M3.2 9.3 2.7 6.9a1.9 1.9 0 0 1 1.5-2.3l13.9-2.8a1.9 1.9 0 0 1 2.3 1.5l.4 2.4z"/><path class="a" d="m7.2 4 2.7 3.9 3-.6-2.7-3.9zM13.4 2.8l2.6 3.9 3-.6-2.6-3.9z"/></g>'),
    style: g('<path class="sd" d="M4.6 15.2V12a7.4 7.4 0 0 1 12.7-5.2M19.4 11.4V15"/><path class="sf" d="M8 18.6v-6.4a4 4 0 0 1 8 0v3.6"/><path class="sa ma" d="M12 12.2v8.2"/>'),
    gear: g('<rect class="d" x="3" y="6.1" width="18" height="2.2" rx="1.1"/><rect class="d" x="3" y="15.7" width="18" height="2.2" rx="1.1"/><circle class="f mk1" cx="8.4" cy="7.2" r="3.5"/><circle class="a mk2" cx="15.4" cy="16.8" r="3.5"/>'),
    theme: g('<circle class="d" cx="7.4" cy="7.4" r="4"/><circle class="a ma" cx="16.6" cy="7.4" r="4"/><circle class="f" cx="7.4" cy="16.6" r="4"/><circle class="d2" cx="16.6" cy="16.6" r="4"/>'),
    appicon: g('<rect class="f ma" x="3.4" y="3.4" width="17.2" height="17.2" rx="5.2"/><path class="sk" d="M7.8 9h8.4M7.8 12.2h8.4M7.8 15.4h4.8"/>'),
    colors: g('<circle class="f o7" cx="8.6" cy="9.2" r="5.2"/><circle class="a o8 ma" cx="15.4" cy="9.2" r="5.2"/><circle class="d2 o7" cx="12" cy="15" r="5.2"/>'),
    type: g('<path class="sf" d="M2.8 19 7.7 5.4h1.2L13.8 19M4.7 14.3h7.2"/><path class="sa ma" d="M15.4 12c.7-.8 1.6-1.2 2.6-1.2 1.7 0 2.6 1 2.6 2.6V19M20.6 14.9c-3.2 0-5.3.7-5.3 2.4 0 1.1.9 1.9 2.2 1.9 1.7 0 3.1-1.3 3.1-3"/>'),
    fit: g('<rect class="d" x="3" y="3" width="18" height="18" rx="4.4"/><rect class="f" x="6.8" y="7" width="10.4" height="2.2" rx="1.1"/><rect class="f" x="6.8" y="11" width="10.4" height="2.2" rx="1.1"/><rect class="a mw" x="6.8" y="15" width="6" height="2.2" rx="1.1"/>'),
    width: g('<rect class="a ml" x="2.4" y="4" width="2.4" height="16" rx="1.2"/><rect class="a mr" x="19.2" y="4" width="2.4" height="16" rx="1.2"/><rect class="f" x="7.4" y="6.8" width="9.2" height="2.2" rx="1.1"/><rect class="d" x="7.4" y="10.9" width="9.2" height="2.2" rx="1.1"/><rect class="f" x="7.4" y="15" width="5.6" height="2.2" rx="1.1"/>'),
    cards: g('<rect class="d" x="2.6" y="4" width="18.8" height="7" rx="2.4"/><rect class="d" x="2.6" y="13" width="18.8" height="7" rx="2.4"/><rect class="a mu" x="5.2" y="5.6" width="2.4" height="3.8" rx="1.2"/><rect class="a md" x="5.2" y="14.6" width="2.4" height="3.8" rx="1.2"/><rect class="f" x="9.6" y="6.4" width="8.6" height="2.2" rx="1.1"/><rect class="f" x="9.6" y="15.4" width="6" height="2.2" rx="1.1"/>'),
    rows: g('<rect class="f mu" x="3" y="3.6" width="18" height="4.6" rx="2.1"/><rect class="d" x="3" y="9.7" width="18" height="4.6" rx="2.1"/><rect class="d md" x="3" y="15.8" width="18" height="4.6" rx="2.1"/><circle class="a mu" cx="6" cy="5.9" r="1.25"/>'),
    checklist: g('<path class="sa ma" stroke-width="2.6" d="m3 7.4 2.3 2.3L9.6 5"/><rect class="f" x="12.4" y="5.4" width="9" height="3" rx="1.5"/><path class="sd" stroke-width="2.6" d="m3 16.9 2.3 2.3 4.3-4.7"/><rect class="d" x="12.4" y="15" width="9" height="3" rx="1.5"/>'),
    lang: g('<rect class="d" x="2.6" y="2.8" width="12" height="12" rx="3.4"/><path class="sf" d="m5.8 11.6 2.8-6 2.8 6M6.8 9.6h3.6"/><g class="ma"><rect class="f" x="9.6" y="9.4" width="12" height="12" rx="3.4"/><path class="sk" d="M17.6 18.4v-6h-2.3a1.7 1.7 0 0 0 0 3.5h2.3m-2 0-2 2.5"/></g>'),
    folder: g('<path class="d" d="M3 7.2a2.4 2.4 0 0 1 2.4-2.4h3.4c.7 0 1.3.3 1.8.8l1 1.2h7a2.4 2.4 0 0 1 2.4 2.4v2H3z"/><rect class="a mu" x="6.4" y="7.4" width="11.2" height="8" rx="1.5"/><path class="f" d="M2.6 11.6a1.5 1.5 0 0 1 1.5-1.6h15.8a1.5 1.5 0 0 1 1.5 1.6l-.6 6a2.4 2.4 0 0 1-2.4 2.2H5.6a2.4 2.4 0 0 1-2.4-2.2z"/>'),
    notes: g('<rect class="d" x="6.6" y="2.8" width="13.4" height="16.4" rx="2.8" transform="rotate(7 13 11)"/><rect class="f" x="4" y="4.4" width="13.4" height="16.8" rx="2.8"/><path class="sk" d="M7.4 12.4h6.6M7.4 15.8h4.2"/><path class="a mu" d="M11.6 4.4h3.4v6.1l-1.7-1.3-1.7 1.3z"/>'),
    wave: g('<rect class="d mb" x="2.8" y="9.6" width="2.4" height="4.8" rx="1.2"/><rect class="f mb" x="6.8" y="6.4" width="2.4" height="11.2" rx="1.2"/><rect class="a mb" x="10.8" y="3" width="2.4" height="18" rx="1.2"/><rect class="f mb" x="14.8" y="7.2" width="2.4" height="9.6" rx="1.2"/><rect class="d mb" x="18.8" y="10" width="2.4" height="4" rx="1.2"/>'),
    doc: g('<path class="f" d="M5 5.4A2.6 2.6 0 0 1 7.6 2.8h5.9L19 8.3v10.3a2.6 2.6 0 0 1-2.6 2.6H7.6A2.6 2.6 0 0 1 5 18.6z"/><path class="a ma" d="M13.4 2.8 19 8.4h-3.6a2 2 0 0 1-2-2z"/><path class="sk" d="M8.4 12.4h7.2M8.4 16h4.4"/>'),
    play: g('<circle class="d" cx="12" cy="12" r="9.2"/><path class="a ma" d="M9.6 7.9v8.2a.9.9 0 0 0 1.4.8l6.2-4.1a.9.9 0 0 0 0-1.6L11 7.1a.9.9 0 0 0-1.4.8z"/>'),
    idcard: g('<circle class="a ma" cx="12" cy="7.6" r="4.4"/><path class="f" d="M3.8 20.2a8.2 8.2 0 0 1 16.4 0 1 1 0 0 1-1 1H4.8a1 1 0 0 1-1-1z"/>'),
    pencil: g('<rect class="d" x="3.4" y="19" width="17.2" height="2.2" rx="1.1"/><g class="ma"><path class="f" d="m6 12.2 7.9-7.9 4 4L10 16.2l-4.7 1.1a.6.6 0 0 1-.7-.7z"/><path class="a" d="m13.9 4.3 1.2-1.2a1.9 1.9 0 0 1 2.7 0l1.3 1.3a1.9 1.9 0 0 1 0 2.7l-1.2 1.2z"/></g>'),
    trophy: g('<path class="sd" d="M6.4 5.6H3.6v1.6a3.6 3.6 0 0 0 3.6 3.6M17.6 5.6h2.8v1.6a3.6 3.6 0 0 1-3.6 3.6"/><path class="f" d="M6.2 3h11.6v6.4a5.8 5.8 0 0 1-11.6 0z"/><path class="a ma" d="m12 4.9 1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z"/><rect class="d" x="10.8" y="14.8" width="2.4" height="3.4"/><rect class="f" x="7.4" y="18" width="9.2" height="3" rx="1.5"/>'),
    gauge: g('<path class="sd" stroke-width="3" d="M4.2 17.4a8.4 8.4 0 1 1 15.6 0"/><path class="sf" stroke-width="3" d="M4.2 17.4A8.4 8.4 0 0 1 8 6.9"/><path class="sa mn" d="m12 14.4 3.4-4.2"/><circle class="a" cx="12" cy="14.6" r="2.2"/>'),
    ban: g('<circle class="sf" cx="12" cy="12" r="8"/><path class="sa ma" d="M6.6 17.4 17.4 6.6"/>'),
    box: g('<path class="d md" d="m12 13.2 8.8 4.1-8.2 3.8a1.5 1.5 0 0 1-1.2 0l-8.2-3.8z"/><path class="f" d="m12 8.6 8.8 4.1-8.2 3.8a1.5 1.5 0 0 1-1.2 0l-8.2-3.8z"/><path class="a mu" d="M11.4 3a1.5 1.5 0 0 1 1.2 0l8.2 3.8-8.2 3.8a1.5 1.5 0 0 1-1.2 0L3.2 6.8z"/>'),
    alert: g('<path class="d" d="M10 4a2.3 2.3 0 0 1 4 0l7.4 13a2.3 2.3 0 0 1-2 3.4H4.6a2.3 2.3 0 0 1-2-3.4z"/><rect class="a ma" x="10.8" y="8.2" width="2.4" height="6" rx="1.2"/><circle class="a" cx="12" cy="16.9" r="1.4"/>'),
    key: g('<path class="sf" stroke-width="2.6" d="M11.2 12.8 19.4 4.6M16 8l2.6 2.6"/><circle class="a ma" cx="8.2" cy="15.8" r="5"/><circle class="k" cx="7.6" cy="16.4" r="1.7"/>'),
    lock: g('<path class="sd" stroke-width="2.4" d="M8 11V8a4 4 0 0 1 8 0v3"/><rect class="f" x="4.8" y="10.4" width="14.4" height="10.6" rx="3"/><rect class="k" x="11" y="14" width="2" height="3.6" rx="1"/>'),
    hist: g('<circle class="d" cx="12" cy="12" r="9.2"/><path class="sf" d="M12 7.2V12"/><path class="sa mn" d="m12 12 3.6 2.2"/>'),
    minus: g('<rect class="f" x="4" y="10.6" width="16" height="2.8" rx="1.4"/>'),
    trash: g('<path class="d" d="M5.6 8.4h12.8l-.9 10.3a2.6 2.6 0 0 1-2.6 2.4H9.1a2.6 2.6 0 0 1-2.6-2.4z"/><path class="sf" d="M10 12v5M14 12v5"/><path class="f mlid" d="M9.2 4.3c.2-.9.9-1.5 1.8-1.5h2c.9 0 1.6.6 1.8 1.5l.1.5h3.7a1.2 1.2 0 0 1 0 2.4H5.4a1.2 1.2 0 0 1 0-2.4h3.7z"/>'),
    copy: g('<rect class="d" x="8.4" y="3" width="12.6" height="12.6" rx="3.2"/><rect class="f mc" x="3" y="8.4" width="12.6" height="12.6" rx="3.2"/>'),
    mic: g('<rect class="f" x="8.4" y="2.6" width="7.2" height="11.8" rx="3.6"/><path class="sd" d="M5 11.4a7 7 0 0 0 14 0M12 18.4v2.8"/>'),
    screen: g('<rect class="d" x="2.6" y="4" width="18.8" height="12.6" rx="2.8"/><path class="f" d="M10 8v4.6a.7.7 0 0 0 1 .6l3.9-2.3a.7.7 0 0 0 0-1.2L11 7.4a.7.7 0 0 0-1 .6z"/><rect class="f" x="7.4" y="18.4" width="9.2" height="2.2" rx="1.1"/>'),
    insert: g('<rect class="d" x="5.6" y="3" width="15.6" height="12.4" rx="2.8"/><rect class="f" x="2.8" y="7.8" width="15.6" height="13" rx="2.8"/><path class="k" d="m5.4 18 3.7-4.4a.8.8 0 0 1 1.2 0l1.7 1.9 1-1a.8.8 0 0 1 1.2 0l2 3.5z"/><circle class="k" cx="14" cy="11.4" r="1.3"/>'),
    good: g('<path class="d" d="M12 2.4c1.3 0 2 1.4 3.2 1.8s2.7-.3 3.6.6.2 2.4.6 3.6 1.8 1.9 1.8 3.2-1.4 2-1.8 3.2.3 2.7-.6 3.6-2.4.2-3.6.6-1.9 1.8-3.2 1.8-2-1.4-3.2-1.8-2.7.3-3.6-.6-.2-2.4-.6-3.6S2.8 12.9 2.8 11.6s1.4-2 1.8-3.2-.3-2.7.6-3.6 2.4-.2 3.6-.6S10.700 2.4 12 2.400z"/><path class="sf" stroke-width="2.6" d="m8.2 11.900 2.700 2.700 5-5.400"/>'),
  };
  for (const k of Object.keys(N)) N[k] = N[k].replace('class="gi"', `class="gi g-${k}"`);   // имя значка в классе: «Больше цвета» красит детали по смыслу
  N.target = N.style; N.sliders = N.gear; N.stopwatch = N.fit; N.ruler = N.width; N.chat = N.wave; N.speech = N.wave; N.camera = N.screen; N.image = N.insert;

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
  const api = { I, N, pick, lessonIcon, tone: (k) => TONE[k] || '', svg: (k) => N[k] || I[k] || N.wave };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KEIcons = api;
})(typeof window !== 'undefined' ? window : globalThis);

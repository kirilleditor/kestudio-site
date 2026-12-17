// тема KE Studio до первой отрисовки: отдельный файл, потому что CSP запрещает inline-скрипт
// 15.12 его слова: «светлая тема — включался бы цвет бумага по стандарту, тёмная — тёмная, ничего не выбрано — бумага». Сам выбрал в «Персонализации» = его выбор
// (в показе KE Studio окно тёмное, как было)
window.KS_SYS_THEME = () => (/\/demo\//.test(location.pathname) || matchMedia('(prefers-color-scheme: dark)').matches ? 'temnaya' : 'bumaga');
// 16.12 «смена темы в зависимости от времени, как Night Shift»: ks-sched { day, eve, from: 'ЧЧ:ММ', to: 'ЧЧ:ММ' }; день = [from, to), можно и через полночь
window.KS_SCHED = (s, at) => { const m = (t) => { const x = String(t || '').match(/^(\d\d?):(\d\d)$/); return x ? +x[1] * 60 + +x[2] : NaN; }, a = m(s && s.from), b = m(s && s.to), d = at || new Date(), n = d.getHours() * 60 + d.getMinutes(); if (!s || isNaN(a) || isNaN(b)) return ''; return (a === b || (a < b ? n >= a && n < b : n >= a || n < b)) ? s.day : s.eve; };
// 16.12 «твои варианты нравятся, добавить… и возможность самому настроить свой цвет»: тема из одного тона. [тон 0–360, насыщенность 0–130, светлая]; остальное
// считается в oklch при одной и той же светлоте, поэтому текст читается на любом цвете (проверка: проверки/круг 24.js)
window.KS_MORE = { les: [155, 80, 0], okean: [205, 85, 0], vino: [15, 80, 0], myata: [165, 90, 1], nebo: [238, 90, 1], persik: [55, 100, 1] };
window.KS_TONE = (t) => { if (window.KS_MORE[t]) return window.KS_MORE[t]; if (t !== 'own') return null; let o = null; try { o = JSON.parse(localStorage.getItem('ks-own')); } catch (e) {} return Array.isArray(o) && o.length === 3 && o.every((x) => typeof x === 'number' && isFinite(x)) ? o : [265, 70, 0]; };
const KS_VARS = ['bg', 'text', 'read', 'muted', 'soft', 'glass', 'line', 'menu', 'g1', 'g2', 'g3', 'kb1', 'kb2', 'kl1', 'kl2', 'tb1', 'tb2', 'sapph'];
window.KS_PAINT = (t) => {   // ставит тему целиком: атрибут, светлая ли, свои переменные
  const H = document.documentElement, o = window.KS_TONE(t), lt = o ? !!o[2] : ['svetlaya', 'rozovaya', 'bumaga'].includes(t), base = o ? (lt ? 'bumaga' : 'sinyaya') : t;
  base === 'temnaya' ? H.removeAttribute('data-theme') : H.setAttribute('data-theme', base); H.classList.toggle('lt', lt); H.classList.toggle('tone', !!o);   // не own: так уже зовётся блок в app.css, он добавлял всему окну отступ 14 px (круг 25)
  KS_VARS.forEach((k) => H.style.removeProperty('--' + k)); H.style.removeProperty('--w'); ['--d1', '--d2', '--d3', '--d4'].forEach((k) => H.style.removeProperty(k)); if (!o) return lt;
  const c = (l, k, a = 1) => `oklch(${l} ${(k * o[1] / 100).toFixed(3)} ${o[0]} / ${a})`;
  const V = lt ? [c(.945, .03), c(.23, .035), c(.23, .035, .9), c(.3, .04, .82), c(.33, .045, .78), c(.995, .012, .66), c(.35, .07, .13), c(.985, .016), c(.995, .015, .9), c(.92, .05, .7), c(.86, .07, .6), c(.995, .01), c(.975, .02), c(.88, .04), c(.9, .04), '#fff', c(.92, .04), c(.46, .13)]
    : [c(.185, .045), '', '', '', '', c(.62, .09, .16), c(.86, .05, .13), c(.265, .06), c(.55, .14, .38), c(.45, .12, .3), c(.5, .13, .26), c(.295, .075), c(.245, .06), c(.36, .085), c(.4, .09), c(.48, .12), c(.3, .085), c(.5, .14)];
  V.forEach((v, i) => { if (v) H.style.setProperty('--' + KS_VARS[i], v); }); if (lt) H.style.setProperty('--w', '30,30,36');
  // значки: первый в тон темы, остальные сочные (в «Небе» и «Лесу» были бурые от «Бумаги»)
  [`oklch(${lt ? .56 : .6} ${Math.min(.16, .1 + .06 * o[1] / 100).toFixed(3)} ${o[0]})`, '#d08a12', lt ? '#1c9a68' : '#1fa574', '#e05f3f'].forEach((v, i) => H.style.setProperty('--d' + (i + 1), v)); return lt;
};
// фон окна для main.js (до первого кадра следующего запуска) нужен в hex
window.KS_HEX = (t) => { const o = window.KS_TONE(t); if (!o) return ''; const L = o[2] ? .945 : .185, C = (o[2] ? .03 : .045) * o[1] / 100, h = o[0] * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((x) => Math.round(255 * Math.min(1, Math.max(0, x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055))).toString(16).padStart(2, '0')).join(''); };
(() => { let t = ''; try { t = window.KS_SCHED(JSON.parse(localStorage.getItem('ks-sched'))) || JSON.parse(localStorage.getItem('ks-theme')); } catch (e) {} t = t || window.KS_SYS_THEME();
  window.KS_PAINT(t); })();
// «Цвета» в Персонализации до первого кадра, без мигания. 15.12 его слова: «по стандарту больше цвета, был вариант минимум и ещё больше»:
// min / more / max (основной с 15.12, его «по стандарту тоже больше цветов»). Ключ новый: прежний ks-colors записывал «Минимум» всем, кто ничего не выбирал
(() => { let c = 'max'; try { c = JSON.parse(localStorage.getItem('ks-colors3')) || c; } catch (e) {} const L = document.documentElement.classList; L.toggle('cl-more', c !== 'min'); L.toggle('cl-max', c === 'max'); })();
(() => { try { const w = JSON.parse(localStorage.getItem('ks-width')); if (w === 'narrow' || w === 'wide') document.documentElement.classList.add('w-' + w); } catch (e) {} })();
(() => { let k = 'color'; try { k = JSON.parse(localStorage.getItem('ks-ic')) || k; } catch (e) {} document.documentElement.classList.toggle('ic-col', k !== 'theme'); })();   // «Иконки»: цветные основные (его «давай по стандарту всё-таки цветную плитку»)
(() => { let k = 'edge'; try { k = JSON.parse(localStorage.getItem('ks-card')) || k; } catch (e) {} document.documentElement.classList.add('cd-' + k); })();   // «Подсветка» карточек «Этапов»: edge, haze, bar, gem
(() => { try { const f = JSON.parse(localStorage.getItem('ks-font')); if (f === 'book' || f === 'mono') document.documentElement.classList.add('ft-' + f); } catch (e) {} })();   // «Шрифт сценария»
(() => { try { const h = JSON.parse(localStorage.getItem('ks-hints')); if (h === 'voice' || h === 'off') document.documentElement.classList.add('cue-' + h); } catch (e) {} })();   // «Подсказки для съёмки»

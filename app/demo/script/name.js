'use strict';
// Имя папки проекта из текста идеи: первые слова, без знаков, которые Windows и Mac не пускают в имя
function safeName(text) {
  let s = String(text || '').split(/\r?\n/).find((l) => l.trim()) || '';
  s = s.split(/[.!?…]\s/)[0].replace(/[.!?…]+$/, '');   // первая фраза идеи, не обрывок второй
  s = s.replace(/[<>:"/\\|?*\u0000-\u001f#«»]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.split(' ').slice(0, 6).join(' ').slice(0, 60).replace(/[. ]+$/, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s = 'Идея ' + s;
  if (!s) s = 'Идея';
  return s[0].toUpperCase() + s.slice(1);
}
module.exports = { safeName };

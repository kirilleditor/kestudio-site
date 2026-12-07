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
// 06.12 его слова (идея «Короче, я хочу ролик про K script…» получила название «Короче, я хочу ролик про K»): «надо сделать так, чтобы
// название сценария делалось в соответствии с тем, о чём сценарий… автоматически нормальное название». Название по смыслу даёт нейросеть:
// сразу после создания проекта лёгким запросом (titleAsk), потом из заголовка готового сценария. cleanTitle: ответ → одна чистая строка
// или '' (ответ не похож на название: пусто, абзац, отказ)
const titleAsk = (idea) => `Придумай название для ролика по этой идее автора. От 2 до 5 слов, по сути ролика, на языке идеи. Без кавычек, без точки в конце, без слов «ролик», «видео» и «сценарий», без вступления. Ответь одной строкой: только название.\n\nИдея (его слова):\n${String(idea || '').slice(0, 3000)}`;
function cleanTitle(raw) {
  let s = (String(raw || '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean)[0] || '');
  s = s.replace(/^#+\s*/, '').replace(/^(название|title)\s*[:\-]\s*/i, '').replace(/\*\*/g, '').replace(/^["'«»“”„‘’`\s]+|["'«»“”„‘’`.…\s]+$/g, '').replace(/\s+/g, ' ').trim();
  const words = s.split(' ').length;
  if (!s || s.length > 70 || words > 9) return '';
  return s[0].toUpperCase() + s.slice(1);
}
module.exports = { safeName, titleAsk, cleanTitle };

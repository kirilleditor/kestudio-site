'use strict';
// Разбор сценария .md в структуру для читалки. Формат урока:
//   # Урок 02. Название / **Для кого:** … / > заметка / ## Карта (пропускается) / ## 0:00 Глава … / ## Что снять … (к съёмке)
// Любой другой .md = документ: # заголовок и ## разделы.
// Метки в тексте: [ЭКРАН: …] [ВСТАВКА: …] [ТВОЁ: …] [ПРОВЕРЬ: …], всё прочее в [ ] = ремарка исполнения. Скобки бывают вложенные.
(function (root) {
  const TAGS = { 'ЭКРАН': 'screen', 'ВСТАВКА': 'insert', 'ТВОЁ': 'mine', 'ТВОЕ': 'mine', 'ПРОВЕРЬ': 'check' };

  // текст -> сегменты: ['t', текст] | ['tag', вид, [сегменты]]
  function inline(s) {
    const out = [];
    let buf = '', i = 0;
    while (i < s.length) {
      if (s[i] === '[') {
        let depth = 0, j = i;
        for (; j < s.length; j++) { if (s[j] === '[') depth++; else if (s[j] === ']' && --depth === 0) break; }
        if (j < s.length && s[j + 1] !== '(') {   // [текст](ссылка) это ссылка, не метка
          let body = s.slice(i + 1, j);
          const head = body.split(':')[0].trim().toUpperCase();
          const kind = TAGS[head] || 'remark';
          if (kind !== 'remark') body = body.includes(':') ? body.slice(body.indexOf(':') + 1).trim() : '';
          buf = buf.replace(/[🔴🟡]\s*$/u, '');   // кружок перед меткой = её цвет
          if (buf) out.push(['t', buf]);
          out.push(['tag', kind, inline(body)]);
          buf = ''; i = j + 1;
          continue;
        }
      }
      buf += s[i++];
    }
    if (buf) out.push(['t', buf]);
    return out;
  }

  // пробелы по краям абзаца после вырезанной метки
  function trim(segs) {
    const s = segs.map((x) => x.slice());
    if (s[0] && s[0][0] === 't') s[0][1] = s[0][1].replace(/^\s+/, '');
    const l = s[s.length - 1];
    if (l && l[0] === 't') l[1] = l[1].replace(/\s+$/, '');
    return s.filter((x) => x[0] === 'tag' || x[1]);
  }

  const kindOf = (l) => /^\s*[-*] /.test(l) ? 'ul' : /^\s*\d+\. /.test(l) ? 'ol' : l.startsWith('>') ? 'quote'
    : l.startsWith('|') ? 'table' : /^#{3,6} /.test(l) ? 'h' : 'p';

  // строки -> блоки: p, ul, ol, quote, table, h, cue (абзац из одной метки)
  function blocks(lines) {
    const out = [];
    let kind = null, buf = [];
    const flush = () => {
      if (!buf.length) return;
      if (kind === 'ul' || kind === 'ol') out.push({ k: kind, items: buf.map((l) => inline(l.replace(/^\s*([-*]|\d+\.) /, ''))) });
      else if (kind === 'quote') out.push({ k: 'quote', v: inline(buf.map((l) => l.replace(/^>\s?/, '').trim()).join(' ')) });
      else if (kind === 'table') {
        const rows = buf.filter((l) => !/^\|[\s\-:|]+\|$/.test(l.trim())).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())));
        out.push({ k: 'table', rows });
      } else if (kind === 'h') buf.forEach((l) => out.push({ k: 'h', v: inline(l.replace(/^#+ /, '')) }));
      else out.push({ k: 'p', v: inline(buf.map((l) => l.trim()).join(' ')) });
      buf = []; kind = null;
    };
    for (const l of lines) {
      if (!l.trim() || l.trim() === '---') { flush(); continue; }
      const k = kindOf(l);
      if (k !== kind) { flush(); kind = k; }
      buf.push(l);
    }
    flush();
    // «Экран» и «Вставка» уходят строкой под абзац, «Твоё» и «Проверь» остаются в предложении
    // (его слова 03.12, круг 8: когда «Твоё» вырезалось карточкой, точки повисали отдельно: «какие-то точки непонятные»)
    const res = [];
    for (const b of out) {
      if (b.k !== 'p') { res.push(b); continue; }
      const txt = [], cues = [];
      for (const x of b.v) {
        if (x[0] === 'tag' && (x[1] === 'screen' || x[1] === 'insert')) cues.push({ k: 'cue', kind: x[1], v: x[2] });
        else if (x[0] === 't' && txt.length && txt[txt.length - 1][0] === 't') txt[txt.length - 1] = ['t', txt[txt.length - 1][1] + x[1]];
        else txt.push(x);
      }
      // шов после вырезанной метки: двойной пробел и пробел перед знаком препинания
      const v = trim(txt.map((x, i) => (x[0] !== 't' ? x : ['t', x[1].replace(/\s{2,}/g, ' ').replace(/\s+([.,!?:;…])/g, '$1').replace(i === 0 ? /^\s*[.,;:]\s*/ : /$^/, '')])));
      if (v.some((x) => x[0] === 'tag' || /[^\s.,;:]/.test(x[1]))) res.push({ k: 'p', v });
      res.push(...cues);
    }
    return res;
  }

  // '## заголовок' -> [{title, lines}]; до первого заголовка title = ''
  function sections(lines) {
    const res = [{ title: '', lines: [] }];
    for (const l of lines) {
      if (/^## /.test(l)) res.push({ title: l.slice(3).trim(), lines: [] });
      else res[res.length - 1].lines.push(l);
    }
    return res;
  }

  function parse(text, name) {
    const lines = text.replace(/\r/g, '').split('\n');
    const first = lines.findIndex((l) => /^# /.test(l));
    const title = first >= 0 ? lines[first].slice(2).trim() : name.replace(/\.md$/i, '');
    const rest = first >= 0 ? lines.slice(first + 1) : lines;
    const secs = sections(rest);
    const m = title.match(/^Урок\s+(\d+)\.?\s*(.+)$/i);
    const hasTc = secs.some((s) => /^\d+:\d\d\s/.test(s.title));
    if (!m && !hasTc) {
      return { kind: 'doc', name, title, lead: blocks(secs[0].lines), sections: secs.slice(1).map((s) => ({ title: s.title, b: blocks(s.lines) })) };
    }
    const meta = [], note = [];
    for (const l of secs[0].lines) {
      const mm = l.match(/^\*\*(.+?):\*\*\s*(.+)$/);
      if (mm) meta.push([mm[1], inline(mm[2])]);
      else if (l.startsWith('>')) note.push(l);
    }
    const chapters = [], extras = [];
    for (const s of secs.slice(1)) {
      if (/^карта$/i.test(s.title)) continue;
      const tc = s.title.match(/^(\d+:\d\d)\s+(.+)$/);
      if (tc) chapters.push({ tc: tc[1], title: tc[2], b: blocks(s.lines) });
      else extras.push({ title: s.title, b: blocks(s.lines) });
    }
    return { kind: 'lesson', name, num: m ? m[1] : '', title: m ? m[2] : title, meta, note: blocks(note), chapters, extras };
  }

  const plain = (segs) => segs.map((x) => (x[0] === 't' ? x[1] : plain(x[2]))).join('').replace(/\*\*|`/g, '');

  // всё, что ждёт автора: метки «Твоё» и «Проверь» по главам
  function todos(doc) {
    const items = [];
    const walk = (segs, ch) => segs.forEach((x) => {
      if (x[0] !== 'tag') return;
      if (x[1] === 'mine' || x[1] === 'check') items.push({ k: x[1], text: plain(x[2]), ch });
      walk(x[2], ch);
    });
    const scan = (bs, ch) => bs.forEach((b) => {
      if (b.k === 'cue') { if (b.kind === 'mine' || b.kind === 'check') items.push({ k: b.kind, text: plain(b.v), ch }); walk(b.v, ch); return; }
      [b.v, ...(b.items || []), ...((b.rows || []).flat())].forEach((s) => s && walk(s, ch));
    });
    if (doc.kind !== 'lesson') return items;
    scan(doc.note, null);
    doc.chapters.forEach((c, i) => scan(c.b, i));
    return items;
  }

  const api = { inline, blocks, parse, plain, todos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KEParse = api;
})(typeof window !== 'undefined' ? window : globalThis);

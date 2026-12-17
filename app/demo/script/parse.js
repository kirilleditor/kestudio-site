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
  // base = номер первой строки в файле: у каждого блока a..b, строки файла, откуда он (правка текста прямо в окне, 04.12)
  function blocks(lines, base = 0) {
    const out = [];
    let kind = null, buf = [], at = 0;
    const flush = () => {
      if (!buf.length) return;
      const a = base + at, b = a + buf.length - 1, add = (x) => out.push(Object.assign(x, { a, b }));
      if (kind === 'ul' || kind === 'ol') add({ k: kind, items: buf.map((l) => inline(l.replace(/^\s*([-*]|\d+\.) /, ''))) });
      else if (kind === 'quote') add({ k: 'quote', v: inline(buf.map((l) => l.replace(/^>\s?/, '').trim()).join(' ')) });
      else if (kind === 'table') {
        const rows = buf.filter((l) => !/^\|[\s\-:|]+\|$/.test(l.trim())).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())));
        add({ k: 'table', rows });
      } else if (kind === 'h') buf.forEach((l, j) => out.push({ k: 'h', v: inline(l.replace(/^#+ /, '')), a: a + j, b: a + j }));
      else add({ k: 'p', v: inline(buf.map((l) => l.trim()).join(' ')) });
      buf = []; kind = null;
    };
    lines.forEach((l, i) => {
      if (!l.trim() || l.trim() === '---') { flush(); return; }
      const k = kindOf(l);
      if (k !== kind) { flush(); kind = k; }
      if (!buf.length) at = i;
      buf.push(l);
    });
    flush();
    // «Экран» и «Вставка» уходят строкой под абзац, «Твоё» и «Проверь» остаются в предложении
    // (его слова 03.12, круг 8: когда «Твоё» вырезалось карточкой, точки повисали отдельно: «какие-то точки непонятные»)
    const res = [];
    for (const b of out) {
      if (b.k !== 'p') { res.push(b); continue; }
      const txt = [], cues = [];
      for (const x of b.v) {
        if (x[0] === 'tag' && (x[1] === 'screen' || x[1] === 'insert')) cues.push({ k: 'cue', kind: x[1], v: x[2], a: b.a, b: b.b });   // строка под абзацем правится вместе с ним
        else if (x[0] === 't' && txt.length && txt[txt.length - 1][0] === 't') txt[txt.length - 1] = ['t', txt[txt.length - 1][1] + x[1]];
        else txt.push(x);
      }
      // шов после вырезанной метки: двойной пробел и пробел перед знаком препинания
      const v = trim(txt.map((x, i) => (x[0] !== 't' ? x : ['t', x[1].replace(/\s{2,}/g, ' ').replace(/\s+([.,!?:;…])/g, '$1').replace(i === 0 ? /^\s*[.,;:]\s*/ : /$^/, '')])));
      if (v.some((x) => x[0] === 'tag' || /[^\s.,;:]/.test(x[1]))) res.push({ k: 'p', v, a: b.a, b: b.b });
      res.push(...cues);
    }
    return res;
  }

  // '## заголовок' -> [{title, lines}]; до первого заголовка title = ''
  // at = строка «## …» в файле, base = строка первой строки раздела
  function sections(lines, off) {
    const res = [{ title: '', lines: [], at: -1, base: off }];
    lines.forEach((l, i) => {
      if (/^## /.test(l)) res.push({ title: l.slice(3).trim(), lines: [], at: off + i, base: off + i + 1 });
      else res[res.length - 1].lines.push(l);
    });
    return res;
  }

  function parse(text, name) {
    const lines = text.replace(/\r/g, '').split('\n');
    const first = lines.findIndex((l) => /^# /.test(l));
    const title = first >= 0 ? lines[first].slice(2).trim() : name.replace(/\.md$/i, '');
    const rest = first >= 0 ? lines.slice(first + 1) : lines;
    const secs = sections(rest, first + 1);
    const m = title.match(/^Урок\s+(\d+)\.?\s*(.+)$/i);
    const hasTc = secs.some((s) => /^\d+:\d\d\s/.test(s.title));
    if (!m && !hasTc) {
      return { kind: 'doc', name, title, at: first, lead: blocks(secs[0].lines, secs[0].base), sections: secs.slice(1).map((s) => ({ title: s.title, at: s.at, b: blocks(s.lines, s.base) })) };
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
      if (tc) chapters.push({ tc: tc[1], title: tc[2], at: s.at, b: blocks(s.lines, s.base) });
      else extras.push({ title: s.title, at: s.at, b: blocks(s.lines, s.base) });
    }
    // note собран из разрозненных строк: без a..b, в окне не правится
    return { kind: 'lesson', name, num: m ? m[1] : '', title: m ? m[2] : title, at: first, meta, note: blocks(note).map(({ a, b, ...x }) => x), chapters, extras };
  }

  const plain = (segs) => segs.map((x) => (x[0] === 't' ? x[1] : plain(x[2]))).join('').replace(/\*\*|`/g, '').replace(/(^|[^*\wа-яё])\*(?![\s*])([^*\n]{1,300}?)(?<![\s*])\*(?![*\wа-яё])/gi, '$1$2');

  // 15.12 «Подсказки для съёмки» в Персонализации: all = всё, voice = только как сказать (пауза, акцент, эмоция), off = ничего.
  // «Экран», «Вставка» и ремарки про монтаж и камеру = что в кадре. «Твоё» и «Проверь» это не подсказки, их не трогаем
  const SHOT = /склей|стык|монтаж|наезд|отъезд|зум|крупн|план(?![а-яё])|кадр|экран|вставк|график|титр|субтитр|переход|камер|хромак|\b(cut|zoom|screen|shot|frame|camera|insert|b-?roll|close-?up|caption)/i;
  const isShot = (t) => SHOT.test(String(t).replace(/(^|\s)(в|на)\s+(камеру|кадр)(?![а-яё])/gi, ' ').replace(/\b(at|into|to) (the )?camera\b/gi, ' '));   // «смотрит в камеру» = как сказать, а не что снять
  const cueHid = (kind, text, level) => (!level || level === 'all' ? false : kind === 'screen' || kind === 'insert' ? true : kind === 'remark' ? level === 'off' || isShot(text) : false);
  function trimCues(doc, level) {   // копия без выключенного: для «Скопировать»
    if (!level || level === 'all') return doc;
    const seg = (v) => v && v.filter((x) => !(x[0] === 'tag' && cueHid(x[1], plain(x[2]), level)));
    const bs = (L) => L.filter((b) => !(b.k === 'cue' && cueHid(b.kind, '', level))).map((b) => ({ ...b, ...(b.v ? { v: seg(b.v) } : {}), ...(b.items ? { items: b.items.map(seg) } : {}), ...(b.rows ? { rows: b.rows.map((r) => r.map(seg)) } : {}) })).filter((b) => !b.v || b.v.some((x) => x[0] === 'tag' || x[1].trim()));
    return doc.kind === 'lesson' ? { ...doc, meta: doc.meta.filter(([k]) => !/^(съёмка|shoot|filming)$/i.test(k)), chapters: doc.chapters.map((c) => ({ ...c, b: bs(c.b) })), extras: [] } : { ...doc, lead: bs(doc.lead), sections: doc.sections.map((s) => ({ ...s, b: bs(s.b) })) };
  }
  // всё, что ждёт автора: метки «Твоё» и «Проверь» по главам
  function todos(doc, level) {
    const items = [];
    const walk = (segs, ch) => segs.forEach((x) => {
      if (x[0] !== 'tag' || cueHid(x[1], plain(x[2]), level)) return;   // «впиши своё» внутри выключенной подсказки не ждём
      if (x[1] === 'mine' || x[1] === 'check') items.push({ k: x[1], text: plain(x[2]), ch });
      walk(x[2], ch);
    });
    const scan = (bs, ch) => bs.forEach((b) => {
      if (b.k === 'cue' && cueHid(b.kind, '', level)) return;
      if (b.k === 'cue') { if (b.kind === 'mine' || b.kind === 'check') items.push({ k: b.kind, text: plain(b.v), ch }); walk(b.v, ch); return; }
      [b.v, ...(b.items || []), ...((b.rows || []).flat())].forEach((s) => s && walk(s, ch));
    });
    if (doc.kind !== 'lesson') return items;
    scan(doc.note, null);
    doc.chapters.forEach((c, i) => scan(c.b, i));
    return items;
  }

  // правка в окне: строки a..b файла как текст и замена их новым текстом; переносы строк файла (CRLF или LF) сохраняются
  const srcOf = (text, a, b) => text.split(/\r?\n/).slice(a, b + 1).join('\n');
  function replaceLines(text, a, b, src) {
    const nl = text.includes('\r\n') ? '\r\n' : '\n', L = text.split(/\r?\n/);
    L.splice(a, b - a + 1, ...(src.trim() ? src.replace(/\s+$/, '').split(/\r?\n/) : []));   // пустой = блок удалён
    return L.join(nl);
  }

  // 15.12 его слова: «включена только речь, при нажатии на текст… спокойно, экран, вставка показывается… теряется нить»: в «Только речь» поле
  // правки показывает ровно то, что на экране. Строки файла = видимые слова (t) и промежутки перед ними (g: пробелы, переносы, скрытые пометки).
  // Он правит слова, пометки остаются в своих промежутках. «Твоё» видно: на экране это пропуск, который надо дописать
  const WORD = /[.,!?:;…]|[^\s.,!?:;…]+/y;   // знак препинания отдельно: «студио. [ПРОВЕРЬ: …].»
  function hiddenAt(s, i, cues) {   // cues: скрыты только «Экран» и «Вставка» (вид «Речь и экран»: они на экране отдельными строками)   // конец скрытой пометки, которая начинается в i, иначе 0
    const a = /[🔴🟡]\s*\[/uy; a.lastIndex = i; const j0 = a.test(s) ? a.lastIndex - 1 : i;
    if (s[j0] !== '[') return 0;
    let d = 0, j = j0;
    for (; j < s.length; j++) { if (s[j] === '[') d++; else if (s[j] === ']' && --d === 0) break; }
    if (j >= s.length || s[j + 1] === '(') return 0;   // не закрыта или это ссылка
    const k = TAGS[s.slice(j0 + 1, j).split(':')[0].trim().toUpperCase()];
    return k === 'mine' || (cues && k !== 'screen' && k !== 'insert') ? 0 : j + 1;
  }
  function speechWords(s, cues) {   // -> [{g, tags, t}], последний без t: хвост после текста
    const out = []; let g = '', tags = [], i = 0;
    while (i < s.length) {
      const h = hiddenAt(s, i, cues);
      if (h) { tags.push(s.slice(i, h)); g += s.slice(i, h); i = h; continue; }
      if (/\s/.test(s[i])) { g += s[i++]; continue; }
      WORD.lastIndex = i; let t = (WORD.exec(s) || [s[i]])[0];
      for (let k = 1; k < t.length; k++) if (hiddenAt(s, i + k, cues)) { t = t.slice(0, k); break; }   // «слово[пауза]»
      out.push({ g, tags, t }); g = ''; tags = []; i += t.length;
    }
    return out.concat({ g, tags, t: '' });
  }
  // промежуток глазами читателя: пометок нет, перенос внутри абзаца = пробел (в списке и таблице остаётся), перед знаком препинания пусто
  const seen = (x, i, rows) => { const b = x.tags.reduce((s, t) => s.replace(t, ''), x.g); return !i || !/\s/.test(b) || (x.tags.length && /^[.,!?:;…]/.test(x.t)) ? '' : rows && /\n/.test(b) ? '\n' : ' '; };
  const isRows = (s) => kindOf(s.split('\n').find((l) => l.trim()) || '') !== 'p';
  const speechText = (src, cues) => speechWords(src, cues).filter((x) => x.t).map((x, i) => seen(x, i, isRows(src)) + x.t).join('');
  function speechMerge(src, text, cues) {   // поле после правки -> строки файла
    const rows = isRows(src), A = speechWords(src, cues), B = speechWords(String(text).replace(/\r/g, '').trim(), cues), tail = A.pop(); B.pop();
    let out = '', held = [], lead = null, a = 0, b = 0, was = '=';
    const put = (tags, y) => { if (tags.length) out += (out && !/\s$/.test(out) ? ' ' : '') + tags.join(' ') + (y.g || !y.t || /^[.,!?:;…]/.test(y.t) ? '' : ' '); out += (out ? y.g : '') + y.t; };
    const as = (x, i, y, tags) => { if (!tags.length && !y.tags.length && y.g === seen(x, i, rows)) out += x.g + y.t; else put([...tags, ...x.tags, ...y.tags], y); };   // промежуток на экране тот же: берём как в файле
    for (const [k] of lcs(A.map((x) => x.t), B.map((x) => x.t))) {
      if (k === '-') { if (was === '=') lead = [A[a], a]; else held.push(...A[a].tags); a++; }   // lead = промежуток перед заменённым местом: достанется первому новому слову
      else if (k === '+') { const y = B[b++]; if (lead) as(...lead, y, []); else put(y.tags, y); lead = null; }   // сам вписал пометку в скобках: остаётся, где вписал
      else { as(A[a], a, B[b++], [...(lead ? lead[0].tags : []), ...held]); lead = null; held = []; a++; }
      was = k;
    }
    put([...(lead ? lead[0].tags : []), ...held], { g: '', t: '' });
    return (out + tail.g).trim();
  }
  // текст n-й пометки «Экран» / «Вставка» абзаца; пусто = пометка убрана вместе со своей строкой
  function cueSet(src, n, text) {
    for (let i = 0; i < src.length; i++) {
      const h = hiddenAt(src, i, true); if (!h) continue;
      if (n--) { i = h - 1; continue; }
      const t = String(text).replace(/\s+/g, ' ').trim(), old = src.slice(i, h);
      return (src.slice(0, i) + (t ? old.slice(0, old.indexOf(':') + 1) + ' ' + t + ']' : '') + src.slice(h)).split('\n').filter((l) => l.trim()).join('\n');
    }
    return src;
  }

  // 04.12 его слова: «после того, как я удалил, время осталось то же самое… автоматический перерасчёт».
  // Темп 2,2 слова в секунду (ai/правила.md), но нейросеть по-разному закладывает время на паузы и вставки «Твоё»
  // (проверено на его 6 сценариях: голый счёт слов уводил YouTube на минуту). Поэтому от опоры: у главы опоры есть запас
  // = её время минус её слова / 2,2; новое время главы = её слова сейчас / 2,2 + запас той же главы опоры (по названию).
  // Опора = текст нейросети (_сценарий нейросети.md), а нет его: текст до правки. Удалённая глава уходит со своим временем.
  // Число строк не меняется (правка в окне считает сдвиг строк), с той же опорой повторный пересчёт ничего не меняет
  const WPS = 2.2;
  function spoken(l) {
    if (/^\s*(#|>|\||\*\*[^*]+:\*\*)/.test(l)) return 0;
    let s = '', d = 0;
    for (const c of l) { if (c === '[') d++; else if (c === ']') d = Math.max(0, d - 1); else if (!d) s += c; }
    return (s.match(/\S*[\p{L}\p{N}]\S*/gu) || []).length;
  }
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const LEN = /^\*\*(Длина|Length):\*\*/i, TIME = /~?\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(сек|sec|мин|min)[a-zа-я]*\.?/iu;
  function chaptersOf(text, fixed) {
    const L = text.split(/\r?\n/), ch = [];
    let lenAt = -1, cur = null;
    L.forEach((l, i) => {
      const h = l.match(/^## (\d+):(\d\d)(\s.*)$/);
      if (h) { cur = { i, tc: +h[1] * 60 + +h[2], title: h[3].trim().toLowerCase(), w: 0 }; ch.push(cur); return; }
      if (/^## /.test(l)) { cur = null; return; }
      if (lenAt < 0 && LEN.test(l)) lenAt = i;
      if (cur) cur.w += spoken(l);
    });
    const m = lenAt >= 0 ? L[lenAt].match(TIME) : null;
    const wm = lenAt >= 0 ? L[lenAt].match(/(\d[\d\s]*)\s*(?:слов|words?)/iu) : null;
    const total = m ? parseFloat(m[0].replace(/^~?\s*/, '').replace(',', '.')) * (/^(мин|min)/i.test(m[1]) ? 60 : 1) : 0;
    // опора = текст до правки, длина в минутах (округлена): последняя глава по словам, иначе от правки к правке округление копилось бы в ней.
    // Опора = текст нейросети (fixed): она не меняется, её «Длина» берём как есть
    const mins = !fixed && m && /^(мин|min)/i.test(m[1]);
    ch.forEach((c, j) => { const end = j + 1 < ch.length ? ch[j + 1].tc : mins ? c.tc + c.w / WPS : Math.max(total, c.tc + c.w / WPS); c.extra = end - c.tc - c.w / WPS; });
    return { L, ch, lenAt, words: wm ? +wm[1].replace(/\s/g, '') : 0 };
  }
  function retime(text, anchor, fixed) {   // fixed = опора это текст нейросети
    const nl = text.includes('\r\n') ? '\r\n' : '\n', { L, ch, lenAt } = chaptersOf(text), AA = chaptersOf(anchor || text, fixed), A = AA.ch.slice();
    if (!ch.length) return text;
    let t = 0;
    ch.forEach((c, j) => {
      let k = A.findIndex((a) => a.title === c.title);
      if (k < 0 && A.length === ch.length && A[j].title !== null) k = j;   // переименовал главу: та же по счёту
      const extra = k >= 0 ? A.splice(k, 1, { title: null })[0].extra : 0;
      L[c.i] = L[c.i].replace(/^## \d+:\d\d/, '## ' + mmss(Math.round(t)));
      t += Math.max(0, c.w / WPS + extra);
    });
    if (lenAt >= 0) {
      const sum = (x) => x.reduce((s, c) => s + c.w, 0);   // слов было по опоре ± сколько он дописал или убрал
      const sec = Math.round(t), n = AA.words ? Math.max(0, AA.words + sum(ch) - sum(AA.ch)) : Math.round(t * WPS);
      const pl = (k) => (k % 10 === 1 && k % 100 !== 11 ? 'слово' : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? 'слова' : 'слов');
      L[lenAt] = L[lenAt]
        .replace(TIME, (m, u) => (/^(сек|sec)/i.test(u) ? `~${sec} ${u}` : `~${Math.max(1, Math.round(sec / 60))} ${u}`))
        .replace(/~?\d[\d\s]*?\s*(слов[а-я]*|words?)/iu, (m, u) => `~${n} ${/^w/i.test(u) ? 'words' : pl(n)}`);
    }
    return L.join(nl);
  }

  // 15.12: сценарий «Готов к съёмке» поправили после утверждения? ok = копия утверждённой версии (_утверждённый.md); её нет (утверждён раньше): по времени файла
  const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const edited = (text, mtime, a, ok) => !!a && (a.status || 'shoot') === 'shoot' && (ok ? flat(ok) !== flat(text) : mtime > (a.at || 0) + 1500);

  // сравнение «нейросеть → он»: общая подпоследовательность строк, внутри изменённого куска по словам.
  // -> строки [['=', текст] | ['-', текст] | ['+', текст], …]; время в заголовках глав не сравниваем (оно пересчитывается само)
  function lcs(a, b) {
    const n = a.length, m = b.length, W = m + 1, T = new Uint32Array((n + 1) * W), out = [];
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * W + j] = a[i] === b[j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { out.push(['=', a[i]]); i++; j++; } else if (T[(i + 1) * W + j] >= T[i * W + j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]);
    }
    while (i < n) out.push(['-', a[i++]]);
    while (j < m) out.push(['+', b[j++]]);
    return out;
  }
  function diff(ai, mine) {
    const body = (t) => { const L = t.replace(/\r/g, '').split('\n'), k = L.findIndex((l) => /^## /.test(l)); return L.slice(k < 0 ? 0 : k).map((l) => l.replace(/^## \d+:\d\d\s+/, '## ').replace(/\s+$/, '')).filter((l) => l.trim()); };
    const A = body(ai), B = body(mine), lines = [];
    const ops = A.length * B.length > 4e6 ? [...A.map((l) => ['-', l]), ...B.map((l) => ['+', l])] : lcs(A, B);   // shortcut: очень длинный текст = весь заменён
    for (let i = 0; i < ops.length;) {
      if (ops[i][0] === '=') { lines.push([['=', ops[i++][1]]]); continue; }
      const del = [], add = [];
      for (; i < ops.length && ops[i][0] !== '='; i++) (ops[i][0] === '-' ? del : add).push(ops[i][1]);
      // кусок поменялся: по словам, перенос строки = отдельный знак, чтобы строки остались строками
      const words = (ls) => ls.join('\n').match(/\n|[^\s]+/g) || [];
      const wa = words(del), wb = words(add);
      const w = wa.length * wb.length > 4e6 ? [...wa.map((x) => ['-', x]), ...wb.map((x) => ['+', x])] : lcs(wa, wb);
      let cur = [];
      const put = (k, x) => { const last = cur[cur.length - 1]; if (last && last[0] === k) last[1] += ' ' + x; else cur.push([k, x]); };
      for (const [k, x] of w) {
        if (x !== '\n') { put(k, x); continue; }
        if (k === '=' || k === '+' || !add.length) { if (cur.length) lines.push(cur); cur = []; }   // строка нейросети, которой у него нет, не рвёт его строку
      }
      if (cur.length) lines.push(cur);
    }
    return lines;
  }
  // сколько слов речи осталось от нейросети, сколько он убрал и дописал
  function diffStats(lines) {
    const st = { same: 0, cut: 0, add: 0 };
    for (const l of lines) {
      if (/^\s*(#|>|\||\*\*[^*]+:\*\*)/.test(l.map((s) => s[1]).join(' '))) continue;
      let d = 0;   // метка [..] может начаться в одном куске и кончиться в другом
      for (const [k, x] of l) for (const w of x.split(/\s+/)) {
        const said = d === 0 && !w.startsWith('[') && /[\p{L}\p{N}]/u.test(w);
        for (const c of w) { if (c === '[') d++; else if (c === ']') d = Math.max(0, d - 1); }
        if (said) st[k === '=' ? 'same' : k === '-' ? 'cut' : 'add']++;
      }
    }
    return st;
  }

  // разбор «что ты поменял» (сравнение.md) -> [{title, why, rule, was, now}]. Новый вид: «## Что поменял» + строки «Правило:», «Раньше:», «Теперь:»
  // (английские Rule/Before/After тоже, ключи бывают жирными). Старый вид 04.12: «- **Что поменял.** почему. Правило: …» без примеров
  function lessonsOf(md) {
    const T = String(md || '').replace(/\r/g, ''), clean = (s) => s.replace(/\*\*/g, '').trim();
    const KEY = /^\s*(?:[-*]\s*)?\**\s*(Правило|Rule|Раньше|Before|Теперь|After)\s*\**\s*:\s*\**\s*(.*)$/i;
    if (/^## /m.test(T)) {
      return T.split(/^## /m).slice(1).map((s) => {
        const L = s.split('\n'), it = { title: clean(L[0]), why: '', rule: '', was: '', now: '' }, why = [];
        for (const l of L.slice(1)) {
          const m = l.match(KEY);
          if (!m) { if (l.trim()) why.push(clean(l.replace(/^\s*[-*]\s+/, ''))); continue; }
          const k = m[1].toLowerCase(), v = clean(m[2]);
          it[k === 'правило' || k === 'rule' ? 'rule' : k === 'раньше' || k === 'before' ? 'was' : 'now'] = v;
        }
        it.why = why.join(' ').replace(/^(Чем так лучше|Почему|Why it works better|Why)\s*:\s*/i, '');   // настоящий Antigravity повторяет подсказку из задания
        return it;
      }).filter((it) => it.title && (it.rule || it.why) && !/^(Вариант нейросети|Утверждённый вариант)/i.test(it.title));   // эхо вопроса не вывод
    }
    return T.split('\n').filter((l) => /^\s*- \S/.test(l)).map((l) => {
      const b = l.replace(/^\s*- /, ''), t = b.match(/^\*\*(.+?)\*\*\s*/), rest = t ? b.slice(t[0].length) : b, i = rest.search(/Правило:|Rule:/i);
      return { title: clean(t ? t[1] : rest.split('. ')[0]).replace(/\.$/, ''), why: clean(i >= 0 ? rest.slice(0, i) : rest), rule: i >= 0 ? clean(rest.slice(i).replace(/^(Правило|Rule):\s*/i, '')) : '', was: '', now: '' };
    });
  }

  // 06.12 его слова: «нажать «Скопировать» и сразу скопировать весь текст… по блокам разбито… чтобы не каша». Простой текст без разметки md:
  // название, шапка, главы с таймкодом, «Экран» и «Вставка» строкой под абзацем, пустая строка между главами. speech = как «Только речь»
  const TAG_RU = { screen: 'Экран', insert: 'Вставка', mine: 'Твоё', check: 'Проверь' }, TAG_EN = { screen: 'Screen', insert: 'Insert', mine: 'Yours', check: 'Check' };
  function copyText(doc, speech, en, level) {
    doc = trimCues(doc, level);
    const TAG = en ? TAG_EN : TAG_RU;
    const seg = (segs) => segs.map((x) => (x[0] === 't' ? x[1] : x[1] === 'remark' ? (speech ? '' : '[' + seg(x[2]) + ']')
      : speech && (x[1] === 'screen' || x[1] === 'insert') ? '' : '[' + TAG[x[1]] + ': ' + seg(x[2]) + ']')).join('').replace(/\*\*|`/g, '');
    const line = (s) => s.replace(/\s{2,}/g, ' ').replace(/\s+([.,!?:;…])/g, '$1').trim();
    const blk = (b) => (b.k === 'cue' ? (speech ? '' : TAG[b.kind] + ': ' + line(seg(b.v)))
      : b.k === 'ul' || b.k === 'ol' ? b.items.map((it, i) => (b.k === 'ol' ? i + 1 + '. ' : '- ') + line(seg(it))).join('\n')
        : b.k === 'table' ? b.rows.map((r) => r.map((c) => line(seg(c))).join(' | ')).join('\n') : line(seg(b.v || [])));
    const part = (head, bs) => [head, ...bs.map(blk)].filter(Boolean).join('\n');
    const out = [doc.title];
    if (doc.kind !== 'lesson') { out.push(...[doc.lead].concat(doc.sections.map((s) => s.b)).map((bs, i) => part(i ? doc.sections[i - 1].title : '', bs))); return out.filter(Boolean).join('\n\n') + '\n'; }
    if (!speech && doc.meta.length) out.push(doc.meta.map(([k, v]) => k + ': ' + line(seg(v))).join('\n'));
    out.push(...doc.chapters.map((c) => part(c.tc + ' ' + c.title, c.b)));
    if (!speech && doc.extras.length) out.push(en ? 'For the shoot' : 'К съёмке', ...doc.extras.map((e) => part(e.title, e.b)));
    return out.filter(Boolean).join('\n\n') + '\n';
  }

  // просмотры, как их пишут люди: «12 500», «12,5к», «1.2M», «3 млн»
  function viewsOf(t) {
    const m = String(t || '').toLowerCase().replace(/(\d)[\s\u00a0](?=\d{3}(?!\d))/g, '$1').match(/(\d+(?:[.,]\d+)?)\s*(млн|m|м|тыс|k|к)?/); if (!m) return null;
    const u = m[2], big = !u && /^\d{1,3}([.,]\d{3})+$/.test(m[1]);   // «12.500» без буквы = двенадцать тысяч
    return Math.round((big ? +m[1].replace(/[.,]/g, '') : parseFloat(m[1].replace(',', '.'))) * (u ? (/^(млн|m|м)$/.test(u) ? 1e6 : 1e3) : 1));
  }
  const api = { viewsOf, inline, blocks, parse, plain, todos, isShot, cueHid, trimCues, srcOf, replaceLines, speechText, speechMerge, cueSet, edited, retime, spoken, diff, diffStats, lessonsOf, copyText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KEParse = api;
})(typeof window !== 'undefined' ? window : globalThis);

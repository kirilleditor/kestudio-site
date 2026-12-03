'use strict';
/* Glassload: общая логика без Electron (перенос Data/FileRow/VideoQueue-статик из app.cs и video.cs, 15.11.2026).
 * Работает и в main (require), и в окне (<script>, window.GL). Проверка: node test/core.test.js */
(function (root, factory) { const m = factory(); if (typeof module === 'object' && module.exports) module.exports = m; else root.GL = m; })(this, function () {
  function bytes(n) {
    if (n < 0) return 'Размер неизвестен';
    const u = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ']; let v = n, i = 0;
    while (v >= 1024 && i < 4) { v /= 1024; i++; }
    return (i === 0 ? String(Math.round(v)) : String(Math.round(v * 10) / 10).replace('.', ',')) + ' ' + u[i];
  }
  function links(input) {
    const parts = [...new Set(String(input || '').trim().split(/\s+/).filter((x) => x.length))];
    if (!parts.length) throw new UserError('Вставь ссылку в поле сверху.');
    if (parts.length > 100) throw new UserError('Добавляй не больше 100 ссылок за раз.');
    for (const p of parts) {
      let u; try { u = new URL(p); } catch (e) { u = null; }
      if (!u || !/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password || !/^https?:\/\//i.test(p)) throw new UserError('Нужна полная ссылка, которая начинается с https:// или http://.');
    }
    return parts;
  }
  function UserError(msg) { const e = new Error(msg); e.user = true; return e; }

  const STRICT = ['instagram.com', 'youtube.com', 'youtu.be', 'tiktok.com'];
  const LOOSE = ['vk.com', 'vk.ru', 'vkvideo.ru', 'rutube.ru', 'dzen.ru', 'ok.ru', 'vimeo.com', 'pinterest.com', 'pin.it', 'x.com', 'twitter.com', 'reddit.com', 'facebook.com', 'fb.watch', 'threads.net', 'threads.com', 'dailymotion.com', 'twitch.tv'];
  const on = (h, list) => list.some((d) => h === d || h.endsWith('.' + d));
  const host = (url) => { try { return new URL(url).hostname.toLowerCase(); } catch (e) { return ''; } };
  const isSocial = (url) => { const h = host(url); return !!h && (on(h, STRICT) || on(h, LOOSE)); };

  function canonical(url) {
    const u = new URL(url), h = u.hostname.toLowerCase(), p = u.pathname;
    if (h === 'instagram.com' || h.endsWith('.instagram.com')) {
      const m = p.match(/^\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)\/?/);
      if (m) return 'https://www.instagram.com/' + (p.startsWith('/p/') ? 'p' : p.startsWith('/tv/') ? 'tv' : 'reel') + '/' + m[1] + '/';
      throw UserError('Вставь ссылку на конкретное видео Instagram, а не на профиль.');
    }
    if (h === 'youtu.be' || h === 'youtube.com' || h.endsWith('.youtube.com')) {
      let id = h === 'youtu.be' ? p.replace(/^\/+|\/+$/g, '') : ((p.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]+)/) || [])[1] || '');
      if (!id) id = (u.search.match(/[?&]v=([A-Za-z0-9_-]+)/) || [])[1] || '';
      if (/^[A-Za-z0-9_-]{6,}$/.test(id)) return 'https://www.youtube.com/watch?v=' + id;
      throw UserError('Вставь ссылку на конкретное видео YouTube, а не на канал или плейлист.');
    }
    if (h === 'tiktok.com' || h.endsWith('.tiktok.com')) {
      if (/^\/@[^/]+\/video\/\d+\/?$/.test(p) || ((h === 'vm.tiktok.com' || h === 'vt.tiktok.com') && /^\/[A-Za-z0-9]+\/?$/.test(p)) || /^\/t\/[A-Za-z0-9]+\/?$/.test(p)) return u.origin + p;
      throw UserError('Вставь ссылку на конкретное видео TikTok.');
    }
    if (on(h, LOOSE)) return u.href;
    throw UserError('Этот адрес не является ссылкой на видео.');
  }

  // "1:20-1:45", "80-105" или таймкод Premiere "00:01:20:12" (кадры отбрасываются) -> кусок yt-dlp "*80-105"
  function seconds(t) {
    let p = t.replace(',', '.').split(':');
    if (p.length > 4 || p.some((x) => !x.length)) return -1;
    if (p.length === 4) p = p.slice(0, 3);
    let r = 0;
    for (const x of p) { if (!/^\d+(\.\d+)?$/.test(x)) return -1; r = r * 60 + Number(x); }
    return r;
  }
  function section(text) {
    text = String(text || '').trim();
    if (!text) return '';
    const m = text.match(/^([\d:.,]+)\s*[-–—]\s*([\d:.,]+)$/);
    if (!m) throw UserError('Кусок пиши так: 1:20-1:45');
    const a = seconds(m[1]), b = seconds(m[2]);
    if (a < 0 || b <= a) throw UserError('Конец куска должен быть позже начала: ' + text);
    return '*' + a + '-' + b;
  }
  const sectionTag = (s) => (s ? '_' + s.replace(/^\*/, '').replace(/\./g, '_') : '');

  // имя папки: запрещённые символы Windows и macOS, управляющие символы
  function safeName(s) {
    s = String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().replace(/\.+$/, '');
    return s.length ? s.slice(0, 90) : 'Видео';
  }

  function friendly(error) {
    let s = String(error || '').replace(/\x1B\[[0-9;]*m/g, '').trim();
    const has = (w) => s.toLowerCase().includes(w);
    if (has('proxy') && (has('connect') || has('10061'))) return 'Нет соединения с настроенным прокси. Проверь своё подключение и нажми повторить.';
    if (has('login') || has('sign in') || has('cookies')) return 'Сервис требует вход в аккаунт или ограничил доступ. Попробуй другую публичную ссылку.';
    if (has('private')) return 'Это закрытое видео. Нужна публичная ссылка.';
    if (has('429')) return 'Сервис временно ограничил запросы. Повтори позже.';
    const lines = s.split('\n').filter((x) => x.trim().length);
    s = lines[lines.length - 1] || 'Сервис не вернул видео.';
    return s.length > 450 ? s.slice(0, 450) : s;
  }

  // ---- вид строки (FileRow из app.cs) ----
  const ext = (n) => ((String(n || '').match(/\.[^.\\/]+$/) || [''])[0]).toLowerCase();
  function glyph(r) {
    const e = ext(r.name);
    if (r.video || ['.mp4', '.mov', '.mkv', '.avi'].includes(e)) return 'video';
    if (['.mp3', '.wav', '.flac'].includes(e)) return 'audio';
    if (['.png', '.jpg', '.jpeg', '.webp'].includes(e)) return 'image';
    return 'file';
  }
  const canSelect = (r) => r.inbox && !r.inspecting && r.availability !== 'OFFLINE' && r.host !== 'linkcrawlerretry';
  const progress = (r) => (r.finished ? 100 : r.total > 0 ? Math.min(100, (100 * r.loaded) / r.total) : 0);
  const detail = (r) => r.host + '  ·  ' + (r.inbox || r.finished ? bytes(r.total) : bytes(r.loaded) + ' / ' + bytes(r.total));
  // 03.12: JDownloader сам ставит новую версию и перезапускается (~1 мин): пока пишет файлы обновления «Обновляю», первые 90 с после запуска «Запускаю», дальше обрыв
  const engineWait = (now, updated, boot) => (now - updated < 60000 ? 'Обновляю движок…' : now - boot < 90000 ? 'Запускаю движок…' : '');
  const speedText = (r) => (r.stale ? (r.wait ? '—' : 'Нет связи') :!r.enabled ? '—' : r.running ? bytes(Math.max(0, r.speed)) + '/с' : '—');
  function status(r) {
    if (r.video) return r.rawStatus;
    if (r.stale) return r.wait || 'Нет связи с движком';
    if (r.inbox) return r.availability === 'OFFLINE' ? 'Файл недоступен' : r.availability === 'ONLINE' ? 'Готов к скачиванию' : 'Доступность уточняется';
    if (r.finished) return 'Скачано';
    if (!r.enabled) return 'На паузе';
    if (r.running && r.speed > 0) return 'Скачивается · ' + Math.round(progress(r)) + '%';
    const s = r.rawStatus || '';
    if (!s) return 'В очереди';
    if (/captcha/i.test(s)) return 'Нужна капча. Открой эту ссылку в обычном JDownloader.';
    if (s === 'Starting...') return 'Подключение…';
    if (/File not found/i.test(s)) return 'Файл не найден на сервере';
    if (/File already exists/i.test(s)) return 'Файл уже есть в папке';
    return s;
  }
  const warn = (r) => r.stale || r.skipped || r.failed || r.availability === 'OFFLINE';
  const actionPause = (r) => r.enabled && !r.skipped && !r.failed;

  // 03.12 дыра N5: движок слушает 127.0.0.1 без пароля, команды обычным GET (config/set, addLinks с любой папкой). Общий для всех порт 47769
  // знал любой сайт; теперь у каждой установки свой случайный порт 20000–59999, один раз и навсегда. Порт вне диапазона = тоже меняем.
  // cfg: объект RemoteAPIConfig, rnd(): число 0..1. Возвращает { cfg, port, changed }.
  const privatePort = (cfg, rnd) => {
    const c = Object.assign({}, cfg || {}), p = c.deprecatedapiport;
    const own = Number.isInteger(p) && p >= 20000 && p < 60000 && p !== 47768 && p !== 47769;
    const port = own ? p : 20000 + Math.floor(rnd() * 40000);
    const changed = !own || c.deprecatedapilocalhostonly !== true || c.deprecatedapienabled !== true;
    return { cfg: Object.assign(c, { deprecatedapiport: port, deprecatedapilocalhostonly: true, deprecatedapienabled: true }), port, changed };
  };

  return { privatePort, engineWait, bytes, links, isSocial, canonical, section, sectionTag, safeName, friendly, glyph, canSelect, progress, detail, speedText, status, warn, actionPause, UserError };
});

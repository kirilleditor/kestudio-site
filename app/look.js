'use strict';
/* Вид KE Studio Pro (18.11.2026): тема (5: Тёмная, Графит, Синяя, Светлая, Розовая, его выбор) и значок (4). Ставится в <head> до первой отрисовки (без мигания), выбор в «Настройке» → «Вид»
   (app.js). Только с активным ключом: без ключа обычный вид, выбранное запоминается и вернётся с ключом. Значок окна (панель задач
   Windows, Dock на Mac) рисуется здесь на canvas тем же видом, что плитка в шапке, и уходит в main.js (api.icon). */
(function () {
  const TH = ['temnaya', 'grafit', 'sinyaya', 'svetlaya', 'rozovaya'], IC = ['temnaya', 'grafit', 'sinyaya', 'svetlaya', 'rozovaya'];
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const H = document.documentElement;
  // 18.11 его слова: «возможность поменять приставку Pro… убрать её… изменить её вид, дизайн… либо написать вместо неё свой текст»
  const BD = ['titan', 'zoloto', 'tihaya', 'metka', 'net'];
  const clean = (t) => String(t || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);   // свой текст: до 12 знаков, без разметки
  const badgeText = () => clean(get('ke.badgeText', '')) || 'Pro';
  let sent = null;
  function attrs(pro) {
    const th = pro ? get('ke.theme', 'temnaya') : 'temnaya', ic = pro ? get('ke.icon', 'grafit') : 'svetlaya';
    if (th === 'temnaya' || !TH.includes(th)) H.removeAttribute('data-theme'); else H.setAttribute('data-theme', th);
    H.classList.toggle('lt', th === 'svetlaya' || th === 'rozovaya');   // светлые темы: общие правила html.lt в look.css
    if (ic === 'svetlaya') H.removeAttribute('data-icon'); else H.setAttribute('data-icon', IC.includes(ic) ? ic : 'grafit');
    H.classList.toggle('pro', !!pro);
    const bd = pro ? get('ke.badge', 'titan') : 'titan';
    if (bd === 'titan' || !BD.includes(bd)) H.removeAttribute('data-pro'); else H.setAttribute('data-pro', bd);
    for (const el of document.querySelectorAll('.brand .pro, #intro .pro')) el.textContent = pro ? badgeText() : 'Pro';
    return ic;
  }
  // значок окна 512×512: плитка нужного вида и знак (белый на тёмной и стекле, тёмный на светлой), как в шапке
  function draw(ic) {
    return new Promise((ok) => {
      const img = new Image();
      img.onload = () => {
        // 19.11 его слова: «поменял иконку… она маленькая стала… пример Real Reply»: на Windows плитка во весь значок, как обычный icon.png
        // (поле 0, скругление ~23 %); на Mac как обычный ui/icon.icns (поле 20 из 512)
        const MAC = /Mac/i.test(navigator.platform), S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), m = MAC ? 40 : 0, r = MAC ? 220 : 236;   // 1024: значок Mac (ic10) без растяжения
        const tile = (k = 0) => { x.beginPath(); x.roundRect(m + k, m + k, S - 2 * (m + k), S - 2 * (m + k), r - k); };
        const g = x.createLinearGradient(m, m, S - m, S - m);
        const G = { svetlaya: ['#ffffff', '#d4d6dd'], temnaya: ['#1f2024', '#060607'], grafit: ['#3c434d', '#14181d'], sinyaya: ['#3d5fa8', '#0e1a3a'], rozovaya: ['#fbecf0', '#dcaebb'] }[ic] || ['#3c434d', '#14181d'];
        g.addColorStop(0, G[0]); g.addColorStop(1, G[1]); tile(); x.fillStyle = g; x.fill();
        if (ic !== 'svetlaya' && ic !== 'rozovaya') { tile(6); x.lineWidth = 12; x.strokeStyle = 'rgba(255,255,255,.24)'; x.stroke(); }
        const mk = document.createElement('canvas'); mk.width = mk.height = S; const y = mk.getContext('2d');
        y.drawImage(img, m, m, S - 2 * m, S - 2 * m);
        if (ic === 'svetlaya' || ic === 'rozovaya') { y.globalCompositeOperation = 'source-in'; y.fillStyle = ic === 'rozovaya' ? '#3d2230' : '#121216'; y.fillRect(0, 0, S, S); }
        x.drawImage(mk, 0, 0); ok(c.toDataURL('image/png'));
      };
      img.onerror = () => ok('');
      img.src = 'logo-mark.png';
    });
  }
  // 19.11 его слова: «ставлю светлую… а она всё равно тёмная»: «Светлый» в Pro рисуется белой плиткой, как в шапке. Раньше он слал ''
  // (обычный значок программы), а обычный icon.png тёмный. '' только без ключа
  async function icon(ic, pro) {
    const k = (pro ? 'pro:' : '') + ic;
    if (!window.api || !window.api.icon || sent === k) return;
    sent = k; window.api.icon(pro ? await draw(ic) : '');   // '' = обычный значок программы (icon.png)
  }
  // 19.11 его слова: «на микросекунду появляется какая-то темнота… моргание». Окно открывалось с тёмным фоном программы и на светлой
  // теме: цвет фона темы уходит в main.js (api.bg), там запоминается и ставится окну до первой картинки (как фон заставки, look.css #intro)
  const BG = { temnaya: '#0b0b0e', grafit: '#1f2226', sinyaya: '#0a1226', svetlaya: '#e8e9ed', rozovaya: '#f1e3e7' };
  const apply = (pro) => { const ic = attrs(pro); try { if (window.api && window.api.bg) window.api.bg(BG[H.getAttribute('data-theme') || 'temnaya'] || BG.temnaya); } catch (e) {} return icon(ic, pro); };
  // 26.11: ключ с первого кадра из адреса (main.js ?pro), «как в прошлый раз» (ke.pro) только без него
  let pro0 = false; try { pro0 = (new URLSearchParams(location.search).get('pro') || localStorage.getItem('ke.pro')) === '1'; } catch (e) {}
  attrs(pro0);
  window.KE_LOOK = {
    TH, IC, BD, apply, badgeText,
    theme: () => H.getAttribute('data-theme') || 'temnaya', icon: () => H.getAttribute('data-icon') || 'svetlaya',
    badge: () => H.getAttribute('data-pro') || 'titan', text: () => clean(get('ke.badgeText', '')),
    set(kind, v) { if (!H.classList.contains('pro')) return; put({ theme: 'ke.theme', icon: 'ke.icon', badge: 'ke.badge', text: 'ke.badgeText' }[kind], kind === 'text' ? clean(v) : v); apply(true); },
  };
})();

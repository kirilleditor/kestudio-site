'use strict';
/* 08.12 Копия окна Blip для «Знакомства» KE Studio. Ничего не отправляет и не ходит в сеть: список, выбор устройства, поиск и
   отправка с процентами живут только в этой странице. Для шагов показа (ui/live.js PANELS.blip) наружу: window.KE_BLIP */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IC = {
    phone: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/></svg>',
    laptop: '<svg viewBox="0 0 24 24"><rect x="4.5" y="5.5" width="15" height="10" rx="1.4"/><path d="M2.5 18.5h19"/></svg>',
    globe: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c2 2 2 10.4 0 12.4M8 1.8c-2 2-2 10.4 0 12.4"/></svg>',
  };
  const DEV = [{ id: 'iphone', name: 'iPhone 15 Pro', ic: 'phone' }, { id: 'mac', name: 'MacBook Air', ic: 'laptop' }];
  const PEOPLE = [{ id: 'client', name: 'Client', mail: 'client@example.com', ini: 'CL' }];
  const ALL = DEV.concat(PEOPLE), FIRST = 'iphone';
  let cur = FIRST, timer = 0;
  const av = (x) => (x.ic ? `<span class="bl-av">${IC[x.ic]}</span>` : `<span class="bl-av who">${esc(x.ini)}</span>`);
  const row = (x) => `<div class="bl-row${x.id === cur ? ' on' : ''}" data-id="${x.id}">${av(x)}<div><b>${esc(x.name)}</b>${x.mail ? `<small>${esc(x.mail)}</small>` : ''}</div></div>`;

  function list() {
    const q = $('.bl-q').value.trim().toLowerCase(), hit = (x) => !q || (x.name + ' ' + (x.mail || '')).toLowerCase().includes(q);
    const d = DEV.filter(hit), p = PEOPLE.filter(hit);
    $('.bl-list').innerHTML = d.map(row).join('') + (d.length && p.length ? '<div class="bl-sep"></div>' : '') + p.map(row).join('');
  }
  function pane() {
    stop();
    const x = ALL.find((a) => a.id === cur);
    $('.bl-pane').innerHTML = `<div class="bl-drop"><div class="bl-ring">${av(x)}</div><h2>${esc(x.name)}</h2><p>Drop files to send</p></div>
      <div class="bl-btns"><button>Send files</button><button>Send folders</button></div>`;
  }
  function select(id) { if (!ALL.some((a) => a.id === id)) return; cur = id; list(); pane(); }

  // отправка: проценты и скорость идут сами (~940 Mbit/s), как на снимке Store «65% of 3.05TB · 962 Mbps»
  const size = (b) => (b >= 1e12 ? (b / 1e12).toFixed(2) + ' TB' : b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : (b / 1e6).toFixed(1) + ' MB');
  function stop() { clearInterval(timer); timer = 0; }
  function send(name, bytes) {
    stop();
    const x = ALL.find((a) => a.id === cur), ext = (name.split('.').pop() || '').toUpperCase();
    const t = (pc, mb) => `<div class="bl-t"><b>${pc}% of ${size(bytes)}</b><small>${IC.globe}${mb} Mbps</small></div>`;
    $('.bl-pane').classList.remove('over');
    $('.bl-pane').innerHTML = `<div class="bl-send"><div class="bl-file"><em>${esc(ext)}</em></div><h2>${esc(name)}</h2><p>Sending to ${esc(x.name)}</p></div>
      <div class="bl-prog">${t(0, 0)}<div class="bl-fill">${t(0, 0)}</div><i class="bl-x" title="Cancel"></i></div>`;
    const prog = $('.bl-prog'), fill = prog.querySelector('.bl-fill'), t0 = performance.now();
    const tick = () => {
      if (!prog.isConnected) return stop();
      const s = (performance.now() - t0) / 1000, mbps = s < 0.6 ? Math.round(1560 * s) : Math.round(930 + Math.sin(s * 3.1) * 18 + Math.random() * 14);
      const done = Math.min(bytes, s < 0.6 ? 0 : (s - 0.3) * 117e6), pc = Math.floor((done / bytes) * 100);
      prog.querySelectorAll('.bl-t').forEach((n) => { n.outerHTML = t(pc, mbps); });
      fill.style.clipPath = `inset(0 ${100 - (done / bytes) * 100}% 0 0)`;
      if (pc >= 100) stop();
    };
    tick(); timer = setInterval(tick, 120);
  }

  // файл, который тянут в окно: ярлык как при перетаскивании в Windows (картинка файла + синяя подпись)
  function ghost(name) {
    let g = $('.bl-ghost');
    if (!g) { g = document.createElement('div'); g.className = 'bl-ghost'; document.body.append(g); }
    g.innerHTML = `<div class="bl-file"><em>${esc((name.split('.').pop() || '').toUpperCase())}</em></div><span>${esc(name)}</span>`;
    return g;
  }
  function reset() { stop(); const g = $('.bl-ghost'); if (g) g.remove(); $('.bl-q').value = ''; cur = FIRST; $('.bl-pane').classList.remove('over'); list(); pane(); }

  document.addEventListener('click', (e) => {
    const r = e.target.closest('.bl-row'); if (r) return select(r.dataset.id);
    if (e.target.closest('.bl-x')) pane();   // отмена отправки: назад к устройству
  });
  $('.bl-q').addEventListener('input', list);
  list(); pane();
  window.KE_BLIP = { select, send, ghost, reset, cur: () => cur };
})();

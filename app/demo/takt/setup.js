'use strict';
/* Окно подготовки Takt на чистом ПК (09.12). Его выбор: «скрипт ставит», «сразу всё поставить, чтобы работало всё сразу» (вариант А макета),
   нейронки пьедесталом «Совет автора Takt»: Claude 1, Antigravity 2, Codex 3 («не говорить, что он ужасный»). Ставит lib/setup.js в main,
   здесь только ход и кнопки. Открывается, когда main.js видит, что чего-то нет (или ключ --setup) */
(() => {
  if (!new URLSearchParams(location.search).get('setup')) return;
  const api = window.api, root = document.createElement('div'); root.id = 'setup'; document.body.appendChild(root); document.body.classList.add('su-on');
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const B = { claude: { name: 'Claude', img: 'logo-claude.webp', text: 'Монтирует лучше всех. Подписка Pro или Max', place: 1 },
    agy: { name: 'Antigravity', img: 'logo-antigravity.svg', text: 'Хорошо монтирует. Нужен аккаунт Google', place: 2 },
    codex: { name: 'Codex', img: 'logo-codex.webp', text: 'Работает, но иногда придётся повозиться. Подписка ChatGPT', place: 3 } };
  const RANK = ['claude', 'agy', 'codex'], POD = ['agy', 'claude', 'codex'], STEP_H = { 1: 70, 2: 46, 3: 28 };
  const gb = (mb) => (mb >= 1000 ? (mb / 1000).toFixed(1).replace('.', ',') + ' ГБ' : Math.max(1, Math.round(mb)) + ' МБ');
  const dots = (n) => `<div class="su-dots">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  let S = null, step = 1, pick = null, busy = null, msg = {}, T = {}, err = null, failItem = '', prog = { done: 0, total: 0 }, eta = null;

  // ---- шаг 1: нейронка ----
  function brainStep() {
    const card = (k) => {
      const b = B[k], st = S.brains[k], m = msg[k] || (st.logged ? { t: 'Подключена', cls: 'ok' } : { t: '' });
      const label = st.logged ? 'Выбрать' : st.found ? 'Войти' : 'Поставить и войти';
      return `<div class="su-pc"><div class="su-br${k === 'claude' ? ' sel' : ''}">${k === 'claude' ? '<i class="su-top">Лучший выбор</i>' : ''}<img src="${b.img}" alt="">
        <div><b>${b.name}</b><span>${b.text}</span></div><div class="su-st ${m.cls || ''}">${m.t}</div>
        <button class="${k === 'claude' ? 'su-btn' : 'su-gh'} su-sm" data-k="${k}"${busy ? ' disabled' : ''}>${busy === k ? 'Подожди…' : label}</button></div>
        <div class="su-stp" style="height:${STEP_H[b.place]}px">${b.place}</div></div>`;
    };
    root.innerHTML = `<div class="su">${dots(1)}<div class="su-t">С какой нейронкой будешь монтировать?</div>
      <div class="su-s">Она монтирует внутри Takt. Подписка твоя, Takt её не видит.</div>
      <div class="su-podh">Совет автора Takt</div><div class="su-pod">${POD.map(card).join('')}</div><div class="su-note" id="su-login"></div></div>`;
    root.querySelectorAll('[data-k]').forEach((x) => (x.onclick = () => connect(x.dataset.k)));
  }
  const say = (k, t, cls) => { msg[k] = { t, cls }; if (step === 1) brainStep(); };
  // вход Claude: браузер не открылся или не вернул в Takt — ссылка и поле для кода (как в KE Studio)
  function loginHelp(k, url) {
    const box = document.getElementById('su-login'); if (!box || box.dataset.url === url) return; box.dataset.url = url;
    box.innerHTML = `Браузер не открылся? <a href="#" id="su-open">Открыть вход</a>${k === 'claude' ? '. Браузер показал код: вставь его сюда<div class="su-code"><input id="su-c" placeholder="Код из браузера" spellcheck="false"><button class="su-gh su-sm" id="su-cgo">Готово</button></div>' : ''}`;
    document.getElementById('su-open').onclick = (e) => { e.preventDefault(); window.open(url); };
    const go = document.getElementById('su-cgo');
    if (go) go.onclick = async () => { const r = await api.setup('code', k, document.getElementById('su-c').value); if (!r.ok) say(k, r.why, 'bad'); };
  }
  async function connect(k) {
    if (busy) return;
    if (S.brains[k].logged && msg[k] && msg[k].cls === 'ok' && msg[k].t === 'Готово, работает') return next(k);
    busy = k; pick = k; brainStep();
    try {
      if (!S.brains[k].found) {
        say(k, 'Ставлю ' + B[k].name + ', 1–3 минуты…');
        const r = await api.setup('getBrain', k); if (!r.ok) return say(k, r.why, 'bad');
        if (!r.have) {
          let j; do { await sleep(1500); j = await api.setup('job', 'get-' + k); } while (j.state === 'run');
          if (j.state !== 'ok') return say(k, 'Не поставилось: проверь интернет и нажми ещё раз', 'bad');
        }
        S = await api.setup('state');
        if (!S.brains[k].found) return say(k, 'Не поставилось: нажми ещё раз', 'bad');
      }
      if (!S.brains[k].logged) {
        say(k, k === 'agy' ? 'Войди в окне Antigravity через Google и вернись сюда' : 'Открыл браузер: войди в свой аккаунт');
        const r = await api.setup('login', k); if (!r.ok) return say(k, r.why, 'bad');
        const t0 = Date.now();
        while (Date.now() - t0 < 15 * 60e3) {
          await sleep(2000); S = await api.setup('state'); if (S.brains[k].logged) break;
          if (k !== 'agy') { const j = await api.setup('job', 'login-' + k); if (j.url) loginHelp(k, j.url); if (j.state === 'fail' || j.state === 'stopped') return say(k, 'Вход не получился: нажми ещё раз', 'bad'); }
        }
        if (!S.brains[k].logged) return say(k, 'Вход не закончен: нажми ещё раз', 'bad');
      }
      say(k, 'Проверяю связь…');
      const c = await api.setup('check', k); if (!c.ok) return say(k, c.why, 'bad');
      say(k, 'Готово, работает', 'ok'); await sleep(900); busy = null; next(k);
    } finally { if (busy === k) { busy = null; if (step === 1) brainStep(); } }
  }
  function next(k) { pick = k; LS('odna-brain', k); step = S.items.every((x) => x.ok) ? 3 : 2; draw(); if (step === 2) start(); }

  // ---- шаг 2: всё недостающее ----
  function toolsStep() {
    const row = (x) => {
      const t = T[x.id] || {}, st = t.st || (x.ok ? 'ok' : 'wait');
      const ic = st === 'ok' ? '<span class="su-ic ok">✓</span>' : st === 'fail' ? '<span class="su-ic bad">!</span>' : `<span class="su-ic ${st}"></span>`;
      const r = st === 'ok' ? '' : st === 'run' && t.got ? `${gb(t.got)} из ${gb(x.mb)}` : x.mb ? '~' + gb(x.mb) : '';
      return `<div class="su-it">${ic}<div><b>${x.name}</b>${st === 'ok' ? '' : `<em>${st === 'fail' ? 'Не получилось' : x.sub}</em>`}${st === 'run' ? `<div class="su-pb"><i style="width:${t.got ? Math.round((100 * t.got) / x.mb) : 2}%"></i></div>` : ''}</div><span class="r">${r}</span></div>`;
    };
    const p = prog.total ? Math.min(100, Math.round((100 * prog.done) / prog.total)) : 0;
    root.innerHTML = `<div class="su">${dots(2)}<div class="su-t">Готовлю Takt к монтажу</div>
      <div class="su-s">Один раз. Можно свернуть окно: всё идёт само, окно скажет, когда готово.</div>
      <div class="su-list"><div class="su-it"><span class="su-ic ok">✓</span><div><b>${B[pick].name}</b></div><span class="r"></span></div>${S.items.map(row).join('')}</div>
      ${err ? `<div class="su-err"><b>${err.title}</b><p>${err.text}</p><div style="display:flex;gap:10px"><button class="su-btn su-sm" id="su-again">Ещё раз</button>${failItem ? `<button class="su-gh su-sm" id="su-ai">Попросить ${B[pick].name} разобраться</button>` : ''}</div></div>`
        : `<div class="su-big"><div class="su-pb"><i style="width:${p}%"></i></div><div class="l"><span>${gb(prog.done)} из ~${gb(prog.total || 1)}</span><span>${eta ? 'осталось ~' + eta + ' мин' : ''}</span></div></div>`}</div>`;
    const a = document.getElementById('su-again'); if (a) a.onclick = start;
    const ai = document.getElementById('su-ai'); if (ai) ai.onclick = async () => { const r = await api.setup('ask', pick, failItem); ai.textContent = r.ok ? 'Открыл окно ' + B[pick].name : r.why; ai.disabled = true; };
  }
  let t0 = 0, d0 = 0;
  function start() { err = null; failItem = ''; eta = null; t0 = 0; for (const x of S.items) if (!x.ok && (T[x.id] || {}).st === 'fail') T[x.id] = { st: 'wait' }; draw(); api.setup('run'); }
  function onEv(d) {
    if (d.item) T[d.item] = { st: d.state, got: d.got || 0 };
    if (d.total) {
      prog = { done: d.done || 0, total: d.total };
      if (!t0) { t0 = Date.now(); d0 = prog.done; }
      const s = (prog.done - d0) / ((Date.now() - t0) / 1000);   // МБ в секунду с начала этой попытки
      if (Date.now() - t0 > 15000 && s > 0.05) eta = Math.max(1, Math.round((prog.total - prog.done) / s / 60));
    }
    if (d.state === 'fail') { err = d.err; failItem = d.item || ''; }
    if (d.state === 'done') { S.items.forEach((x) => (x.ok = true)); step = 3; }
    if (step >= 2) draw();
  }
  api.onSetup(onEv);

  // ---- шаг 3: готово ----
  function doneStep(already) {
    root.innerHTML = `<div class="su">${dots(3)}<div class="su-t">${already ? 'Всё уже стоит' : 'Всё готово'}</div>
      <div class="su-s">${already ? 'Нейронка и инструменты на месте.' : 'Takt готов монтировать.'}</div>
      <div class="su-list"><div class="su-it"><span class="su-ic ok">✓</span><div><b>${B[pick].name}</b><em>Подключена</em></div><span class="r"></span></div>
      ${S.items.map((x) => `<div class="su-it"><span class="su-ic ok">✓</span><div><b>${x.name}</b></div><span class="r"></span></div>`).join('')}</div>
      <div class="su-acts"><button class="su-btn" id="su-go">Открыть Takt</button></div></div>`;
    document.getElementById('su-go').onclick = () => api.setup('done');
  }
  function draw() { if (step === 1) brainStep(); else if (step === 2) toolsStep(); else doneStep(S.ready); }

  (async () => {
    S = await api.setup('state');
    const was = LS('odna-brain'), logged = RANK.filter((k) => S.brains[k].logged);
    pick = logged.includes(was) ? was : logged[0] || null;
    if (pick) next(pick); else { step = 1; draw(); }
  })();
  window.Setup = { state: () => ({ step, pick, busy, msg, T, err, prog, eta, S }), go: (n, k) => { if (k) pick = k; step = n; draw(); }, ev: onEv };   // проверки: подставные события хода (_проверки/ev_setup.js)
})();

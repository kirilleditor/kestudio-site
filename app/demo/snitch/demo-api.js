'use strict';
// Живой предпоказ KE Snitch внутри KE Studio (20.11.2026): настоящее окно KE Snitch, а вместо window.api (preload.js) подставные данные.
// Запреты нигде не записываются, брандмауэр и FreeSnitch не трогаются. Программы и значки: demo-data.js (art/make-demo.js).
// Подключается первым скриптом страницы (KE Studio build.js кладёт её в ui/demo/snitch). KE_DEMO_RESET: вернуть вид до «Знакомства»
(function () {
  const MAC = /Mac/i.test(navigator.platform);
  const apps = (window.KS_DEMO_APPS || []).map((a) => Object.assign({ exists: true }, a, MAC ? { exe: '/Applications/' + a.name + '.app' } : {}));
  let blocked = {};
  const k = (p) => String(p).toLowerCase();
  const st = () => ({ ok: true, blocked: JSON.parse(JSON.stringify(blocked)), fwOn: true, setup: '', proxy: '' });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.api = {
    os: MAC ? 'darwin' : 'win32', demo: true,
    list: async () => ({ apps: apps.map((a) => Object.assign({}, a)), st: st() }),
    status: async () => st(),
    set: async (exe, on) => { await wait(450); if (on) blocked[k(exe)] = { on: true, active: true, program: exe }; else delete blocked[k(exe)]; return { ok: true, why: '', blocked: !!on, state: st() }; },
    pick: async () => ({ ok: false }), setup: async () => ({ ok: true }), win: () => {}, bg: () => {}, icon: () => {},
  };
  window.KE_DEMO_RESET = () => { blocked = {}; const q = document.getElementById('q'); if (q) { q.value = ''; q.dispatchEvent(new Event('input')); }
    const all = document.querySelector('[data-f=all]'); if (all) all.click(); const p = document.getElementById('look'); if (p) p.hidden = true; if (window.KS) window.KS.refresh(); };
})();

/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
// A timeout cannot cancel ExtendScript. Hold the native slot until its callback arrives.
// 05.12: while a timed-out script still runs, new calls WAIT for it (within their own limit) instead of failing at once,
// and every error names what is running and for how long. Lost callback: a tiny probe '1' goes after the stuck script;
// if the probe answers and the stuck script never did, the engine is free and the bridge unblocks itself.
// shortcut: assumes Premiere runs evalScript FIFO (one engine); if that ever breaks, a probe could unblock early.
module.exports = function createHostBridge(evaluate, timeoutMs = 120000, opts = {}) {
  const now = opts.now || Date.now, log = opts.log || (() => {});
  const probeAfter = opts.probeAfter == null ? 15000 : opts.probeAfter;
  let tail = Promise.resolve(), pending = null, blocked = false, probing = false, waiters = [];
  const secs = (ms) => Math.round(ms / 1000);
  const hhmmss = (t) => new Date(t).toTimeString().slice(0, 8);
  const busyError = () => new Error('Premiere занят: «' + (pending ? pending.label : '?') + '» идёт ' + (pending ? secs(now() - pending.at) : 0) +
    ' с (с ' + hhmmss(pending ? pending.at : now()) + '). Новая команда не отправлена, повторять её не нужно. ' +
    'Скрипт в Premiere не отменить: дождись его или, если висит дольше 5 мин, сохрани проект (File → Save работает и сейчас) и перезапусти Premiere.');
  function free(how) {
    if (pending) log((how || 'ответил') + ': ' + pending.label + ' через ' + secs(now() - pending.at) + ' с');
    pending = null; blocked = false;
    const w = waiters; waiters = []; w.forEach(f => f());
  }
  function waitFree(ms) {
    return new Promise((resolve, reject) => {
      const go = () => { clearTimeout(t); resolve(); };
      const t = setTimeout(() => { waiters = waiters.filter(f => f !== go); reject(busyError()); }, Math.max(0, ms));
      waiters.push(go);
    });
  }
  function probe(ticket) {
    if (probing || pending !== ticket) return;
    probing = true;
    try { evaluate('1', () => { probing = false; if (pending === ticket) free('ответ потерян, движок свободен (проба)'); }); }
    catch (e) { probing = false; }
  }
  // alive(): false = the caller is gone (HTTP client closed); a command that waited out a block is then not sent at all
  function run(code, limit = timeoutMs, label, alive) {
    const asked = now();
    label = String(label || code).replace(/\s+/g, ' ').slice(0, 80);
    const result = tail.then(async () => {
      if (blocked) await waitFree(limit - (now() - asked));
      if (alive && !alive()) throw new Error('Команда не отправлена: тот, кто её прислал, уже отключился (не дождался, пока Premiere освободится).');
      return new Promise((resolve, reject) => {
        const ticket = { label, at: now() }; pending = ticket;
        const timer = setTimeout(() => {
          if (pending !== ticket) return;
          blocked = true;
          log('не ответил за ' + secs(limit) + ' с: ' + label);
          if (opts.onBlock) try { opts.onBlock(ticket); } catch (e) {}
          setTimeout(() => probe(ticket), probeAfter);
          reject(new Error('Premiere не ответил за ' + secs(limit) + ' с («' + label + '»). Скрипт не отменён и, скорее всего, ещё идёт; ' +
            'его результат неизвестен, повторять не надо. Следующие команды подождут его. Массовые правки бей на пачки меньше 10 с.'));
        }, limit);
        try {
          evaluate(code, value => {
            if (pending !== ticket) return;
            clearTimeout(timer);
            const took = now() - ticket.at;
            if (blocked) free();
            else { pending = null; if (took > 10000) log('долго ' + secs(took) + ' с: ' + label); }
            resolve(value);
          });
        } catch (error) {
          clearTimeout(timer); pending = null;
          reject(error);
        }
      });
    });
    tail = result.catch(() => {});
    return result;
  }
  return {
    run,
    state: () => ({ busy: pending !== null, blocked, label: pending ? pending.label : null, since: pending ? pending.at : null }),
  };
};

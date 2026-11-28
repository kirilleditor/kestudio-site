/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
// A timeout cannot cancel ExtendScript. Hold the native slot until its callback arrives.
module.exports = function createHostBridge(evaluate, timeoutMs = 120000) {
  let tail = Promise.resolve(), pending = null, blocked = false;
  const unavailable = () => new Error('Premiere не завершил предыдущий скрипт. Новые команды не отправлены; повторять действие нельзя, пока канал не восстановится.');
  function run(code, limit = timeoutMs) {
    if (blocked) return Promise.reject(unavailable());
    const result = tail.then(() => {
      if (blocked) throw unavailable();
      return new Promise((resolve, reject) => {
        const ticket = {}; pending = ticket;
        const timer = setTimeout(() => {
          if (pending !== ticket) return;
          blocked = true;
          reject(new Error('Premiere не ответил за ' + Math.round(limit / 1000) + ' с. Скрипт не отменён; его результат неизвестен. Последующие команды заблокированы.'));
        }, limit);
        try {
          evaluate(code, value => {
            if (pending !== ticket) return;
            clearTimeout(timer); pending = null; blocked = false;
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
  return { run, state: () => ({ busy: pending !== null, blocked }) };
};

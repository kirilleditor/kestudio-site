// тема KE Studio до первой отрисовки: отдельный файл, потому что CSP запрещает inline-скрипт
(() => { let t = 'temnaya'; try { t = JSON.parse(localStorage.getItem('ks-theme')) || t; } catch (e) {}
  const H = document.documentElement; if (t !== 'temnaya') H.setAttribute('data-theme', t); H.classList.toggle('lt', t === 'svetlaya' || t === 'rozovaya'); })();

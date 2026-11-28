/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* currency.js: валюта цены ролика (20.11 его слова: «возможность выбрать валюту, потому что люди ж разные будут…
   валюту на основе языков, которые у нас есть»; потом: «выбор валюты поставить именно в цену ролика, и чтобы иконка
   цены ролика менялась»). Выбор стоит в окне цены (main.js, строка «Цена»), знак на кнопке шапки меняется вместе с ним.
   Пока человек валюту сам не выбрал, она идёт за языком панели: English $, Русский ₽, Українська ₴, Қазақша ₸, Հայերեն ֏.
   Грузится после i18n.js и до main.js. */
(function () {
  const LIST = [   // id, знак, название (ключ словаря i18n), шаг «−/+», готовые суммы
    ['RUB', '₽', 'Рубль', 100, [500, 900, 1000, 1200, 1500, 2000]],
    ['USD', '$', 'Доллар', 5, [10, 20, 30, 50, 75, 100]],
    ['UAH', '₴', 'Гривна', 50, [300, 500, 800, 1000, 1500, 2000]],
    ['KZT', '₸', 'Тенге', 1000, [5000, 8000, 10000, 15000, 20000, 30000]],
    ['AMD', '֏', 'Драм', 1000, [5000, 8000, 10000, 15000, 20000, 30000]],
  ];
  const BY_LANG = { ru: 'RUB', en: 'USD', uk: 'UAH', kk: 'KZT', hy: 'AMD' };
  const KEY = 'chk.currency', subs = [];
  const own = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const lang = () => (window.I18N ? I18N.get() : document.documentElement.lang) || 'ru';
  const id = () => own() || BY_LANG[lang()] || 'RUB';
  const get = () => { const c = LIST.find((x) => x[0] === id()) || LIST[0]; return { id: c[0], sign: c[1], name: c[2], step: c[3], presets: c[4] }; };
  let last = id();
  const changed = () => { const now = id(); if (now === last) return; last = now; for (const f of subs) try { f(get()); } catch (e) {} };
  const set = (cid) => { try { localStorage.setItem(KEY, cid); } catch (e) {} changed(); };
  // язык поменяли, а валюту человек сам не выбирал: валюта идёт за языком
  new MutationObserver(changed).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.CUR = { LIST, get, set, onChange: (f) => subs.push(f) };
})();

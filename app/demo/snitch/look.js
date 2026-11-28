'use strict';
/* Вид KE Snitch: темы те же, что у KE Studio (apps/ClodexCut-Installer/ui/look.js, 18–19.11): Тёмная, Графит, Синяя, Светлая, Розовая.
   20.11 его слова: «нам не нужно делать KE Snitch Pro… чтобы можно было менять темы и значок. Всё. Про не должно быть… это просто
   приложение бесплатное внутри KE Studio». Поэтому тема и значок открыты всем, без ключа и без надписи Pro.
   Значок: NinjaK с Mac в пяти рамках (art/make-icons.py → ui/ic-*.png), он же значок окна на панели задач (main.js api.icon).
   Ставится в <head> до первой отрисовки, без мигания. */
(function () {
  const TH = ['temnaya', 'grafit', 'sinyaya', 'svetlaya', 'rozovaya'], IC = TH;
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const H = document.documentElement;
  // в «Знакомстве» KE Studio кнопок окна системы нет: шапка и кнопки как на Windows (24.11: на Mac там не было ни одной кнопки)
  if (window.api && window.api.os === 'darwin' && !window.api.demo) H.classList.add('os-mac');   // Mac: шапка под кнопками окна системы (snitch.css)
  const theme = () => { const t = get('ks.theme', 'temnaya'); return TH.includes(t) ? t : 'temnaya'; };
  const icon = () => { const i = get('ks.icon', 'grafit'); return IC.includes(i) ? i : 'grafit'; };
  const BG = { temnaya: '#0b0b0e', grafit: '#1f2226', sinyaya: '#0a1226', svetlaya: '#e8e9ed', rozovaya: '#f1e3e7' };
  let sent = '';
  function apply() {
    const th = theme(), ic = icon();
    if (th === 'temnaya') H.removeAttribute('data-theme'); else H.setAttribute('data-theme', th);
    H.classList.toggle('lt', th === 'svetlaya' || th === 'rozovaya');
    for (const el of document.querySelectorAll('.logo-n img')) el.src = 'ic-' + ic + '.png';
    try { if (window.api) { window.api.bg(BG[th]); if (sent !== ic) { sent = ic; window.api.icon(ic); } } } catch (e) {}
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.KE_LOOK = { TH, IC, theme, icon, apply, set(kind, v) { if ((kind === 'theme' ? TH : IC).includes(v)) { put(kind === 'theme' ? 'ks.theme' : 'ks.icon', v); apply(); } } };
})();

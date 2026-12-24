/* Сейф-зона Takt (09.12 его «чтобы человек видел прям как с интерфейсом Инстаграма… а горизонтальное с интерфейсом Ютуба»).
   9:16: интерфейс Reels по замеру ClodexCut (.claude/premiere-panel/assets/safezone.html, 18.10.2026: шапка до y 240, кнопки x ≥ 900 от y 950,
   ник 1750, подпись 1853, бока телефон срезает на 65 px), без фото и ника автора: у людей свой ролик. Иконки свои, простые контуры (не копии значков приложений).
   16:9: плеер YouTube на паузе (название сверху, полоса и кнопки снизу) и рамка «важное внутри» 90 %.
   Затемнено то, что закроет интерфейс; пунктир = граница, за которую важное не ставить. В сборку не попадает (только окно). */
(() => {
  const ig = `<defs><linearGradient id="sz-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <linearGradient id="sz-t" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>
  <path class="dim" fill-rule="evenodd" d="M0 0H1080V1920H0Z M65 240H1015V950H900V1680H65Z"/>
  <path class="ln" d="M65 240H1015V950H900V1680H65Z"/>
  <rect x="0" y="0" width="1080" height="300" fill="url(#sz-t)"/><rect x="0" y="1580" width="1080" height="340" fill="url(#sz-b)"/>
  <g fill="#fff" font-family="Inter, 'Segoe UI', sans-serif">
    <text x="214" y="70" font-size="42" font-weight="600" text-anchor="middle" dominant-baseline="central">10:00</text>
    <g transform="translate(806 56)"><rect x="0" y="18" width="7" height="10" rx="2"/><rect x="11" y="12" width="7" height="16" rx="2"/><rect x="22" y="6" width="7" height="22" rx="2"/><rect x="33" y="0" width="7" height="28" rx="2"/></g>
    <g transform="translate(870 55)" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"><path d="M2 11a24 24 0 0 1 32 0"/><path d="M8 18a15 15 0 0 1 20 0"/><circle cx="18" cy="26" r="2.5" fill="#fff" stroke="none"/></g>
    <g transform="translate(922 55)"><rect x="0" y="0" width="54" height="29" rx="9" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="3"/><rect x="5" y="5" width="44" height="19" rx="5"/></g>
    <text x="540" y="209" font-size="45" font-weight="700" text-anchor="middle" dominant-baseline="central"><tspan>Reels</tspan><tspan dx="36" fill-opacity=".6">Друзья</tspan></text>
    <path transform="translate(927 979) scale(2.75)" d="M12 20.5s-8.5-5-8.5-11A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.7c0 6-8.5 11-8.5 11Z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
    <path transform="translate(927 1156) scale(2.75)" d="M12 3a9 9 0 1 0 4.6 16.7L21 21l-1.3-4.4A9 9 0 0 0 12 3Z" fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="2"/>
    <g transform="translate(927 1332) scale(2.75)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 10.5v4.2a4.3 4.3 0 0 1-4.3 4.3H8"/><path d="M11 16l-3 3 3 3"/><path d="M5 13.5V9.3A4.3 4.3 0 0 1 9.3 5H16"/><path d="M13 2l3 3-3 3"/></g>
    <g transform="translate(927 1523) scale(2.75)" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M21 3 3 10l7 3 3 7Z"/><path d="M21 3 10 13"/></g>
    <g font-size="29" font-weight="600" text-anchor="middle" dominant-baseline="central"><text x="960" y="1074">4 778</text><text x="960" y="1251">64</text><text x="960" y="1427">21</text><text x="960" y="1618">132</text></g>
    <circle cx="938" cy="1723" r="5"/><circle cx="960" cy="1723" r="5"/><circle cx="982" cy="1723" r="5"/>
    <rect x="928" y="1807" width="64" height="64" rx="14" fill="#3a3d44" stroke="#fff" stroke-width="4"/>
    <circle cx="136" cy="1750" r="40" fill="#5a5e68"/><circle cx="136" cy="1738" r="14" fill="#c9ccd3"/><path d="M110 1778a26 22 0 0 1 52 0Z" fill="#c9ccd3"/>
    <text x="198" y="1750" font-size="35" font-weight="600" dominant-baseline="central">твой_ник</text>
    <rect x="366" y="1722" width="232" height="56" rx="16" fill="none" stroke="#fff" stroke-width="3"/>
    <text x="482" y="1761" font-size="29" font-weight="600" text-anchor="middle">Подписаться</text>
    <text x="96" y="1853" font-size="35" dominant-baseline="central">Подпись к ролику… <tspan fill-opacity=".6">ещё</tspan></text>
  </g>`;
  const yt = `<defs><linearGradient id="sz-yb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient>
    <linearGradient id="sz-yt" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient></defs>
  <rect x="0" y="0" width="1920" height="170" fill="url(#sz-yt)"/><rect x="0" y="840" width="1920" height="240" fill="url(#sz-yb)"/>
  <path class="ln" d="M96 120H1824V950H96Z"/>
  <g fill="#fff" font-family="Roboto, 'Segoe UI', sans-serif">
    <circle cx="66" cy="62" r="30" fill="#5a5e68"/><circle cx="66" cy="54" r="10" fill="#c9ccd3"/><path d="M48 82a18 15 0 0 1 36 0Z" fill="#c9ccd3"/>
    <text x="118" y="64" font-size="34" font-weight="500" dominant-baseline="central">Название ролика</text>
    <g transform="translate(1700 44)" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><circle cx="18" cy="18" r="16"/><path d="M18 10v9l6 4"/></g>
    <g transform="translate(1790 44)" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 4l12 12-12 12"/><path d="M34 16H16a12 12 0 0 0-12 12v4"/></g>
    <rect x="24" y="976" width="1872" height="6" rx="3" fill="rgba(255,255,255,.3)"/><rect x="24" y="976" width="620" height="6" rx="3" fill="#f00"/><circle cx="644" cy="979" r="11" fill="#f00"/>
    <path d="M44 1008l26 16-26 16Z"/>
    <path d="M100 1010v28M104 1024l22-14v28Z"/>
    <g transform="translate(160 1008)"><path d="M2 10h8l10-8v28l-10-8H2Z"/><path d="M26 8a10 10 0 0 1 0 16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
    <text x="220" y="1025" font-size="26" dominant-baseline="central">0:12 / 0:40</text>
    <g fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"><rect x="1636" y="1010" width="38" height="28" rx="4"/><path d="M1694 1024h0" /></g>
    <text x="1655" y="1025" font-size="15" font-weight="700" text-anchor="middle" dominant-baseline="central">CC</text>
    <g transform="translate(1710 1008)" fill="none" stroke="#fff" stroke-width="3"><circle cx="16" cy="16" r="6"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.5 3.5M22.5 22.5L26 26M6 26l3.5-3.5M22.5 9.5L26 6"/></g>
    <g transform="translate(1784 1010)" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M0 9V0h9M23 0h9v9M32 19v9h-9M9 28H0v-9"/></g>
  </g>`;
  window.SAFE_UI = { ig, yt };
})();

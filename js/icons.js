// Ícones 3D artesanais do Platus: miniaturas sombreadas em latão, couro, papel creme, madeira, vidro e seda,
// integradas ao universo físico da mesa de leitura sem custo extra de WebGL (nítidas em qualquer DPI e no modo leve).

const svg = (d, vb = '0 0 32 32') =>
  `<svg class="ico3d" viewBox="${vb}" aria-hidden="true" fill="none">${d}</svg>`;

const DEFS = {
  // Paleta Dark Academia luminosa: latão champanhe, marfim, nogueira-mel, vinho antigo, azul-ardósia e verde-esmeralda.
  brass: '<linearGradient id="p-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7ad"/><stop offset=".45" stop-color="#dbb054"/><stop offset="1" stop-color="#9e7127"/></linearGradient>',
  paper: '<linearGradient id="p-pa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffcf3"/><stop offset=".68" stop-color="#f3e7cb"/><stop offset="1" stop-color="#dac497"/></linearGradient>',
  wood: '<linearGradient id="p-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfa76c"/><stop offset=".55" stop-color="#b47942"/><stop offset="1" stop-color="#835228"/></linearGradient>',
  leatherRed: '<linearGradient id="p-lr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d86455"/><stop offset=".55" stop-color="#a8392f"/><stop offset="1" stop-color="#71201a"/></linearGradient>',
  leatherBlue: '<linearGradient id="p-lb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#74a0d1"/><stop offset=".55" stop-color="#436e9e"/><stop offset="1" stop-color="#284669"/></linearGradient>',
  leatherGreen: '<linearGradient id="p-lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#69a888"/><stop offset=".55" stop-color="#3e755b"/><stop offset="1" stop-color="#264d3b"/></linearGradient>',
  glass: '<radialGradient id="p-gl" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffffff" stop-opacity=".97"/><stop offset=".45" stop-color="#dceef0" stop-opacity=".9"/><stop offset="1" stop-color="#92b9c4" stop-opacity=".92"/></radialGradient>',
  ink: '<linearGradient id="p-ik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e543b"/><stop offset="1" stop-color="#382719"/></linearGradient>',
  silk: '<linearGradient id="p-sk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b12d2b"/><stop offset=".28" stop-color="#e3564c"/><stop offset=".72" stop-color="#cf3c35"/><stop offset="1" stop-color="#8c1f1e"/></linearGradient>',
  pewter: '<linearGradient id="p-pw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f1eb"/><stop offset=".5" stop-color="#bdbab0"/><stop offset="1" stop-color="#7e7a70"/></linearGradient>',
};
// Um único sprite <svg><defs> sempre visível no documento: evita colisão de IDs com ícones dentro de contêineres display:none (#tray na estante).
function ensureDefs() {
  if (typeof document === 'undefined' || document.getElementById('platus-ico-defs')) return;
  const mount = () => {
    if (document.getElementById('platus-ico-defs')) return;
    const host = document.createElement('div');
    host.innerHTML = `<svg id="platus-ico-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none"><defs>${Object.values(DEFS).join('')}</defs></svg>`;
    document.body.prepend(host.firstChild);
  };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
}
ensureDefs();
const defs = () => '';
const sh = (cx, cy, rx, ry = 1.6, o = 0.22) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#1a1108" opacity="${o}"/>`;
const st = 'stroke="#3b2716" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"';

// Miniatura de livro 3D para compor estante e catálogo
const miniBook = (x, y, w, h, fill, band = '#e8c874') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.1" fill="${fill}" ${st}/>` +
  `<rect x="${x + 0.9}" y="${y + 3}" width="${w - 1.8}" height="1.4" rx=".4" fill="${band}" opacity=".9"/>` +
  `<rect x="${x + 0.9}" y="${y + h - 4.4}" width="${w - 1.8}" height="1.4" rx=".4" fill="${band}" opacity=".9"/>` +
  `<line x1="${x + 1.4}" y1="${y + 5.6}" x2="${x + 1.4}" y2="${y + h - 5.6}" stroke="#fff" stroke-width=".9" opacity=".32" stroke-linecap="round"/>`;

export const ICON = {
  // ── Navegação & biblioteca ───────────────────────────────────────
  left: svg(
    `${defs('brass')}${sh(16, 26.8, 6.2, 1.3, 0.16)}` +
      `<path d="M19.8 6.8 10.6 16l9.2 9.2" stroke="#3a2818" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M19.8 6.8 10.6 16l9.2 9.2" stroke="url(#p-br)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M19.2 7.5 11.4 15.3" stroke="#fff7d8" stroke-width=".9" stroke-linecap="round" opacity=".75"/>`,
  ),
  right: svg(
    `${defs('brass')}${sh(16, 26.8, 6.2, 1.3, 0.16)}` +
      `<path d="M12.2 6.8 21.4 16l-9.2 9.2" stroke="#3a2818" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M12.2 6.8 21.4 16l-9.2 9.2" stroke="url(#p-br)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M12.8 7.5 20.6 15.3" stroke="#fff7d8" stroke-width=".9" stroke-linecap="round" opacity=".75"/>`,
  ),
  index: svg(
    `${defs('paper', 'brass')}${sh(16, 27.6, 10.8, 1.5)}` +
      `<g transform="rotate(6 16 16)"><rect x="7" y="5.5" width="19" height="20" rx="2" fill="#d9c396" ${st}/></g>` +
      `<rect x="5" y="5.5" width="20.5" height="21" rx="2" fill="url(#p-pa)" ${st}/>` +
      `<line x1="5.8" y1="10" x2="24.7" y2="10" stroke="#b53f30" stroke-width="1.4"/>` +
      `<path d="M12 14h9.5M12 17.8h9.5M12 21.6h7" stroke="#7d6546" stroke-width="1.3" stroke-linecap="round"/>` +
      `<circle cx="8.8" cy="14" r="1.4" fill="url(#p-br)" stroke="#3a2818" stroke-width=".6"/>` +
      `<circle cx="8.8" cy="17.8" r="1.4" fill="url(#p-br)" stroke="#3a2818" stroke-width=".6"/>` +
      `<circle cx="8.8" cy="21.6" r="1.4" fill="url(#p-br)" stroke="#3a2818" stroke-width=".6"/>`,
  ),
  arrange: svg(
    `${defs('brass', 'wood')}${sh(16, 27.8, 10.5, 1.4, 0.18)}` +
      `<path d="M10.5 24.5V8.5M6.2 12.8l4.3-4.6 4.3 4.6" stroke="#3b2716" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M10.5 24.5V8.5M6.2 12.8l4.3-4.6 4.3 4.6" stroke="url(#p-br)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M21.5 7.5v16M17.2 19.2l4.3 4.6 4.3-4.6" stroke="#3b2716" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M21.5 7.5v16M17.2 19.2l4.3 4.6 4.3-4.6" stroke="url(#p-pa)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  loupe: svg(
    `${defs('brass', 'wood', 'glass')}${sh(15.5, 28, 9.2, 1.4, 0.18)}` +
      `<line x1="19.6" y1="19.6" x2="27.2" y2="27.2" stroke="#3a2818" stroke-width="5.6" stroke-linecap="round"/>` +
      `<line x1="19.6" y1="19.6" x2="27.2" y2="27.2" stroke="url(#p-wd)" stroke-width="3.6" stroke-linecap="round"/>` +
      `<circle cx="13.2" cy="13.2" r="9" fill="url(#p-br)" ${st}/>` +
      `<circle cx="13.2" cy="13.2" r="6.7" fill="url(#p-gl)" stroke="#3a2818" stroke-width=".9"/>` +
      `<path d="M9.1 12.2c.4-1.9 1.7-3.2 3.6-3.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".92"/>`,
  ),
  plus: svg(
    `${defs('brass')}${sh(16, 27.6, 10.2, 1.5)}` +
      `<circle cx="16" cy="15.5" r="10.6" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="15.5" r="8.2" fill="none" stroke="#fff6d6" stroke-width=".9" opacity=".6"/>` +
      `<path d="M16 10.2v10.6M10.7 15.5h10.6" stroke="#3a2818" stroke-width="3.6" stroke-linecap="round"/>` +
      `<path d="M16 10.2v10.6M10.7 15.5h10.6" stroke="#fff8e0" stroke-width="1.6" stroke-linecap="round"/>`,
  ),
  file: svg(
    `${defs('paper')}${sh(16, 27.8, 9.5, 1.4)}` +
      `<g transform="rotate(-7 15 16)"><rect x="7" y="5" width="16" height="22" rx="1.4" fill="#dfcb9f" ${st}/></g>` +
      `<path d="M9 4.5h11l5 5v18H9z" fill="url(#p-pa)" ${st}/>` +
      `<path d="M20 4.5v5h5z" fill="#d8c08f" ${st}/>` +
      `<path d="M11.6 10h5.8M11.6 13.4h10.2M11.6 16.8h10.2M11.6 20.2h10.2M11.6 23.6h6.4" stroke="#856b49" stroke-width="1.1" stroke-linecap="round"/>`,
  ),
  folder: svg(
    `${defs('brass', 'paper')}${sh(16, 27.8, 12.2, 1.5)}` +
      `<path d="M3.6 9V7.2h8.8l2.2 2.6h13.6v6H3.6z" fill="#b98b3f" ${st}/>` +
      `<rect x="7.4" y="7.8" width="17" height="10" rx="1" fill="url(#p-pa)" transform="rotate(-3 16 13)" ${st}/>` +
      `<path d="M2.8 13.2h26.4l-1.8 13.8H4.6z" fill="url(#p-br)" ${st}/>` +
      `<line x1="4.8" y1="15" x2="27.2" y2="15" stroke="#fff6d4" stroke-width="1.1" opacity=".6" stroke-linecap="round"/>` +
      `<rect x="11" y="17.8" width="10" height="4.4" rx=".8" fill="#fbf2da" stroke="#3a2818" stroke-width=".8"/>` +
      `<line x1="12.8" y1="20" x2="19.2" y2="20" stroke="#7d6242" stroke-width="1" stroke-linecap="round"/>`,
  ),
  gratis: svg(
    `${defs('wood', 'brass', 'leatherRed', 'leatherBlue', 'leatherGreen')}${sh(16, 28, 12.4, 1.4, 0.24)}` +
      `<rect x="4" y="5.5" width="24" height="21.5" rx="1.4" fill="#3a2416" ${st}/>` +
      `<path d="M2.8 6.2h26.4l-1.2-2.2H4z" fill="url(#p-wd)" ${st}/>` +
      `<rect x="5.6" y="7.6" width="20.8" height="8" rx=".4" fill="#21140c"/>` +
      `<rect x="5.6" y="17.2" width="20.8" height="8" rx=".4" fill="#21140c"/>` +
      miniBook(6.6, 8.6, 3.8, 7, 'url(#p-lr)') +
      miniBook(11, 9.2, 3.6, 6.4, 'url(#p-lb)') +
      miniBook(15.2, 8.2, 4.2, 7.4, 'url(#p-lg)') +
      miniBook(20.1, 9.4, 4.2, 6.2, 'url(#p-br)', '#4a3114') +
      miniBook(6.8, 18.2, 4.4, 7, 'url(#p-lb)') +
      miniBook(11.8, 19, 3.8, 6.2, 'url(#p-lr)') +
      miniBook(16.2, 18.4, 4.2, 6.8, 'url(#p-wd)') +
      miniBook(21, 18.8, 3.9, 6.4, 'url(#p-lg)') +
      `<rect x="4" y="15.4" width="24" height="2" fill="url(#p-wd)" ${st}/>`,
  ),
  info: svg(
    `${defs('leatherBlue', 'brass')}${sh(16, 27.6, 10.2, 1.5)}` +
      `<circle cx="16" cy="15.5" r="10.8" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="15.5" r="8.6" fill="url(#p-lb)" stroke="#2a1d11" stroke-width=".9"/>` +
      `<path d="M10.4 11.4a7 7 0 0 1 6.4-2.8" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".35"/>` +
      `<circle cx="16" cy="10.8" r="1.5" fill="#fff3d2"/>` +
      `<rect x="14.6" y="14" width="2.8" height="7.4" rx="1.2" fill="#fff3d2"/>`,
  ),
  lamp: svg(
    `${defs('brass', 'wood', 'leatherGreen')}${sh(16, 27.8, 8.8, 1.4)}` +
      `<path d="M10 26.2h12l-1.6-2.4h-8.8z" fill="url(#p-br)" ${st}/>` +
      `<rect x="14.8" y="14.6" width="2.4" height="9.4" fill="url(#p-br)" ${st}/>` +
      `<path d="M11 4.8h10l4.6 10.2H6.4z" fill="url(#p-br)" ${st}/>` +
      `<path d="M11.6 6.2h8.8l3.5 7.4H8.1z" fill="#fff2c2" opacity=".52"/>` +
      `<ellipse cx="16" cy="15" rx="9.2" ry="1.6" fill="#5e4119" opacity=".4"/>` +
      `<line x1="20.4" y1="15" x2="20.4" y2="19.2" stroke="#d9b060" stroke-width="1.2"/>` +
      `<circle cx="20.4" cy="19.6" r="1.4" fill="url(#p-br)" stroke="#3b2716" stroke-width=".7"/>`,
  ),
  settings: svg(
    `${defs('brass', 'ink')}${sh(16, 27.8, 10.2, 1.5)}` +
      `<path d="M16 3.8v23.4M4.3 15.5h23.4M7.7 7.2l16.6 16.6M24.3 7.2 7.7 23.8" stroke="#3a2818" stroke-width="5.6" stroke-linecap="butt"/>` +
      `<path d="M16 4.4v22.2M4.9 15.5h22.2M8.2 7.7l15.6 15.6M23.8 7.7 8.2 23.3" stroke="url(#p-br)" stroke-width="3.6" stroke-linecap="butt"/>` +
      `<circle cx="16" cy="15.5" r="8.6" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="15.5" r="3.4" fill="url(#p-ik)" stroke="#3a2818" stroke-width=".8"/>` +
      `<path d="M10.2 13.8a6 6 0 0 1 4.4-4.2" stroke="#fff8db" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`,
  ),
  help: svg(
    `${defs('brass', 'paper', 'leatherRed')}${sh(16, 27.8, 10.6, 1.5)}` +
      `<path d="M13.6 5.6a2.4 2.4 0 1 1 4.8 0" stroke="#9b7028" stroke-width="1.8" stroke-linecap="round"/>` +
      `<circle cx="16" cy="16.4" r="10.8" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="16.4" r="8.4" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".9"/>` +
      `<path d="M16 9.5v1.6M16 21.7v1.6M9.1 16.4h1.6M21.3 16.4h1.6" stroke="#3a2818" stroke-width="1.1" stroke-linecap="round"/>` +
      `<path d="M19.8 11.2 17.5 18l-3-3z" fill="url(#p-lr)" stroke="#3a2818" stroke-width=".7"/>` +
      `<path d="M12.2 21.6 14.5 14.8l3 3z" fill="#4f6374" stroke="#3a2818" stroke-width=".7"/>` +
      `<circle cx="16" cy="16.4" r="1.2" fill="url(#p-br)"/>`,
  ),

  // ── Ações & leitor ───────────────────────────────────────────────
  close: svg(
    `${defs('brass')}${sh(16, 26.8, 7.6, 1.2, 0.14)}` +
      `<path d="M8.5 8.5l15 15M23.5 8.5l-15 15" stroke="#3a2818" stroke-width="4.8" stroke-linecap="round"/>` +
      `<path d="M8.5 8.5l15 15M23.5 8.5l-15 15" stroke="url(#p-br)" stroke-width="2.6" stroke-linecap="round"/>`,
  ),
  fetch: svg(
    `${defs('brass', 'wood')}${sh(16, 27.6, 10.6, 1.4)}` +
      `<rect x="5" y="23.2" width="22" height="3.2" rx="1.2" fill="url(#p-wd)" ${st}/>` +
      `<path d="M16 4.8v14M10.4 13.6 16 19.6l5.6-6" stroke="#3a2818" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 4.8v14M10.4 13.6 16 19.6l5.6-6" stroke="url(#p-br)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  globe: svg(
    `${defs('brass', 'glass', 'leatherGreen')}${sh(16, 27.8, 8.8, 1.4)}` +
      `<path d="M11 26.2h10l-1.6-2h-6.8zM16 24.2v-2.4" fill="url(#p-br)" stroke="#3a2818" stroke-width="1"/>` +
      `<path d="M11 8.5a10 10 0 0 1 11.5 13.5" stroke="url(#p-br)" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="16" cy="14" r="8.4" fill="url(#p-gl)" ${st}/>` +
      `<path d="M11.6 10.6c2.6-.4 4.2 1.2 4 3.4s1.6 2.8 3.8 1.8c1-.4 2.4.8 1.8 2.8a7.8 7.8 0 0 1-9.6-1.2c-.8-1.4-.4-5 0-6.8z" fill="url(#p-lg)" opacity=".88"/>` +
      `<path d="M10.8 11.4a6 6 0 0 1 3.6-2.8" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`,
  ),
  check: svg(
    `${defs('leatherRed')}` +
      `<path d="M6.2 17.2c2.2 1.6 4.2 4 5.7 7.1 2.8-7.4 7.3-13.2 14.3-17.6" stroke="#3a2818" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M6.2 17.2c2.2 1.6 4.2 4 5.7 7.1 2.8-7.4 7.3-13.2 14.3-17.6" stroke="url(#p-lr)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  trash: svg(
    `${defs('wood', 'paper', 'brass')}${sh(16, 28, 9.6, 1.4)}` +
      `<circle cx="13.2" cy="8.6" r="3.6" fill="url(#p-pa)" ${st}/>` +
      `<circle cx="19" cy="9.2" r="2.9" fill="#e5d3a8" ${st}/>` +
      `<path d="M6.8 11.5h18.4l-2.4 16H9.2z" fill="url(#p-wd)" ${st}/>` +
      `<path d="M10.6 12l2 15M14.4 12l.6 15M17.6 12l-.6 15M21.4 12l-2 15M7.5 16.5h17M8.3 21.5h15.4" stroke="#4f3218" stroke-width=".9" opacity=".7"/>` +
      `<rect x="5.6" y="10.2" width="20.8" height="2.6" rx="1" fill="url(#p-br)" ${st}/>`,
  ),
  select: svg(
    `${defs('paper', 'leatherRed')}${sh(16, 27.6, 10, 1.4)}` +
      `<rect x="6" y="4.5" width="20" height="23" rx="2" fill="url(#p-pa)" ${st}/>` +
      `<rect x="9" y="9.2" width="3.4" height="3.4" rx=".6" fill="#fffaf0" stroke="#3a2818" stroke-width=".85"/>` +
      `<rect x="9" y="15" width="3.4" height="3.4" rx=".6" fill="#fffaf0" stroke="#3a2818" stroke-width=".85"/>` +
      `<rect x="9" y="20.8" width="3.4" height="3.4" rx=".6" fill="#fffaf0" stroke="#3a2818" stroke-width=".85"/>` +
      `<path d="M15 11h8M15 16.7h8M15 22.5h8" stroke="#856b49" stroke-width="1.2" stroke-linecap="round"/>` +
      `<path d="M9.1 10.6l1.7 1.7 3.4-4.2M9.1 16.4l1.7 1.7 3.4-4.2" stroke="#a62e24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  all: svg(
    `${defs('paper', 'leatherBlue')}${sh(16, 27.8, 10.8, 1.4)}` +
      `<rect x="10.4" y="4.2" width="15.8" height="18.2" rx="1.6" fill="url(#p-lb)" ${st}/>` +
      `<rect x="5.8" y="8.8" width="15.8" height="18.2" rx="1.6" fill="url(#p-pa)" ${st}/>` +
      `<path d="M9.4 18.2l3 3 5.6-6.2" stroke="#a62e24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  picture: svg(
    `${defs('brass', 'paper', 'leatherGreen')}${sh(16, 27.6, 11.4, 1.4)}` +
      `<rect x="4" y="6.5" width="24" height="19.5" rx="2" fill="url(#p-br)" ${st}/>` +
      `<rect x="6.5" y="9" width="19" height="14.5" rx=".8" fill="#dbe9ec" stroke="#3a2818" stroke-width=".8"/>` +
      `<circle cx="21" cy="12.8" r="2.1" fill="#f0c869"/>` +
      `<path d="M6.8 23.2l5.4-6.4 4.2 4.6 3.2-3 5.6 4.8z" fill="url(#p-lg)"/>`,
  ),
  share: svg(
    `${defs('wood', 'brass')}${sh(16, 27.8, 10.4, 1.4)}` +
      `<path d="M6 15.6v9.8a1.6 1.6 0 0 0 1.6 1.6h16.8a1.6 1.6 0 0 0 1.6-1.6v-9.8" fill="none" stroke="url(#p-wd)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 19.6V5.4M10.8 10.4 16 5l5.2 5.4" stroke="#3a2818" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 19.6V5.4M10.8 10.4 16 5l5.2 5.4" stroke="url(#p-br)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  up: svg(
    `${defs('brass')}` +
      `<path d="M16 24.5V7.5M9.5 14 16 7.2 22.5 14" stroke="#3a2818" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 24.5V7.5M9.5 14 16 7.2 22.5 14" stroke="url(#p-br)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  down: svg(
    `${defs('brass')}` +
      `<path d="M16 7.5v17M9.5 18 16 24.8 22.5 18" stroke="#3a2818" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 7.5v17M9.5 18 16 24.8 22.5 18" stroke="url(#p-br)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  reset: svg(
    `${defs('brass')}` +
      `<path d="M7.2 14.2a9.2 9.2 0 1 1 1.6 7.4M6.4 7.4v7h7" stroke="#3a2818" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M7.2 14.2a9.2 9.2 0 1 1 1.6 7.4M6.4 7.4v7h7" stroke="url(#p-br)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  clock: svg(
    `${defs('brass', 'paper')}${sh(16, 28, 9.6, 1.4)}` +
      `<circle cx="16" cy="5" r="2.4" stroke="#9b7028" stroke-width="1.6"/>` +
      `<rect x="14.2" y="6.8" width="3.6" height="2.6" rx=".6" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="18.2" r="9.8" fill="url(#p-br)" ${st}/>` +
      `<circle cx="16" cy="18.2" r="7.5" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".85"/>` +
      `<path d="M16 12v1.3M16 23.1v1.3M9.8 18.2h1.3M20.9 18.2h1.3" stroke="#3a2818" stroke-width="1" stroke-linecap="round"/>` +
      `<path d="M16 14v4.4l3.2 1.9" stroke="#3a2818" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  hand: svg(
    `${defs('paper')}${sh(16, 27.8, 9.6, 1.4)}` +
      `<path d="M10.4 16.5V8.4a1.9 1.9 0 0 1 3.8 0v6.2M14.2 13.6V6.2a1.9 1.9 0 0 1 3.8 0v7.6M18 14.2V7.6a1.9 1.9 0 0 1 3.8 0v8M21.8 15.2v-4a1.8 1.8 0 0 1 3.6 0v7.2c0 4.8-3 8.2-7.8 8.2-3.6 0-5.8-1.4-7.6-4.4l-4-5.2c-1.1-1.9 1.2-3.5 2.7-2l1.7 1.8z" fill="url(#p-pa)" ${st}/>` +
      `<path d="M13.2 21.8a5.8 5.8 0 0 0 7.6 1.2" stroke="#c3aa82" stroke-width="1" stroke-linecap="round"/>`,
  ),
  flag: svg(
    `${defs('silk', 'brass')}${sh(16, 28, 7.2, 1.3)}` +
      `<path d="M9.6 3.8h12.8v23.6L16 22.1l-6.4 5.3z" fill="url(#p-sk)" ${st}/>` +
      `<line x1="11.6" y1="4.4" x2="11.6" y2="23.8" stroke="#f5d98e" stroke-width=".9" opacity=".8"/>` +
      `<line x1="20.4" y1="4.4" x2="20.4" y2="23.8" stroke="#f5d98e" stroke-width=".9" opacity=".8"/>` +
      `<path d="M10.4 4.8h11.2" stroke="#fff" stroke-width="1" opacity=".32" stroke-linecap="round"/>`,
  ),
  cartela: svg(
    `${defs('paper', 'silk', 'brass')}${sh(16, 27.8, 10.6, 1.4)}` +
      `<rect x="5" y="3.8" width="22" height="23.4" rx="2" fill="url(#p-pa)" ${st}/>` +
      `<rect x="6.8" y="5.6" width="18.4" height="19.8" rx="1" fill="none" stroke="#c9b489" stroke-width=".75"/>` +
      `<path d="M9.4 4.2h6.8v11.6l-3.4-2.7-3.4 2.7z" fill="url(#p-sk)" stroke="#3a2818" stroke-width=".85"/>` +
      `<path d="M20.2 19.6c-1.8-1.4-4-2.9-4-4.7a2.1 2.1 0 0 1 3.7-1.2l.3.4.3-.4a2.1 2.1 0 0 1 3.7 1.2c0 1.8-2.2 3.3-4 4.7z" fill="#e0617a" stroke="#3a2818" stroke-width=".8"/>` +
      `<circle cx="12.8" cy="20.4" r="2.8" fill="url(#p-br)" stroke="#3a2818" stroke-width=".8"/>`,
  ),
  dic: svg(
    `${defs('leatherGreen', 'paper', 'brass')}${sh(16, 27.8, 10.4, 1.5)}` +
      `<path d="M6.8 5.2h17.8v21.8H8.4A2.5 2.5 0 0 1 6 24.5V6.8a1.6 1.6 0 0 1 .8-1.6z" fill="url(#p-lg)" ${st}/>` +
      `<path d="M8.5 23.8h16.1v3.2H8.5a1.6 1.6 0 0 1 0-3.2z" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".85"/>` +
      `<rect x="24.6" y="7.8" width="2.8" height="3.8" rx=".6" fill="#be4235" stroke="#3a2818" stroke-width=".75"/>` +
      `<rect x="24.6" y="12.6" width="2.8" height="3.8" rx=".6" fill="#d9a642" stroke="#3a2818" stroke-width=".75"/>` +
      `<rect x="24.6" y="17.4" width="2.8" height="3.8" rx=".6" fill="#446b94" stroke="#3a2818" stroke-width=".75"/>` +
      `<path d="M11.6 18.8l3.7-9.2 3.7 9.2M12.9 15.8h4.8" stroke="url(#p-br)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  fora: svg(
    `${defs('paper', 'brass')}${sh(16, 27.4, 9.8, 1.4)}` +
      `<rect x="5.4" y="8" width="18.6" height="18.6" rx="2" fill="url(#p-pa)" ${st}/>` +
      `<path d="M14.4 17.6 25.8 6.2M18.6 6h7.4v7.4" stroke="#3a2818" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M14.4 17.6 25.8 6.2M18.6 6h7.4v7.4" stroke="url(#p-br)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  book: svg(
    `${defs('leatherRed', 'paper', 'brass')}${sh(16, 27.8, 9.8, 1.5)}` +
      `<path d="M7.2 4.6h17.2v21.8H8.8A2.4 2.4 0 0 1 6.4 24V6.2a1.6 1.6 0 0 1 .8-1.6z" fill="url(#p-lr)" ${st}/>` +
      `<path d="M8.8 23.2h15.6v3.2H8.8a1.6 1.6 0 0 1 0-3.2z" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".85"/>` +
      `<rect x="10.4" y="8.6" width="10.4" height="6.8" rx=".8" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".75"/>` +
      `<path d="M12.2 11h6.8M13.2 13.4h4.8" stroke="#7c6343" stroke-width=".9" stroke-linecap="round"/>`,
  ),
  open: svg(
    `${defs('leatherRed', 'paper')}${sh(16, 27.8, 12.2, 1.5)}` +
      `<rect x="3.4" y="9.2" width="25.2" height="16.2" rx="1.2" fill="url(#p-lr)" ${st}/>` +
      `<path d="M16 9.4c-2.8-2.3-7-2.6-11-1.6v15c4-1 8.2-.7 11 1.6z" fill="#fbf2dc" ${st}/>` +
      `<path d="M16 9.4c2.8-2.3 7-2.6 11-1.6v15c-4-1-8.2-.7-11 1.6z" fill="#e9d8b3" ${st}/>` +
      `<path d="M7.2 11.6c2.2-.4 4.5-.2 6.6.8M7.2 15c2.2-.4 4.5-.2 6.6.8M7.2 18.4c2.2-.4 4.5-.2 6.6.8M18.2 12.4c2.1-1 4.4-1.2 6.6-.8M18.2 15.8c2.1-1 4.4-1.2 6.6-.8" stroke="#8d7655" stroke-width=".9" stroke-linecap="round"/>`,
  ),
  single: svg(
    `${defs('leatherBlue', 'paper')}${sh(16, 27.8, 8.6, 1.4)}` +
      `<rect x="7.4" y="4.6" width="17.2" height="22.4" rx="1.6" fill="url(#p-lb)" ${st}/>` +
      `<rect x="9.4" y="6.2" width="13.2" height="19.2" rx=".8" fill="url(#p-pa)" stroke="#3a2818" stroke-width=".8"/>` +
      `<path d="M11.8 10.6h8.4M11.8 14.2h8.4M11.8 17.8h8.4M11.8 21.4h5.4" stroke="#856b49" stroke-width="1.1" stroke-linecap="round"/>`,
  ),
  glass: svg(
    `${defs('brass', 'wood', 'glass')}${sh(15.5, 28, 9.2, 1.4, 0.18)}` +
      `<line x1="19.6" y1="19.6" x2="27.2" y2="27.2" stroke="#3a2818" stroke-width="5.6" stroke-linecap="round"/>` +
      `<line x1="19.6" y1="19.6" x2="27.2" y2="27.2" stroke="url(#p-wd)" stroke-width="3.6" stroke-linecap="round"/>` +
      `<circle cx="13.2" cy="13.2" r="9" fill="url(#p-br)" ${st}/>` +
      `<circle cx="13.2" cy="13.2" r="6.8" fill="url(#p-gl)" stroke="#3a2818" stroke-width=".9"/>` +
      `<path d="M10.4 16.8l2.8-7.4 2.8 7.4M11.3 14.6h3.8" stroke="#3a2818" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M8.8 11.4c.5-1.5 1.5-2.5 3-3" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".88"/>`,
  ),
  copy: svg(
    `${defs('paper', 'leatherBlue')}${sh(16, 27.8, 10.2, 1.4)}` +
      `<rect x="11" y="4.6" width="15" height="18.6" rx="1.6" fill="url(#p-lb)" transform="rotate(5 18 14)" ${st}/>` +
      `<rect x="6.4" y="7.8" width="15.2" height="19" rx="1.6" fill="url(#p-pa)" transform="rotate(-3 14 17)" ${st}/>` +
      `<g transform="rotate(-3 14 17)"><path d="M9.6 12.6h9M9.6 16h9M9.6 19.4h9M9.6 22.8h5.8" stroke="#856b49" stroke-width="1.05" stroke-linecap="round"/></g>`,
  ),
  pages: svg(
    `${defs('paper')}${sh(16, 27.8, 9.8, 1.4)}` +
      `<rect x="9.4" y="4.6" width="14.6" height="19.6" rx="1.4" fill="#d9c396" transform="rotate(9 16 14)" ${st}/>` +
      `<rect x="8.4" y="5.6" width="14.6" height="19.6" rx="1.4" fill="#ece0c0" transform="rotate(3 16 15)" ${st}/>` +
      `<rect x="7.4" y="6.6" width="14.6" height="19.6" rx="1.4" fill="url(#p-pa)" transform="rotate(-4 14 16)" ${st}/>` +
      `<g transform="rotate(-4 14 16)"><path d="M10 11h9.4M10 14.2h9.4M10 17.4h9.4M10 20.6h6.2" stroke="#856b49" stroke-width="1" stroke-linecap="round"/></g>`,
  ),
  shelf: svg(
    `${defs('wood', 'leatherBlue', 'leatherRed', 'leatherGreen', 'brass')}${sh(16, 28.2, 13.5, 1.4)}` +
      miniBook(4.2, 7.2, 5, 17.6, 'url(#p-lb)') +
      miniBook(9.4, 5, 4.8, 19.8, 'url(#p-lr)') +
      miniBook(14.4, 9, 4.4, 15.8, 'url(#p-br)', '#6d4418') +
      miniBook(19, 6.4, 4.8, 18.4, 'url(#p-lg)') +
      miniBook(24, 8.2, 4.2, 16.6, '#6d4a75') +
      `<rect x="2.2" y="24.6" width="27.6" height="3.2" rx=".8" fill="url(#p-wd)" ${st}/>` +
      `<line x1="3.4" y1="25.6" x2="28.6" y2="25.6" stroke="#fff" stroke-width=".8" opacity=".28"/>`,
  ),
  redo: svg(
    `${defs('brass')}` +
      `<path d="M20.2 7.2l5 5.2-5 5.2M24.8 12.4H13.2a6.4 6.4 0 0 0 0 12.8h4.2" stroke="#3a2818" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M20.2 7.2l5 5.2-5 5.2M24.8 12.4H13.2a6.4 6.4 0 0 0 0 12.8h4.2" stroke="url(#p-br)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  undo: svg(
    `${defs('brass')}` +
      `<path d="M11.8 7.2l-5 5.2 5 5.2M7.2 12.4h11.6a6.4 6.4 0 0 1 0 12.8h-4.2" stroke="#3a2818" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M11.8 7.2l-5 5.2 5 5.2M7.2 12.4h11.6a6.4 6.4 0 0 1 0 12.8h-4.2" stroke="url(#p-br)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  mark: svg(
    `${defs('brass', 'paper', 'silk')}${sh(16, 28, 10, 1.3, 0.16)}` +
      `<g transform="rotate(44 16 15)">` +
      `<rect x="13.2" y="3.8" width="5.6" height="17" rx=".8" fill="url(#p-br)" ${st}/>` +
      `<rect x="13.2" y="1.8" width="5.6" height="3.8" rx=".8" fill="url(#p-sk)" ${st}/>` +
      `<rect x="13.2" y="5.2" width="5.6" height="1.6" fill="#e5e8ea" stroke="#3a2818" stroke-width=".6"/>` +
      `<path d="M13.2 20.8h5.6L16 27.4z" fill="url(#p-pa)" ${st}/>` +
      `<path d="M15 24.8h2L16 27.4z" fill="#2b1e12"/></g>`,
  ),
  keep: svg(
    `${defs('wood', 'brass')}${sh(16, 27.8, 11.4, 1.4)}` +
      `<path d="M5.2 16.4c0-3.8 1.5-5.4 3.4-5.4h14.8c1.9 0 3.4 1.6 3.4 5.4z" fill="#b3763d" ${st}/>` +
      `<rect x="5.2" y="16.4" width="21.6" height="10.4" rx="1" fill="url(#p-wd)" ${st}/>` +
      `<rect x="8.6" y="16.4" width="2.2" height="10.4" fill="url(#p-br)" ${st}/>` +
      `<rect x="21.2" y="16.4" width="2.2" height="10.4" fill="url(#p-br)" ${st}/>` +
      `<rect x="14.2" y="15.4" width="3.6" height="4.8" rx=".6" fill="url(#p-br)" ${st}/>` +
      `<path d="M16 2.8v6.2M13.2 6.4 16 9.2l2.8-2.8" stroke="#a3301f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  restore: svg(
    `${defs('wood', 'brass', 'paper')}${sh(16, 27.8, 11.4, 1.4)}` +
      `<path d="M7.2 10h17.6l2 6.4H5.2z" fill="#5e391b" ${st}/>` +
      `<rect x="10.6" y="9.8" width="10.8" height="7.4" rx=".8" fill="url(#p-pa)" transform="rotate(-4 16 13)" ${st}/>` +
      `<rect x="5.2" y="16.4" width="21.6" height="10.4" rx="1" fill="url(#p-wd)" ${st}/>` +
      `<rect x="14.2" y="15.4" width="3.6" height="4.8" rx=".6" fill="url(#p-br)" ${st}/>` +
      `<path d="M16 9.2V2.8M13.2 5.4 16 2.6l2.8 2.8" stroke="#a3301f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  moon: svg(
    `${defs('leatherBlue', 'brass')}${sh(16, 27.8, 9.6, 1.4)}` +
      `<rect x="6" y="4.5" width="20" height="23" rx="2" fill="url(#p-lb)" ${st}/>` +
      `<path d="M19.8 19.6a6.4 6.4 0 1 1-4.6-9.8 5.2 5.2 0 0 0 4.6 9.8z" fill="url(#p-br)" stroke="#3a2818" stroke-width=".75"/>` +
      `<path d="M21.4 9.6v2.2M20.3 10.7h2.2" stroke="#f7dfa0" stroke-width="1" stroke-linecap="round"/>`,
  ),
  lines: svg(
    `${defs('paper', 'brass')}` +
      `<rect x="5" y="6" width="22" height="20" rx="2" fill="url(#p-pa)" ${st}/>` +
      `<rect x="7.8" y="13.2" width="13.6" height="5.4" rx="1" fill="#f3c548" opacity=".68"/>` +
      `<path d="M7.8 10h16.4M7.8 16h16.4M7.8 22h12.4" stroke="#6c563a" stroke-width="1.3" stroke-linecap="round"/>`,
  ),
  type: svg(
    `${defs('pewter', 'ink')}${sh(16, 27.8, 9.6, 1.4)}` +
      `<path d="M7 11.4 12 6h13l-5 5.4z" fill="#d8dcde" ${st}/>` +
      `<path d="M20 11.4 25 6v15.4l-5 5.8z" fill="#777e84" ${st}/>` +
      `<rect x="7" y="11.4" width="13" height="15.8" rx=".6" fill="url(#p-pw)" ${st}/>` +
      `<path d="M10.2 23.2l3.3-8.6 3.3 8.6M11.3 20.4h4.4" stroke="url(#p-ik)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  // ── Controles de ajuste (mantenha claros e compactos) ────────────
  small: svg('<path d="M11 22 16 10l5 12M12.6 18.2h6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  large: svg('<path d="M7 26 16 5l9 21M9.8 19h12.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  tight: svg('<path d="M6 10h20M6 14h20M6 18h20M6 22h20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  airy: svg('<path d="M6 7h20M6 16h20M6 25h20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  narrow: svg('<rect x="7" y="5" width="18" height="22" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 10h11M10.5 14h11M10.5 18h11M10.5 22h11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'),
  broad: svg('<rect x="7" y="5" width="18" height="22" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M13 12h6M13 16h6M13 20h6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'),
  dim: svg(
    `${defs('paper', 'brass')}` +
      `<rect x="13.4" y="16" width="5.2" height="9.4" rx=".8" fill="url(#p-pa)" ${st}/>` +
      `<path d="M16 9.8c1.6 2 1.8 3.2 1.3 4.2a2.1 2.1 0 0 1-2.6 0c-.5-1-.3-2.2 1.3-4.2z" fill="#f2a42c" stroke="#a64b17" stroke-width=".8"/>` +
      `<path d="M11 25.4h10l-1.4 2h-7.2z" fill="url(#p-br)" ${st}/>`,
  ),
  bright: svg(
    `${defs('paper', 'brass')}` +
      `<rect x="13.2" y="15" width="5.6" height="10.4" rx=".8" fill="url(#p-pa)" ${st}/>` +
      `<path d="M16 5.6c2.6 3.2 2.9 5 2.2 6.6a3.4 3.4 0 0 1-4.4 0c-.7-1.6-.4-3.4 2.2-6.6z" fill="#f4b134" stroke="#b5541a" stroke-width=".8"/>` +
      `<ellipse cx="16" cy="11.2" rx="1.2" ry="2" fill="#fff6cc"/>` +
      `<path d="M9.6 10.6 7 9M10 6.2 8.2 4M22.4 10.6 25 9M22 6.2 23.8 4" stroke="#cf8b1e" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M11 25.4h10l-1.4 2h-7.2z" fill="url(#p-br)" ${st}/>`,
  ),
  calm: svg('<path d="M5 16h22" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'),
  lively: svg('<path d="M4.5 16c1.9-8 3.9-8 5.7 0s3.9 8 5.8 0 3.8-8 5.7 0 3.8 8 5.8 0" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'),
  press: svg(`${defs('brass')}<path d="M4 17.8c6-6.8 11-9.8 24-6-8.4.8-13.8 9.6-24 6z" fill="url(#p-br)" ${st}/>`),
  steady: svg('<path d="M4 16c1.2-5.6 2.5-5.6 3.8 0s2.4 5.4 3.6 0 2-3.4 3.2-1.6c1 1.4 1.8 1.6 3.4 1.6H28" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'),
  lampLeft: svg(
    `${defs('leatherRed', 'paper', 'brass')}` +
      `<rect x="10" y="13" width="17" height="12" rx="1" fill="url(#p-lr)" ${st}/>` +
      `<path d="M18.5 13.2c-2-1.6-4.8-1.8-7.4-1v10.2c2.6-.8 5.4-.6 7.4 1z" fill="#fbf2dc" ${st}/>` +
      `<path d="M18.5 13.2c2-1.6 4.8-1.8 7.4-1v10.2c-2.6-.8-5.4-.6-7.4 1z" fill="#e9d8b3" ${st}/>` +
      `<rect x="4.6" y="16.5" width="4.2" height="8" rx=".6" fill="url(#p-pa)" ${st}/>` +
      `<path d="M6.7 10.6c1.8 2 1.8 3.2 1.3 4.2a2.2 2.2 0 0 1-2.6 0c-.5-1-.5-2.2 1.3-4.2z" fill="#f2a42c" stroke="#a64b17" stroke-width=".7"/>`,
  ),
  lampRight: svg(
    `${defs('leatherRed', 'paper', 'brass')}` +
      `<rect x="5" y="13" width="17" height="12" rx="1" fill="url(#p-lr)" ${st}/>` +
      `<path d="M13.5 13.2c-2-1.6-4.8-1.8-7.4-1v10.2c2.6-.8 5.4-.6 7.4 1z" fill="#fbf2dc" ${st}/>` +
      `<path d="M13.5 13.2c2-1.6 4.8-1.8 7.4-1v10.2c-2.6-.8-5.4-.6-7.4 1z" fill="#e9d8b3" ${st}/>` +
      `<rect x="23.2" y="16.5" width="4.2" height="8" rx=".6" fill="url(#p-pa)" ${st}/>` +
      `<path d="M25.3 10.6c1.8 2 1.8 3.2 1.3 4.2a2.2 2.2 0 0 1-2.6 0c-.5-1-.5-2.2 1.3-4.2z" fill="#f2a42c" stroke="#a64b17" stroke-width=".7"/>`,
  ),
  chisel: svg('<path d="M8.5 23.5 18 8.5h5.5L14 23.5z" fill="currentColor"/>'),
  round: svg('<circle cx="16" cy="16" r="6.5" fill="currentColor"/>'),
};

/** Preenche o botão com o ícone 3D e preserva o nome acessível/tooltip. */
export function setIcon(el, icon, name = null) {
  if (!el) return el;
  ensureDefs();
  el.innerHTML = ICON[icon];
  if (name) nameIt(el, name);
  return el;
}

export function nameIt(el, name) {
  el.setAttribute('aria-label', name);
  el.title = name;
}

// Marcadores recortados do Platus: 25 ilustrações autorais em papel washi colorido — corações poéticos, animais e elementos da natureza.
// Cada desenho é definido em cm, com y para cima e a borda superior da página em y = 0 (o pé até y = -0.50 fica colado).
// Todos vão para um único atlas RGBA: tom claro/escuro (R), segunda cor/acento (G), distância da borda (B) e máscara (A).
import * as THREE from 'three';

export const CELA = { W: 2.4, baixo: 0.55, alto: 1.85 }; // cm por célula no atlas
export const BEIRA = 0.4; // cm para o campo de distância da borda
const LADO = 5; // grade 5×5 no atlas (25 marcadores, folha cheia sem sobra)
const PX = 320;

const n = (v) => +v.toFixed(3);
const C = (x, y, r) => `M${n(x - r)},${n(y)}a${n(r)},${n(r)} 0 1 0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1 0 ${n(-2 * r)},0z`;
const E = (x, y, a, b, g = 0) => {
  const t = (g * Math.PI) / 180;
  const dx = a * Math.cos(t);
  const dy = a * Math.sin(t);
  return `M${n(x - dx)},${n(y - dy)}A${n(a)},${n(b)} ${g} 1 0 ${n(x + dx)},${n(y + dy)}A${n(a)},${n(b)} ${g} 1 0 ${n(x - dx)},${n(y - dy)}z`;
};
const coracao = (cx, cy, s) => {
  const k = (x, y) => `${n(cx + x * s)},${n(cy + y * s)}`;
  return `M${k(0, -0.92)}C${k(-0.28, -0.62)} ${k(-1.02, -0.18)} ${k(-1.02, 0.36)}C${k(-1.02, 0.8)} ${k(-0.68, 1.02)} ${k(-0.4, 1.02)}C${k(-0.18, 1.02)} ${k(-0.04, 0.86)} ${k(0, 0.66)}C${k(0.04, 0.86)} ${k(0.18, 1.02)} ${k(0.4, 1.02)}C${k(0.68, 1.02)} ${k(1.02, 0.8)} ${k(1.02, 0.36)}C${k(1.02, -0.18)} ${k(0.28, -0.62)} ${k(0, -0.92)}z`;
};
const estrela = (x, y, R, r, pontas, g = 90) =>
  `M${Array.from({ length: 2 * pontas }, (_, i) => {
    const t = ((g + (180 * i) / pontas) * Math.PI) / 180;
    const k = i % 2 ? r : R;
    return `${n(x + k * Math.cos(t))},${n(y + k * Math.sin(t))}`;
  }).join('L')}z`;
const flor5 = (cx, cy, rDist, rPet, g0 = 90) =>
  Array.from({ length: 5 }, (_, i) => {
    const t = ((g0 + i * 72) * Math.PI) / 180;
    return C(cx + rDist * Math.cos(t), cy + rDist * Math.sin(t), rPet);
  }).join('');
const gota = (cx, cy, rx, h, g = 0) => {
  const t = (g * Math.PI) / 180;
  const rot = (x, y) => `${n(cx + x * Math.cos(t) - y * Math.sin(t))},${n(cy + x * Math.sin(t) + y * Math.cos(t))}`;
  return `M${rot(0, h)}C${rot(rx * 1.15, h * 0.25)} ${rot(rx * 1.05, -rx * 0.9)} ${rot(0, -rx)}C${rot(-rx * 1.05, -rx * 0.9)} ${rot(-rx * 1.15, h * 0.25)} ${rot(0, h)}z`;
};
const olhosDoces = (x, y, r = 0.068) => [
  ['e', C(-x, y, r) + C(x, y, r)],
  ['c', C(-x + r * 0.34, y + r * 0.34, r * 0.34) + C(x + r * 0.34, y + r * 0.34, r * 0.34)],
];
const bochechas = (x, y, r = 0.095) => ['a', C(-x, y, r) + C(x, y, r)];
const sorriso = (y, a = 0.11, f = 0.075, w = 0.036) => ['e', `M${n(-a)},${n(y)}Q0,${n(y - 2 * f)} ${n(a)},${n(y)}`, w];
const brilho4 = (cx, cy, r) => `M${n(cx)},${n(cy + r)}Q${n(cx + r * 0.18)},${n(cy + r * 0.18)} ${n(cx + r)},${n(cy)}Q${n(cx + r * 0.18)},${n(cy - r * 0.18)} ${n(cx)},${n(cy - r)}Q${n(cx - r * 0.18)},${n(cy - r * 0.18)} ${n(cx - r)},${n(cy)}Q${n(cx - r * 0.18)},${n(cy + r * 0.18)} ${n(cx)},${n(cy + r)}z`;
/** Espiral suave gerada por pontos (evita inversão de arcos SVG). */
const espiral = (cx, cy, r0, r1, voltas, passos = 64) =>
  'M' +
  Array.from({ length: passos + 1 }, (_, i) => {
    const t = i / passos;
    const ang = t * voltas * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    return `${n(cx + r * Math.cos(ang))},${n(cy + r * Math.sin(ang))}`;
  }).join('L');

// corpo: silhueta recortada (cada subcaminho começa com 'M' maiúsculo e desce até y ≈ -0.50).
// tinta: camadas [tom, pathSvg, grossuraTraco?]; tons: e escuro suave, m sombreado, f base, c creme/brilho, a segunda cor.
export const FORMAS = {
  // ── 0. Marcadores clássicos ───────────────────────────────────────
  tira_vermelha: {
    nome: 'Tira Vermelha',
    gordo: 0.055,
    corpo: 'M-.48,-.5H.48V1.46Q.48,1.64 .3,1.64H-.3Q-.48,1.64 -.48,1.46z',
    tinta: [
      ['m', 'M-.34,-.48V1.5M.34,-.48V1.5', 0.032],
      ['c', 'M-.2,1.46H.2', 0.026],
    ],
  },
  fita_azul: {
    nome: 'Fita Azul',
    gordo: 0.055,
    corpo: 'M-.5,-.5H.5V1.66L0,1.2L-.5,1.66z',
    tinta: [
      ['m', 'M-.34,-.48V1.48M.34,-.48V1.48', 0.032],
      ['c', 'M-.18,1.22L0,1.06L.18,1.22', 0.026],
    ],
  },
  // ── I. Corações autorais ──────────────────────────────────────────
  coracao_flor: {
    nome: 'Coração Florido',
    gordo: 0.06,
    corpo: `${coracao(0, 0.44, 0.94)}${C(-0.56, 1.38, 0.24)}${C(-0.24, 1.56, 0.22)}${C(0.18, 1.46, 0.18)}`,
    tinta: [
      ['m', 'M-.04,-.42C-.56,.02 -.88,.4 -.86,.86C-.84,1.22 -.52,1.38 -.26,1.28Q-.72,1.1 -.64,.62C-.58,.24 -.26,-.08 -.04,-.42z'],
      ['c', E(-0.52, 0.96, 0.2, 0.085, 42) + C(-0.74, 0.68, 0.048)],
      ['a', flor5(-0.56, 1.34, 0.14, 0.11, 20)],
      ['c', C(-0.56, 1.34, 0.07)],
      ['c', flor5(-0.2, 1.5, 0.12, 0.095, 54)],
      ['a', C(-0.2, 1.5, 0.058)],
      ['a', E(0.24, 1.4, 0.18, 0.08, 32)],
      ['c', 'M-.46,1.08Q-.28,1.34 -.14,1.44M-.02,1.18Q.12,1.32 .26,1.38', 0.028],
      ['c', brilho4(0.56, 0.94, 0.16) + C(0.68, 0.62, 0.045)],
    ],
  },
  coracao_asa: {
    nome: 'Coração Alado',
    gordo: 0.055,
    corpo: `${coracao(0, 0.36, 0.78)}${E(-0.76, 1.08, 0.44, 0.22, -28)}${E(0.76, 1.08, 0.44, 0.22, 28)}${E(-0.82, 0.8, 0.36, 0.18, -16)}${E(0.82, 0.8, 0.36, 0.18, 16)}${E(-0.66, 0.56, 0.28, 0.14, -4)}${E(0.66, 0.56, 0.28, 0.14, 4)}`,
    tinta: [
      ['c', `${E(-0.78, 1.08, 0.38, 0.16, -28)}${E(0.78, 1.08, 0.38, 0.16, 28)}${E(-0.82, 0.8, 0.3, 0.13, -16)}${E(0.82, 0.8, 0.3, 0.13, 16)}${E(-0.66, 0.56, 0.22, 0.1, -4)}${E(0.66, 0.56, 0.22, 0.1, 4)}`],
      ['m', 'M-1.06,1.18Q-.72,.96 -.46,.9M1.06,1.18Q.72,.96 .46,.9M-1.04,.84Q-.74,.72 -.48,.7M1.04,.84Q.74,.72 .48,.7', 0.028],
      ['f', coracao(0, 0.36, 0.74)],
      ['a', coracao(0, 0.42, 0.42)],
      ['c', E(-0.34, 0.74, 0.14, 0.06, 40) + C(-0.5, 0.52, 0.036)],
      ['c', brilho4(0, 1.18, 0.15)],
    ],
  },
  coracao_chama: {
    nome: 'Coração Radiante',
    gordo: 0.055,
    corpo: `${coracao(0, 0.34, 0.88)}${gota(0, 1.18, 0.24, 0.44)}M-.34,1.38L-.24,1.14L-.52,1.24zM.34,1.38L.24,1.14L.52,1.24z`,
    tinta: [
      ['m', 'M-.06,-.42C-.54,-.02 -.84,.36 -.82,.78C-.78,1.12 -.48,1.24 -.22,1.12Q-.66,.94 -.58,.54C-.52,.22 -.24,-.08 -.06,-.42z'],
      ['a', gota(0, 1.18, 0.22, 0.42)],
      ['c', gota(0, 1.16, 0.1, 0.22)],
      ['a', 'M-.34,1.4L-.2,1.12M.34,1.4L.2,1.12M-.54,1.24L-.34,1.06M.54,1.24L.34,1.06', 0.042],
      ['c', coracao(0, 0.32, 0.36)],
      ['f', coracao(0, 0.32, 0.22)],
      ['c', brilho4(0, 0.36, 0.14)],
      ['c', E(-0.48, 0.74, 0.16, 0.068, 42) + C(-0.64, 0.52, 0.036)],
    ],
  },
  coracao_laco: {
    nome: 'Coração com Laço',
    gordo: 0.055,
    corpo: `${coracao(0, 0.38, 0.9)}${E(-0.68, 1.24, 0.3, 0.18, -32)}${E(-0.22, 1.48, 0.28, 0.16, 48)}${C(-0.42, 1.26, 0.14)}`,
    tinta: [
      ['m', 'M-.04,-.42C-.56,.0 -.86,.38 -.84,.8C-.8,1.16 -.5,1.28 -.24,1.16Q-.68,.98 -.6,.58C-.54,.24 -.26,-.08 -.04,-.42z'],
      ['c', E(0.46, 0.8, 0.18, 0.072, -40) + C(0.66, 0.56, 0.04)],
      ['a', 'M-.42,1.2Q-.78,.72 -.64,.32L-.5,.36Q-.62,.72 -.32,1.14zM-.36,1.2Q-.04,.74 .16,.44L.26,.5Q.06,.82 -.26,1.22z'],
      ['a', `${E(-0.68, 1.24, 0.28, 0.16, -32)}${E(-0.22, 1.48, 0.26, 0.15, 48)}${C(-0.42, 1.26, 0.12)}`],
      ['c', `${E(-0.68, 1.24, 0.12, 0.058, -32)}${E(-0.22, 1.48, 0.11, 0.055, 48)}${C(-0.42, 1.26, 0.05)}`],
      ['c', brilho4(0.32, 0.36, 0.14) + C(-0.22, 0.08, 0.042)],
    ],
  },

  // ── II. Animais cheios de charme ──────────────────────────────────
  raposa_dorme: {
    nome: 'Raposa',
    gordo: 0.055,
    corpo: `${E(0, 0.26, 0.94, 0.74)}M-.74,1.52L-.2,1.18L-.54,.72L-.82,1.02zM.74,1.52L.2,1.18L.54,.72L.82,1.02z${E(0.08, 0.88, 0.68, 0.56)}${E(-0.42, -0.02, 0.52, 0.36, -12)}`,
    tinta: [
      ['e', 'M-.74,1.52L-.36,1.26L-.68,1.12zM.74,1.52L.36,1.26L.68,1.12z'],
      ['c', 'M-.62,1.38L-.34,1.22L-.58,1.08zM.62,1.38L.34,1.22L.58,1.08z'],
      ['c', 'M-.54,.76Q-.18,.82 .08,.5Q.34,.82 .7,.76Q.66,.34 .08,.32Q-.5,.34 -.54,.76z'],
      ['e', 'M-.24,.92Q-.14,.84 -.04,.92M.2,.92Q.3,.84 .4,.92', 0.036],
      ['e', E(0.08, 0.62, 0.09, 0.064)],
      ['a', 'M-.88,.14Q-.68,-.34 .08,-.36Q.66,-.36 .78,.14Q.66,-.14 .08,-.12Q-.48,-.1 -.88,.14z'],
      ['c', 'M-.94,.16Q-.76,.4 -.42,.36Q-.56,.06 -.84,-.04z'],
      ['m', 'M.12,.3Q.56,.26 .66,-.08Q.58,-.24 .22,-.22', 0.05],
    ],
  },
  baleia: {
    nome: 'Baleia',
    gordo: 0.055,
    corpo: `M-.82,-.5H.82Q.96,-.12 .78,.28Q.62,.92 -.08,.98Q-.76,.98 -.9,.36Q-1.02,-.06 -.82,-.5z${E(0.68, 0.72, 0.32, 0.16, 38)}${E(0.76, 1.02, 0.26, 0.13, -38)}${gota(-0.28, 1.28, 0.11, 0.26, 20)}${gota(-0.04, 1.34, 0.1, 0.24, -18)}${C(-0.16, 1.56, 0.075)}`,
    tinta: [
      ['c', `${gota(-0.28, 1.28, 0.085, 0.22, 20)}${gota(-0.04, 1.34, 0.08, 0.2, -18)}${C(-0.16, 1.56, 0.055)}`],
      ['c', 'M-.9,.02Q-.42,-.24 .28,-.06Q.58,.08 .62,.42Q.44,-.26 -.18,-.42Q-.66,-.46 -.9,.02z'],
      ['m', 'M-.74,-.16Q-.34,-.34 .16,-.22M-.62,-.3Q-.26,-.42 .12,-.34', 0.028],
      ['e', C(-0.46, 0.38, 0.068)],
      ['c', C(-0.44, 0.41, 0.024)],
      ['a', C(-0.62, 0.24, 0.075)],
      ['e', 'M-.88,.14Q-.66,.02 -.44,.14', 0.032],
      ['m', E(-0.02, 0.22, 0.22, 0.1, -18)],
      ['a', 'M-.86,-.38Q-.42,-.22 0,-.38Q.42,-.22 .86,-.38L.86,-.52H-.86z'],
    ],
  },
  coruja_lua: {
    nome: 'Corujinha',
    gordo: 0.055,
    corpo: `M-.74,-.5H.74Q.92,-.04 .82,.64Q.94,1.18 .74,1.6Q.42,1.38 0,1.38Q-.42,1.38 -.74,1.6Q-.94,1.18 -.82,.64Q-.92,-.04 -.74,-.5z`,
    tinta: [
      ['m', 'M-.82,.5Q-.44,.14 -.48,-.52H-.82zM.82,.5Q.44,.14 .48,-.52H.82z'],
      ['c', `${C(-0.34, 0.88, 0.34)}${C(0.34, 0.88, 0.34)}`],
      ['c', E(0, 0.14, 0.44, 0.48)],
      ['e', `${C(-0.32, 0.88, 0.16)}${C(0.32, 0.88, 0.16)}`],
      ['c', `${C(-0.26, 0.94, 0.055)}${C(0.38, 0.94, 0.055)}`],
      ['a', 'M-.12,.72H.12L0,.48z'],
      ['m', 'M-.24,.28Q-.14,.18 -.04,.28Q.06,.18 .16,.28M-.16,.06Q-.06,-.04 .04,.06Q.14,-.04 .24,.06M-.2,-.16Q-.1,-.26 0,-.16Q.1,-.26 .2,-.16', 0.036],
      ['a', 'M-.34,-.46Q-.24,-.32 -.14,-.46M.14,-.46Q.24,-.32 .34,-.46', 0.055],
      ['c', 'M-.68,1.38L-.5,1.22M.68,1.38L.5,1.22', 0.036],
    ],
  },
  carpa: {
    nome: 'Carpa Koi',
    gordo: 0.055,
    corpo: `M-.34,-.5H.34Q.5,-.16 .26,.16Q.66,.52 .62,1.02Q.58,1.52 .14,1.68Q-.34,1.68 -.46,1.2Q-.54,.72 -.18,.26Q-.52,-.12 -.34,-.5z${E(-0.5, 0.88, 0.36, 0.18, 28)}${E(0.58, 0.92, 0.32, 0.16, -34)}M-.36,-.44Q-.78,-.28 -.76,.02Q-.42,-.04 -.24,-.22zM.32,-.44Q.74,-.24 .7,.06Q.38,-.02 .2,-.2z`,
    tinta: [
      ['c', `${E(-0.52, 0.88, 0.28, 0.12, 28)}${E(0.6, 0.92, 0.24, 0.11, -34)}M-.34,-.4Q-.66,-.26 -.64,-.02Q-.38,-.08 -.22,-.22zM.3,-.4Q.62,-.22 .58,.02Q.34,-.06 .18,-.2z`],
      ['c', 'M-.36,1.2Q-.26,1.62 .12,1.62Q.52,1.5 .52,1.02Q.5,.56 .16,.24Q-.16,-.12 .18,-.46H-.18Q-.42,-.1 -.1,.3Q-.42,.74 -.36,1.2z'],
      ['a', `${E(0.16, 1.18, 0.24, 0.18, -20)}${E(-0.08, 0.68, 0.22, 0.15, 22)}${E(0.06, 0.22, 0.16, 0.12, -15)}`],
      ['e', `${C(-0.18, 1.44, 0.048)}${C(0.32, 1.38, 0.048)}`],
      ['c', `${C(-0.16, 1.46, 0.018)}${C(0.34, 1.4, 0.018)}`],
      ['e', 'M-.08,1.58Q-.2,1.72 -.34,1.68M.22,1.58Q.38,1.7 .5,1.62', 0.026],
      ['m', 'M0,.96Q.1,.78 .04,.58Q-.04,.38 .02,.18', 0.028],
    ],
  },
  beija_flor: {
    nome: 'Beija-flor',
    gordo: 0.055,
    corpo: `M-.34,-.5H.14L.02,.1Q.56,.34 .42,.92Q.32,1.22 .06,1.26L-.06,1.22Q-.26,1.16 -.24,.9L-.82,1.44Q-.98,1.52 -.98,1.24Q-.92,.86 -.52,.62L-.88,.94Q-.98,.82 -.78,.54L-.22,.22zM.36,1.08L1.02,1.48L.42,.96z${E(-0.46, 1.04, 0.58, 0.24, -46)}${E(-0.5, 0.72, 0.44, 0.16, -28)}${C(0.14, 0.98, 0.26)}`,
    tinta: [
      ['m', `${E(-0.46, 1.04, 0.52, 0.2, -46)}${E(-0.5, 0.72, 0.38, 0.12, -28)}`],
      ['c', 'M-.82,1.38L-.16,.86M-.84,1.02L-.24,.72M-.76,.62L-.26,.54', 0.028],
      ['a', E(0.2, 0.78, 0.2, 0.24, -18)],
      ['c', 'M.32,.6Q.28,.18 -.12,.04Q.04,.38 .14,.64z'],
      ['e', 'M.36,1.08L1.02,1.48L.42,.96z'],
      ['e', C(0.2, 1.04, 0.052)],
      ['c', C(0.22, 1.06, 0.02)],
      ['a', 'M-.34,-.48L-.06,.04L.14,-.48z'],
    ],
  },
  veado: {
    nome: 'Cervo Florido',
    gordo: 0.055,
    corpo: `M-.42,-.5H.42L.32,.06L.58,.32Q.6,.68 .34,.82L.78,1.16Q.92,1.46 .68,1.64Q.44,1.52 .4,1.2L.18,.96H-.18L-.4,1.2Q-.44,1.52 -.68,1.64Q-.92,1.46 -.78,1.16L-.34,.82Q-.6,.68 -.58,.32L-.32,.06z${E(0, 0.34, 0.42, 0.48)}`,
    tinta: [
      ['e', 'M-.22,.82Q-.54,1.12 -.64,1.58M-.42,1.08L-.72,1.18M-.5,1.28L-.36,1.46M.22,.82Q.54,1.12 .64,1.58M.42,1.08L.72,1.18M.5,1.28L.36,1.46', 0.045],
      ['a', flor5(-0.66, 1.54, 0.1, 0.075, 18) + flor5(0.66, 1.54, 0.1, 0.075, 18)],
      ['c', C(-0.66, 1.54, 0.048) + C(0.66, 1.54, 0.048) + C(-0.36, 1.46, 0.05) + C(0.36, 1.46, 0.05)],
      ['c', E(0, 0.14, 0.24, 0.22)],
      ['e', E(0, 0.22, 0.08, 0.056)],
      ...olhosDoces(0.18, 0.48, 0.056),
      ['c', C(-0.26, 0.02, 0.048) + C(0.24, -0.06, 0.042) + C(-0.14, -0.24, 0.042) + C(0.18, -0.28, 0.04)],
    ],
  },
  gatinho_sono: {
    nome: 'Gatinho',
    gordo: 0.055,
    corpo: `${E(0, 0.3, 0.92, 0.78)}M-.78,1.58L-.26,1.16H.26L.78,1.58Q.98,.94 .86,.42Q.66,-.16 0,-.18Q-.66,-.16 -.86,.42Q-.98,.94 -.78,1.58z`,
    tinta: [
      ['a', 'M-.68,1.38L-.36,1.14L-.72,.96zM.68,1.38L.36,1.14L.72,.96z'],
      ['m', 'M0,1.12V.9M-.2,1.08V.94M.2,1.08V.94', 0.065],
      ['c', E(0, 0.18, 0.42, 0.28)],
      ['e', 'M-.46,.68Q-.34,.56 -.22,.68M.22,.68Q.34,.56 .46,.68', 0.04],
      ['a', 'M-.07,.48H.07L0,.39z'],
      ['e', 'M0,.4Q-.02,.28 -.14,.3M0,.4Q.02,.28 .14,.3', 0.032],
      ['e', 'M-.5,.42L-.88,.48M-.5,.34L-.86,.3M.5,.42L.88,.48M.5,.34L.86,.3', 0.024],
      bochechas(0.56, 0.48, 0.095),
      ['m', 'M-.38,-.48Q0,-.24 .42,-.48', 0.075],
    ],
  },
  coelho_flor: {
    nome: 'Coelhinho',
    gordo: 0.055,
    corpo: `${E(-0.32, 1.12, 0.56, 0.2, 98)}${E(0.32, 1.12, 0.56, 0.2, 82)}${E(0, 0.22, 0.78, 0.68)}`,
    tinta: [
      ['a', `${E(-0.33, 1.14, 0.38, 0.095, 98)}${E(0.33, 1.14, 0.38, 0.095, 82)}`],
      ['c', flor5(0.46, 0.88, 0.13, 0.1, 18)],
      ['a', C(0.46, 0.88, 0.064)],
      ...olhosDoces(0.28, 0.38, 0.082),
      ['a', E(0, 0.19, 0.072, 0.052)],
      ['e', 'M0,.15Q-.02,.03 -.14,.05M0,.15Q.02,.03 .14,.05', 0.034],
      bochechas(0.48, 0.18, 0.1),
      ['c', E(0, -0.26, 0.36, 0.18)],
    ],
  },
  borboleta: {
    nome: 'Borboleta',
    gordo: 0.05,
    corpo: `${E(-0.56, 1.0, 0.6, 0.42, 146)}${E(0.56, 1.0, 0.6, 0.42, 34)}${E(-0.44, 0.14, 0.44, 0.34, 52)}${E(0.44, 0.14, 0.44, 0.34, 128)}${E(0, 0.54, 0.11, 0.96)}`,
    tinta: [
      ['a', `${E(-0.58, 1.02, 0.38, 0.24, 146)}${E(0.58, 1.02, 0.38, 0.24, 34)}`],
      ['c', `${E(-0.44, 0.14, 0.24, 0.16, 52)}${E(0.44, 0.14, 0.24, 0.16, 128)}`],
      ['e', 'M-.12,.72L-.96,1.22M-.12,.64L-.88,.94M.12,.72L.96,1.22M.12,.64L.88,.94', 0.026],
      ['c', C(-0.96, 1.24, 0.055) + C(0.96, 1.24, 0.055) + C(-0.84, 1.02, 0.04) + C(0.84, 1.02, 0.04) + C(-0.62, -0.06, 0.045) + C(0.62, -0.06, 0.045)],
      ['e', E(0, 0.52, 0.075, 0.72)],
      ['e', 'M0,1.2Q-.1,1.52 -.28,1.56M0,1.2Q.1,1.52 .28,1.56', 0.032],
    ],
  },
  libelula: {
    nome: 'Libélula',
    gordo: 0.05,
    corpo: `${E(-0.56, 1.06, 0.54, 0.16, -18)}${E(0.56, 1.06, 0.54, 0.16, 18)}${E(-0.46, 0.78, 0.44, 0.13, 14)}${E(0.46, 0.78, 0.44, 0.13, -14)}${E(0, 0.36, 0.14, 0.88)}M-.16,-.5H.16L.09,.12H-.09z${C(0, 1.32, 0.18)}`,
    tinta: [
      ['c', `${E(-0.56, 1.06, 0.46, 0.11, -18)}${E(0.56, 1.06, 0.46, 0.11, 18)}${E(-0.46, 0.78, 0.36, 0.085, 14)}${E(0.46, 0.78, 0.36, 0.085, -14)}`],
      ['a', 'M-1.02,1.2Q-.54,1.02 -.12,.92M1.02,1.2Q.54,1.02 .12,.92M-.84,.68Q-.44,.76 -.1,.82M.84,.68Q.44,.76 .1,.82', 0.024],
      ['e', E(0, 0.4, 0.09, 0.78) + C(0, 1.32, 0.13)],
      ['a', 'M-.08,.62H.08M-.07,.32H.07M-.06,.02H.06M-.06,-.24H.06', 0.045],
      ['c', C(-0.07, 1.36, 0.036) + C(0.07, 1.36, 0.036)],
    ],
  },
  caracol: {
    nome: 'Caracol',
    gordo: 0.055,
    corpo: `M-.82,-.5H.66Q.92,-.42 .92,-.14Q.9,.14 .68,.28L.78,.86L.62,.88L.52,.36L.36,.82L.22,.78L.32,.26H-.62Q-.86,.08 -.82,-.5z${C(-0.18, 0.66, 0.72)}`,
    tinta: [
      ['c', 'M-.82,-.46H.64Q.84,-.38 .84,-.14Q.84,.12 .6,.22L.7,.8L.58,.82L.48,.28L.34,.74L.24,.72L.32,.18Q-.26,.16 -.82,-.08z'],
      ['f', C(-0.18, 0.66, 0.72)],
      ['a', C(-0.18, 0.66, 0.58)],
      ['e', espiral(-0.18, 0.66, 0.02, 0.58, 2.35, 72), 0.048],
      ['c', espiral(-0.18, 0.66, 0.05, 0.52, 2.15, 72), 0.024],
      ['e', C(0.68, 0.84, 0.055) + C(0.32, 0.78, 0.055)],
      ['c', C(0.7, 0.86, 0.02) + C(0.34, 0.8, 0.02)],
      ['a', C(0.6, -0.14, 0.08)],
      ['e', 'M.64,-.3Q.74,-.36 .82,-.28', 0.028],
    ],
  },

  // ── III. Elementos da natureza, flora & céu ───────────────────────
  cerejeira: {
    nome: 'Flor de Cerejeira',
    gordo: 0.055,
    corpo: `M-.18,-.5H.18L.12,.18H-.12z${flor5(0, 0.84, 0.52, 0.42, 90)}${C(0, 0.84, 0.4)}`,
    tinta: [
      ['c', flor5(0, 0.84, 0.44, 0.3, 90)],
      ['f', 'M0,1.68L-.06,1.52L.06,1.52zM-.78,1.1L-.62,1.12L-.68,.98zM.78,1.1L.68,.98L.62,1.12zM-.48,.14L-.42,.28L-.3,.22zM.48,.14L.3,.22L.42,.28z'],
      ['a', C(0, 0.84, 0.24)],
      ['e', [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((g) => {
        const t = (g * Math.PI) / 180;
        return `M${n(0.14 * Math.cos(t))},${n(0.84 + 0.14 * Math.sin(t))}L${n(0.38 * Math.cos(t))},${n(0.84 + 0.38 * Math.sin(t))}`;
      }).join(''), 0.024],
      ['c', [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((g) => {
        const t = (g * Math.PI) / 180;
        return C(0.4 * Math.cos(t), 0.84 + 0.4 * Math.sin(t), 0.036);
      }).join('')],
      ['m', 'M-.06,-.5V.04M.06,-.5V.04', 0.03],
    ],
  },
  tulipa: {
    nome: 'Tulipa',
    gordo: 0.055,
    corpo: `M-.22,-.5H.22Q.22,.02 .16,.44Q.66,.52 .68,1.08Q.66,1.42 .42,1.52L.22,1.26L0,1.66L-.22,1.26L-.42,1.52Q-.66,1.42 -.68,1.08Q-.66,.52 -.16,.44Q-.22,.02 -.22,-.5z${E(-0.46, -0.02, 0.48, 0.2, 54)}${E(0.46, -0.02, 0.48, 0.2, -54)}`,
    tinta: [
      ['m', `${E(-0.44, -0.02, 0.42, 0.15, 54)}${E(0.44, -0.02, 0.42, 0.15, -54)}`],
      ['c', 'M-.16,.46Q-.62,.58 -.6,1.08Q-.58,1.34 -.38,1.42Q-.16,1.04 -.12,.48zM.16,.46Q.62,.58 .6,1.08Q.58,1.34 .38,1.42Q.16,1.04 .12,.48z'],
      ['f', 'M0,1.62Q-.34,1.16 -.28,.58Q0,.38 .28,.58Q.34,1.16 0,1.62z'],
      ['a', 'M0,1.44Q-.18,1.06 -.14,.62Q0,.48 .14,.62Q.18,1.06 0,1.44z'],
      ['c', 'M-.06,-.46V.34', 0.036],
      ['c', 'M-.46,1.12Q-.42,.78 -.22,.6', 0.032],
    ],
  },
  lotus: {
    nome: 'Lótus',
    gordo: 0.055,
    corpo: `M-.82,-.5H.82Q.92,-.24 .58,-.08Q1.08,.18 .96,.66Q.66,.68 .46,.48Q.82,.96 .52,1.28Q.26,1.12 .18,.84Q.22,1.38 0,1.66Q-.22,1.38 -.18,.84Q-.26,1.12 -.52,1.28Q-.82,.96 -.46,.48Q-.66,.68 -.96,.66Q-1.08,.18 -.58,-.08Q-.92,-.24 -.82,-.5z`,
    tinta: [
      ['m', 'M-.82,-.46H.82Q.9,-.2 .52,-.1H-.52Q-.9,-.2 -.82,-.46z'],
      ['c', 'M0,1.58Q-.34,1.12 -.28,.48Q0,.26 .28,.48Q.34,1.12 0,1.58z'],
      ['a', 'M0,1.38Q-.22,.98 -.16,.52Q0,.34 .16,.52Q.22,.98 0,1.38z'],
      ['c', 'M-.22,.46Q-.72,.68 -.82,1.08Q-.44,1.04 -.2,.72zM.22,.46Q.72,.68 .82,1.08Q.44,1.04 .2,.72z'],
      ['a', 'M-.26,.22Q-.8,.22 -.9,.58Q-.5,.56 -.24,.36zM.26,.22Q.8,.22 .9,.58Q.5,.56 .24,.36z'],
      ['c', 'M-.04,-.42V-.14M-.36,-.34L-.28,-.14M.36,-.34L.28,-.14', 0.03],
    ],
  },
  cogumelos: {
    nome: 'Cogumelos',
    gordo: 0.055,
    corpo: `M-.74,-.5H.76L.62,.02Q.98,.08 .96,.48Q.86,.82 .46,.82Q.32,.8 .24,.7Q.18,1.66 -.28,1.66Q-1.04,1.66 -1.04,.74Q-.96,.46 -.56,.46L-.48,-.12L-.74,-.5z`,
    tinta: [
      ['c', 'M-.54,.48Q-.18,.38 .16,.48L.28,-.48H-.48z'],
      ['c', 'M.32,.04Q.56,-.04 .76,.06L.72,-.48H.32z'],
      ['a', 'M.14,.08Q.56,.82 .94,.08Q.56,-.06 .14,.08z'],
      ['m', 'M-.46,.42Q-.16,.32 .12,.42', 0.036],
      ['c', `${C(-0.62, 1.12, 0.16)}${C(-0.16, 1.38, 0.13)}${C(-0.22, 0.86, 0.095)}${C(0.56, 0.48, 0.085)}${C(0.36, 0.28, 0.055)}${C(0.74, 0.3, 0.05)}`],
      ...olhosDoces(-0.16, 0.08, 0.048),
      sorriso(-0.04, 0.065, 0.038, 0.028),
    ],
  },
  folha_monstera: {
    nome: 'Costela-de-adão',
    gordo: 0.055,
    corpo: `M-.14,-.5H.14L.09,.18Q.9,.42 .92,1.06Q.84,1.58 0,1.72Q-.84,1.58 -.92,1.06Q-.9,.42 -.09,.18z`,
    tinta: [
      ['c', 'M-.94,1.16Q-.58,1.12 -.32,1.04Q-.26,1.02 -.28,.94Q-.3,.88 -.38,.9Q-.64,.96 -.92,.96zM-.82,.64Q-.5,.68 -.28,.64Q-.22,.62 -.24,.54Q-.26,.48 -.34,.5Q-.56,.52 -.76,.46zM.94,1.16Q.58,1.12 .32,1.04Q.26,1.02 .28,.94Q.3,.88 .38,.9Q.64,.96 .92,.96zM.82,.64Q.5,.68 .28,.64Q.22,.62 .24,.54Q.26,.48 .34,.5Q.56,.52 .76,.46z'],
      ['c', `${E(-0.34, 1.38, 0.14, 0.065, -28)}${E(0.34, 1.38, 0.14, 0.065, 28)}`],
      ['a', 'M0,-.46V1.54', 0.048],
      ['m', 'M0,1.26Q-.24,1.38 -.46,1.52M0,1.26Q.24,1.38 .46,1.52M0,.86Q-.26,.94 -.48,.98M0,.86Q.26,.94 .48,.98M0,.46Q-.22,.52 -.42,.56M0,.46Q.22,.52 .42,.56', 0.024],
    ],
  },
  sol_radiante: {
    nome: 'Sol Sereno',
    gordo: 0.055,
    corpo: `${estrela(0, 0.68, 1.06, 0.66, 12)}${C(0, 0.68, 0.62)}M-.38,-.5H.38V.18H-.38z`,
    tinta: [
      ['a', estrela(0, 0.68, 0.98, 0.58, 12)],
      ['f', C(0, 0.68, 0.56)],
      ['c', C(0, 0.68, 0.44)],
      ['e', 'M-.24,.76Q-.16,.84 -.08,.76M.08,.76Q.16,.84 .24,.76', 0.034],
      sorriso(0.6, 0.13, 0.075, 0.032),
      bochechas(0.28, 0.62, 0.07),
    ],
  },
  onda: {
    nome: 'Onda',
    gordo: 0.055,
    corpo: `M-.82,-.5H.82Q1.02,.32 .7,1.02Q.34,1.68 -.34,1.64Q-.86,1.56 -.94,1.04Q-.94,.52 -.4,.52Q-.16,.58 -.22,.82Q-.38,.94 -.46,.76Q-.72,.78 -.66,1.06Q-.56,1.38 -.22,1.36Q.28,1.34 .48,.82Q.66,.22 .22,-.12Q-.16,-.32 -.52,-.08Q-.76,.1 -.86,-.18z`,
    tinta: [
      ['c', 'M-.34,1.62Q-.82,1.54 -.88,1.06Q-.84,.62 -.42,.6Q-.24,.66 -.28,.84Q-.42,.92 -.5,.78Q-.68,.8 -.64,1.08Q-.52,1.38 -.18,1.36z'],
      ['m', 'M.68,.92Q.48,.18 .02,-.06Q-.34,-.2 -.66,-.04M.52,.32Q.28,-.22 -.22,-.32', 0.04],
      ['c', `${C(-0.76, 1.46, 0.08)}${C(-0.46, 1.66, 0.065)}${C(-0.08, 1.62, 0.055)}${C(-0.88, 0.62, 0.05)}`],
      ['a', 'M-.78,-.46H.78V-.32H-.78z'],
    ],
  },
  ramo_lavanda: {
    nome: 'Ramo de Lavanda',
    gordo: 0.055,
    corpo: `M-.14,-.5H.14L.1,.18H-.1z${E(-0.28, 0.34, 0.28, 0.14, -26)}${E(0.28, 0.44, 0.28, 0.14, 26)}${E(-0.26, 0.72, 0.26, 0.13, -24)}${E(0.26, 0.84, 0.26, 0.13, 24)}${E(-0.22, 1.08, 0.22, 0.12, -20)}${E(0.22, 1.2, 0.22, 0.12, 20)}${E(0, 1.48, 0.16, 0.26)}`,
    tinta: [
      ['m', 'M-.02,-.48Q-.04,.58 0,1.44', 0.048],
      ['a', `${E(-0.28, 0.34, 0.2, 0.095, -26)}${E(0.28, 0.44, 0.2, 0.095, 26)}${E(-0.26, 0.72, 0.19, 0.09, -24)}${E(0.26, 0.84, 0.19, 0.09, 24)}${E(-0.22, 1.08, 0.16, 0.085, -20)}${E(0.22, 1.2, 0.16, 0.085, 20)}${E(0, 1.48, 0.11, 0.2)}`],
      ['c', `${C(-0.34, 0.38, 0.045)}${C(0.34, 0.48, 0.045)}${C(-0.32, 0.76, 0.042)}${C(0.32, 0.88, 0.042)}${C(-0.26, 1.12, 0.038)}${C(0.26, 1.24, 0.038)}${C(0, 1.54, 0.045)}`],
    ],
  },
};
export const NOMES = Object.keys(FORMAS);

/** Paleta washi / aquarela artesanal do Platus (10 cores luminosas e delicadas com segundo tom). */
export const CORES = {
  vermelho: { nome: 'Vermelho', hex: '#cf2e32', par: '#f7d2a8' },
  azul: { nome: 'Azul', hex: '#2c68bd', par: '#f7d88a' },
  framboesa: { nome: 'Framboesa', hex: '#d84a62', par: '#ffd8bf' },
  coral: { nome: 'Coral', hex: '#e87052', par: '#fde4b8' },
  mel: { nome: 'Mel', hex: '#ebb33f', par: '#cf5c3e' },
  musgo: { nome: 'Jardim', hex: '#5b9a68', par: '#f7d2d6' },
  turquesa: { nome: 'Água', hex: '#3aa19d', par: '#f8d87e' },
  celeste: { nome: 'Celeste', hex: '#4b83c3', par: '#f8d27c' },
  lavanda: { nome: 'Lavanda', hex: '#8e6cb8', par: '#f9cad6' },
  cerejeira: { nome: 'Cerejeira', hex: '#e588a4', par: '#b83b5e' },
  canela: { nome: 'Canela', hex: '#a86e48', par: '#f7cfb0' },
  marfim: { nome: 'Marfim', hex: '#f1e7d2', par: '#d96b6b' },
};
export const TINTAS = Object.keys(CORES);
const TOM = { e: 'rgb(16,0,0)', m: 'rgb(88,0,0)', f: 'rgb(128,0,0)', c: 'rgb(250,0,0)', a: 'rgb(128,255,0)' };

function desenhar(g, forma, cores) {
  const { tinta } = FORMAS[forma];
  g.fillStyle = g.strokeStyle = cores.f;
  recorte(g, forma);
  g.lineCap = 'round';
  for (const [tom, d, traco] of tinta) {
    const q = new Path2D(d);
    g.fillStyle = g.strokeStyle = cores[tom];
    if (traco) {
      g.lineWidth = traco;
      g.stroke(q);
    } else g.fill(q);
  }
}

/** Desenha apenas a silhueta recortada de uma forma (usado na máscara e na marca de faca da cartela). */
export function recorte(g, forma, folga = 0) {
  const { corpo, gordo = 0.055 } = FORMAS[forma];
  g.lineJoin = 'round';
  g.lineWidth = gordo + 2 * folga;
  for (const parte of corpo.split(/(?=M)/)) {
    if (!parte) continue;
    const p = new Path2D(parte);
    g.fill(p);
    g.stroke(p);
  }
}

const lousa = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let folha = null;

/** Gera (sob demanda) a DataTexture 5×5 com tons, máscara e distância da borda de todos os 25 marcadores. */
export function imagem() {
  if (folha) return folha;
  const N = LADO * PX;
  const S = PX / CELA.W;
  const [tons, cheio] = [0, 1].map((so) => {
    const g = lousa(N, N).getContext('2d', { willReadFrequently: true });
    g.fillStyle = so ? '#000' : TOM.f;
    g.fillRect(0, 0, N, N);
    NOMES.forEach((f, i) => {
      g.save();
      g.setTransform(1, 0, 0, 1, (i % LADO) * PX, Math.floor(i / LADO) * PX);
      g.beginPath();
      g.rect(0, 0, PX, PX);
      g.clip();
      g.scale(S, S);
      g.translate(CELA.W / 2, CELA.baixo);
      if (so) {
        g.fillStyle = g.strokeStyle = '#fff';
        recorte(g, f);
      } else desenhar(g, f, TOM);
      g.restore();
    });
    return g.getImageData(0, 0, N, N).data;
  });
  const M = N / 2;
  const longe = BEIRA * S * 0.5;
  const d = new Float32Array(M * M);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) d[y * M + x] = cheio[(2 * y * N + 2 * x) * 4] > 127 ? longe : 0;
  for (let y = 1; y < M - 1; y++)
    for (let x = 1; x < M - 1; x++) {
      const i = y * M + x;
      if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - M] + 1, d[i - M - 1] + 1.414, d[i - M + 1] + 1.414);
    }
  for (let y = M - 2; y > 0; y--)
    for (let x = M - 2; x > 0; x--) {
      const i = y * M + x;
      if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + M] + 1, d[i + M + 1] + 1.414, d[i + M - 1] + 1.414);
    }
  const out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      out[i] = tons[i];
      out[i + 1] = tons[i + 1];
      out[i + 2] = (255 * d[(y >> 1) * M + (x >> 1)]) / longe;
      out[i + 3] = cheio[i];
    }
  folha = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  folha.minFilter = THREE.LinearMipmapLinearFilter;
  folha.magFilter = THREE.LinearFilter;
  folha.generateMipmaps = true;
  folha.anisotropy = 4;
  folha.needsUpdate = true;
  return folha;
}

/** Coordenadas UV da célula de uma forma no atlas 5×5. */
export const lugarNa = (forma) => {
  const i = Math.max(0, NOMES.indexOf(forma));
  return { u: (i % LADO) / LADO, v: Math.floor(i / LADO) / LADO, k: 1 / LADO };
};

const fotos = new Map();
/** Miniatura PNG (data URL) de um marcador para os painéis e barra da cartela. */
export function retrato(forma, cor, px = 56) {
  const f = FORMAS[forma] ? forma : 'coracao_flor';
  const cNome = CORES[cor] ? cor : 'framboesa';
  const k = `${f}|${cNome}|${px}`;
  if (!fotos.has(k)) {
    const c = lousa(px, px);
    const g = c.getContext('2d');
    const S = px / CELA.W;
    g.setTransform(S, 0, 0, -S, px / 2, CELA.alto * S);
    const { hex, par } = CORES[cNome];
    const mix = (h, t, a) =>
      `#${[1, 3, 5]
        .map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - a) + t * a).toString(16).padStart(2, '0'))
        .join('')}`;
    desenhar(g, f, { f: hex, e: mix(hex, 28, 0.78), m: mix(hex, 28, 0.28), c: mix(hex, 252, 0.88), a: par });
    const m = lousa(px, px);
    const q = m.getContext('2d');
    q.setTransform(S, 0, 0, -S, px / 2, CELA.alto * S);
    recorte(q, f);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m, 0, 0);
    fotos.set(k, c.toDataURL());
  }
  return fotos.get(k);
}

const SEMPRE = 'platus-marcador';
/** Último marcador escolhido pelo leitor: { f: forma, c: cor | null (sortidas) }. */
export function marcadorDeSempre() {
  try {
    const { f, c } = JSON.parse(localStorage.getItem(SEMPRE)) || {};
    return { f: FORMAS[f] ? f : 'coracao_flor', c: CORES[c] ? c : null };
  } catch {
    return { f: 'coracao_flor', c: null };
  }
}

export function lembrarMarcador(o) {
  try {
    localStorage.setItem(SEMPRE, JSON.stringify({ ...marcadorDeSempre(), ...o }));
  } catch {
    /* armazenamento indisponível */
  }
}

/** Cor natural de cada desenho quando a cartela está no modo "Sortidas". */
export const corNatural = {
  tira_vermelha: 'vermelho',
  fita_azul: 'azul',
  coracao_flor: 'framboesa',
  coracao_asa: 'cerejeira',
  coracao_chama: 'coral',
  coracao_laco: 'lavanda',
  raposa_dorme: 'coral',
  baleia: 'celeste',
  coruja_lua: 'canela',
  carpa: 'framboesa',
  beija_flor: 'turquesa',
  veado: 'canela',
  gatinho_sono: 'mel',
  coelho_flor: 'marfim',
  borboleta: 'lavanda',
  libelula: 'turquesa',
  caracol: 'mel',
  cerejeira: 'cerejeira',
  tulipa: 'framboesa',
  lotus: 'cerejeira',
  cogumelos: 'coral',
  folha_monstera: 'musgo',
  sol_radiante: 'mel',
  onda: 'turquesa',
  ramo_lavanda: 'lavanda',
};

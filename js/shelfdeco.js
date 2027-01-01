// The furniture of the shelf: the plank the books stand on (painted, oak or glass, or none), and the labels — little brass label holders on the plank's edge that name a section
// (like the strips on a library's shelves) or a whole shelf of the bookcase.

import * as THREE from 'three';
import { hash01 } from './anim.js';
import { FONTS } from './textures.js';
import { makeSkin } from './binding.js';
import { pictureFrom } from './bookmats.js';

export const PLANK_STYLES = [
  { key: 'none', label: 'Nenhuma' },
  { key: 'painted', label: 'Pintada' },
  { key: 'oak', label: 'Carvalho' },
  { key: 'glass', label: 'Vidro' },
];
export const PLANK_T = 1.35; // thickness (world units)
export const NICHE_TOP_Y = 9.8; // teto interno do nicho único (abaixo da arquitrave/friso/cornija)
export const NICHE_CROWN_H = 4.55; // arquitrave (1.35) + friso (1.55) + cornija com dentículos (1.65)

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ------------------------------------------------------------------ the boards
const OAK_LONG = 44; // the oak repeats along the board after so much, and is this deep (tools/textures/oak.py)
const EDGE = 64 / 576; // the share of its picture that shows the front edge
let oak = null;
export function oakPicture(arrived) {
  if (oak) return oak;
  oak = pictureFrom('assets/oak.webp', '#af865b', arrived);
  oak.colorSpace = THREE.SRGBColorSpace;
  oak.wrapS = THREE.RepeatWrapping;
  oak.anisotropy = 8;
  return oak;
}

/** A board's cross-section drawn along x: its top (y = 0), the eased front edge and the underside. */
function boardGeometry(W, t, z0, z1, r) {
  const pts = [[z0, 0, 0, 1, 1]]; // z, y, normal z, normal y, how far up the picture
  const arc = (cz, cy, from, v0, v1) => {
    for (let i = 0; i <= 5; i++) {
      const a = from + (i / 5) * (Math.PI / 2);
      pts.push([cz + r * Math.sin(a), cy + r * Math.cos(a), Math.sin(a), Math.cos(a), v0 + ((v1 - v0) * i) / 5]);
    }
  };
  const soft = (EDGE * r) / t;
  arc(z1 - r, -r, 0, EDGE + soft * 0.3, EDGE - soft);
  arc(z1 - r, -t + r, Math.PI / 2, soft, 0);
  pts.push([z0, -t, 0, -1, 0.9]);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  pts.forEach(([z, y, nz, ny, v], i) => {
    for (const x of [-W / 2, W / 2]) {
      pos.push(x, y, z);
      nor.push(0, ny, nz);
      uv.push(x / OAK_LONG, v);
    }
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A plank, fitted to the single-niche bay width (or wide when unbounded), its top at y = 0, spanning z0 (back) … z1 (front). */
export function makePlank(style, dark, z0, z1, app, width = 600) {
  if (style !== 'oak' && style !== 'painted' && style !== 'glass') return null;
  const ground = app.stage.uniforms;
  const mat =
    style === 'oak'
      ? makeSkin({ map: oakPicture(() => app.invalidate()), color: app.palette ? app.palette.wood.getHex() : 0x6b4a30, rough: 0.44, gloss: 0.76, ground })
      : style === 'glass'
        ? makeSkin({ color: 0xd9ece4, rough: 0.2, gloss: 1, opacity: 0.42 })
        : makeSkin({ color: dark ? 0x26241f : 0xdcd8cc, rough: 0.5, gloss: 0.7, ground });
  const g = new THREE.Group();
  const pz0 = z0;
  const pz1 = z1;
  const depth = pz1 - pz0;
  const W = width;
  const t = style === 'glass' ? 0.36 : PLANK_T;
  const mesh = new THREE.Mesh(boardGeometry(W, t, pz0, pz1, style === 'glass' ? 0.05 : 0.16), mat);
  mesh.name = 'niche-plank';
  if (style === 'glass') mesh.renderOrder = 2;
  else mesh.renderOrder = -2;
  g.add(mesh);
  g.userData.mats = [mat];
  if (style === 'oak') {
    g.userData.woodMat = mat;
  }
  if (style === 'glass') {
    // its edge, where you look into all its green depth between two bright arrises, and brass brackets under it
    const c = canvas(4, 32);
    const ctx = c.getContext('2d');
    const deep = ctx.createLinearGradient(0, 0, 0, 32);
    for (const [at, tone] of [[0, '#f2fffa'], [0.1, '#cfe9de'], [0.2, '#6fa593'], [0.5, '#4d8a76'], [0.8, '#7db09f'], [0.92, '#bfe0d3'], [1, '#e9fbf4']]) deep.addColorStop(at, tone);
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, 4, 32);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const edge = makeSkin({ map, rough: 0.2, gloss: 1, opacity: 0.94 });
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(W, t), edge);
    lip.position.set(0, -t / 2, pz1 + 0.005);
    lip.renderOrder = 3;
    g.add(lip);
    const brackets = makeSkin({ color: 0xc79a4e, metal: 1, rough: 0.3 });
    for (const x of [-34, 34]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, depth * 0.8), brackets);
      b.position.set(x, -t - 1.1, pz0 + depth * 0.45);
      g.add(b);
    }
    g.userData.mats.push(edge, brackets, map);
  }
  g.userData.thickness = t;
  return g;
}

// ------------------------------------------------------------------ marcenaria clássica de nicho único (baseada em js/biblioteca.js)
/** Perfil extrudado ao longo de X (ou verticalmente ao longo de Y): pts [[z, y] …], plano ou suave (`liso`). */
function moldura(pts, L, { deitada = true, de = 0, liso = false } = {}) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let v = 0.14 + 0.5 * hash01(`${pts.length}|${pts[1]}`);
  const u0 = hash01(`${pts.length}|${pts[0]}`);
  const ns = pts.slice(1).map((p, i) => {
    const [z0, y0] = pts[i];
    const l = Math.hypot(p[0] - z0, p[1] - y0) || 1;
    return [-(p[1] - y0) / l, (p[0] - z0) / l];
  });
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const dv = Math.hypot(b[0] - a[0], b[1] - a[1]) / 26;
    if (v + dv > 0.98) v = 0.13;
    const at = (p, j, vv) => {
      const m = liso && j > 0 && j < ns.length ? [ns[j - 1][0] + ns[Math.min(j, ns.length - 1)][0], ns[j - 1][1] + ns[Math.min(j, ns.length - 1)][1]] : ns[i];
      const l = Math.hypot(...m) || 1;
      for (const x of [de, de + L]) {
        if (deitada) pos.push(x, p[1], p[0]);
        else pos.push(p[1], -x, p[0]);
        if (deitada) nor.push(0, m[1] / l, m[0] / l);
        else nor.push(m[1] / l, 0, m[0] / l);
        uv.push(u0 + x / 44, vv);
      }
    };
    const o = pos.length / 3;
    at(a, i, v);
    at(b, i + 1, v + dv);
    v += dv;
    idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  return { pos, nor, uv, idx };
}

/** Caixa com o veio da madeira acompanhando a maior dimensão. */
function caixa(x0, y0, z0, x1, y1, z1) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const d = [x1 - x0, y1 - y0, z1 - z0];
  const fio = d.indexOf(Math.max(...d));
  const s = hash01(`${x0}${y0}${z0}${x1}`);
  const lo = [x0, y0, z0];
  for (let ax = 0; ax < 3; ax++)
    for (const lado of [0, 1]) {
      const [a, b] = [(ax + 1) % 3, (ax + 2) % 3];
      const o = pos.length / 3;
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = [0, 0, 0];
        p[ax] = lo[ax] + lado * d[ax];
        p[a] = lo[a] + i * d[a];
        p[b] = lo[b] + j * d[b];
        pos.push(...p);
        const n = [0, 0, 0];
        n[ax] = lado ? 1 : -1;
        nor.push(...n);
        const across = a === fio ? b : a;
        const f = fio === ax ? a : fio;
        const c = fio === ax ? b : across;
        uv.push(s + p[f] / 44, 0.2 + 0.76 * Math.min(1, ((p[c] - lo[c]) / Math.max(d[c], 1e-3)) * Math.min(1, d[c] / 24)));
      }
      if (lado) idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      else idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
  return { pos, nor, uv, idx };
}

function junta(partes) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (const p of partes) {
    const o = pos.length / 3;
    for (const v of p.pos) pos.push(v);
    for (const v of p.nor) nor.push(v);
    for (const v of p.uv) uv.push(v);
    for (const i of p.idx) idx.push(o + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function sombras(quads) {
  const pos = [];
  const a = [];
  const idx = [];
  for (const [x0, y0, x1, y1, z, bl, br, tr1, tl] of quads) {
    const o = pos.length / 3;
    pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
    a.push(bl, br, tr1, tl);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('a', new THREE.Float32BufferAttribute(a, 1));
  g.setIndex(idx);
  return g;
}

/**
 * Estante de nicho único baseada na marcenaria clássica de `js/biblioteca.js`:
 * - Montantes laterais canelados (duas canaletas verticais talhadas na frente)
 * - Fundo em tábuas verticais (`costas`) com shader `#ifdef GROUND` (sombras unificadas sob vela/lamparina)
 * - Arquitrave, friso, cornija curva em gola (ogee) com dentículos 3D e rodapé moldurado
 * - Sombras suaves de profundidade interna (shader cúbico sem banding e sem z-fighting)
 */
export function makeSingleNicheBookcase(app, { baseY, backZ, frontZ, bayW, topY = NICHE_TOP_Y }) {
  const g = new THREE.Group();
  g.name = 'bookcase-niche';
  const invalidate = () => app.invalidate();
  const map = oakPicture(invalidate);
  const woodHex = app.palette ? app.palette.wood.getHex() : 0x6b4a30;
  const backHex = app.palette ? app.palette.back.getHex() : 0x452e1d;

  const MONTANTE = 2.4;
  const ARQUI = 1.35;
  const FRISO = 1.55;
  const COROA = 1.65;
  const half = bayW / 2;
  const a = -half - MONTANTE;
  const b = half + MONTANTE;
  const totalW = b - a;
  const plinthTop = baseY - PLANK_T;
  const yBot = plinthTop - 16;

  const partes = [];

  // 1. Arquitrave esculpida acima da abertura da estante (sem paredes laterais visíveis)
  partes.push(
    moldura(
      [
        [frontZ + 0.45, topY + ARQUI],
        [frontZ + 0.78, topY + ARQUI - 0.06],
        [frontZ + 0.88, topY + ARQUI - 0.22],
        [frontZ + 0.76, topY + ARQUI - 0.42],
        [frontZ + 0.42, topY + ARQUI - 0.52],
        [frontZ + 0.42, topY + 0.2],
        [frontZ + 0.28, topY],
        [backZ, topY],
      ],
      totalW,
      { de: a, liso: false },
    ),
  );

  // 3. Friso superior liso acima da arquitrave
  partes.push(
    moldura(
      [
        [frontZ + 0.12, topY + ARQUI + FRISO],
        [frontZ + 0.12, topY + ARQUI],
        [frontZ + 0.45, topY + ARQUI],
      ],
      totalW,
      { de: a, liso: false },
    ),
  );

  // 4. Cornija em gola curva (ogee) + fileira de dentículos 3D talhados
  const yC = topY + ARQUI + FRISO;
  const coroa = [
    [backZ, yC + COROA],
    [frontZ + 2.25, yC + COROA],
    [frontZ + 2.25, yC + COROA - 0.24],
  ];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    coroa.push([frontZ + 2.05 - 1.35 * t - 0.24 * Math.sin(t * 2 * Math.PI), yC + COROA - 0.3 - 0.92 * t]);
  }
  coroa.push([frontZ + 0.62, yC + 0.48], [frontZ + 0.3, yC + 0.48], [frontZ + 0.3, yC + 0.06], [frontZ + 0.12, yC]);
  partes.push(moldura(coroa, totalW + 0.9, { de: a - 0.45, liso: true }));

  const passos = Math.min(80, Math.max(12, Math.round(totalW / 1.45)));
  for (let i = 0; i < passos; i++) {
    const x = a + ((i + 0.5) * totalW) / passos;
    partes.push(caixa(x - 0.38, yC + 0.08, frontZ + 0.22, x + 0.38, yC + 0.46, frontZ + 0.64));
  }

  // 5. Rodapé moldurado abaixo da prateleira (recuado sob a tábua para evitar z-fighting na junção)
  partes.push(
    moldura(
      [
        [frontZ - 0.35, plinthTop - 0.02],
        [frontZ + 0.38, plinthTop - 0.18],
        [frontZ + 0.56, plinthTop - 0.55],
        [frontZ + 0.56, yBot],
      ],
      totalW,
      { de: a, liso: false },
    ),
  );

  // 6. Fundo em tábuas verticais (`costas`) com `#ifdef GROUND` para receber as sombras reais dos livros e da vela
  const costasPartes = [];
  const k = Math.max(8, Math.round(bayW / 5.6));
  for (let i = 0; i < k; i++) {
    const x0 = -half + (i * bayW) / k;
    const x1 = x0 + bayW / k;
    costasPartes.push(caixa(x0 + 0.05, baseY - 0.2, backZ - 0.45, x1 - 0.05, topY + 0.04, backZ - 0.05));
  }

  // 7. Sombras suaves internas da estante + sombra da cornija sobre o friso (shader cúbico sem banding)
  const q = [];
  const zS1 = backZ + 0.08;
  q.push([-half, topY - 6.8, half, topY, zS1, 0, 0, 0.72, 0.72]); // topo sob arquitrave
  q.push([-half, baseY, half, baseY + 1.8, zS1, 0.44, 0.44, 0, 0]); // encontro com a prateleira
  // Sombra da cornija sobre o friso e da arquitrave sobre a abertura
  q.push([a, yC - 1.05, b, yC, frontZ + 0.16, 0, 0, 0.62, 0.62]);
  q.push([a, topY + ARQUI - 1.15, b, topY + ARQUI - 0.5, frontZ + 0.46, 0, 0, 0.42, 0.42]);

  const madeiraMat = makeSkin({ map, color: woodHex, rough: 0.42, gloss: 0.8 });
  madeiraMat.side = THREE.DoubleSide;
  const costasMat = makeSkin({ map, color: backHex, rough: 0.7, gloss: 0.3, ground: app.stage.uniforms });
  const sombraMat = new THREE.ShaderMaterial({
    uniforms: { k: { value: 1 } },
    vertexShader: 'attribute float a;\nvarying float vA;\nvoid main() { vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k;\nvarying float vA;\nvoid main() { float s = clamp(vA, 0.0, 1.0); gl_FragColor = vec4(0.045, 0.026, 0.014, k * s * s * (3.0 - 2.0 * s)); }',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const madeiraGeo = junta(partes);
  const costasGeo = junta(costasPartes);
  const sombraGeo = sombras(q);

  const mMadeira = new THREE.Mesh(madeiraGeo, madeiraMat);
  mMadeira.name = 'niche-woodwork';
  mMadeira.renderOrder = -3;

  const mCostas = new THREE.Mesh(costasGeo, costasMat);
  mCostas.name = 'niche-back-planks';
  mCostas.renderOrder = -8;

  const mSombra = new THREE.Mesh(sombraGeo, sombraMat);
  mSombra.name = 'niche-ao-shadows';
  mSombra.renderOrder = -1;

  g.add(mCostas, mMadeira, mSombra);
  g.userData.bayW = bayW;
  g.userData.crownTopY = topY + NICHE_CROWN_H;
  g.userData.woodMat = madeiraMat;
  g.userData.backMat = costasMat;
  g.userData.dispose = () => {
    madeiraGeo.dispose();
    costasGeo.dispose();
    sombraGeo.dispose();
    madeiraMat.dispose();
    costasMat.dispose();
    sombraMat.dispose();
  };
  return g;
}

// ------------------------------------------------------------------ labels
/**
 * What a label says: for a folder's section only its own name ("3_Commentaries / Protagoras" → "Protagoras"),
 * without the number that orders it or underscores; the shelf behind it already says the rest.
 */
export function labelText(name) {
  const last = String(name || '').split(' / ').pop();
  return last.replace(/^\d+[\s._-]+/, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || last;
}

export const FRAME = 0.075; // how wide the holder's rim is, of the label's height
const TAB = 0.42; // … and the ends it is nailed on by
let brass = null;

/** The holder: a thin plate with an end to either side, a rounded rim round the card, and two nails. */
export function holderGeometry(w, h) {
  const pos = [];
  const nor = [];
  const idx = [];
  const quad = (p, n) => {
    const i = pos.length / 3;
    p.forEach((v, k) => {
      pos.push(...v);
      nor.push(...n[k]);
    });
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // the plate, its edges eased
  const W = w / 2 + h * TAB;
  const H = h / 2;
  const e = 0.035 * h;
  const z = 0.04 * h;
  const up = [0, 0, 1];
  quad([[-W + e, -H + e, z], [W - e, -H + e, z], [W - e, H - e, z], [-W + e, H - e, z]], [up, up, up, up]);
  const ease = (a, b, c, d, n) => quad([a, b, c, d], [n, n, up, up]);
  ease([-W, -H, 0], [W, -H, 0], [W - e, -H + e, z], [-W + e, -H + e, z], [0, -0.8, 0.6]);
  ease([W, H, 0], [-W, H, 0], [-W + e, H - e, z], [W - e, H - e, z], [0, 0.8, 0.6]);
  ease([W, -H, 0], [W, H, 0], [W - e, H - e, z], [W - e, -H + e, z], [0.8, 0, 0.6]);
  ease([-W, H, 0], [-W, -H, 0], [-W + e, -H + e, z], [-W + e, H - e, z], [-0.8, 0, 0.6]);
  // the rim, half a rod bent round the card with mitred corners
  const r = (FRAME * h) / 2;
  const steps = 6;
  for (const [sx, sy, along] of [[0, -1, 1], [1, 0, 1], [0, 1, -1], [-1, 0, -1]]) {
    for (let i = 0; i < steps; i++) {
      const at = (k) => {
        const a = (k / steps) * Math.PI;
        const out = r * Math.cos(a); // from its middle outward
        const hx = w / 2 - r + out;
        const hy = H - r - 0.02 * h + out;
        const nz = Math.sin(a);
        const zz = z + r * 1.5 * nz;
        const p = (s) => (sx ? [sx * hx, s * along * hy, zz] : [s * along * hx, sy * hy, zz]);
        return { a: p(-1), b: p(1), n: [sx * Math.cos(a), sy * Math.cos(a), nz] };
      };
      const p = at(i);
      const q = at(i + 1);
      quad([p.a, p.b, q.b, q.a], [p.n, p.n, q.n, q.n]);
    }
  }
  // the nails
  const R = 0.1 * h;
  for (const s of [-1, 1]) {
    const cx = s * (w / 2 + h * TAB * 0.5);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 14; i++) {
        const at = (u, v) => {
          const b = (v / 4) * (Math.PI / 2);
          const c = (u / 14) * 2 * Math.PI;
          const n = [Math.cos(b) * Math.cos(c), Math.cos(b) * Math.sin(c), Math.sin(b)];
          return { p: [cx + R * n[0], R * n[1], z + R * 0.6 * n[2]], n };
        };
        const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        quad(c.map((x) => x.p), c.map((x) => x.n));
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  return g;
}

/**
 * A brass label holder with a paper card: `text` in mono caps. Returns a mesh facing +z, its height `h`
 * world units, centred on its origin; userData.width is its width.
 */
export function makeLabel(text, h, { strong = false } = {}) {
  // set like the books' own spines: capitals and small capitals, well apart
  const t = text;
  const px = 128; // canvas pixels per world unit of height
  const H = Math.round(h * px);
  const probe = canvas(8, 8).getContext('2d');
  const fs = Math.round(H * (strong ? 0.74 : 0.7));
  const font = `400 ${fs}px ${FONTS.caps}`;
  const spacing = fs * 0.06;
  probe.font = font;
  const tw = probe.measureText(t).width + spacing * t.length;
  const rim = H * FRAME;
  const W = Math.ceil(Math.max(tw + H * 0.8 + rim * 2, H * 1.9)); // a single letter still gets a proper card
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1ebdc';
  ctx.fillRect(0, 0, W, H);
  // the rim's shadow on the card: from the top and the left, where the window is
  for (const [x0, y0, x1, y1, a] of [[0, rim * 0.8, 0, rim * 2.6, 0.4], [rim * 0.8, 0, rim * 2.4, 0, 0.32], [0, H - rim * 0.9, 0, H - rim * 1.7, 0.22], [W - rim * 0.9, 0, W - rim * 1.7, 0, 0.22]]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(58,40,16,${a})`);
    g.addColorStop(1, 'rgba(58,40,16,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = '#2b2723';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing.toFixed(1)}px`;
  ctx.fillText(t, W / 2 + spacing / 2, H * 0.5 + fs * 0.235);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = makeSkin({ map: tex, rough: 0.8, gloss: 0.4 });
  const w = (W / H) * h;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - FRAME * h, h - FRAME * h * 1.4).translate(0, 0, 0.05 * h), mat);
  const u = mesh.geometry.attributes.uv; // (the card runs on under the rim)
  for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + (u.getX(i) - 0.5) * (1 - (FRAME * h) / w), 0.5 + (u.getY(i) - 0.5) * (1 - FRAME * 1.4));
  brass = brass || makeSkin({ color: 0xc9a05a, metal: 1, rough: 0.34 });
  mesh.add(new THREE.Mesh(holderGeometry(w, h), brass));
  mesh.userData.width = w + 2 * h * TAB;
  mesh.userData.dispose = () => {
    mesh.geometry.dispose();
    mesh.children[0].geometry.dispose();
    mat.dispose();
    tex.dispose();
  };
  return mesh;
}

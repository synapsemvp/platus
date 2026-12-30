// Marcadores de página recortados: aparecem no topo do livro aberto e também nos livros fechados na estante.
import * as THREE from 'three';
import { CELA, FORMAS, CORES, lugarNa } from './adesivos.js';
import { fromOf, leavesOf, pageOf } from './leaves.js';
import { Numbers } from './text.js';

export const K = 1.75; // escala física do marcador no livro em relação à célula do desenho
export const DENTRO = 0.36; // quanto mais ele entra pela borda superior da página
export const FLAG = { W: 1.9, H: (1.82 - DENTRO) * K, STUCK: 0, LIFT: 0.7 };
const PHI = 0.6180339887;
const TIRAS = new Set(['tira_vermelha', 'fita_azul', 'ramo_lavanda']);

/** Cores padrão alternadas para marcadores criados sem cor explícita. */
const SORTIDAS = ['framboesa', 'celeste', 'mel', 'musgo', 'coral', 'turquesa', 'lavanda', 'cerejeira'];
export const corDe = (n) => SORTIDAS[((n * 3) % 8 + 8) % 8];

// ------------------------------------------------------------------ marcadores de um livro
const slot = (k, off) => 0.22 + 0.62 * ((((k + 1) * PHI + off) % 1 + 1) % 1);

/** Encontra uma posição livre ao longo da borda superior das páginas s sem sobrepor outros marcadores. */
export function lugarLivre(meta, s) {
  const outros = flagsOf(meta).filter((f) => f.spread !== s).map((f) => f.u);
  const seu = slot(s, 0.5);
  if (outros.every((u) => Math.abs(u - seu) > 0.25)) return seu;
  let melhor = seu;
  let longe = -1;
  for (let u = 0.14; u < 0.88; u += 0.02) {
    const d = Math.min(0.28, ...outros.map((v) => Math.abs(v - u))) - 0.02 * Math.abs(u - seu);
    if (d > longe) [melhor, longe] = [u, d];
  }
  return Math.round(1000 * melhor) / 1000;
}

/** Lista os marcadores de um livro: [{ key, kind, k, page, label, name, spread, forma, cor, tone, front, u }]. */
export function flagsOf(meta) {
  const pages = meta.pages || 1;
  const from = fromOf(meta);
  const leaves = leavesOf(pages, from);
  const out = [];
  const nums = new Numbers(meta);
  const names = meta.flagNames || {};
  const looks = meta.flagLooks || {};
  for (const s of meta.bookmarks || []) {
    if (!(s >= 0 && s <= leaves)) continue;
    const look = looks[s] || {};
    const front = s < leaves && !(look.e && s > 0);
    const k = front ? s : s - 1;
    const page = pageOf(from, pages, s);
    const forma = FORMAS[look.f] ? look.f : 'coracao_flor';
    const cor = CORES[look.c] ? look.c : corDe(s);
    out.push({
      key: 'b' + s,
      kind: 'bookmark',
      k,
      page,
      label: nums.name(page),
      name: names[s] || '',
      spread: s,
      forma,
      cor,
      tone: `${forma}|${cor}|${front ? 1 : 0}`,
      front,
      u: look.u ?? slot(k, 0.5),
    });
  }
  return out.sort((a, b) => a.k - b.k);
}

// ------------------------------------------------------------------ geometria e malhas 3D
const enrola = (x, y) => 0.13 * Math.pow(Math.max(0, y) / 1.75, 2.2) + 0.02 * x * x * Math.min(1, Math.max(0, y));
const COLS = 6;
const ROWS = 12;

export function recorteGeo(forma, cor, { k = K, alt = enrola, sorte = 0.5, dentro = DENTRO } = {}) {
  const g = new THREE.BufferGeometry();
  const n = (COLS + 1) * (ROWS + 1);
  const A = {
    position: new Float32Array(n * 3),
    normal: new Float32Array(n * 3),
    uv: new Float32Array(n * 2),
    cm: new Float32Array(n * 2),
    sorte: new Float32Array(n).fill(sorte),
    cor: new Float32Array(n * 3),
    par: new Float32Array(n * 3),
  };
  const L = lugarNa(forma);
  const idx = [];
  const E = 0.012;
  for (let j = 0, i = 0; j <= ROWS; j++)
    for (let c = 0; c <= COLS; c++, i++) {
      const a = E + (1 - 2 * E) * (c / COLS);
      const b = E + (1 - 2 * E) * (j / ROWS);
      const x = (a - 0.5) * CELA.W;
      const y = b * CELA.W - CELA.baixo;
      const z = alt(x, y);
      const dx = (alt(x + 0.01, y) - alt(x - 0.01, y)) / 0.02;
      const dy = (alt(x, y + 0.01) - alt(x, y - 0.01)) / 0.02;
      const l = Math.hypot(dx, dy, 1);
      A.position.set([x * k, (y - dentro) * k, z * k], i * 3);
      A.normal.set([-dx / l, -dy / l, 1 / l], i * 3);
      A.uv.set([L.u + a * L.k, L.v + b * L.k], i * 2);
      A.cm.set([x, y], i * 2);
      if (j && c) idx.push(i - COLS - 2, i - COLS - 1, i, i - COLS - 2, i, i - 1);
    }
  for (const [nome, v] of Object.entries(A)) g.setAttribute(nome, new THREE.BufferAttribute(v, v.length / n));
  g.setIndex(idx);
  return pintar(g, cor);
}

const _cor = new THREE.Color();
export function pintar(g, cor) {
  const info = CORES[cor] || CORES.framboesa;
  for (const [nome, qual] of [
    ['cor', 'hex'],
    ['par', 'par'],
  ]) {
    const { array: a } = g.attributes[nome];
    _cor.set(info[qual]);
    for (let i = 0; i < a.length; i += 3) _cor.toArray(a, i);
    g.attributes[nome].needsUpdate = true;
  }
  return g;
}

const sorteDe = (f) => ((f.spread + 1) * 0.7548776662) % 1;

export function makeFlagMesh(flag, material) {
  const m = new THREE.Mesh(recorteGeo(flag.forma, flag.cor, { sorte: sorteDe(flag) }), material);
  m.matrixAutoUpdate = false;
  m.renderOrder = 3;
  m.userData.flag = flag;
  m.userData.lift = 0;
  return m;
}

export function flagMatrix(out, P, T, U, N, lift = 0, side = 1) {
  const off = 0.014 * side;
  out.set(
    T.x * side, U.x, N.x * side, P.x + U.x * lift + N.x * off,
    T.y * side, U.y, N.y * side, P.y + U.y * lift + N.y * off,
    T.z * side, U.z, N.z * side, P.z + U.z * lift + N.z * off,
    0, 0, 0, 1,
  );
  return out;
}

const _c = new THREE.Vector3();
export function flagScreenBox(matrixWorld, camera, W, H, above = 0, flag = null) {
  const w = !flag || TIRAS.has(flag.forma) ? 0.55 * K : K;
  let l = Infinity;
  let r = -Infinity;
  let t = Infinity;
  let b = -Infinity;
  let z = 0;
  for (const [x, y] of [
    [-w, above],
    [w, above],
    [-w, FLAG.H],
    [w, FLAG.H],
  ]) {
    _c.set(x, y, 0).applyMatrix4(matrixWorld).project(camera);
    const sx = (_c.x * 0.5 + 0.5) * W;
    const sy = (-_c.y * 0.5 + 0.5) * H;
    l = Math.min(l, sx);
    r = Math.max(r, sx);
    t = Math.min(t, sy);
    b = Math.max(b, sy);
    z += _c.z / 4;
  }
  return { l, r, t, b, z };
}

export function pickBox(items, x, y, pad = 8) {
  let best = null;
  let bestD = Infinity;
  for (const it of items) {
    const bx = it.box;
    if (!bx || x < bx.l - pad || x > bx.r + pad || y < bx.t - pad || y > bx.b) continue;
    const cx = (bx.l + bx.r) / 2;
    const cy = (bx.t + bx.b) / 2;
    const d = Math.hypot(x - cx, (y - cy) * 0.5) + bx.z * 4;
    if (d < bestD) [best, bestD] = [it, d];
  }
  return best;
}

// ------------------------------------------------------------------ livro fechado na estante
const _P = new THREE.Vector3();
const AX = { T: new THREE.Vector3(1, 0, 0), U: new THREE.Vector3(0, 1, 0), N: new THREE.Vector3(0, 0, 1) };

export function closedLeafZ(d, k) {
  return (d.tp * (d.leaves - k - 0.5)) / d.leaves;
}

const FUNDO = 0.85; // cm que entram a mais no livro fechado na estante

export function shelfFlagMesh(d, flags, lifted, material) {
  if (!flags.length) return null;
  const items = [];
  const partes = flags.map((f) => {
    _P.set(f.u * d.Wp, d.Hp / 2, closedLeafZ(d, f.k));
    const matrix = flagMatrix(new THREE.Matrix4(), _P, AX.T, AX.U, AX.N, f.key === lifted ? 0.1 : -FUNDO, f.front ? 1 : -1);
    items.push({ flag: f, matrix });
    return recorteGeo(f.forma, f.cor, { sorte: sorteDe(f) }).applyMatrix4(matrix);
  });
  const g = new THREE.BufferGeometry();
  for (const nome of Object.keys(partes[0].attributes)) {
    const { itemSize, array } = partes[0].attributes[nome];
    const tudo = new Float32Array(array.length * partes.length);
    partes.forEach((p, i) => tudo.set(p.attributes[nome].array, i * array.length));
    g.setAttribute(nome, new THREE.BufferAttribute(tudo, itemSize));
  }
  const um = partes[0].index.array;
  const n = partes[0].attributes.position.count;
  g.setIndex(partes.flatMap((_, i) => Array.from(um, (v) => v + i * n)));
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 3;
  return { mesh, items };
}

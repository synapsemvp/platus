// Cartela de marcadores Ex-Libris do Platus: uma folha de papel de encadernação pousada sobre a mesa ao lado do livro,
// com os 25 recortes em relevo sobre marcas de faca tipográficas. Toque para colar no topo da página ou arraste até o ponto desejado.
import * as THREE from 'three';
import { FORMAS, NOMES, corNatural, recorte } from './adesivos.js';
import { clamp, smoothstep } from './anim.js';
import { paperUniforms } from './bookmats.js';
import { DENTRO, K, pintar, recorteGeo } from './markers.js';
import { materialFolha } from './papelavulso.js';
import { canvasTexture } from './textures.js';
import { BEND_FULL, CLEAN } from './years.js';

const VAO = 1.35; // cm entre o livro e a cartela
const CHEGA = 0.72; // s
const SAI = 0.42;
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ROMANOS = [
  'I', 'II', 'III', 'IV', 'V',
  'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV',
  'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
  'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV',
  'XXVI', 'XXVII',
];

export class Cartela {
  constructor(app) {
    this.app = app;
    this.grupo = new THREE.Group();
    this.aberta = false;
    this.raycaster = new THREE.Raycaster();
    this.solto = null;
    this.sobMouse = null;
  }

  /** Relevo suave da cartela pousada na mesa (bordas externas ligeiramente arqueadas). */
  alt(x, y) {
    const a = clamp((x / this.W + 0.5) * 0.6 + (0.5 - y / this.H) * 0.6, 0, 1.2);
    const b = clamp((x / this.W + 0.5) * 0.6 + (y / this.H + 0.5) * 0.6, 0, 1.2);
    return (
      0.05 +
      0.72 * Math.pow(smoothstep(0.8, 1.25, a), 2) +
      0.38 * Math.pow(smoothstep(0.85, 1.3, b), 2) +
      0.032 * Math.sin(x * 0.42 + 1) * Math.cos(y * 0.31)
    );
  }

  montar() {
    const { d } = this.app.reader;
    const { Wp: W, Hp: H } = d;
    if (this.W === W && this.H === H && this.folha) return;
    this.desmontar();
    Object.assign(this, { W, H });

    const g = new THREE.PlaneGeometry(W, H, 26, 34);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, this.alt(p.getX(i), p.getY(i)));
    g.computeVertexNormals();

    const alto = Math.min(2.85, 0.135 * H);
    const [bx, by] = [0.08 * W, 0.058 * H];
    const [w, h] = [W - 2 * bx, H - alto - by];
    let melhor = { vale: 0 };
    for (let n = 3; n <= 9; n++) {
      const m = Math.ceil(NOMES.length / n);
      const k = Math.min(w / n / 2.75, h / m / 2.9, 1.12);
      const vale = k * (NOMES.length % n ? 1 : 1.14);
      if (vale > melhor.vale) melhor = { vale, k, n, m };
    }
    const { k, n, m } = melhor;
    this.k = k;
    this.itens = NOMES.map((forma, i) => {
      const fila = Math.floor(i / n);
      const nela = Math.min(n, NOMES.length - fila * n);
      return {
        forma,
        idx: i,
        x: -W / 2 + bx + (w * ((i % n) + 0.5 + (n - nela) / 2)) / n,
        y: H / 2 - alto - (h * (fila + 0.5)) / m - 0.65 * k,
        sobe: 0,
      };
    });

    this.arte = canvasTexture(this.desenho(alto), { aniso: this.app.maxAniso });
    const u = { ...paperUniforms(this.app.shared.paper), ...this.app.reader.estadoPapel };
    this.folha = new THREE.Mesh(g, materialFolha(u, this.arte));
    this.folha.renderOrder = 2;

    this.sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 6, H + 6),
      new THREE.MeshBasicMaterial({ map: canvasTexture(this.vulto()), transparent: true, depthWrite: false }),
    );
    this.sombra.position.set(0.25, -0.35, 0.02);
    this.sombra.renderOrder = 1;
    this.grupo.add(this.sombra, this.folha);

    const papel = this.app.reader.papelMarcador();
    this.itens.forEach((it, i) => {
      const alt = (x, y) => this.alt(it.x + x * k, it.y + y * k) / k + 0.02 + 0.05 * Math.pow(Math.max(0, y) / 1.8, 2);
      it.geo = recorteGeo(it.forma, corNatural[it.forma], { k, alt, sorte: (i * 0.618) % 1, dentro: 0 });
      it.malha = new THREE.Mesh(it.geo, papel);
      it.malha.position.set(it.x, it.y, 0);
      it.malha.renderOrder = 3;
      this.grupo.add(it.malha);
    });
    this.cor = undefined;
  }

  desmontar() {
    if (!this.folha) return;
    this.grupo.clear();
    for (const o of [this.folha, this.sombra]) {
      o.geometry.dispose();
      o.material.dispose();
    }
    this.sombra.material.map.dispose();
    this.arte.dispose();
    for (const it of this.itens) it.geo.dispose();
    this.folha = null;
  }

  /** Impressão tipográfica Ex-Libris Platus na cartela: moldura dupla, florões de canto, cabeçalho e linhas de faca. */
  desenho(alto) {
    const { W, H, k } = this;
    const S = Math.min(110, 2000 / H);
    const c = document.createElement('canvas');
    c.width = Math.round(W * S);
    c.height = Math.round(H * S);
    const g = c.getContext('2d');

    g.fillStyle = '#fdfbf6';
    g.fillRect(0, 0, c.width, c.height);

    // Moldura dupla de ateliê tipográfico com losangos nos cantos
    const m1 = Math.round(0.38 * S);
    const m2 = Math.round(0.52 * S);
    g.strokeStyle = '#cfc5b2';
    g.lineWidth = Math.max(1, 0.025 * S);
    g.strokeRect(m1, m1, c.width - 2 * m1, c.height - 2 * m1);
    g.strokeStyle = '#dfd7c7';
    g.lineWidth = Math.max(0.8, 0.014 * S);
    g.strokeRect(m2, m2, c.width - 2 * m2, c.height - 2 * m2);

    const los = (cx, cy, r) => {
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.lineTo(cx + r, cy);
      g.lineTo(cx, cy + r);
      g.lineTo(cx - r, cy);
      g.closePath();
      g.fill();
    };
    g.fillStyle = '#b4a68e';
    const rl = 0.085 * S;
    for (const [cx, cy] of [
      [m1, m1],
      [c.width - m1, m1],
      [m1, c.height - m1],
      [c.width - m1, c.height - m1],
    ]) {
      g.save();
      g.fillStyle = '#fdfbf6';
      g.fillRect(cx - rl * 1.6, cy - rl * 1.6, rl * 3.2, rl * 3.2);
      g.fillStyle = '#a8997e';
      los(cx, cy, rl);
      g.restore();
    }

    // Cabeçalho editorial Platus
    const mid = c.width / 2;
    g.textAlign = 'center';
    g.fillStyle = '#8b7d67';
    g.font = `600 ${Math.round(0.115 * alto * S)}px "Folio Sans", system-ui, sans-serif`;
    g.fillText('E X  ·  L I B R I S  ·  P L A T U S', mid, 0.31 * alto * S);

    g.fillStyle = '#342e26';
    g.font = `italic 400 ${Math.round(0.32 * alto * S)}px "Folio Serif", Georgia, serif`;
    g.fillText('Gabinete de Marcadores', mid, 0.61 * alto * S);

    // Filete ornamental com losango central
    const yRule = 0.73 * alto * S;
    const wRule = Math.min(c.width * 0.34, 4.6 * S);
    g.strokeStyle = '#c8bda8';
    g.lineWidth = Math.max(1, 0.018 * S);
    g.beginPath();
    g.moveTo(mid - wRule, yRule);
    g.lineTo(mid - 0.24 * S, yRule);
    g.moveTo(mid + 0.24 * S, yRule);
    g.lineTo(mid + wRule, yRule);
    g.stroke();
    g.fillStyle = '#9b3638';
    los(mid, yRule, 0.075 * S);

    g.fillStyle = '#756b5c';
    g.font = `400 ${Math.round(0.128 * alto * S)}px "Folio Serif", Georgia, serif`;
    g.fillText('toque para aplicar · arraste até o topo da página', mid, 0.91 * alto * S);

    // Marcas de faca pontilhadas e algarismos romanos sob cada recorte
    for (const it of this.itens) {
      const cx = (W / 2 + it.x) * S;
      const cy = (H / 2 - it.y) * S;
      g.save();
      g.translate(cx, cy);
      g.scale(k * S, -k * S);
      g.fillStyle = g.strokeStyle = '#c8beac';
      recorte(g, it.forma, 0.105);
      g.fillStyle = g.strokeStyle = '#f8f5ee';
      recorte(g, it.forma, 0.082);
      g.restore();

      // Rótulo discreto de catálogo no berço da cartela (visível ao erguer ou destacar)
      g.fillStyle = '#aca08b';
      g.font = `400 ${Math.max(8, Math.round(0.17 * k * S))}px "Folio Serif", Georgia, serif`;
      g.fillText(ROMANOS[it.idx] || '', cx, cy + 0.72 * k * S);
    }

    return c;
  }

  vulto() {
    const c = document.createElement('canvas');
    const [w, h] = [this.W + 6, this.H + 6];
    c.width = 256;
    c.height = Math.round((256 * h) / w);
    const g = c.getContext('2d');
    const S = c.width / w;
    g.filter = `blur(${0.55 * S}px)`;
    g.fillStyle = 'rgba(20,14,8,.42)';
    g.fillRect(3.1 * S, 3.1 * S, (w - 6.2) * S, (h - 6.2) * S);
    return c;
  }

  abrir({ sobre = false, x = 0 } = {}) {
    const { reader } = this.app;
    reader.papelMarcador();
    this.montar();
    this.sobre = sobre;
    const { d } = reader;
    this.tamanho = sobre ? 0.76 : 1;
    if (sobre) {
      this.lugar = new THREE.Vector3(
        x,
        d.Hc / 2 - 2.6 - (this.H * this.tamanho) / 2,
        Math.max(...reader.model.tops.map((t) => t.h)) + 0.35,
      );
    } else {
      this.lugar = new THREE.Vector3(reader.halfWidth + VAO + this.W / 2, 0, 0.02 - d.bt);
    }
    this.torto = sobre ? 0.012 : -0.022;
    this.grupo.scale.setScalar(this.tamanho);
    reader.model.group.add(this.grupo);
    this.aberta = true;
    this.fim = false;
    this.t = 0;
    this.envelhecer();
    this.pousar();
    this.app.invalidate();
  }

  fechar(ja = false) {
    this.largar();
    if (!this.aberta) return;
    if (ja) return this.sumir();
    this.fim = true;
    this.t0 = Math.min(1, this.t / CHEGA);
    this.t = 0;
    this.app.invalidate();
  }

  sumir() {
    this.aberta = false;
    if (this.grupo.parent) this.grupo.parent.remove(this.grupo);
    this.app.shared.paper.years.release(this.passado);
    this.passado = null;
    this.app.invalidate();
  }

  envelhecer() {
    if (!this.aberta || !this.folha) return;
    const { years, cockle } = this.app.shared.paper;
    const { paperRes: r } = this.app.reader;
    const era = this.passado;
    const u = this.folha.material.uniforms;
    this.passado = years.take(3, { seed: 0.713, leaves: 40, W: this.W, H: this.H }, r, r.wear);
    const p = this.passado;
    u.tStain.value = p ? p.stain.texture : CLEAN;
    u.tBend.value = p ? p.bend.texture : cockle.texture;
    if (p) u.bendAt.value.set(1 / this.W, 1 / this.H, 0, 0);
    else u.bendAt.value.set(1 / 19, 1 / 19, 0.3, 0.6);
    u.bendK.value = p ? BEND_FULL : 0.72 * r.cockleK;
    years.release(era);
    this.app.invalidate();
  }

  pousar() {
    const g = this.grupo;
    const k = this.fim ? this.t0 * (1 - smoothstep(0, 1, this.t / SAI)) : clamp(this.t / CHEGA, 0, 1);
    const anda = this.fim ? k : 1 - Math.pow(1 - k, 3);
    const desce = this.fim ? smoothstep(0, 1, k) : smoothstep(0.3, 1, k);
    this.anda = anda;
    const fora = this.sobre ? [0, -1.2 * this.H] : [1.6 * this.W, -1.2];
    g.position.set(this.lugar.x + fora[0] * (1 - anda), this.lugar.y + fora[1] * (1 - anda), this.lugar.z + 2.6 * (1 - desce));
    g.rotation.set(0.1 * (1 - desce), -0.08 * (1 - desce), this.torto - 0.22 * (1 - anda));
    this.sombra.material.opacity = 0.35 + 0.65 * desce;
  }

  get meio() {
    return this.aberta && !this.sobre ? (this.lugar.x / 2) * this.anda : 0;
  }

  pintar(cor) {
    if (cor === this.cor) return;
    this.cor = cor;
    for (const it of this.itens) pintar(it.geo, cor || corNatural[it.forma]);
    this.app.invalidate();
  }

  corDeForma(forma) {
    return this.cor || corNatural[forma] || 'framboesa';
  }

  update(dt) {
    if (!this.aberta) return false;
    let anda = !!this.solto;
    const T = this.fim ? SAI : CHEGA;
    if (this.t < T) {
      this.t = calmo() ? T : this.t + dt;
      anda = true;
      if (this.t >= T && this.fim) return this.sumir(), true;
    }
    this.pousar();
    for (const it of this.itens) {
      const quer = it === this.sobMouse ? 1 : 0;
      if (Math.abs(it.sobe - quer) > 0.004) {
        it.sobe += (quer - it.sobe) * (1 - Math.exp(-dt * 16));
        anda = true;
      } else it.sobe = quer;
      it.malha.position.set(it.x, it.y + 0.11 * it.sobe, 0.34 * it.sobe);
      it.malha.rotation.set(-0.11 * it.sobe, 0, 0.045 * it.sobe);
    }
    return anda;
  }

  sob(x, y) {
    if (!this.aberta || this.fim) return null;
    this.raycaster.setFromCamera(this.app.ndc(x, y), this.app.camera);
    const hit = this.raycaster.intersectObject(this.folha, false)[0];
    if (!hit) return null;
    const [cx, cy] = [(hit.uv.x - 0.5) * this.W, (hit.uv.y - 0.5) * this.H];
    let item = null;
    let perto = 1.45 * this.k;
    for (const it of this.itens) {
      const q = Math.hypot(cx - it.x, cy - it.y - 0.65 * this.k);
      if (q < perto) [item, perto] = [it, q];
    }
    return { item, nome: item ? FORMAS[item.forma]?.nome : '' };
  }

  lugarDe(it) {
    const { model } = this.app.reader;
    const m = this.solto || it.malha;
    m.updateWorldMatrix(true, false);
    model.group.updateWorldMatrix(true, false);
    const k = this.solto ? 1 : this.k / K;
    const M = new THREE.Matrix4().copy(model.group.matrixWorld).invert().multiply(m.matrixWorld).scale(_v.setScalar(k));
    return this.solto ? M : M.multiply(new THREE.Matrix4().makeTranslation(0, DENTRO * K, 0));
  }

  levar(it, x, y) {
    const { model } = this.app.reader;
    if (!this.solto) {
      this.solto = new THREE.Mesh(recorteGeo(it.forma, this.corDeForma(it.forma)), this.app.reader.papelMarcador());
      this.solto.renderOrder = 4;
      model.group.add(this.solto);
    }
    this.raycaster.setFromCamera(this.app.ndc(x, y), this.app.camera);
    const { origin, direction } = this.raycaster.ray;
    _m.copy(model.group.matrixWorld).invert();
    const o = origin.clone().applyMatrix4(_m);
    const d = direction.clone().transformDirection(_m);
    const z = Math.max(...model.tops.map((t) => t.h)) + 1.6;
    o.addScaledVector(d, (z - o.z) / d.z);
    this.solto.position.set(o.x, o.y - 0.5, z);
    this.solto.rotation.z = 0.06;
    this.app.invalidate();
    return o;
  }

  largar() {
    if (!this.solto) return;
    this.solto.parent.remove(this.solto);
    this.solto.geometry.dispose();
    this.solto = null;
    this.app.invalidate();
  }
}

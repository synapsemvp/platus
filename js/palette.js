// The page's own colours behind and around the books: the theme's by day, and in the evening what a lamp leaves of them,
// with the text turning light. They are eased here rather than by CSS because the canvas draws on the same background
// (stage.js, the open book's table) and has to know it exactly.

import * as THREE from 'three';
import { themePalette } from './textures.js';

/** Cores disponíveis para a estante 3D de madeira (estilo dark academia). */
export const WALLS = [
  { key: 'oak', label: 'Carvalho escuro', bg: '#211710', fg: '#f3e8d3', wood: '#6b4a30', back: '#452e1d' },
  { key: 'walnut', label: 'Nogueira', bg: '#2c1f15', fg: '#f3e8d3', wood: '#8c6240', back: '#5a3d27' },
  { key: 'mahogany', label: 'Mogno', bg: '#261412', fg: '#f3e8d3', wood: '#7a352c', back: '#4a1f1a' },
  { key: 'dark', label: 'Ébano (Preto)', bg: '#0c0b0a', fg: '#f4f4f0', wood: '#2c2927', back: '#191716' },
  { key: 'color', label: 'Cor do livro', bg: null },
];
const wall = (key) => WALLS.find((w) => w.key === key && w.bg) || WALLS[0];
const CREAM = new THREE.Color('#f3e8d3');
const hex = (c) => '#' + c.getHexString();

export class Palette {
  constructor() {
    this.paint = new THREE.Color(WALLS[0].bg); // what the ground and the walls are painted
    this.bg = this.paint.clone(); // … as it looks in the light there is: the page's background
    this.ink = new THREE.Color(WALLS[0].fg);
    this.fg = this.ink.clone();
    this.wood = new THREE.Color(WALLS[0].wood); // tingimento da prateleira 3D
    this.back = new THREE.Color(WALLS[0].back); // tingimento do fundo 3D da estante
    this.toPaint = this.paint.clone();
    this.toInk = this.ink.clone();
    this.toWood = this.wood.clone();
    this.toBack = this.back.clone();
    this.shown = '';
    this.at = 1;
    this._t = new THREE.Color();
  }

  /** A theme, or the colours of a book ('color'). */
  set(theme, look, now = false) {
    this.theme = theme;
    const T = theme === 'color' && look ? themePalette(look) : wall(theme);
    this.toPaint.set(T.bg);
    this.toInk.set(T.fg);
    if (T.wood) {
      this.toWood.set(T.wood);
      this.toBack.set(T.back);
    } else {
      // Cor do livro: tinge a madeira escura mantendo o grão visível
      this.toWood.set(T.bg).lerp(CREAM, 0.24);
      this.toBack.set(T.bg).lerp(CREAM, 0.08);
    }
    if (now) {
      this.paint.copy(this.toPaint);
      this.fg.copy(this.toInk);
      this.wood.copy(this.toWood);
      this.back.copy(this.toBack);
      this.at = 0;
    }
  }

  /** For a ground laid over the page (stage.js, the table): its paint, and the page's background as the screen has it. */
  under(u) {
    const { paint, bg } = this;
    u.paint.value.set(paint.r, paint.g, paint.b);
    this._t.copy(bg).convertLinearToSRGB();
    u.under.value.set(this._t.r, this._t.g, this._t.b);
    u.black.value = this.theme === 'dark' ? 1 : 0; // (a black ground shows nothing by day)
  }

  /** Ease toward the theme and the evening (Lighting.evening: what's left of the light). True while it moves. */
  update(dt, evening) {
    const k = 1 - Math.exp(-dt * 7);
    const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.0015;
    if (near(this.paint, this.toPaint)) this.paint.copy(this.toPaint);
    else this.paint.lerp(this.toPaint, k);
    if (near(this.wood, this.toWood)) this.wood.copy(this.toWood);
    else this.wood.lerp(this.toWood, k);
    if (near(this.back, this.toBack)) this.back.copy(this.toBack);
    else this.back.lerp(this.toBack, k);
    this.bg.copy(this.paint).multiply(evening);
    // dark text while the page is light enough for it
    const lum = 0.2126 * this.bg.r + 0.7152 * this.bg.g + 0.0722 * this.bg.b;
    const dark = this.toInk.r + this.toInk.g + this.toInk.b < 0.9;
    this.night = dark && lum < (this.night ? 0.24 : 0.2);
    const want = this.night ? CREAM : this.toInk;
    if (near(this.fg, want)) this.fg.copy(want);
    else this.fg.lerp(want, 1 - Math.exp(-dt * 12));
    const bg = hex(this.bg);
    const fg = hex(this.fg);
    const now = bg + fg + (this.night ? 'n' : '');
    if (now === this.shown) return false;
    this.shown = now;
    const { body } = document;
    body.style.setProperty('--bg', bg);
    body.style.setProperty('--fg', fg);
    if (this.night) body.dataset.night = '';
    else delete body.dataset.night;
    this.bg.set(bg); // (exactly as the page shows it)
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = bg;
    return true;
  }
}

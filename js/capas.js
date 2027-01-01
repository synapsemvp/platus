// The covers of the free books. Gutenberg keeps one for each: a picture of the book's own, or, for most, a pattern drawn by a
// computer. The first kind is printed on the binding; for the others Folio stamps its own, as on any book without a picture.
import { analyseCover } from './cover.js';

async function pedir(caminho) {
  const r = await fetch(`api/${caminho}`, { headers: { 'x-folio': '1' } });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw Object.assign(new Error(e.erro || `O servidor respondeu ${r.status}`), { status: r.status });
  }
  return r;
}

const GUARDA = 700; // small pictures kept at hand
const AO_MESMO_TEMPO = 6;
const STANDARD = /^standard:([^@]+)(?:@(.+))?$/; // (the painting on a Standard Ebook: where its files lie)
const SEM = 'folio.semcapa'; // the ones known to have none of their own
const TEM_API = typeof location !== 'undefined' && location.protocol === 'app:';

/** Extrai o identificador do Internet Archive para uma entrada do catálogo Gutenberg ("55752 domcasmurro"). */
function archiveIdDeGutenberg(qual) {
  const [n, ...rest] = String(qual || '').split(' ');
  const item = rest.find((x) => x && x[0] !== '/');
  if (!item || !/^\d+$/.test(n)) return null;
  return item[0] === '=' ? item.slice(1) : `${item}${n.padStart(5, '0')}gut`;
}

async function fetchCors(url) {
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw Object.assign(new Error(`${r.status}`), { status: r.status });
  return r;
}

/** Drawn by the computer? Two hundred by three hundred, a stripe of colour, then white with the title, then two flat colours. */
export function gerada(x, w, h) {
  if (w !== 200 || h !== 300) return false;
  const faixa = (x0, y0, x1, y1) => {
    const { data } = x.getImageData(x0, y0, x1 - x0, y1 - y0);
    let branco = 0;
    const s = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      if (Math.min(data[i], data[i + 1], data[i + 2]) > 235) branco++;
      for (let c = 0; c < 3; c++) s[c] += data[i + c];
    }
    const n = data.length / 4;
    return { branco: branco / n, cor: s.map((v) => v / n) };
  };
  if (faixa(1, 10, 5, 92).branco < 0.95 || faixa(194, 10, 199, 92).branco < 0.95) return false;
  const { cor } = faixa(4, 0, 196, 3);
  return Math.min(...cor) < 240 && Math.max(...cor) - Math.min(...cor) > 20;
}

/** The same, for a cover of any size (an EPUB has it larger). */
export function telaGerada(c) {
  if (Math.abs(c.width / c.height - 2 / 3) > 0.012) return false;
  const s = document.createElement('canvas');
  s.width = 200;
  s.height = 300;
  const x = s.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, 200, 300);
  return gerada(x, 200, 300);
}

/** A page of white paper photographed as a cover: a little warmer, or it glares among the others. */
function papel(x, w, h, edge) {
  if (!edge || Math.min(...[1, 3, 5].map((i) => parseInt(edge.slice(i, i + 2), 16))) < 236) return;
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = '#efe2c6';
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-over';
}

export class Capas {
  /** ordem(id): how soon it is wanted (the least first), asked anew each time, as you go along. */
  constructor(ordem = () => 0) {
    this.ordem = ordem;
    this.sabidas = new Map(); // id → { tela, analise } | null (none of its own)
    this.vindo = new Map();
    this.fila = [];
    this.indo = 0;
    this.sem = new Set();
    try {
      for (const id of JSON.parse(localStorage.getItem(SEM) || '[]')) this.sem.add(id);
    } catch {
      /* (asked for again) */
    }
  }

  /** What is known of a book's cover: undefined (nothing yet), null (it has none of its own), { tela, analise }. */
  de(id) {
    return this.sem.has(id) ? null : this.sabidas.get(id);
  }

  /** Ask for it. */
  traz(id) {
    const ja = this.de(id);
    if (ja !== undefined) return Promise.resolve(ja);
    if (!this.vindo.has(id)) this.vindo.set(id, new Promise((ok) => (this.fila.push([id, ok]), this.anda())));
    return this.vindo.get(id);
  }

  anda() {
    while (this.indo < AO_MESMO_TEMPO && this.fila.length) {
      let k = 0;
      let menor = Infinity;
      this.fila.forEach(([i], j) => {
        const o = this.ordem(i);
        if (o < menor) [menor, k] = [o, j];
      });
      const [[id, ok]] = this.fila.splice(k, 1);
      this.indo++;
      this.busca(id)
        .catch(() => undefined) // (no answer: another time)
        .then((c) => {
          this.indo--;
          this.vindo.delete(id);
          ok(c);
          this.anda();
        });
    }
  }

  /** Nobody waits for these any more. */
  desiste() {
    for (const [id, ok] of this.fila) {
      this.vindo.delete(id);
      ok(undefined);
    }
    this.fila = [];
  }

  async busca(id) {
    let blob;
    const [, de, qual] = /^(\w+):(.*)$/.exec(id) || [];
    if (de && de !== 'archive' && de !== 'gutenberg') return this.sabidas.set(id, null), null;
    try {
      if (TEM_API && de !== 'gutenberg') {
        blob = await (await pedir(`gratuitos/capa/${de ? `arquivo/${encodeURIComponent(qual)}` : id}`)).blob();
      } else {
        // Modo navegador: consulta primeiro o metadata (sempre com CORS *) para só baixar capas que existem.
        const ia = de === 'gutenberg' ? archiveIdDeGutenberg(qual) : de === 'archive' ? qual : null;
        if (!ia) return this.nenhuma(id);
        const meta = await (await fetchCors(`https://archive.org/metadata/${encodeURIComponent(ia)}/files`)).json();
        const result = Array.isArray(meta?.result) ? meta.result : [];
        const img =
          result.find((f) => /\.cover\.medium\.(?:jpe?g|png)$/i.test(f.name || '')) ||
          result.find((f) => /\/images\/cover[^/]*\.(?:jpe?g|png)$/i.test(f.name || '') || /^cover\.(?:jpe?g|png)$/i.test(f.name || '')) ||
          result.find((f) => f.name === '__ia_thumb.jpg');
        if (!img) return this.nenhuma(id);
        blob = await (await fetchCors(`https://archive.org/cors/${encodeURIComponent(ia)}/${img.name.split('/').map(encodeURIComponent).join('/')}`)).blob();
      }
    } catch (e) {
      if (e.status !== 404) throw e;
      return this.nenhuma(id);
    }
    const c = await tela(blob, 400);
    const x = c.getContext('2d', { willReadFrequently: true });
    if (gerada(x, c.width, c.height)) return this.nenhuma(id);
    const analise = { ...analyseCover(c), designed: true };
    papel(x, c.width, c.height, analise.edge);
    const e = { tela: c, analise: { ...analise, ...analyseCover(c), designed: true } };
    this.sabidas.set(id, e);
    if (this.sabidas.size > GUARDA) this.sabidas.delete(this.sabidas.keys().next().value);
    return e;
  }

  nenhuma(id) {
    this.sem.add(id);
    clearTimeout(this.t);
    this.t = setTimeout(() => {
      try {
        localStorage.setItem(SEM, JSON.stringify([...this.sem].slice(-8000)));
      } catch {
        /* (no room: they are asked for again) */
      }
    }, 800);
    return null;
  }

  temGrande(id) {
    if (STANDARD.test(id)) return true;
    if (!!this.de(id) && !/:/.test(id)) return true;
    const m = /^gutenberg:(.*)$/.exec(id);
    return !!(m && this.de(id) !== null && archiveIdDeGutenberg(m[1]));
  }

  /** A imagem em alta resolução para o livro na mão; null quando só houver a miniatura. */
  async grande(id) {
    if (!this.temGrande(id)) return null;
    const se = STANDARD.exec(id);
    const gut = /^gutenberg:(.*)$/.exec(id);
    let blob = null;
    if (se) {
      blob = await fetchCors(`https://raw.githubusercontent.com/standardebooks/${encodeURIComponent(se[1])}/${encodeURIComponent(se[2] || 'master')}/images/cover.jpg`).then((r) => r.blob()).catch(() => null);
    } else if (gut) {
      // No modo navegador, descobre o arquivo de capa real (images/cover*.jpg|png) via metadata CORS do Archive.
      const ia = archiveIdDeGutenberg(gut[1]);
      if (ia) {
        try {
          const meta = await (await fetchCors(`https://archive.org/metadata/${encodeURIComponent(ia)}/files`)).json();
        const result = Array.isArray(meta?.result) ? meta.result : [];
          const img = result.find((f) => /\/images\/cover[^/]*\.(?:jpe?g|png)$/i.test(f.name || '') || /^cover\.(?:jpe?g|png)$/i.test(f.name || ''));
          if (img) blob = await fetchCors(`https://archive.org/cors/${encodeURIComponent(ia)}/${img.name.split('/').map(encodeURIComponent).join('/')}`).then((r) => r.blob());
        } catch {
          blob = null;
        }
      }
    } else {
      blob = await pedir(`gratuitos/capa/${id}/grande`).then((r) => r.blob()).catch(() => null);
    }
    const c = blob && (await tela(blob, 1024).catch(() => null));
    if (c) papel(c.getContext('2d', { willReadFrequently: true }), c.width, c.height, analyseCover(c).edge);
    return c;
  }
}

/** The picture made to fit a board: books differ a little in shape, so it gives a little before anything of it is cut off. */
export function encaixa(c, forma) {
  const k = forma / (c.width / c.height);
  const cede = Math.min(1.16, Math.max(1 / 1.16, k));
  const s = document.createElement('canvas');
  s.width = Math.round(c.width * Math.max(1, cede));
  s.height = Math.round(c.height * Math.max(1, 1 / cede));
  const x = s.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, s.width, s.height);
  return s;
}

async function tela(blob, maior) {
  const im = await createImageBitmap(blob);
  const k = Math.min(1, maior / im.width);
  const c = document.createElement('canvas');
  c.width = Math.round(im.width * k);
  c.height = Math.round(im.height * k);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height);
  im.close();
  return c;
}

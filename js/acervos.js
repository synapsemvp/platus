// Os acervos do catálogo (catalogue.js: Standard Ebooks, Project Gutenberg, Internet Archive, Wikisource, Perseus …)
// adaptados para as estantes da biblioteca digital 3D (biblioteca.js).
// No Electron (app://folio), o Gutenberg vem de servidor/gratuitos.mjs; no navegador (GitHub Pages/PWA/mobile),
// ele sai direto da lista local assets/catalogue/gutenberg.txt com download via CORS (archive.org / GITenberg).
import * as C from './catalogue.js';

const POR_ACERVO = 60; // por acervo, ao pesquisar
const POR_GUTENBERG = 120;
const NA_PAREDE = 160;
const ANTIGOS = 1930; // no Archive, prioriza obras em domínio público
const PAREDE = { '': ['standard'], en: ['standard'], de: ['idealism'], grc: ['perseus', 'greeklibrary', 'eulogikon'], la: ['perseus'] };
const NOMES_DESTAQUE = {
  pt: ['Machado de Assis', 'Queiros', 'Camoes', 'Alencar', 'Castelo Branco', 'Lima Barreto', 'Julio Dinis', 'Fernando Pessoa', 'Garrett', 'Herculano', 'Antero de Quental', 'Cesario Verde', 'Aluisio Azevedo', 'Florbela Espanca', 'Goncalves Dias'],
  en: ['Austen', 'Conan Doyle', 'Shelley', 'Dickens', 'Poe', 'Carroll', 'Wells', 'Twain', 'Stoker', 'Wilde', 'Bronte', 'Melville', 'Stevenson', 'Shakespeare', 'Verne', 'Dostoyevsky', 'Tolstoy', 'Homer', 'Swift', 'Defoe', 'Kipling', 'Conrad', 'Dumas', 'Hugo', 'Eliot'],
};

const dobra = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const nomeDe = (chave) => (C.LIBRARIES.find((l) => l.key === chave) || {}).name || chave;

/** Uma linha do catálogo como livro da sala 3D: { id, titulo, autor, lingua, row }. */
const livro = (row) => ({ id: C.sourceOf(row), titulo: row.title, autor: row.author || '', lingua: row.lang || '', row });
const tema = (chave, total, rows, de) => ({ chave, nome: nomeDe(de), total, livros: rows.map(livro) });

/** O que as listas embutidas têm para a busca; nada sai do aparelho. */
export async function nasListas(q, lingua, { incluirGutenberg = false } = {}) {
  const { groups = [] } = await C.search({ words: q, lib: null, lang: lingua || null, many: POR_ACERVO });
  return groups
    .filter((g) => (incluirGutenberg || g.lib !== 'gutenberg') && g.rows.length)
    .map((g) => tema('achados', g.total, g.rows, g.lib));
}

/** Busca local no índice do Project Gutenberg embutido (modo navegador, sem servidor). */
export async function buscaGutenbergLocal(q, lingua) {
  const { total = 0, rows = [] } = await C.search({ words: q, lib: 'gutenberg', lang: lingua || null, many: POR_GUTENBERG });
  return { total, livros: rows.map(livro) };
}

/** Parede inicial do Project Gutenberg gerada no navegador a partir de assets/catalogue/gutenberg.txt. */
export async function paredeGutenbergLocal(lingua) {
  const nomes = NOMES_DESTAQUE[lingua] || [...NOMES_DESTAQUE.pt.slice(0, 6), ...NOMES_DESTAQUE.en.slice(0, 12)];
  const [porAutor, geral] = await Promise.all([
    Promise.all(nomes.map((n) => C.search({ words: n, lib: 'gutenberg', lang: lingua || null, many: 6 }))),
    C.search({ words: '', lib: 'gutenberg', lang: lingua || null, from: 0, many: 520 }),
  ]);
  const destaques = [];
  const usados = new Set();
  const vistos = new Set();
  const filas = porAutor.map((r, idx) => {
    const k = dobra(nomes[idx]);
    return (r.rows || []).filter((row) => dobra(row.author).includes(k));
  });
  for (let i = 0; i < 6; i++) {
    for (const f of filas) {
      const r = f[i];
      if (!r || usados.has(r.key) || destaques.length >= 96) continue;
      const dup = `${dobra(r.title)}|${dobra(r.author)}`;
      if (vistos.has(dup)) continue;
      vistos.add(dup);
      usados.add(r.key);
      destaques.push(r);
    }
  }
  const resto = [];
  for (const r of geral.rows || []) {
    if (usados.has(r.key)) continue;
    const dup = `${dobra(r.title)}|${dobra(r.author)}`;
    if (vistos.has(dup)) continue;
    vistos.add(dup);
    resto.push(r);
  }
  const saida = [];
  if (destaques.length) saida.push({ chave: 'nomes', nome: '', total: destaques.length, livros: destaques.map(livro) });
  // Divide o acervo restante em estantes legíveis de até 140 volumes cada
  const fatia = 140;
  for (let i = 0; i < Math.min(resto.length, fatia * 3); i += fatia) {
    const parte = resto.slice(i, i + fatia);
    saida.push({
      chave: 'gutenberg',
      nome: i === 0 ? 'Project Gutenberg' : `Gutenberg ${Math.floor(i / fatia) + 1}`,
      total: parte.length,
      livros: parte.map(livro),
    });
  }
  return saida;
}

/** O mesmo nas bibliotecas consultadas pela rede (CORS aberto). */
export const pelaRede = (q, lingua, signal) =>
  [['wikisource', C.searchWiki, 24], ['archive', C.searchArchive, 50]].map(([lib, busca, many]) =>
    busca({ words: q, lang: lingua || null, from: 0, many, until: ANTIGOS, signal })
      .then((r) => (r.rows.length ? tema('achados', r.total, r.rows, lib) : null))
      .catch((e) => (e.name !== 'AbortError' && console.warn(lib, e.message), null)),
  );

/** Seções extras da parede inicial para este idioma. */
export async function naParede(lingua) {
  const vem = await Promise.allSettled((PAREDE[lingua] || []).map((lib) => C.search({ words: '', lib, lang: lingua || null, from: 0, many: NA_PAREDE }).then((r) => (r.rows && r.rows.length ? tema(lib, r.total, r.rows, lib) : null))));
  return vem.map((v) => v.value).filter(Boolean);
}

export const arquivoDe = (b, op) => C.fetchRow(b.row, op);
/** Pode ser folheado na hora? (Digitalizações em PDF do Archive são baixadas para a estante.) */
export const folheavel = (b) => !b.row || b.row.lib !== 'archive';

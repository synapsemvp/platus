// Starts the real app and goes through what the desktop adds. FOLIO_APP: a packaged app to test; without it, this folder.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { dir, keep, run, start, until } = require('./drive.cjs');

const FOLIO = process.env.FOLIO_APP ? { exe: path.resolve(process.env.FOLIO_APP) } : { exe: require('electron'), first: [path.join(__dirname, '..')] };
keep('updates.json', { off: true }); // (update.test.cjs)

/** A small PDF, written by hand. */
function pdf(text) {
  const draw = `BT /F1 24 Tf 72 700 Td (${text}) Tj ET`;
  const parts = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 3 0 R 3 0 R 3 0 R] /Count 4 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const at = parts.map((p, i) => {
    const o = out.length;
    out += `${i + 1} 0 obj\n${p}\nendobj\n`;
    return o;
  });
  const x = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return out;
}

const reading = (page) => page.evaluate(() => folio.reader.isOpen && folio.reader.phase === 'reading' && folio.reader.meta.id);

test('books open from the file manager, and everything is there after a restart', { timeout: 400000 }, async () => {
  const one = path.join(dir, 'A first book, 100% & ünïcode #1.pdf');
  const two = path.join(dir, 'second.txt');
  fs.writeFileSync(one, pdf('Folio'));
  fs.writeFileSync(two, 'Chapter 1\n\n' + 'It was a quiet evening, and the lamp was lit. '.repeat(400));

  let app = await start(FOLIO, one);
  const id = await until('the PDF to open', () => reading(app.page));

  // a second start hands its file to the first
  const second = run(FOLIO, two);
  await until('the second start to hand over', async () => second.exitCode !== null);
  const other = await until('the text to open', async () => {
    const now = await reading(app.page);
    return now !== id && now;
  });
  assert.equal(await app.page.evaluate(() => folio.metas.length), 2);

  // the page may not reach files it wasn't given, nor run scripts of a book's
  assert.equal(await app.page.evaluate(async () => (await fetch('/.open/none')).status), 404);
  assert.equal(await app.page.evaluate(async () => (await fetch('/..%2f..%2fpackage.json')).status), 404);
  assert.equal(await app.page.evaluate(() => {
    const s = document.createElement('script');
    s.textContent = 'window.ranInline = 1';
    document.body.append(s);
    return window.ranInline;
  }), undefined);

  // the catalogue's lists are as they were made (Windows ends lines its own way), and what is found has a clean address
  const lists = await app.page.evaluate(async () => {
    const names = ['standard', 'gutenberg', 'idealism', 'perseus', 'greeklibrary', 'eulogikon'];
    const changed = [];
    for (const n of names) if ((await (await fetch(`/assets/catalogue/${n}.txt`)).text()).includes('\r')) changed.push(n);
    const { rows } = await (await import('/js/catalogue.js')).search({ words: 'red house mystery', lib: 'standard' });
    return { changed, key: rows[0].key };
  });
  assert.deepEqual(lists, { changed: [], key: 'a-a-milne_the-red-house-mystery' });

  // a mark made just before the window closes is kept
  await app.page.evaluate(async (book) => {
    const store = await import('/js/store.js');
    store.putMarks(book, 1, [{ tool: 'pen', pts: [0.1, 0.1, 0.2, 0.2] }]);
  }, id);
  // (a shader that fails without a word from the compiler: the software renderer of a machine without a graphics card
  // gave way. A real mistake in one is explained, and counts)
  const gaveWay = /VALIDATE_STATUS false[\s\S]*Program Info Log:\s*$/;
  const wrong = app.errors.filter((e) => !/ranInline|inline script|404/.test(e) && !gaveWay.test(e));
  await app.close();
  assert.deepEqual(wrong, []);

  // the same file again, as Linux file managers name it: the book that is already there
  app = await start(FOLIO, pathToFileURL(one).href);
  assert.equal(await until('the PDF to open again', () => reading(app.page)), id);
  assert.equal(await app.page.evaluate(() => folio.metas.length), 2);
  assert.ok(await app.page.evaluate((b) => folio.metas.some((m) => m.id === b), other));
  assert.equal(await app.page.evaluate(async (b) => (await (await import('/js/store.js')).getMarks(b)).size, id), 1);
  if (process.env.FOLIO_SHOT) await app.page.screenshot({ path: process.env.FOLIO_SHOT });
  await app.close();
});

test('Platus UI: pt-BR, certificado, dobrar livro e remover livro', { timeout: 180000 }, async () => {
  const sample = path.join(dir, 'platus-ui.pdf');
  fs.writeFileSync(sample, pdf('Platus'));
  const app = await start(FOLIO, sample);
  await until('the PDF to open', () => reading(app.page));

  // Título e idioma pt-BR
  const head = await app.page.evaluate(() => ({ title: document.title, lang: document.documentElement.lang }));
  assert.deepEqual(head, { title: 'Platus', lang: 'pt-BR' });

  // Dobrar o livro (modo uma página) e desdobrar
  const foldState = await app.page.evaluate(() => {
    const btn = document.getElementById('rb-fold');
    btn.click();
    const folded = { solo: folio.reader.solo, pressed: btn.getAttribute('aria-pressed'), saved: localStorage.getItem('platus.folded') };
    btn.click();
    const open = { solo: folio.reader.solo, pressed: btn.getAttribute('aria-pressed'), saved: localStorage.getItem('platus.folded') };
    return { folded, open };
  });
  assert.deepEqual(foldState.folded, { solo: true, pressed: 'true', saved: '1' });
  assert.equal(foldState.open.pressed, 'false');
  assert.equal(foldState.open.saved, '0');

  // Aba Informações em Configurações com certificado de Marcos
  const cert = await app.page.evaluate(() => {
    document.getElementById('settings-btn').click();
    document.querySelector('[data-tab="info"]').click();
    const pane = document.querySelector('[data-pane="info"]');
    return { hidden: pane.hidden, text: pane.textContent };
  });
  assert.equal(cert.hidden, false);
  assert.match(cert.text, /Certificado de Autoria/);
  assert.match(cert.text, /Marcos/);
  assert.match(cert.text, /proclus381/);
  assert.match(cert.text, /GNU General Public License v3\.0/);

  // Botão visível "Remover livro" no painel Sobre este livro
  const removeBtn = await app.page.evaluate(() => {
    document.getElementById('details-btn').click();
    const btn = document.querySelector('[data-act="remove-top"]');
    return btn ? { text: btn.textContent.trim(), hidden: btn.hidden } : null;
  });
  assert.deepEqual(removeBtn, { text: 'Remover livro', hidden: false });

  await app.close();
});

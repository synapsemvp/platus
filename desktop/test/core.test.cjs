// Targeted regression checks for sw.js precache coverage, backup invariants, and servidor/gratuitos.mjs.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..', '..');

function walkJs(rel, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) walkJs(r, out);
    else if (r.endsWith('.js')) out.push(r);
  }
  return out;
}

test('sw.js FILES includes every js/**/*.js file and no dead paths', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const m = sw.match(/const FILES = (\[[\s\S]*?\]);/);
  assert.ok(m, 'sw.js must declare FILES');
  const listed = new Set(JSON.parse(m[1]));
  const missing = walkJs('js').filter((f) => !listed.has(f));
  assert.deepEqual(missing, [], `Missing JS files in sw.js: ${missing.join(', ')}`);
  const dead = [...listed].filter((f) => f !== './' && !fs.existsSync(path.join(ROOT, f)));
  assert.deepEqual(dead, [], `Missing files on disk listed in sw.js: ${dead.join(', ')}`);
});

test('servidor/gratuitos.mjs parses CSV, normalizes pre-1911 orthography, and guards routes', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'servidor', 'gratuitos.mjs')).href);
  assert.equal(mod.dobra('Memórias Posthumas de Braz Cubas'), mod.dobra('Memorias Postumas de Bras Cubas'));
  assert.equal(mod.autores('Assis, Machado de, 1839-1908'), 'Machado de Assis');

  const csv = 'Text#,Type,Issued,Title,Language,Authors,Bookshelves,LoCC\n55752,Text,2017-10-12,"Dom Casmurro",pt,"Assis, Machado de, 1839-1908","Novels",PQ\n';
  const idx = mod.lerIndice(csv);
  assert.equal(idx.length, 1);
  assert.equal(idx[0].id, 55752);
  assert.equal(mod.procurar(idx, 'Dom Casmurro', 'pt').total, 1);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'platus-grat-'));
  try {
    const handler = mod.rotasGratuitas(tmp);
    const falha = (status, erro) => Object.assign(new Error(erro), { status });
    const json = () => {};

    await assert.rejects(
      () => handler({ method: 'POST', headers: { 'x-folio': '1' } }, {}, new URL('app://folio/api/gratuitos'), { json, falha }),
      (e) => e.status === 405,
    );
    await assert.rejects(
      () => handler({ method: 'GET', headers: {} }, {}, new URL('app://folio/api/gratuitos'), { json, falha }),
      (e) => e.status === 403,
    );
    await assert.rejects(
      () => handler({ method: 'GET', headers: { 'x-folio': '1' } }, {}, new URL('app://folio/api/gratuitos/capa/../secret'), { json, falha }),
      (e) => e.status === 404,
    );
    assert.equal(await handler({ method: 'GET', headers: { 'x-folio': '1' } }, {}, new URL('app://folio/other'), { json, falha }), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

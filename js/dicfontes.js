// As fontes do dicionário e da enciclopédia diretamente no cliente (CORS): Wikcionário em português, Dicionário Aberto
// (Cândido de Figueiredo, 1913) e Wikipédia (PT e EN), com cache persistente local para que palavras já consultadas
// continuem funcionando mesmo sem conexão.

const WIKT_API = 'https://pt.wiktionary.org/w/api.php';
const ABERTO_API = 'https://api.dicionario-aberto.net/word/';
const CACHE_KEY = 'platus.dic.cache.v1';
const CACHE_MAX = 320;
const JUNTAS = 50;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodificar = (s) =>
  s
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (t, x, d, n) => (x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(+d) : ENT[n] ?? t))
    .replace(/[\u200b\u200e\u200f\u2060]/g, '');

const texto = (h) =>
  decodificar(h.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:)])/g, '$1')
    .trim();
const curto = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')} …` : s);

// ------------------------------------------------------------------ cache local (palavras já consultadas)
let memCache = null;
function carregarCache() {
  if (memCache) return memCache;
  memCache = new Map();
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    if (Array.isArray(raw)) for (const [k, v] of raw) memCache.set(k, v);
  } catch {
    /* sem cache prévio */
  }
  return memCache;
}
function salvarCache() {
  if (!memCache) return;
  while (memCache.size > CACHE_MAX) memCache.delete(memCache.keys().next().value);
  for (let tries = 0; tries < 2; tries++) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify([...memCache]));
      return;
    } catch {
      // Cota cheia: descarta os 25% mais antigos e tenta salvar novamente uma vez.
      const drop = Math.max(1, Math.ceil(memCache.size * 0.25));
      for (let i = 0; i < drop && memCache.size; i++) memCache.delete(memCache.keys().next().value);
    }
  }
}

// ------------------------------------------------------------------ Wikcionário (pt.wiktionary.org)
const CLASSE = /^(?:Substantivo|Adjetivo|Verbo|Advérbio|Pronome|Preposição|Conjunção|Interjeição|Numeral|Artigo|Contração|Locução|Expressão|Forma|Prefixo|Sufixo|Abreviatura|Sigla|Acrônimo)/i;

function limparWikt(h) {
  h = h.replace(/<style[\s\S]*?<\/style>|<link[^>]*>|<!--[\s\S]*?-->|<figure[\s\S]*?<\/figure>|<sup[^>]*class="[^"]*reference[\s\S]*?<\/sup>|<sup[^>]*>[\s\d]*<\/sup>/g, '');
  for (let era; era !== h; ) h = (era = h).replace(/<table(?:(?!<table)[\s\S])*?<\/table>/g, '');
  return h;
}

function lerListas(h) {
  const paras = [];
  const itens = [];
  let fundo = 0;
  let ol = false;
  let buf = '';
  let item = null;
  const larga = () => {
    const t = texto(buf);
    buf = '';
    if (!t) return;
    if (!fundo) paras.push(t);
    else if (fundo === 1 || !item) itens.push((item = { ol, texto: t, dentro: [] }));
    else item.dentro.push(t);
  };
  for (const [t, fim, tag] of h.matchAll(/<(\/?)(\w+)[^>]*>|[^<]+/g)) {
    if (/^(?:ol|ul|dl)$/.test(tag)) {
      larga();
      if (!fim && !fundo) ol = tag === 'ol';
      fundo = Math.max(0, fundo + (fim ? -1 : 1));
      if (!fundo) item = null;
    } else if (/^(?:li|dd|dt|p|div|br)$/.test(tag)) {
      larga();
      if (tag === 'li' && !fim && fundo === 1) item = null;
    } else buf += t;
  }
  larga();
  return { paras, itens };
}

export function lerVerbete(palavra, html) {
  const partes = limparWikt(html).split(/<div class="mw-heading mw-heading(\d)"><h\d[^>]*>([\s\S]*?)<\/h\d>\s*<\/div>/);
  const v = { palavra, classes: [], origem: '' };
  let pt = false;
  for (let i = 1; i < partes.length; i += 3) {
    const nivel = +partes[i];
    const nome = texto(partes[i + 1]);
    if (nivel === 1) {
      pt = /^Português/i.test(nome);
      continue;
    }
    if (!pt) continue;
    const { paras, itens } = lerListas(partes[i + 2]);
    if (/^Etimologia/i.test(nome) && !v.origem) v.origem = curto([...paras, ...itens.map((x) => x.texto)].join(' ').replace(/^[:*]\s*/, ''), 400);
    if (nivel !== 2 || !CLASSE.test(nome)) continue;
    const cab = paras.length && paras[0].length < 110 && (itens.length || paras.length > 1) ? paras.shift() : '';
    const daLista = itens.some((x) => x.ol) ? itens.filter((x) => x.ol) : itens;
    const sentidos = (daLista.length ? daLista : paras.map((t) => ({ texto: t, dentro: [] })))
      .map((x) => ({ texto: curto(x.texto.replace(/[;:]$/, ''), 1500), ...(x.dentro.length ? { exemplo: curto(x.dentro[0].replace(/\s*\((?:notícia|trecho|do livro|de )[^)]*\)\s*$/i, ''), 240) } : {}) }))
      .filter((s) => s.texto.length > 1 && s.texto.toLowerCase() !== palavra.toLowerCase());
    if (sentidos.length) v.classes.push({ classe: nome.replace(/[¹²³\d]/g, '').trim(), cab, sentidos: sentidos.slice(0, 8) });
  }
  return v.classes.length ? v : null;
}

/** De que palavra esta pode ser o plural ou o feminino, da mais para a menos provável. */
export function formas(p) {
  const w = p.toLowerCase();
  const out = [];
  const troca = (re, ...por) => re.test(w) && out.push(...por.map((x) => w.replace(re, x)));
  troca(/(?:ões|ães|ãos)$/, 'ão');
  troca(/ns$/, 'm');
  troca(/([aou])is$/, '$1l');
  troca(/éis$/, 'el');
  troca(/eis$/, 'il', 'el');
  troca(/is$/, 'il');
  troca(/([rzs])es$/, '$1', '$1e');
  troca(/s$/, '');
  if (/oras?$/.test(w)) out.push(w.replace(/as?$/, ''));
  if (/as?$/.test(w)) out.push(w.replace(/as?$/, 'o'));
  return [...new Set(out)].filter((x) => x.length > 1 && x !== w).slice(0, 4);
}

class Pausa extends Error {
  constructor(s) {
    super(`pausa de ${s}s`);
    this.espera = s;
  }
}
let livreWikt = 0;
let filaWikt = Promise.resolve();

async function pedidoWikt(dados) {
  const falta = Math.ceil((livreWikt - Date.now()) / 1000);
  if (falta > 0) throw new Pausa(falta);
  const r = await fetch(WIKT_API, {
    method: 'POST',
    body: new URLSearchParams({ origin: '*', format: 'json', formatversion: '2', ...dados }),
    signal: AbortSignal.timeout(18000),
  });
  if (r.status === 429 || r.status === 503) {
    const s = Math.min(120, Math.max(5, +r.headers.get('retry-after') || 30));
    livreWikt = Date.now() + s * 1000;
    throw new Pausa(s);
  }
  const j = await r.json();
  if (j.error) throw new Error(j.error.info);
  return j;
}

export function cortar(cru, titulo) {
  const pt = /(?:^|\n)=\s*(?:\{\{-pt-\}\}|Português)\s*=[^\n]*\n([\s\S]*?)(?=\n=[^=]|$)/i.exec(cru);
  if (!pt) return null;
  const partes = pt[1].split(/\n(?===[^=])/).map((p) => p.replace(/^\n+/, '').split(/\n===/)[0].trim());
  const fica = partes.filter((p) => {
    const m = /^==\s*(.+?)\s*==/.exec(p);
    return m && (CLASSE.test(m[1].replace(/^\{\{|['\[]/g, '')) || /etimologia/i.test(m[1]));
  });
  if (!fica.length) return null;
  const txt = fica.join('\n\n').replace(/\[\[(?:Imagem|Ficheiro|Arquivo|File|Image|Categoria|Category):(?:[^[\]]|\[\[[^\]]*\]\])*\]\]/gi, '').replace(/\{\{\s*PAGENAME\s*\}\}/g, titulo);
  const classes = fica.filter((p) => !/^==\s*(?:\{\{)?etim/i.test(p));
  const forma = classes.every((p) => /^==\s*Forma/i.test(p)) || classes.some((p) => /^==\s*Forma de adjetivo/i.test(p)) || (classes.length === 1 && (txt.match(/^#[^*:#]/gm) || []).length === 1 && /^#\s*(?:plural|feminino)/im.test(txt));
  const m = forma && (/\{\{aviso\.flexão\|([\p{L}-]+)/u.exec(txt) || /(?:\bverbo|(?:plural|feminino|masculino|diminutivo|aumentativo|superlativo|particípio|gerúndio|infinitivo)(?: \p{L}+)* d[eo])\W*(?:verbo\W*)?\[\[([\p{L}-]+)/iu.exec(txt));
  return { texto: txt, de: m ? m[1] || m[2] : null };
}

async function buscarCru(palavras, tem) {
  const falta = [...new Set(palavras)].filter((p) => !tem.has(p));
  for (let i = 0; i < falta.length; i += JUNTAS) {
    const lote = falta.slice(i, i + JUNTAS);
    const { query } = await pedidoWikt({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: lote.join('|') });
    const vai = new Map([...(query.normalized || []), ...(query.redirects || [])].map((x) => [x.from, x.to]));
    const paginas = new Map((query.pages || []).map((p) => [p.title, p.revisions ? p.revisions[0].slots.main.content : null]));
    for (const p of lote) {
      let t = p;
      for (let n = 0; n < 3 && vai.has(t); n++) t = vai.get(t);
      tem.set(p, paginas.get(t) ? cortar(paginas.get(t), t) : null);
    }
  }
}

async function procurarWikt(palavras) {
  const tem = new Map();
  const alts = new Map(palavras.map((p) => [p, [...new Set([p.toLowerCase(), ...formas(p)])].filter((x) => x !== p)]));
  await buscarCru([...palavras, ...[...alts.values()].flat()], tem);
  const quem = new Map(palavras.map((p) => [p, [p, ...alts.get(p)].find((x) => tem.get(x)) || null]));
  const de = (w) => (w && tem.get(w).de !== w ? tem.get(w).de : null);
  await buscarCru([...quem.values()].map(de).filter(Boolean), tem);
  const usa = [...new Set([...quem.values()].flatMap((w) => [w, de(w)]))].filter((w) => w && tem.get(w));
  const lidos = new Map();
  for (let i = 0; i < usa.length; i += 25) {
    const lote = usa.slice(i, i + 25);
    const text = lote.map((w, k) => `<div class="folio-${k}">\n=Português=\n${tem.get(w).texto}\n</div>`).join('\n');
    const j = await pedidoWikt({ action: 'parse', contentmodel: 'wikitext', prop: 'text', disableeditsection: '1', disablelimitreport: '1', disabletoc: '1', title: 'Platus', text });
    const partes = j.parse.text.split(/<div class="folio-(\d+)">/);
    for (let k = 1; k < partes.length; k += 2) lidos.set(lote[+partes[k]], lerVerbete(lote[+partes[k]], partes[k + 1]));
  }
  return new Map(
    palavras.map((p) => {
      const w = quem.get(p);
      const verbete = (w && lidos.get(w)) || null;
      return [p, { achou: !!verbete, verbete, base: (verbete && lidos.get(de(w))) || null }];
    }),
  );
}

const verbetesWikt = (palavras) => (filaWikt = filaWikt.catch(() => {}).then(() => procurarWikt(palavras)));

// ------------------------------------------------------------------ Dicionário Aberto (1913)
const CLASSES_1913 = [
  [/^m\. e f\.?$/i, 'Substantivo de dois gêneros'],
  [/^m\. pl\.?$/i, 'Substantivo masculino plural'],
  [/^f\. pl\.?$/i, 'Substantivo feminino plural'],
  [/^m\.?$/i, 'Substantivo masculino'],
  [/^f\.?$/i, 'Substantivo feminino'],
  [/^adj\. m\. e f\.?$/i, 'Adjetivo'],
  [/^adj\.?$/i, 'Adjetivo'],
  [/^adv\.?$/i, 'Advérbio'],
  [/^prep\.?$/i, 'Preposição'],
  [/^conj\.?$/i, 'Conjunção'],
  [/^interj\.?$/i, 'Interjeição'],
  [/^pron\.?/i, 'Pronome'],
  [/^v\. t\. e i\.?$/i, 'Verbo transitivo e intransitivo'],
  [/^v\. i\. e p\.?$/i, 'Verbo intransitivo e pronominal'],
  [/^v\. t\.?$/i, 'Verbo transitivo'],
  [/^v\. i\.?$/i, 'Verbo intransitivo'],
  [/^v\. p\.?$/i, 'Verbo pronominal'],
];
const USOS = { 'prov.': 'provincianismo', 'ant.': 'antigo', 'bras.': 'Brasil', 'des.': 'desusado', 'fig.': 'figurado', 'ext.': 'por extensão', 'pop.': 'popular', 'gír.': 'gíria', 'poét.': 'poético', 'fam.': 'familiar', 'náut.': 'náutica', 'mil.': 'militar', 'bot.': 'botânica', 'zool.': 'zoologia', 'med.': 'medicina', 'jur.': 'direito', 'mús.': 'música' };
const limpo1913 = (s) => decodificar(s.replace(/<[^>]+>/g, '')).replace(/_/g, '').replace(/\s+/g, ' ').trim();
const dentro = (x, tag) => [...x.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]);

export function lerAberto(palavra, entradas) {
  const v = { palavra, classes: [], origem: '' };
  for (const xml of entradas) {
    let classe = '';
    for (const s of dentro(xml, 'sense')) {
      const g = limpo1913(dentro(s, 'gramGrp')[0] || '').replace(/\s+/g, ' ');
      if (g) classe = (CLASSES_1913.find(([re]) => re.test(g)) || [0, g])[1];
      const usos = dentro(s, 'usg').map(limpo1913).map((u) => USOS[u.toLowerCase()] || u);
      const sentidos = [];
      for (const linha of (dentro(s, 'def')[0] || '').split(/\r?\n/)) {
        const t = limpo1913(linha);
        if (!t) continue;
        if (/^\((?:Cast|Do |Da |De |Lat|Fr|It|Cp|Cf|Or|Por |B\. ?lat)/.test(t)) {
          v.origem ||= t.replace(/^\(|\)$/g, '');
          continue;
        }
        const ex = /^([^_]{2,}?):\s*(?:<[^>]+>|«)*_(.+)_/.exec(linha.trim());
        sentidos.push(ex ? { texto: limpo1913(ex[1]), exemplo: limpo1913(ex[2]).replace(/[.»]+$/, '') } : { texto: t });
      }
      if (!sentidos.length) continue;
      if (usos.length) sentidos[0].texto = `(${usos.join(', ')}) ${sentidos[0].texto}`;
      const ultima = v.classes[v.classes.length - 1];
      if (ultima && ultima.classe === classe) ultima.sentidos.push(...sentidos);
      else v.classes.push({ classe: classe || 'Acepcão', cab: '', sentidos });
    }
    const et = limpo1913(dentro(xml, 'etym')[0] || '').replace(/^\(|\)$/g, '');
    if (et) v.origem ||= et;
  }
  for (const c of v.classes) c.sentidos = c.sentidos.slice(0, 14);
  return v.classes.length ? v : null;
}

async function umaAberto(w) {
  const r = await fetch(ABERTO_API + encodeURIComponent(w), { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Dicionário Aberto: ${r.status}`);
  const l = await r.json();
  return Array.isArray(l) && l.length ? lerAberto(w, l.filter((x) => !x.deleted && x.xml).map((x) => x.xml)) : null;
}

async function abertos(candidatas) {
  const out = new Map();
  const fila = [...candidatas];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let it; (it = fila.shift()); ) {
        const [palavra, lista] = it;
        try {
          let v = null;
          for (const f of lista) if ((v = await umaAberto(f))) break;
          out.set(palavra, v);
        } catch {
          out.set(palavra, undefined);
        }
      }
    }),
  );
  return out;
}

/** Consulta uma lista de palavras no Wikcionário + Dicionário Aberto (com cache offline). */
export async function consultarDicionario(palavras) {
  const cache = carregarCache();
  const falta = palavras.filter((p) => !cache.has(p.toLowerCase()));
  if (falta.length) {
    let wikt = null;
    let pausa = 0;
    let foraWikt = false;
    try {
      wikt = await verbetesWikt(falta);
    } catch (e) {
      if (e.espera) pausa = e.espera;
      else foraWikt = true;
    }
    const cands = new Map(
      falta.map((p) => {
        const w = wikt && wikt.get(p);
        const lista = [...new Set([p.toLowerCase(), ...(w && w.verbete ? [w.verbete.palavra.toLowerCase()] : []), ...(w && w.base ? [w.base.palavra.toLowerCase()] : []), ...formas(p)])];
        return [p, lista];
      }),
    );
    const ab = await abertos(cands);
    let salvou = false;
    for (const p of falta) {
      const w = wikt && wikt.get(p);
      const aberto = ab.get(p) || null;
      if (pausa && !aberto) continue;
      if (foraWikt && ab.get(p) === undefined) continue;
      const item = { achou: !!(w && w.achou), verbete: (w && w.verbete) || null, base: (w && w.base) || null, aberto };
      cache.set(p.toLowerCase(), item);
      salvou = true;
    }
    if (salvou) salvarCache();
    return palavras.map((p) => {
      const hit = cache.get(p.toLowerCase());
      if (hit) return hit;
      if (pausa) return { achou: false, espera: pausa };
      return { achou: false, fora: true };
    });
  }
  return palavras.map((p) => cache.get(p.toLowerCase()));
}

// ------------------------------------------------------------------ Wikipédia (pt / en)
const MAX_ARTIGO = 60000;
const FORA = /\b(?:reference|reflist|mw-references-wrap|references|navbox|metadata|infobox|sidebar|gallery|noprint|mw-editsection|mw-empty-elt|toc|thumb|printfooter|catlinks|stub|ambox|coordinates|geo-nondefault|sistersitebox|portal|mw-cite-backlink|haudio|IPA-audio)\b/;
const TIRA = new Set(['table', 'style', 'script', 'figure', 'math', 'svg', 'audio', 'video', 'noscript']);
const VAZIAS = new Set(['br', 'img', 'hr', 'link', 'meta', 'input', 'wbr', 'source', 'track']);
const FIM = /^(?:Referências|Referência|Notas|Notas e referências|Bibliografia|Ligações externas|Ver também|Leitura adicional|Leituras? recomendadas?|Fontes|References|Notes|Footnotes|Notes and references|Bibliography|Sources|Citations|External links|See also|Further reading|Works cited)$/i;

const solto = (s) => decodificar(s).replace(/\u00a0/g, ' ');
const atr = (t, n) => solto((new RegExp(`\\s${n}="([^"]*)"`).exec(t) || [])[1] || '');

export function lerArtigo(html) {
  const out = [];
  const abertos = [];
  let trechos = [];
  let pula = 0;
  let calado = false;
  let titulo = 0;
  let li = 0;
  let nota = 0;
  let total = 0;
  let cortado = false;
  const larga = () => {
    const r = [];
    for (const t of trechos) {
      const u = r[r.length - 1];
      if (u && u.l === t.l && u.i === t.i && u.b === t.b) u.s += t.s;
      else r.push({ ...t });
    }
    trechos = [];
    for (const t of r) t.s = t.s.replace(/\s+/g, ' ');
    if (r.length) r[0].s = r[0].s.trimStart();
    const inteiro = r.map((t) => t.s).join('').trim();
    if (!inteiro || calado || cortado) return;
    if (total > MAX_ARTIGO) return void (cortado = true);
    total += inteiro.length;
    out.push({ ...(li && { li }), ...(nota && { nota: 1 }), r: r.filter((t) => t.s).map(({ s, l, i, b }) => ({ s, ...(l && { l }), ...(i && { i: 1 }), ...(b && { b: 1 }) })) });
  };
  for (const [t, fim, nome] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*>|[^<]+|</g)) {
    const tag = nome && nome.toLowerCase();
    if (!tag) {
      if (pula) continue;
      const cima = (k) => abertos.some((x) => x[k]);
      const a = abertos.findLast((x) => x.l);
      trechos.push({ s: solto(t), l: a && a.l, i: cima('i'), b: cima('b') });
      continue;
    }
    if (VAZIAS.has(tag)) {
      if (tag === 'img' && /mwe-math-fallback/.test(t) && pula <= 1) trechos.push({ s: atr(t, 'alt').replace(/^\{\\(?:displaystyle|textstyle)\s*|\}$/g, '') });
      if (tag === 'br' && !pula) trechos.push({ s: ' ' });
      continue;
    }
    if (!fim) {
      if (/\/>$/.test(t)) continue;
      const classe = atr(t, 'class');
      const x = { tag };
      if (pula || TIRA.has(tag) || FORA.test(classe) || /display:\s*none/.test(atr(t, 'style'))) {
        x.pula = 1;
        pula++;
      } else if (/^h[1-6]$/.test(tag)) {
        larga();
        titulo = +tag[1];
      } else if (/^(?:p|div|blockquote|dl|dd|dt)$/.test(tag)) larga();
      else if (/^[uo]l$/.test(tag)) {
        larga();
        x.lista = 1;
        li++;
      } else if (tag === 'li') larga();
      else if (tag === 'a') {
        const alvo = atr(t, 'title');
        if (/href="\/wiki\/[^":]+"/.test(t) && alvo && !/\bnew\b/.test(classe)) x.l = alvo;
      } else if (tag === 'i' || tag === 'em') x.i = 1;
      else if (tag === 'b' || tag === 'strong') x.b = 1;
      if (/\bhatnote\b/.test(classe) && !x.pula) {
        larga();
        x.nota = 1;
        nota++;
      }
      abertos.push(x);
      continue;
    }
    const k = abertos.findLastIndex((x) => x.tag === tag);
    if (k < 0) continue;
    if (!pula && /^(?:p|div|li|blockquote|dl|dd|dt|ul|ol)$/.test(tag)) larga();
    if (!pula && /^h[1-6]$/.test(tag)) {
      const s = trechos.map((x) => x.s).join('').replace(/\s+/g, ' ').trim();
      trechos = [];
      if (titulo <= 2) calado = FIM.test(s);
      if (s && !calado && !cortado && !FIM.test(s)) out.push({ h: titulo, s });
      titulo = 0;
    }
    for (const x of abertos.splice(k)) {
      if (x.pula) pula--;
      if (x.lista) li--;
      if (x.nota) nota--;
    }
  }
  larga();
  const partes = out.filter((x, n) => !x.h || (out[n + 1] && (!out[n + 1].h || out[n + 1].h > x.h)));
  return { partes, cortado };
}

let livreWiki = 0;
async function apiWiki(lingua, dados) {
  const falta = Math.ceil((livreWiki - Date.now()) / 1000);
  if (falta > 0) throw Object.assign(new Error('Wikipédia pediu pausa'), { espera: falta });
  const l = lingua === 'en' ? 'en' : 'pt';
  const r = await fetch(`https://${l}.wikipedia.org/w/api.php?${new URLSearchParams({ origin: '*', format: 'json', formatversion: '2', ...dados })}`, { signal: AbortSignal.timeout(18000) });
  if (r.status === 429 || r.status === 503) {
    const s = Math.min(120, Math.max(5, +r.headers.get('retry-after') || 30));
    livreWiki = Date.now() + s * 1000;
    throw Object.assign(new Error('Wikipédia pediu pausa'), { espera: s });
  }
  const j = await r.json();
  if (j.error) throw new Error(j.error.info);
  return j;
}

function nomesArtigo(t) {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const baixo = t.toLowerCase();
  const cada = baixo.replace(/(^|[\s-])(\p{L})(?=\p{L}{3}|\p{L}\b(?!\s))/gu, (m, a, b) => a + b.toUpperCase());
  return [...new Set([cap(t), cap(baixo), cap(cada)])];
}

export async function consultarArtigo(termo, lingua, exato = false) {
  try {
    const tenta = exato ? [termo] : nomesArtigo(termo);
    const { query } = await apiWiki(lingua, { action: 'query', titles: tenta.join('|'), redirects: '1', prop: 'info|pageimages', inprop: 'url', piprop: 'thumbnail', pithumbsize: '640' });
    const vai = new Map([...(query.normalized || []), ...(query.redirects || [])].map((x) => [x.from, x.to]));
    const ha = new Map((query.pages || []).filter((p) => !p.missing && !p.invalid && p.ns === 0).map((p) => [p.title, p]));
    let p = null;
    for (const t0 of tenta) {
      let t = t0;
      for (let n = 0; n < 3 && vai.has(t); n++) t = vai.get(t);
      if ((p = ha.get(t))) break;
    }
    if (!p) {
      const r = await apiWiki(lingua, { action: 'query', list: 'search', srsearch: termo, srlimit: '8', srprop: 'snippet' });
      return { achou: false, parecidas: (r.query.search || []).map((x) => ({ titulo: x.title, trecho: solto(x.snippet.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() })) };
    }
    const { parse } = await apiWiki(lingua, { action: 'parse', pageid: String(p.pageid), prop: 'text', disableeditsection: '1', disabletoc: '1', disablelimitreport: '1' });
    const f = p.thumbnail;
    return { achou: true, lingua, titulo: p.title, url: p.canonicalurl, ...lerArtigo(parse.text), ...(f && f.width > 90 && { figura: { url: f.source, w: f.width, h: f.height } }) };
  } catch (e) {
    if (e.espera) return { achou: false, espera: e.espera };
    return { achou: false, fora: true };
  }
}

export async function baixarFigura(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !/^(?:upload|thumb)\.wikimedia\.org$/.test(u.hostname)) throw new Error('origem inválida');
  const r = await fetch(u, { signal: AbortSignal.timeout(18000) });
  if (!r.ok) throw new Error(`figura: ${r.status}`);
  return r.blob();
}

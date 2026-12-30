// O dicionário, do lado de quem lê: apanha as palavras, busca os verbetes, põe o segundo livro na mesa (dicionario3d.js) com
// eles impressos em sequência (dicpaginas.js), e faz a vista andar até caberem as duas páginas: a do livro e a dele.
import { baixarFigura, consultarArtigo, consultarDicionario } from './dicfontes.js';
import { LivroDic } from './dicionario3d.js';
import { desenhar, impressaEm, inicial, lista, lugarDa, paginar, palavraEm, preparar } from './dicpaginas.js';
import { ICON } from './icons.js';
import { boxes, letterAt, wordAt } from './text.js';
import { canvasTexture } from './textures.js';
import { esc } from './ui-common.js';

const MUITAS = 60; // palavras de uma vez
const JUNTAS = 25; // por pedido
const TERMO = 90; // letras do que se procura na Wikipédia
const PALAVRA = /\p{L}[\p{L}\p{M}]*(?:[-’'][\p{L}\p{M}]+)*/gu;

/** Uma figura como sairia impressa num livro: em cinza quente, sobre branco. */
async function gravura(blob) {
  const im = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(im, 0, 0);
  im.close();
  const d = x.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    p[i] = 34 + l * 0.867;
    p[i + 1] = 28 + l * 0.89;
    p[i + 2] = 24 + l * 0.906;
  }
  x.putImageData(d, 0, 0);
  return c;
}

export class DicUI {
  initDic() {
    this.dic = null; // { verbetes, pags, k, lado, pilha, frase, page, tex }
    const el = (this.dicBarra = document.createElement('div'));
    el.id = 'dic-barra';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Dicionário');
    el.hidden = true;
    const bt = (act, icon, nome) => `<button type="button" class="ib" data-act="${act}" aria-label="${nome}" title="${nome}">${ICON[icon]}</button>`;
    el.innerHTML = `${bt('menos', 'left', 'Página anterior do dicionário')}<span class="n"></span>${bt('mais', 'right', 'Próxima página do dicionário')}${bt('volta', 'undo', 'Voltar às palavras anteriores')}<button type="button" class="outro" data-act="troca"></button>${bt('fora', 'fora', 'Abrir na Wikipédia')}${bt('buscar', 'loupe', 'Buscar no livro')}${bt('fechar', 'close', 'Fechar o dicionário')}<div class="lido" aria-live="polite"></div>`;
    document.body.append(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || !this.dic) return;
      const { act } = b.dataset;
      if (act === 'fechar') this.fecharDicionario();
      else if (act === 'mais' || act === 'menos') this.folhearDic(act === 'mais' ? 1 : -1);
      else if (act === 'volta') this.voltarDic();
      else if (act === 'troca') this.trocarFonte();
      else if (act === 'fora' && this.dic.artigo) window.open(this.dic.artigo.url, '_blank', 'noopener');
      else if (act === 'buscar') this.doDicionario('buscar');
    });
    window.addEventListener('resize', () => {
      clearTimeout(this._dicT);
      if (this.dic) this._dicT = setTimeout(() => this.dic && this.reporDic(), 250);
    });
  }

  /** As palavras que começam na letra a da página (até b): uma, ou várias em sequência. */
  async openDicionario(texto, page, a, b = a + texto.length, wiki = false) {
    const r = this.app.reader;
    if (!r.isOpen || r.phase !== 'reading') return;
    const vistas = new Set();
    let palavras = (texto.match(PALAVRA) || []).filter((w) => !vistas.has(w.toLowerCase()) && vistas.add(w.toLowerCase()));
    if (!palavras.length) return;
    if (palavras.length > MUITAS) {
      palavras = palavras.slice(0, MUITAS);
      this.toast(`O dicionário abriu com as primeiras ${MUITAS} palavras`, 3500);
    }
    this.closePanel();
    if (this.fecharCartela) this.fecharCartela(true);
    const frase = palavras.length === 1 ? this.fraseDe(page, a) : '';
    await preparar();
    if (!r.isOpen) return;
    r.palavra = { page, a, b };
    if (r.zoomed) r.home();
    r.pintar();
    const sobre = window.innerWidth < 700 || r.solo;
    const direita = !!r.sideWith(page);
    // a página dele que encosta na da palavra (por cima do livro: a do mesmo lado)
    const lado = sobre ? (direita ? 0 : 1) : direita ? 1 : 0;
    const L = (this.livroDic ||= new LivroDic(this.app));
    this.app.livroDic = L;
    const fica = this.dic && L.aberto && !L.fim && this.dic.lado === lado && this.dic.sobre === sobre;
    this.dic = { ...(fica ? this.dic : { tex: null }), lado, sobre, page, pilha: [] };
    if (!fica) {
      L.fechar(true);
      L.abrir({ lado, sobre, y: this.alturaNaPagina(page, a, b), letra: lugarDa(inicial(palavras[0])) });
      this.andarDic();
    }
    document.body.dataset.dic = '';
    this.dicBarra.hidden = false;
    const termo = texto
      .replace(/[-\u00ad¬]\n(?=\p{Ll})/gu, '')
      .replace(/\u00ad/g, '')
      .replace(/\s+/g, ' ')
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, '')
      .slice(0, TERMO);
    this.consultar({ palavras, frase, termo, wiki }, !fica);
  }

  /** A frase que cerca a letra `a` na página `page`. */
  fraseDe(page, a) {
    const s = (this.app.reader.text && this.app.reader.text.pages[page - 1]) || '';
    if (!s) return '';
    let i = Math.max(0, a - 220);
    let j = Math.min(s.length, a + 220);
    const antes = s.slice(i, a);
    const p0 = Math.max(antes.lastIndexOf('. '), antes.lastIndexOf('! '), antes.lastIndexOf('? '), antes.lastIndexOf('\n\n'));
    if (p0 >= 0) i += p0 + 2;
    const depois = s.slice(a, j);
    const m = /[.!?](?:\s|$)|\n\n/.exec(depois);
    if (m) j = a + m.index + 1;
    return s.slice(i, j).replace(/\s+/g, ' ').trim();
  }

  /** A altura de umas palavras na página, em cm a partir do meio. */
  alturaNaPagina(page, a, b) {
    const { d, text } = this.app.reader;
    const t = text.words(page);
    const cs = t ? boxes(t, a, b) : [];
    return cs.length ? (0.5 - Math.max(...cs.map((c) => c.y1))) * d.Hp : 0;
  }

  /** A vista anda: as duas páginas lado a lado, ou a palavra no alto e o dicionário embaixo dela. */
  andarDic() {
    const { app, dic, livroDic: L } = this;
    const { d } = app.reader;
    const { page, a, b } = app.reader.palavra;
    const barra = this.dicBarra.style;
    if (dic.sobre) {
      const [, y] = L.naTela(0, this.alturaNaPagina(page, a, b), d.tp / 2);
      app.desviar(0, Math.min(0, Math.round(0.27 * app.height - y)));
      barra.left = '50%';
      return;
    }
    const s = dic.lado ? 1 : -1;
    const [x] = L.naTela(s * (Math.abs(L.lugar.x) - L.largo - 0.55), 0, 0);
    const dx = Math.round(app.width / 2 - x);
    app.desviar(dx, 0);
    const [m] = L.naTela(L.lugar.x - s * (L.d.Wp / 2), 0, 1);
    barra.left = `${Math.round(m + dx)}px`;
  }

  /** O tamanho da tela mudou. */
  reporDic() {
    const { palavra } = this.app.reader;
    if (!palavra || !this.dic) return;
    const { agora, page } = this.dic;
    this.fecharDicionario(true);
    this.app.desviar(0, 0, true);
    this.openDicionario(agora.termo || agora.palavras.join(' '), page, palavra.a, palavra.b, agora.wiki);
  }

  // ------------------------------------------------------------------ os verbetes
  /** { palavras, frase }: o dicionário vai até elas, e as imprime conforme chegam. */
  consultar(q, chegando = false) {
    const { dic } = this;
    dic.agora = q;
    dic.artigo = null;
    if (q.wiki) return this.consultarWiki(q, chegando);
    const vivo = () => this.dic && this.dic.agora === q;
    const L = this.livroDic;
    const antes = dic.tex;
    dic.verbetes = q.palavras.map((palavra) => ({ palavra, aviso: 'Consultando…' }));
    dic.k = 0;
    this.listaDic(inicial(q.palavras[0]));
    this.imprimir();
    L.procurar(lugarDa(inicial(q.palavras[0])), chegando ? 7 : 5, chegando ? null : antes);
    if (chegando && L.fila.length) L.fila[0].em += 0.38; // (já perto da mesa)
    const mudou = () => {
      if (!vivo() || dic.espera) return;
      dic.espera = setTimeout(() => {
        dic.espera = 0;
        if (vivo()) this.imprimir();
      }, 90);
    };
    const buscar = async (quais, outra = 0) => {
      for (let i = 0; i < quais.length && vivo(); i += JUNTAS) {
        const lote = quais.slice(i, i + JUNTAS);
        let res;
        try {
          res = await consultarDicionario(lote.map((n) => q.palavras[n]));
        } catch {
          res = lote.map(() => ({ fora: true }));
        }
        if (!vivo()) return;
        const { espera = 0 } = res.find((r) => r.espera) || {};
        const volta = espera && outra < 3;
        const fora = volta ? `O Wikcionário pediu uma pausa. Tentando de novo em ${espera} s.` : 'Não foi possível alcançar os dicionários agora.';
        lote.forEach((n, k) => {
          const { achou, verbete, base, aviso, aberto } = res[k];
          const palavra = q.palavras[n];
          dic.verbetes[n] = {
            ...(achou ? verbete : { palavra, aviso: aviso || (res[k].fora ? fora : aberto ? '' : 'Os dicionários não têm esta palavra. A Wikipédia talvez tenha.') }),
            aberto,
            livro: this.noLivro(palavra, !achou && !aberto, q),
            mais: base,
          };
        });
        mudou();
        if (volta) return void setTimeout(() => vivo() && buscar([...lote.filter((n, k) => res[k].espera), ...quais.slice(i + JUNTAS)], outra + 1), espera * 1000 + 400);
      }
    };
    buscar(q.palavras.map((_, n) => n));
  }

  /** Onde o próprio livro fala da palavra: uma nota que a explica e, se mais ninguém a conhece, onde ela também aparece. */
  noLivro(palavra, todos, q) {
    const r = this.app.reader;
    const { text } = r;
    if (!text || !text.pages || q.palavras.length > 3 || palavra.length < 4) return null;
    const achados = [];
    for (const h of text.find(palavra, 60)) {
      const s = text.pages[h.n - 1];
      if (/[\p{L}\p{N}]/u.test(s[h.a - 1] || '') || /[\p{L}\p{N}]/u.test(s[h.b] || '')) continue;
      const linha = s.slice(s.lastIndexOf('\n', h.a - 1) + 1, h.a);
      const resto = s.slice(h.b, h.b + 90).replace(/\s+/g, ' ');
      const cabeca = /^[^\p{L}]*$/u.test(linha) || /[.:;»”)\]\d*†]\s*$/u.test(linha) || /\b(?:p[aá]g?j?|p|v)\.?\s*\d+\W*$/iu.test(linha);
      const nota = cabeca && /^(?:\s*[.,:;]?\s*[—–]|\s*:|\s*=|\s+-\s|[.,]?\s*(?:\(|[«“"])?(?:nome (?:que|dad)|significa|quer dizer|isto é|é o nome|chama-se|chamavam))/iu.test(resto);
      achados.push({ ...h, nota });
    }
    const notas = achados.filter((h) => h.nota).slice(0, 2);
    const { page, a } = r.palavra || {};
    const usa = notas.length ? notas : todos ? achados.filter((h) => !(h.n === page && h.a === a)).slice(0, 4) : [];
    if (!usa.length) return null;
    return usa.map((h) => {
      const [antes, p, depois] = text.around(h, h.nota ? 520 : 110);
      let ate = depois;
      if (h.nota) {
        const m = /[.»;)]\s+(?=(?:p(?:[aá][gj]s?)?\.?\s*\d+|\[?\d+\]?[.)])\s)/iu.exec(depois);
        if (m) ate = depois.slice(0, m.index + 1);
        else if (depois.length > 470) ate = depois.replace(/^([\s\S]{60,}[.»;])\s[\s\S]*$/u, '$1');
      }
      return { antes: h.nota ? '' : `… ${antes.trim()}`, palavra: p, depois: h.nota ? ate : `${ate} …`, n: h.n, nome: r.pageName(h.n), nota: h.nota };
    });
  }

  // ------------------------------------------------------------------ a enciclopédia
  /** A língua em que o livro está: a da Wikipédia em que se procura primeiro. */
  linguaDoLivro() {
    const { meta, text } = this.app.reader;
    const l = (meta.text && meta.text.lang) || '';
    if (/^(?:pt|en)/.test(l)) return l.slice(0, 2);
    const s = ((text && text.pages) || []).filter(Boolean).slice(0, 60).join(' ').slice(0, 60000).toLowerCase();
    const conta = (re) => (s.match(re) || []).length;
    const pt = conta(/\b(?:que|não|uma|para|com|os|dos|ele)\b/g);
    const en = conta(/\b(?:the|and|of|to|was|that|with|he)\b/g);
    return pt + en > 20 ? (pt >= en ? 'pt' : 'en') : 'pt';
  }

  /** Um artigo da Wikipédia nas mesmas páginas. q: { wiki, termo, exato, lingua, palavras }. */
  async consultarWiki(q, chegando, outra = 0) {
    const { dic, livroDic: L } = this;
    const vivo = () => this.dic && this.dic.agora === q;
    const antes = dic.tex;
    const termo = q.termo || q.palavras.join(' ');
    dic.verbetes = [{ artigo: { titulo: termo, aviso: 'Consultando…' } }];
    dic.k = 0;
    this.listaDic(inicial(termo));
    this.imprimir();
    if (!outra) L.procurar(lugarDa(inicial(termo)), chegando ? 7 : 5, chegando ? null : antes);
    if (chegando && L.fila.length) L.fila[0].em += 0.38;
    let lingua = q.lingua || this.linguaDoLivro();
    let r = await consultarArtigo(termo, lingua, q.exato);
    if (vivo() && !r.achou && !r.fora && !r.espera && !q.exato) {
      const alt = lingua === 'pt' ? 'en' : 'pt';
      const s = await consultarArtigo(termo, alt, false);
      if (s.achou || (!(r.parecidas || []).length && (s.parecidas || []).length)) [r, lingua] = [s, alt];
    }
    if (!vivo()) return;
    if (r.espera && outra < 3) {
      dic.verbetes = [{ artigo: { titulo: termo, aviso: `A Wikipédia pediu uma pausa. Tentando de novo em ${r.espera} s.` } }];
      this.imprimir();
      setTimeout(() => vivo() && this.consultarWiki(q, false, outra + 1), r.espera * 1000 + 400);
      return;
    }
    q.lingua = lingua;
    if (r.achou) dic.artigo = r;
    else r = { titulo: termo, parecidas: r.parecidas, aviso: r.aviso || (r.fora ? 'Não foi possível alcançar a Wikipédia agora.' : (r.parecidas || []).length ? 'Nenhum artigo tem este nome. Estes falam disso:' : 'A Wikipédia não tem nada sobre isso.') };
    dic.verbetes = [{ artigo: r }];
    this.imprimir();
    if (!r.figura || !r.figura.url) return;
    try {
      const b = await baixarFigura(r.figura.url);
      const tela = await gravura(b);
      if (!vivo()) return;
      r.figura.tela = tela;
      this.imprimir();
    } catch {
      if (!vivo()) return;
      delete r.figura;
      this.imprimir();
    }
  }

  /** Do dicionário para a enciclopédia, e de volta, com a mesma palavra. */
  trocarFonte() {
    const { agora: q } = this.dic;
    const termo = q.termo || q.palavras.join(' ');
    const vistas = new Set();
    const par = q.par || { wiki: !q.wiki, termo, frase: q.frase || '', palavras: q.wiki && !q.palavras.length ? (termo.match(PALAVRA) || [termo]).filter((w) => !vistas.has(w.toLowerCase()) && vistas.add(w.toLowerCase())) : q.palavras };
    par.par = q;
    this.consultar(par);
  }

  voltarDic() {
    const q = this.dic.pilha.pop();
    if (q) this.consultar(q);
  }

  /** Nitidez: os pontos que um cm da página ocupa na tela, com folga. */
  get porCmDic() {
    const max = this.app.liteMode ? 88 : 130;
    return Math.min(max, Math.max(60, this.livroDic.porCm * Math.min(2.5, window.devicePixelRatio || 1) * 1.2));
  }

  /** As palavras do livro que se lê, em ordem: o que há nas outras páginas do dicionário. */
  listaDic(letra) {
    const { text, meta } = this.app.reader;
    if (!this.dicPalavras || this.dicPalavras.id !== meta.id || this.dicPalavras.feitas < text.done) {
      const set = new Set();
      for (const p of text.pages) for (const w of (p || '').match(/(?<![\p{L}\p{M}])\p{Ll}[\p{Ll}\p{M}]{3,}(?!\p{L})/gu) || []) set.add(w);
      const l = [...set].sort((a, b) => a.localeCompare(b, 'pt'));
      this.dicPalavras = { id: meta.id, feitas: text.done, l };
    }
    const { d, lado } = this.livroDic;
    const c = lista(this.dicPalavras.l, letra, d.Wp, d.Hp, { esquerda: lado === 0, porCm: Math.min(70, this.porCmDic) });
    if (this.dic.lista) this.jogar(this.dic.lista);
    this.dic.lista = canvasTexture(c, { aniso: this.app.maxAniso });
  }

  /** Uma textura que já não se vê (depois que as folhas no ar a soltarem). */
  jogar(tex) {
    setTimeout(() => tex.dispose(), 2500);
  }

  imprimir() {
    const { dic, livroDic: L } = this;
    const { d } = L;
    const { verbetes } = dic;
    const todos = verbetes.flatMap((v) => (v.mais ? [v, v.mais] : [v]));
    dic.credito = dic.agora.wiki
      ? 'Wikipédia, CC BY-SA'
      : verbetes.some((v) => v.aberto)
      ? verbetes.some((v) => v.classes)
        ? 'Wikcionário e Dicionário Aberto, CC BY-SA'
        : 'Dicionário Aberto, CC BY-SA'
      : 'Wikcionário, CC BY-SA';
    dic.pags = paginar(todos, d.Wp, d.Hp);
    dic.k = Math.min(dic.k, dic.pags.length - 1);
    const antes = dic.tex;
    dic.tex = this.paginaDic(dic.k);
    L.mostrar(dic.tex, dic.lista);
    if (antes) this.jogar(antes);
    this.syncDic();
    this.dicBarra.querySelector('.lido').innerHTML = todos
      .map((v) =>
        v.artigo
          ? `<h2>${esc(v.artigo.titulo)}</h2>${v.artigo.aviso ? `<p>${esc(v.artigo.aviso)}</p>` : ''}${(v.artigo.partes || [])
              .slice(0, 12)
              .map((p) => (p.h ? `<h3>${esc(p.s)}</h3>` : `<p>${esc(p.r.map((t) => t.s).join(''))}</p>`))
              .join('')}`
          : `<h2>${esc(v.palavra)}</h2>${v.aviso ? `<p>${esc(v.aviso)}</p>` : ''}${(v.livro || []).map((t) => `<p>${esc(`${t.antes} ${t.palavra}${t.depois}`)}</p>`).join('')}${[...(v.classes || []), ...((v.aberto && v.aberto.classes) || [])]
              .map((c) => `<h3>${esc(c.classe)}</h3><ol>${c.sentidos.map((s) => `<li>${esc(s.texto)}</li>`).join('')}</ol>`)
              .join('')}`,
      )
      .join('');
  }

  paginaDic(k) {
    const { d, lado } = this.livroDic;
    return canvasTexture(desenhar(this.dic.pags[k], d.Wp, d.Hp, { esquerda: lado === 1, porCm: this.porCmDic, fonte: this.dic.credito }), { aniso: this.app.maxAniso });
  }

  syncDic() {
    const { k, pags, pilha } = this.dic;
    const b = (a) => this.dicBarra.querySelector(`[data-act="${a}"]`);
    b('menos').hidden = b('mais').hidden = pags.length < 2;
    b('menos').disabled = !k;
    b('mais').disabled = k >= pags.length - 1;
    b('volta').hidden = !pilha.length;
    const { wiki } = this.dic.agora;
    b('troca').textContent = wiki ? 'Dicionário' : 'Wikipédia';
    b('troca').title = wiki ? 'A mesma palavra no dicionário' : 'A mesma palavra na Wikipédia';
    b('fora').hidden = !this.dic.artigo;
    b('buscar').hidden = !!this.dic.artigo;
    this.dicBarra.querySelector('.n').textContent = pags.length > 1 ? `${k + 1}/${pags.length}` : '';
  }

  folhearDic(d) {
    const { dic, livroDic: L } = this;
    const k = dic.k + d;
    if (k < 0 || k >= dic.pags.length || L.virando) return;
    dic.k = k;
    const antes = dic.tex;
    dic.tex = this.paginaDic(k);
    L.virar(d, dic.tex);
    this.jogar(antes);
    this.syncDic();
  }

  // ------------------------------------------------------------------ o dedo e o mouse
  /** Verdade: o toque era no dicionário. */
  dicPointerDown(e) {
    const L = this.livroDic;
    if (!L || !L.sob(e.clientX, e.clientY)) return false;
    const { clientX: x0, clientY: y0, pointerId } = e;
    const solta = (u) => {
      if (u.pointerId !== pointerId) return;
      window.removeEventListener('pointerup', solta);
      window.removeEventListener('pointercancel', solta);
      if (u.type !== 'pointerup' || !this.dic) return;
      const dx = u.clientX - x0;
      if (Math.abs(dx) > 40) return this.folhearDic(dx < 0 ? 1 : -1);
      const p = Math.hypot(dx, u.clientY - y0) < 9 && this.impressaSob(u.clientX, u.clientY);
      if (!p) return;
      const { agora, pilha } = this.dic;
      if (p.vai) {
        this.fecharDicionario();
        return this.app.reader.goToPage(p.vai);
      }
      const w = this.palavraSob(u.clientX, u.clientY);
      if (!p.liga && !w) return;
      pilha.push(agora);
      this.consultar(p.liga ? { wiki: true, termo: p.liga, exato: true, lingua: agora.lingua, palavras: [], frase: '' } : { palavras: [w], termo: w, frase: '' });
    };
    window.addEventListener('pointerup', solta);
    window.addEventListener('pointercancel', solta);
    return true;
  }

  palavraSob(x, y) {
    const L = this.livroDic;
    const s = L.sob(x, y);
    return s && !s.fora && !L.virando ? palavraEm(this.dic.pags[this.dic.k], s.u, s.v, L.d.Wp, L.d.Hp, L.lado === 1) : null;
  }

  impressaSob(x, y) {
    const L = this.livroDic;
    const s = L.sob(x, y);
    return s && !s.fora && !L.virando ? impressaEm(this.dic.pags[this.dic.k], s.u, s.v, L.d.Wp, L.d.Hp, L.lado === 1) : null;
  }

  /** O mouse por cima dele: verdade se é com ele. */
  dicHover(e) {
    if (!this.livroDic || !this.livroDic.sob(e.clientX, e.clientY)) return false;
    this.app.canvas.style.cursor = this.palavraSob(e.clientX, e.clientY) ? 'pointer' : 'default';
    return true;
  }

  dicWheel(e) {
    if (!this.livroDic || !this.livroDic.sob(e.clientX, e.clientY)) return false;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) > 5 && Date.now() > (this._dicRoda || 0)) {
      this._dicRoda = Date.now() + 520;
      this.folhearDic(Math.sign(d));
    }
    return true;
  }

  /** Um toque no livro com o dicionário aberto: outra palavra, ou guardá-lo. */
  toqueComDicionario(hit) {
    const t = hit && this.app.reader.text && this.app.reader.text.words(hit.page);
    const at = t && letterAt(t, hit.u, hit.v, 0.4);
    const w = at && wordAt(t, at.i);
    if (w) this.openDicionario(t.str.slice(...w), hit.page, w[0], w[1]);
    else this.fecharDicionario();
    return true;
  }

  // ------------------------------------------------------------------ guardar
  fecharDicionario(ja = false) {
    if (!this.dic) return false;
    if (this.dicBarra.contains(document.activeElement)) document.activeElement.blur();
    const { tex, lista: l } = this.dic;
    this.dic = null;
    this.livroDic.fechar(ja);
    for (const t of [tex, l]) if (t) this.jogar(t);
    this.dicBarra.hidden = true;
    delete document.body.dataset.dic;
    const r = this.app.reader;
    r.palavra = null;
    this.app.desviar(0, 0);
    r.pintar();
    return true;
  }

  doDicionario(act) {
    const { agora } = this.dic;
    this.fecharDicionario();
    if (act === 'buscar') return this.openSearch(agora.palavras[0] || agora.termo);
  }
}

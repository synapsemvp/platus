// Interface da cartela Ex-Libris do Platus: barra flutuante de ateliê com medalhão de prévia ao vivo,
// selos de tinta duo-tom (papel + folha metálica), aplicação rápida e remoção.
import { CORES, FORMAS, NOMES, TINTAS, corNatural, lembrarMarcador, marcadorDeSempre, retrato } from './adesivos.js';
import { Cartela } from './cartela.js';
import { ICON } from './icons.js';

export class CartelaUI {
  initCartela() {
    this.cartelaAberta = false;
    const el = (this.cartelaBarra = document.createElement('div'));
    el.id = 'cartela-barra';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Gabinete de marcadores');
    el.hidden = true;

    const selo = (c, nome, hex, par) =>
      `<button type="button" class="selo-cor" role="radio" data-cor="${c}" aria-label="${nome}" title="${nome}">
        <span class="selo-miolo" style="${hex}"><b style="${par}"></b></span>
      </button>`;

    const mosaico = `background:conic-gradient(${[...TINTAS, TINTAS[0]].map((c) => CORES[c].hex).join(',')})`;

    el.innerHTML = `
      <button type="button" class="cartela-amostra" data-act="aplicar" title="Colar marcador selecionado">
        <img class="cartela-amostra-img" alt="">
        <strong class="cartela-amostra-nome">Coração Florido</strong>
      </button>
      <div class="cartela-tintas" role="radiogroup" aria-label="Tinta do papel">
        ${selo('', 'Cores sortidas do gabinete', mosaico, 'display:none')}
        ${TINTAS.map((c) => selo(c, CORES[c].nome, `background:${CORES[c].hex}`, `background:${CORES[c].par}`)).join('')}
      </div>
      <div class="cartela-acoes">
        <button type="button" class="ib" data-act="tirar" aria-label="Remover marcador destas páginas" title="Remover marcador destas páginas">${ICON.trash || ICON.undo}</button>
        <button type="button" class="ib" data-act="fechar" aria-label="Guardar cartela" title="Guardar cartela">${ICON.close}</button>
      </div>
      <div class="lido">${NOMES.map((f) => `<button type="button" data-forma="${f}">Colar ${FORMAS[f].nome.toLowerCase()}</button>`).join('')}</div>
    `;
    document.body.append(el);

    this._amostraImg = el.querySelector('.cartela-amostra-img');
    this._amostraNome = el.querySelector('.cartela-amostra-nome');

    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.cor !== undefined) this.corDaCartela(b.dataset.cor || null);
      else if (b.dataset.forma) this.colarDaCartela(this.app.cartela.itens.find((it) => it.forma === b.dataset.forma));
      else if (b.dataset.act === 'aplicar') {
        const f = marcadorDeSempre().f;
        const it = this.app.cartela?.itens?.find((x) => x.forma === f) || this.app.cartela?.itens?.[0];
        if (it) this.colarDaCartela(it);
      } else if (b.dataset.act === 'fechar') this.fecharCartela();
      else if (b.dataset.act === 'tirar' && this.temMarcador()) this.app.reader.toggleBookmark();
      this.syncCartela();
    });

    window.addEventListener('resize', () => {
      clearTimeout(this._carT);
      if (this.cartelaAberta)
        this._carT = setTimeout(() => {
          if (!this.cartelaAberta) return;
          this.fecharCartela(true);
          this.app.desviar(0, 0, true);
          this.abrirCartela();
        }, 250);
    });
  }

  temMarcador() {
    const { meta, s } = this.app.reader;
    return !!meta && (meta.bookmarks || []).includes(s);
  }

  alternarCartela() {
    if (!this.fecharCartela()) this.abrirCartela();
  }

  abrirCartela() {
    const { app } = this;
    const r = app.reader;
    if (!r.isOpen || r.phase !== 'reading') return;
    this.closePanel();
    this.fecharDicionario(true);
    this.closePopovers();
    if (r.tool) r.setTool(r.tool);
    if (r.zoomed) r.home();
    const C = (app.cartela ||= new Cartela(app));
    const sobre = window.innerWidth < 700 || r.solo;
    C.fechar(true);
    C.abrir({ sobre, x: r.solo ? (r.sideWith(r.pageHere()) ? 0.5 : -0.5) * r.d.Wp : 0 });
    C.pintar(marcadorDeSempre().c);
    this.cartelaAberta = true;
    document.body.dataset.cartela = '';
    this.cartelaBarra.hidden = false;

    const barra = this.cartelaBarra.style;
    const x = (cm) => app.naTela(cm, 0, 0)[0];
    if (sobre) {
      const [, y] = app.naTela(0, r.d.Hp / 2, r.d.tp / 2);
      app.desviar(0, Math.min(0, Math.round(0.16 * app.height - y)));
      barra.left = '50%';
    } else {
      const dx = Math.round(app.width / 2 - x(r.halfWidth + 0.65));
      const folga = app.width - 24 - (x(C.lugar.x + C.W / 2) + dx);
      const anda = Math.round(Math.min(0, dx + Math.max(0, folga)));
      app.desviar(anda, 0);
      const cx = Math.round(x(C.lugar.x) + anda);
      const meia = Math.ceil(this.cartelaBarra.getBoundingClientRect().width / 2) + 12;
      barra.left = `${Math.max(meia, Math.min(app.width - meia, cx))}px`;
    }
    this.syncCartela();
  }

  fecharCartela(ja = false) {
    if (!this.cartelaAberta) return false;
    if (this.cartelaBarra.contains(document.activeElement)) document.activeElement.blur();
    this.cartelaAberta = false;
    this.app.cartela.sobMouse = null;
    this.app.cartela.fechar(ja);
    this.cartelaBarra.hidden = true;
    delete document.body.dataset.cartela;
    this.app.desviar(0, 0);
    this.syncCartela();
    return true;
  }

  atualizarAmostraCartela(item = null) {
    if (!this.cartelaAberta || !this._amostraImg) return;
    const salvo = marcadorDeSempre();
    const forma = item ? item.forma : salvo.f;
    const cor = salvo.c || corNatural[forma] || 'framboesa';
    this._amostraImg.src = retrato(forma, cor, 64);
    this._amostraNome.textContent = FORMAS[forma]?.nome || forma;
  }

  syncCartela() {
    const btn = document.getElementById('rb-cartela');
    if (btn) btn.setAttribute('aria-pressed', String(this.cartelaAberta));
    if (!this.cartelaAberta) return;
    const c = marcadorDeSempre().c || '';
    for (const b of this.cartelaBarra.querySelectorAll('[data-cor]')) {
      b.setAttribute('aria-checked', String(b.dataset.cor === c));
    }
    this.cartelaBarra.querySelector('[data-act="tirar"]').disabled = !this.temMarcador();
    this.atualizarAmostraCartela(this.app.cartela?.sobMouse || null);
  }

  corDaCartela(c) {
    lembrarMarcador({ c });
    this.app.cartela.pintar(c);
    this.syncCartela();
  }

  colarDaCartela(it, onde = null) {
    if (!it) return;
    const { app } = this;
    const r = app.reader;
    const c = app.cartela.cor || corNatural[it.forma];
    const look = { f: it.forma, c };
    const e = onde ? onde.e : r.solo && !r.sideWith(r.pageHere());
    if ((e && r.s > 0) || r.s >= r.d.leaves) look.e = 1;
    if (onde) look.u = Math.round(1000 * onde.u) / 1000;
    const de = app.cartela.lugarDe(it);
    app.cartela.largar();
    lembrarMarcador({ f: it.forma });
    r.colar(look, de);
    this.syncCartela();
  }

  // ------------------------------------------------------------------ ponteiro na cartela 3D
  cartelaPointerDown(e) {
    const C = this.app.cartela;
    const s = C.sob(e.clientX, e.clientY);
    if (!s) return false;
    const { item } = s;
    const { clientX: x0, clientY: y0, pointerId } = e;
    if (!item) return true;
    C.sobMouse = item;
    this.atualizarAmostraCartela(item);
    this.app.invalidate();
    let onde = null;
    const move = (m) => {
      if (m.pointerId !== pointerId) return;
      if (!C.solto && Math.hypot(m.clientX - x0, m.clientY - y0) < 9) return;
      const { d } = this.app.reader;
      const o = C.levar(item, m.clientX, m.clientY);
      const dentro = Math.abs(o.x) < this.app.reader.halfWidth && Math.abs(o.y) < d.Hc / 2 + 3;
      onde = dentro ? { e: o.x < 0, u: Math.min(0.93, Math.max(0.09, Math.abs(o.x) / d.Wp)) } : null;
    };
    const solta = (u) => {
      if (u.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', solta);
      window.removeEventListener('pointercancel', solta);
      if (e.pointerType !== 'mouse') C.sobMouse = null;
      if (!this.cartelaAberta) return;
      const levado = !!C.solto;
      if (u.type === 'pointerup' && (!levado || onde)) this.colarDaCartela(item, onde);
      else C.largar();
      this.atualizarAmostraCartela(C.sobMouse);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', solta);
    window.addEventListener('pointercancel', solta);
    return true;
  }

  cartelaHover(e) {
    const C = this.app.cartela;
    if (e.buttons || e.pointerType !== 'mouse') return !!C.solto;
    const s = e.target === this.app.canvas ? C.sob(e.clientX, e.clientY) : null;
    const item = s ? s.item : null;
    if (item !== C.sobMouse) {
      C.sobMouse = item;
      this.atualizarAmostraCartela(item);
      this.app.invalidate();
    }
    if (!s) return false;
    this.app.canvas.style.cursor = item ? 'grab' : 'default';
    return true;
  }
}

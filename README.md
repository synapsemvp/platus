<p align="center">
  <img src="icons/icon-192.png" alt="Ícone do Platus" width="128" height="128" />
</p>

<h1 align="center">Platus</h1>

<p align="center">
  Uma biblioteca e leitor 3D pessoal em português para PDF, EPUB e texto — totalmente offline.
</p>

---

## Sobre o projeto

O **Platus** foi criado para melhorar a experiência de leitura em dispositivos digitais, resgatando o prazer e a naturalidade dos livros físicos. Em vez de telas planas e frias, cada obra ganha uma estante 3D, encadernação em tecido ou couro, textura real de papel, luz ambiente ajustável e ferramentas de anotação que se comportam como caneta, lápis e marca-texto no papel.

Todos os seus livros e anotações ficam salvos localmente no dispositivo — **nenhum arquivo é enviado para servidores externos**.

## Principais recursos

- **Estante e livros em 3D:** organize seus livros em prateleiras, seções, por autor, letra, status, cor ou ordem personalizada.
- **Formatos suportados:** `PDF`, `EPUB`, `TXT`, `MD` e `XML`.
- **Papel e encadernação realistas:** escolha entre diferentes tipos de papel (Pólen, Branco, Antigo, Vergê, Bíblia, Jornal, Couché), gramatura, textura, idade, desgaste, capa e lombada.
- **Luz e ambiente:** leia sob luz do dia, vela (com temporizador), lamparina, luminária de mesa, lareira ou janelas ensolarada/chuvosa.
- **Anotações naturais:** caneta, lápis (2H a 4B), marca-texto em várias cores, borracha, notas digitadas na página, marcadores e exportação de PDF anotado.
- **Tipografia avançada:** livros em texto/EPUB podem ser diagramados em diversos estilos (Romance, Ensaio, Clássico, Moderno, Crítico, Antigo, Edição fina e curiosidades históricas) com hifenização em português.
- **Catálogo gratuito integrado:** pesquise e baixe livros em domínio público de bibliotecas como Project Gutenberg, Internet Archive, Standard Ebooks e Wikisource.
- **Backup completo:** exporte e restaure toda a sua biblioteca, prateleiras e anotações em um único arquivo `.zip`.
- **100% offline:** funciona sem internet tanto no navegador (PWA) quanto no aplicativo desktop.

## Como usar

### No navegador ou celular (Android / iOS — PWA)
1. Ative o **GitHub Pages** em **Settings → Pages** (branch `main`, pasta `/ (root)`).
2. Abra o endereço publicado (`https://synapsemvp.github.io/platus/`).
3. No celular, toque no menu do navegador e escolha **"Instalar aplicativo"** ou **"Adicionar à tela inicial"** para usar em tela cheia como um app.

### No computador (Windows / macOS / Linux — Electron)
O aplicativo desktop está na pasta [`desktop/`](desktop):

```bash
cd desktop
npm ci
npm start        # abre o app diretamente
npm run dist     # gera o instalador para o seu sistema em desktop/dist/
```

> **Windows:** caso o SmartScreen exiba um aviso por o instalador não possuir certificado digital, clique em **"Mais informações" → "Executar assim mesmo"**.

## Créditos e licença

- **Origem e autoria original:** o Platus é um software derivado e modificado a partir do projeto livre **[Folio](https://github.com/proclus381/folio)** — `Copyright (C) 2026 proclus381`.
- **Modificações e versão em português (Platus):** `Copyright (C) 2026 Marcos (synapse)` — modificado a partir de dezembro de 2026 (tradução pt-BR, ajustes de interface, modo página única, modo leve e empacotamento desktop/Android).
- **Licença:** software livre distribuído integralmente sob a **[GNU General Public License v3.0 (GPL-3.0-only)](LICENSE)**, **sem nenhuma garantia** (veja também **[COPYRIGHT](COPYRIGHT)** para os avisos completos e licenças de componentes de terceiros).
- **Código-fonte correspondente:** disponível publicamente neste repositório (`https://github.com/synapsemvp/platus`) sob os mesmos termos da GPL-3.0.

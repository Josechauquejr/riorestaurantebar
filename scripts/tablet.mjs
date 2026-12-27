// /tablet/ é o menu do cliente (index.html) com o que falta para ser uma app instalável.
// É gerado a partir do index.html, para os dois nunca ficarem diferentes.
const HEAD = `    <meta name="robots" content="noindex, nofollow" />
    <meta name="apple-mobile-web-app-title" content="Menu Cliente" />
    <link rel="manifest" href="/tablet/manifest.webmanifest" />
    <link rel="stylesheet" href="/tablet/app.css" />
`;
const BUTTON = `          <button class="ig" id="install" type="button" hidden
            ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 20h16" /></svg
            ><span class="pt">Instalar app</span><span class="en">Install app</span></button
          >
`;
const STEPS = `    <dialog id="steps">
      <h2><span class="pt">Instalar no tablet</span><span class="en">Install on the tablet</span></h2>
      <ol class="chrome">
        <li><span class="pt">Abra esta página no Chrome e toque no menu <b>⋮</b>.</span><span class="en">Open this page in Chrome and tap the <b>⋮</b> menu.</span></li>
        <li><span class="pt">Escolha <b>Instalar app</b> ou <b>Adicionar ao ecrã principal</b>.</span><span class="en">Choose <b>Install app</b> or <b>Add to Home screen</b>.</span></li>
        <li><span class="pt">Toque em <b>Instalar</b>.</span><span class="en">Tap <b>Install</b>.</span></li>
      </ol>
      <ol class="ios">
        <li><span class="pt">Abra esta página no Safari e toque em <b>Partilhar</b>.</span><span class="en">Open this page in Safari and tap <b>Share</b>.</span></li>
        <li><span class="pt">Escolha <b>Adicionar ao ecrã principal</b>.</span><span class="en">Choose <b>Add to Home Screen</b>.</span></li>
        <li><span class="pt">Toque em <b>Adicionar</b>.</span><span class="en">Tap <b>Add</b>.</span></li>
      </ol>
      <button type="button"><span class="pt">Percebi</span><span class="en">Got it</span></button>
    </dialog>
    <script src="/tablet/app.js" type="module"></script>
`;

export function tabletHtml(index) {
  const before = (html, mark, extra) => {
    if (html.split(mark).length !== 2) throw new Error(`tablet: esperava encontrar uma vez no index.html: ${JSON.stringify(mark)}`);
    return html.replace(mark, () => extra + mark);
  };
  let html = index.replace(/\r\n/g, "\n");
  html = before(html, "  </head>", HEAD);
  html = before(html, "        </div>\n      </div>\n    </header>", BUTTON);
  return before(html, "  </body>", STEPS);
}

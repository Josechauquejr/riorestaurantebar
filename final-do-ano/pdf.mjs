// Os dois PDFs da festa, feitos no servidor com os preços do momento:
// - menuPdf: o menu para os clientes, uma página por categoria (fundo-pdf.jpg + texto);
// - alteracoesPdf: a lista do que muda em relação ao menu normal, para atualizar o sistema de gestão.
import PDFDocument from "pdfkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { juntar } from "./juntar.mjs";

const A4 = [595.28, 841.89];
const DIR = join(process.cwd(), "final-do-ano");
const num = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

function novo(opts) {
  const doc = new PDFDocument({ size: A4, margin: 0, autoFirstPage: false, font: null, ...opts });
  for (const p of [300, 500, 600, 700]) doc.registerFont(`u${p}`, readFileSync(join(DIR, "fontes", `urbanist-latin-${p}-normal.ttf`)));
  const partes = [];
  const fim = new Promise((ok, erro) => { doc.on("data", d => partes.push(d)); doc.on("end", () => ok(Buffer.concat(partes))); doc.on("error", erro); });
  return { doc, acabar: () => { doc.end(); return fim; } };
}
const larg = (doc, s, peso, t) => doc.font(`u${peso}`).fontSize(t).widthOfString(s);
// Uma linha de texto pela linha de base; "dir" alinha à direita em x
function linha(doc, s, x, y, peso, t, cor, dir) {
  const w = larg(doc, s, peso, t);
  doc.fillColor(cor).text(s, dir ? x - w : x, y, { baseline: "alphabetic", lineBreak: false });
  return w;
}
function partir(doc, s, peso, t, w) {
  const out = [];
  let l = "";
  for (const p of String(s).split(/\s+/)) {
    const c = l ? `${l} ${p}` : p;
    if (l && larg(doc, c, peso, t) > w) { out.push(l); l = p; } else l = c;
  }
  if (l) out.push(l);
  return out;
}

// ---------- Menu para os clientes ----------
const OURO = "#e2b04a", CLARO = "#f7f2e8", SUAVE = "#c2b8aa";
const COL = 238.5, MARGEM = 34.5, TOPO = 206, ALTURA = 556;

// Desenha uma categoria (ou só mede, com medir = true) e devolve a altura
function categoria(doc, c, x, y0, f, medir) {
  let y = y0 + f * 1.3;
  for (const l of partir(doc, c.name, 700, f * 1.3, COL)) { if (!medir) linha(doc, l, x, y, 700, f * 1.3, OURO); y += f * 1.45; }
  y += f * .15;
  for (const q of c.pratos) {
    const varios = q.v.length > 1, dir = x + COL;
    const preco = (v, yy) => {
      let w = larg(doc, "MT", 600, f * .6) + f * .3;
      const n = larg(doc, num(v.price), 700, f);
      if (!medir) { linha(doc, "MT", dir, yy, 600, f * .6, SUAVE, true); linha(doc, num(v.price), dir - w, yy, 700, f, CLARO, true); }
      w += n;
      if (varios && v.size) { if (!medir) linha(doc, v.size, dir - w - f * .55, yy, 500, f * .78, SUAVE, true); w += f * .55 + larg(doc, v.size, 500, f * .78); }
      return w;
    };
    const wp = Math.max(...q.v.map((v, i) => preco(v, y + i * f * 1.35)));
    const livre = COL - wp - f * .7, porcao = !varios && q.v[0].size;
    const nome = partir(doc, q.name, 600, f, livre);
    let yn = y;
    nome.forEach((l, i) => { if (!medir) linha(doc, l, x, y + i * f * 1.2, 600, f, CLARO); yn = y + i * f * 1.2; });
    if (porcao) {
      const wn = larg(doc, nome.at(-1), 600, f) + f * .3, cabe = wn + larg(doc, porcao, 500, f * .78) <= livre;
      if (!cabe) yn += f * 1.05;
      if (!medir) linha(doc, porcao, cabe ? x + wn : x, yn, 500, f * .78, SUAVE);
    }
    if (q.desc) for (const l of partir(doc, q.desc, 500, f * .72, livre)) { yn += f * .95; if (!medir) linha(doc, l, x, yn, 500, f * .72, SUAVE); }
    y = Math.max(yn, y + (q.v.length - 1) * f * 1.35) + f * 1.75;
  }
  return y - f * 1.3 - y0;
}

// Divide as categorias por duas colunas, pela ordem, com alturas parecidas
function colunas(doc, cats, f) {
  const h = cats.map(c => categoria(doc, c, 0, 0, f, true) + f * .75);
  const soma = a => a.reduce((s, v) => s + v, 0);
  let melhor = null;
  for (let k = 1; k <= cats.length; k++) {
    const alto = Math.max(soma(h.slice(0, k)), soma(h.slice(k)));
    if (!melhor || alto < melhor.alto) melhor = { k, alto };
  }
  return { ...melhor, h };
}

export function menuPdf(menu) {
  const { doc, acabar } = novo({ info: { Title: "Menu de Final do Ano | Rio Restaurante & Bar", Lang: "pt" } });
  const fundo = doc.openImage(join(DIR, "fundo-pdf.jpg"));
  const pagina = (titulo, cats) => {
    let f = 16.3, c = colunas(doc, cats, f);
    while (c.alto > ALTURA && f > 7) c = colunas(doc, cats, f -= .2);
    if (f < 12 && cats.length > 1) {   // não cabe com letra legível: continua noutra página
      const meio = Math.ceil(cats.length / 2);
      pagina(titulo, cats.slice(0, meio)); return pagina(titulo, cats.slice(meio));
    }
    doc.addPage();
    doc.rect(0, 0, ...A4).fill("#151112");
    doc.image(fundo, 0, 0, { width: A4[0], height: A4[1] });
    linha(doc, titulo, MARGEM, 181, 300, 40, OURO);
    let y = TOPO;
    cats.forEach((cat, i) => {
      if (i === c.k) y = TOPO;
      categoria(doc, cat, MARGEM + (i >= c.k ? COL + 49 : 0), y, f);
      y += c.h[i];
    });
    let x = MARGEM;
    x += linha(doc, "31 de Dezembro", x, 806, 700, 11, OURO); linha(doc, ", desde as 19h00", x, 806, 600, 11, CLARO);
    x = 257;
    for (const [s, p, cor] of [["Reservas: ", 600, CLARO], ["850140636", 700, OURO], [" ou ", 600, CLARO], ["874547559", 700, OURO]]) x += linha(doc, s, x, 806, p, 11, cor);
  };
  let paginas = 0;
  for (const g of menu.groups) {
    const cats = g.categories.map(c => ({ name: c.name, pratos: juntar(c.items.filter(i => !i.hidden)) })).filter(c => c.pratos.length);
    if (cats.length) { pagina(g.name, cats); paginas++; }
  }
  if (!paginas) doc.addPage();
  return acabar();
}

// ---------- Alterações para o sistema de gestão ----------
const TXT = "#1d1718", CINZA = "#6b625a", FIO = "#d9d3ca";

export function alteracoesPdf(d, quando = new Date()) {
  const { doc, acabar } = novo({ bufferPages: true, info: { Title: "Alterações do menu de Final do Ano", Lang: "pt" } });
  const E = 40, D = A4[0] - 40, FUNDO = 790;
  const COLS = { normal: 390, festa: 470, dif: D };
  let y = 0, cab = null;
  const pag = () => { doc.addPage(); y = 50; if (cab) cab(); };
  const espaco = h => { if (y + h > FUNDO) pag(); };
  const fio = (yy, cor = FIO, e = .6) => doc.moveTo(E, yy).lineTo(D, yy).lineWidth(e).strokeColor(cor).stroke();

  pag();
  linha(doc, "Alterações do menu de Final do Ano", E, y + 10, 700, 22, TXT); y += 30;
  linha(doc, "Rio Restaurante & Bar · festa de 31 de Dezembro · para atualizar o sistema de gestão", E, y, 500, 10.5, CINZA); y += 14;
  const data = new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Maputo" }).format(quando);
  linha(doc, `Lista tirada em ${data}. Valores em meticais (MT).`, E, y, 500, 10.5, CINZA); y += 20;

  const resumo = [[d.mudam.length, "mudam de preço"], [d.saem.length, "saem do menu"], [d.novos.length, "só na festa"], [d.iguais.length, "ficam iguais"]];
  const w = (D - E - 30) / 4;
  resumo.forEach(([n, t], i) => {
    const x = E + i * (w + 10);
    doc.roundedRect(x, y, w, 50, 6).lineWidth(.8).strokeColor(FIO).stroke();
    linha(doc, String(n), x + 12, y + 25, 700, 19, TXT); linha(doc, t, x + 12, y + 40, 500, 10, CINZA);
  });
  y += 84;

  const nota = "Marque o quadrado de cada item quando já o tiver mudado no sistema.";
  let numero = 0;
  function parte(titulo, texto, itens, cabecalho, valores) {
    if (!itens.length) return;
    cab = null; espaco(110);
    linha(doc, `${++numero}. ${titulo}`, E, y, 700, 15, TXT); y += 15;
    linha(doc, texto, E, y, 500, 10, CINZA); y += 20;
    cab = () => { for (const [k, t] of cabecalho) linha(doc, t, COLS[k], y, 600, 9, CINZA, true); linha(doc, "Item", E + 20, y, 600, 9, CINZA); y += 6; fio(y, TXT, .8); y += 4; };
    cab();
    let seccao = "";
    for (const i of itens) {
      if (i.seccao !== seccao) { espaco(48); seccao = i.seccao; y += 16; linha(doc, seccao, E, y, 700, 11, TXT); y += 5; }
      if (y + 18 > FUNDO) { pag(); y += 16; linha(doc, `${seccao} (continuação)`, E, y, 700, 11, TXT); y += 5; }
      y += 13;
      doc.rect(E + 1, y - 8.5, 9.5, 9.5).lineWidth(.8).strokeColor(CINZA).stroke();
      const nome = partir(doc, i.nome, 600, 10.5, 250);
      const wn = linha(doc, nome.join(" "), E + 20, y, 600, 10.5, TXT);
      if (i.porcao) linha(doc, i.porcao, E + 26 + wn, y, 500, 9.5, CINZA);
      valores(i, y);
      y += 5; fio(y);
    }
    cab = null; y += 38;
  }
  parte("Preços que mudam", nota, d.mudam, [["normal", "Preço normal"], ["festa", "Preço da festa"], ["dif", "Diferença"]], (i, yy) => {
    linha(doc, num(i.normal), COLS.normal, yy, 500, 10.5, TXT, true);
    linha(doc, num(i.festa), COLS.festa, yy, 700, 10.5, TXT, true);
    linha(doc, `${i.diferenca > 0 ? "+" : "-"}${num(i.diferenca)}`, COLS.dif, yy, 600, 10.5, TXT, true);
  });
  parte("Itens que saem do menu na festa", "Desative-os no sistema durante a festa e volte a ativá-los depois.", d.saem, [["dif", "Preço normal"]],
    (i, yy) => linha(doc, num(i.normal), COLS.dif, yy, 500, 10.5, TXT, true));
  parte("Itens que só existem na festa", "Não têm item igual no menu normal: crie-os no sistema.", d.novos, [["dif", "Preço da festa"]],
    (i, yy) => linha(doc, num(i.festa), COLS.dif, yy, 700, 10.5, TXT, true));

  parte("Itens que ficam iguais", "Mesmo preço no menu normal e na festa: não é preciso mudar nada.", d.iguais, [["dif", "Preço"]],
    (i, yy) => linha(doc, num(i.normal), COLS.dif, yy, 500, 10.5, TXT, true));

  const r = doc.bufferedPageRange();
  for (let i = 0; i < r.count; i++) { doc.switchToPage(i); linha(doc, `Página ${i + 1} de ${r.count}`, D, 818, 500, 9, CINZA, true); linha(doc, "Alterações do menu de Final do Ano", E, 818, 500, 9, CINZA); }
  return acabar();
}

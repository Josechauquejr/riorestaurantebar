// A página do menu da festa (/final-do-ano), feita no servidor a partir do menu gravado no admin.
// Categorias = separadores; subcategorias = cartões. Itens seguidos com o mesmo nome (porções diferentes)
// aparecem numa só entrada.
import { juntar } from "./juntar.mjs";

// Frase pequena por baixo do nome da subcategoria
const FRASES = { "Espumantes": ["Para o brinde da meia-noite", "For the midnight toast"] };

// ---------- Peças ----------
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const T = (p, e) => !e || e === p ? esc(p) : `<span class="pt">${esc(p)}</span><span class="en" lang="en">${esc(e)}</span>`;
const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
const mt = n => `<span class="p">${num(n)}<i>MT</i></span>`;
const id = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\W+/g, "-");
const TR = {
  food: '<path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3Zm0 0v7"/>',
  juice: '<path d="M6 8h12l-1.200 12a1.500 1.500 0 0 1-1.500 1.300H8.700A1.500 1.500 0 0 1 7.200 20ZM12 8l3-6h3M7.200 13h9.600"/>',
  wine: '<path d="M8 22h8M7 10h10M12 15v7M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.500 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
  cock: '<path d="M8 22h8M12 11v11m7-19-7 8-7-8Z"/>',
  drinks: '<path d="M17 11h1a3 3 0 0 1 0 6h-1M9 12v6M13 12v6M14 7.5c-1 0-1.4.5-3 .5s-2-.5-3-.5-1.7.5-2.5.5a2.5 2.5 0 0 1 0-5c.8 0 1.6.5 2.5.5S9.4 2 11 2s2 1.5 3 1.5 1.7-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.8 0-1.5-.5-2.5-.5ZM5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/>',
  spirit: '<path d="M15.2 22H8.800a2 2 0 0 1-2-1.800L5 3h14l-1.8 17.200a2 2 0 0 1-2 1.800ZM6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0"/>',
  bottle: '<path d="M10 2h4M10 2v5l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l-2-3V2M8 14h8"/>',
  shot: '<path d="M6 7h12l-1.500 12.500A1.700 1.700 0 0 1 14.800 21H9.200a1.700 1.700 0 0 1-1.700-1.500ZM6.800 12h10.400"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/>',
  fecha: '<path d="M18 6 6 18M6 6l12 12"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.900 4.900l1.400 1.400m11.400 11.400 1.400 1.400M2 12h2m16 0h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>',
  lua: '<path d="M20.500 14.500A8.500 8.500 0 0 1 9.500 3.500a8.500 8.500 0 1 0 11 11Z"/>',
  seta: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  tel: '<path d="M22 16.900v3a2 2 0 0 1-2.200 2A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2Z"/>',
  baixar: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 20h16"/>',
};
const I = n => `<svg class="ic i-${n}" viewBox="0 0 24 24" aria-hidden="true">${TR[n]}</svg>`;

function lista(c) {
  return `<ul class="lin">${c.pratos.map(q => {
    const um = q.v.length === 1, [v] = q.v;
    return `<li><div><b>${T(q.name, q.nameEn)}</b>${um && v.size ? `<small class="tam">${T(v.size, v.sizeEn)}</small>` : ""}${q.desc ? `<p>${T(q.desc, q.descEn)}</p>` : ""}</div>${um ? mt(v.price) : `<div class="var">${q.v.map(x => `<span><small>${T(x.size, x.sizeEn)}</small>${mt(x.price)}</span>`).join("")}</div>`}</li>`;
  }).join("")}</ul>`;
}

const FONTES = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sacramento&family=Urbanist:wght@300;500;600;700;800&display=swap" rel="stylesheet">`;
const TITULO = `<h1><span class="t1">FINAL</span><span class="t2">DO ANO</span><span class="t3">A Festa</span></h1>`;
const ONDA = `<svg class="onda" viewBox="0 0 1000 170" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ouro"><stop offset="0" stop-color="#f0c75e"/><stop offset=".45" stop-color="#c98f27"/><stop offset=".7" stop-color="#ffe08a"/><stop offset="1" stop-color="#9a6a17"/></linearGradient><filter id="r"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs><path filter="url(#r)" fill="url(#ouro)" d="M0 34C90-4 190 2 270 12 400 30 480 82 580 112 700 146 850 150 980 104 860 160 700 156 574 124 470 98 390 44 266 24 180 10 90 8 0 48Z"/></svg>`;
const CSS_TITULO = `
  h1 { margin: 0; line-height: .98; font-size: var(--t); width: max-content }
  h1 span { display: block }
  .t1 { font-weight: 300; color: #d09a35; letter-spacing: .165em; margin-right: -.165em }
  .t2 { font-weight: 800; color: #e2b04a; letter-spacing: -.005em }
  .t3 { font: 400 .92em/1 Sacramento, cursive; color: #fff; -webkit-text-stroke: .018em #fff; text-shadow: 0 0 .1em rgba(255,255,255,.65), 0 0 .3em rgba(255,255,255,.3); margin: -.12em -.2em 0 auto; width: max-content; position: relative; z-index: 1 }`;

export function pagina(menu) {
  const usados = new Set();
  const grupos = menu.groups.map(g => ({ ...g, categories: g.categories.map(c => ({ ...c, pratos: juntar(c.items.filter(i => !i.hidden)) })).filter(c => c.pratos.length) }))
    .filter(g => g.categories.length)
    .map(g => { let x = id(g.name); while (usados.has(x)) x += "-2"; usados.add(x); return { ...g, id: x }; });
  return `<!doctype html>
<html lang="pt" data-l="pt" class="entrada">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Menu de Final do Ano | Rio Restaurante &amp; Bar</title>
<meta name="description" content="Menu da festa de 31 de Dezembro no Rio Restaurante &amp; Bar, desde as 19h00. Música ao vivo com banda e DJ, welcome drink e fogo de artifício.">
<meta name="theme-color" content="#151112">
<script>try { if (localStorage.getItem("festa-tema") === "light") { document.documentElement.dataset.t = "light"; document.querySelector("meta[name=theme-color]").content = "#f5f3f0" } } catch {}</script>
<link rel="icon" type="image/png" href="/final-do-ano/favicon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="Final do Ano, a Festa | Menu do Rio">
<meta property="og:description" content="31 de Dezembro, desde as 19h00. Veja o menu da festa.">
<meta property="og:image" content="https://menuriorestaurantbar.vercel.app/final-do-ano/og.jpg">
<meta property="og:image:width" content="1131"><meta property="og:image:height" content="1600">
${FONTES}
<style>
  /* Escuro por defeito, como o cartaz. --ouro é para texto e linhas; --cheio para fundos dourados. */
  :root { --risco: rgba(247,242,232,.09); --cartao: #1f1a1b; --campo: #2e2829; --cheio: #e2b04a; --bg: #151112; --ouro: #e2b04a; --txt: #f7f2e8; --suave: #bdb3a6; --fio: rgba(226,176,74,.22); color-scheme: dark }
  [data-t=light] { --risco: rgba(29,23,24,.1); --bg: #f5f3f0; --cartao: #fff; --campo: #e7e3dd; --ouro: #8a5a00; --txt: #1d1718; --suave: #62584f; --fio: rgba(29,23,24,.14); color-scheme: light }
  [data-t=light] .t1 { color: #b27a14 } [data-t=light] .t2 { color: #b27a14 }
  [data-t=light] .t3 { color: #1d1718; -webkit-text-stroke-color: #1d1718; text-shadow: none }
  [data-t=light] .logo { content: url(/final-do-ano/rio-logo-escuro.png) }
  [data-t=light] .foto.escura, html:not([data-t=light]) .foto.clara { display: none }
  [data-t=light] article, [data-t=light] .cartao { box-shadow: 0 1px 3px rgba(29,23,24,.1) }
  .tema { display: grid; place-items: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--campo); color: var(--txt) }
  [data-t=light] .i-sol, html:not([data-t=light]) .i-lua { display: none }
  *, *::before, *::after { box-sizing: border-box }
  html { background: var(--bg) }
  body { margin: 0; font-family: Urbanist, system-ui, sans-serif; color: var(--txt); -webkit-tap-highlight-color: transparent }
  html[data-l=pt] .en, html[data-l=en] .pt { display: none }
  a { color: inherit } button { font: inherit; color: inherit; cursor: pointer }
  :focus-visible { outline: 2px solid var(--ouro); outline-offset: 3px }
  ${CSS_TITULO}
  .capa { --t: clamp(64px, min(19.5vw, 13svh), 128px); position: relative; overflow: hidden; min-height: 100svh; display: flex; flex-direction: column; align-items: center; padding: calc(64px + env(safe-area-inset-top, 0px)) 24px 0; background: url(/final-do-ano/brilho.webp) 55% -40px / auto calc(var(--t) * 5.6) no-repeat }
  .onda { position: absolute; left: 0; width: min(82vw, 900px); height: calc(var(--t) * 1.05); top: calc(64px + var(--t) * 2.55) }
  .info { position: relative; width: min(100%, 460px); margin-top: calc(var(--t) * .78) }
  .linha { display: flex; justify-content: space-between; align-items: center; gap: 16px }
  .data { display: flex; align-items: center; gap: 10px }
  .data > b { font-size: 68px; font-weight: 600; line-height: .8; letter-spacing: -.05em }
  .data div > span { display: block; font-size: 34px; font-weight: 300; line-height: 1; letter-spacing: .02em }
  .data em { display: block; font-style: normal; font-weight: 800; font-size: 13px; background: #c98f27; color: #17110a; padding: 4px 8px; margin-top: 4px; white-space: nowrap }
  .linha img { width: 132px; height: auto }
  .prog { margin: 20px 0 0; font-weight: 600; font-size: 16px; line-height: 1.5; text-align: center }
  .prog span { color: var(--suave); font-weight: 500 } .prog span.pt, .prog span.en { color: inherit; font-weight: inherit }
  .botoes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 18px }
  .bt { display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 48px; padding: 8px 4px; border-radius: 12px; border: 1px solid var(--ouro); text-decoration: none; font-weight: 700; font-size: clamp(13px, 3.8vw, 15px); text-align: center }
  .bt.cheio { grid-column: 1 / -1; border-color: var(--cheio); background: var(--cheio); color: #17110a; font-size: 17px }
  .bt.reservar { grid-column: 1 / -1; background: none; font-size: 17px }
  #reservas { width: min(calc(100vw - 32px), 380px); padding: 24px; border: 0; border-radius: 20px; background: var(--cartao); color: var(--txt); text-align: center }
  #reservas::backdrop { background: rgba(0,0,0,.65) }
  #reservas h2 { margin: 0; font-size: 26px; font-weight: 700; color: var(--ouro) }
  #reservas p { margin: 6px 0 18px; font-size: 16px; font-weight: 500; color: var(--suave) }
  #reservas .bt { width: 100%; min-height: 54px; margin-top: 10px; font-size: 19px }
  #reservas .fechar { border-color: transparent; background: none; font-size: 16px; color: var(--suave) }
  .foto { width: 100vw; max-width: 1131px; margin-top: auto; display: block; height: auto; flex: none; aspect-ratio: 1131/625; object-fit: cover; object-position: 50% 0; mask: linear-gradient(transparent, #000 26%, #000 78%, transparent), linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); mask-composite: intersect }
  /* Modo claro: o fundo da foto é branco e, com multiply, fica da cor da página */
  .foto.clara { mask: none; mix-blend-mode: multiply; aspect-ratio: 1400/1250; max-width: 640px; align-self: flex-start; margin-left: -24px }
  @media (min-width: 900px) {
    [data-t=light] .capa { padding-bottom: 56px } [data-t=light] .info { z-index: 1 }
    .foto.clara { position: absolute; left: 0; bottom: 0; margin: 0; width: calc(78vw - 370px); max-width: 780px; mask: linear-gradient(90deg, #000 60%, transparent 66%) }
    [data-t=light] .onda { mask: linear-gradient(90deg, transparent 36%, #000 62%) }
  }
  #ajustes { position: absolute; z-index: 5; top: calc(10px + env(safe-area-inset-top, 0px)); right: 14px; display: flex; align-items: center; gap: 6px } #lang { display: flex }
  #lang button { background: none; border: 0; min-width: 44px; min-height: 40px; font-weight: 700; font-size: 14px; color: var(--suave) }
  #lang button[aria-pressed=true] { color: var(--ouro); text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 2px }
  #menu { max-width: 1080px; margin: auto; padding: 0 0 8px; min-height: 100svh; overflow-x: clip }
  h2.gr { display: none }
  .ic { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round }
  #topo-menu { position: sticky; z-index: 6; top: 0; background: var(--bg); padding: calc(10px + env(safe-area-inset-top, 0px)) 16px 8px }
  .busca { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 6px 0 16px; border-radius: 24px; background: var(--campo) }
  .busca:focus-within { outline: 2px solid var(--ouro) } .busca > .ic { color: var(--suave) }
  .busca input { flex: 1; min-width: 0; height: 100%; padding: 0; background: none; border: 0; outline: 0; appearance: none; color: var(--txt); font: 600 17px Urbanist, sans-serif }
  .busca input::placeholder { color: var(--suave); opacity: 1 } .busca input::-webkit-search-cancel-button { display: none }
  .busca button { display: grid; place-items: center; width: 44px; height: 44px; background: none; border: 0 } .busca button[hidden] { display: none }
  #tabs { --vao: 0px; margin-inline: -8px; position: relative; display: grid; grid-template-columns: repeat(${grupos.length || 1}, minmax(0, 1fr)); margin-top: 8px }
  #pilula { position: absolute; inset: 0 auto 0 0; width: calc((100% - var(--vao) * ${grupos.length - 1}) / ${grupos.length || 1}); border-radius: 12px; background: var(--cheio) } #pilula:not([style]) { display: none }
  #tabs a { position: relative; display: grid; justify-items: center; gap: 4px; padding: 8px 0; border-radius: 12px; text-decoration: none; font-size: clamp(11.5px, 3.3vw, 13px); font-weight: 700; color: var(--suave) }
  #tabs a[aria-current] { color: #17110a }
  .sep { scroll-margin-top: 134px }
  .js .sep:not(.on) { display: none }
  .cats, #res { display: grid; gap: 16px; padding: 10px 12px 0 } #res[hidden] { display: none }
  article, .cartao { padding: 24px 18px 10px; background: var(--cartao); border-radius: 16px; scroll-margin-top: 140px }
  h3 { margin: 0 0 6px; font-size: 26px; font-weight: 700; line-height: 1.15; color: var(--ouro) }
  .sub { margin: -4px 0 8px; font-size: 16px; font-weight: 500; color: var(--suave) }
  .buscar .sep, .buscar .prox { display: none !important }
  .buscar #tabs a[aria-current] { color: var(--suave) } .buscar #pilula { opacity: 0 }
  .nada { text-align: center; padding: 32px 20px } .nada b { display: block; font-size: 20px } .nada p { margin: 6px 0 20px; color: var(--suave); font-weight: 500 } .nada .bt { width: 100%; background: none }
  ul { list-style: none; margin: 0; padding: 0 }
  small { font-size: 15px; font-weight: 500; color: var(--suave); white-space: nowrap }
  .p { font-weight: 700; font-size: 20px; line-height: 1.25; white-space: nowrap; font-variant-numeric: tabular-nums }
  .p i { font-style: normal; font-size: 12px; font-weight: 600; margin-left: 4px; color: var(--suave) }
  .lin > li { display: grid; grid-template-columns: 1fr auto; gap: 16px; padding: 14px 0 }
  .lin b { font-weight: 600; font-size: 20px; line-height: 1.25 }
  .lin p { margin: 4px 0 0; font-size: 15px; font-weight: 500; line-height: 1.4; color: var(--suave) }
  .lin > li + li { border-top: 1px solid var(--risco) }
  /* Tamanhos: sempre por baixo do nome, à esquerda; o preço de cada um à direita, na mesma linha */
  .tam { display: block; margin-top: 3px; font-size: 16px }
  .var { grid-column: 1 / -1; display: grid; gap: 10px; margin-top: -8px } .var > span { display: flex; justify-content: space-between; align-items: baseline; gap: 16px } .var small { font-size: 17px } .var small::first-letter { text-transform: uppercase }
  .prox { margin: 16px 16px 0; font-size: 17px; min-height: 52px }
  footer { text-align: center; padding: 48px 24px calc(56px + env(safe-area-inset-bottom, 0px)) }
  footer img { width: 170px; height: auto } footer .botoes { max-width: 460px; margin: 16px auto 0 }
  @media (min-width: 900px) {
    #topo-menu { padding: 14px 24px 10px }
    #tabs { --vao: 8px; margin-inline: 0; gap: 8px; margin-top: 10px } #pilula { border-radius: 26px }
    #tabs a { display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 17px; padding: 12px 8px; border-radius: 26px }
    .prox { display: none } #res { max-width: 640px; margin: 32px auto 0 }
    h2.gr { display: block; margin: 40px 24px 24px; font-size: 72px; font-weight: 300; line-height: 1; color: var(--ouro) }
    .cats { display: block; columns: 2; column-gap: 24px; padding: 0 24px }
    article { break-inside: avoid; margin: 0 0 24px; padding: 28px 32px 22px }
      }

  /* ---------- Movimento ----------
     Curto, só com transform, opacity e clip-path. A lista de preços e a pesquisa não se mexem: são para ler.
     Quem pede menos movimento no aparelho vê apenas esbatidos. */
  :root { --sai: cubic-bezier(.23, 1, .32, 1); --anda: cubic-bezier(.77, 0, .175, 1) }
  @keyframes surge { from { opacity: 0 } }
  @keyframes sobe { from { opacity: 0; transform: translateY(16px) } }
  @keyframes escreve { from { clip-path: inset(-40% 110% -40% -10%) } to { clip-path: inset(-40% -15% -40% -10%) } }
  @keyframes lado { from { opacity: 0; transform: translateX(calc(var(--d, 0) * 20px)) } }
  .bt, .tema, #lang button, #tabs a { transition: transform 140ms var(--sai), color 160ms ease, background-color 160ms ease }
  .sep.on .cats, .sep.on .gr { animation: surge 200ms var(--sai) backwards }
  .entrada :where(.t1, .t2, .t3, .onda, .linha, .prog, .capa .botoes, .foto) { animation: surge 300ms var(--sai) backwards }
  #reservas, #reservas::backdrop { opacity: 0; transition: opacity 160ms var(--sai), transform 160ms var(--sai), overlay 160ms allow-discrete, display 160ms allow-discrete }
  #reservas[open], #reservas[open]::backdrop { opacity: 1; transition-duration: 220ms }
  @starting-style { #reservas[open], #reservas[open]::backdrop { opacity: 0 } }
  ::view-transition-group(root), ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 200ms }
  @media (prefers-reduced-motion: no-preference) {
    .entrada :where(.t1, .t2, .linha, .prog, .capa .botoes) { animation: sobe 600ms var(--sai) backwards }
    .entrada .t2 { animation-delay: 70ms }
    .entrada .t3 { animation: escreve 800ms var(--anda) 280ms backwards }
    .entrada .onda { animation: escreve 1000ms var(--anda) 120ms backwards }
    .entrada .linha { animation-delay: 240ms } .entrada .prog { animation-delay: 300ms } .entrada .capa .botoes { animation-delay: 360ms }
    .entrada .foto { animation: sobe 800ms var(--sai) 300ms backwards }
    .pronto #tabs a[aria-current] { transition-delay: 0ms, 90ms, 0ms }
    .pronto #pilula { transition: transform 240ms var(--anda), opacity 160ms ease }
    .sep.on .cats, .sep.on .gr { animation: lado 240ms var(--sai) backwards }
    #reservas { transform: scale(.96) } #reservas[open] { transform: none }
    @starting-style { #reservas[open] { transform: scale(.96) } }
    :is(.bt, .tema, #lang button, #tabs a):active { transform: scale(.96) }
    .i-seta { transition: transform 160ms var(--sai) }
    /* Claro/escuro: abre em círculo a partir do botão (as medidas vêm do script) */
    .circulo :is(.bt, .tema, #lang button, #tabs a) { transition: none }
    .circulo::view-transition-old(root) { animation: none }
    .circulo::view-transition-new(root) { animation: none; mix-blend-mode: normal }
  }
  @media (hover: hover) and (pointer: fine) {
    .bt.cheio:hover { background: #ecc066 } .bt:not(.cheio):hover, #tabs a:not([aria-current]):hover, .tema:hover { color: var(--ouro) }
    .bt:hover .i-seta { transform: translateX(3px) }
  }
</style>
</head>
<body>
<header class="capa" id="topo">
  <div id="ajustes"><div id="lang" role="group" aria-label="Idioma / Language"><button data-l="pt" aria-pressed="true">PT</button><button data-l="en" aria-pressed="false">EN</button></div><button type="button" class="tema">${I("sol")}${I("lua")}</button></div>
  ${ONDA}
  ${TITULO}
  <div class="info">
    <div class="linha"><div class="data"><b>31</b><div><span>DEZ</span><em>${T("DESDE 19H00", "FROM 19H00")}</em></div></div><img class="logo" src="/final-do-ano/rio-logo.png" width="800" height="504" alt="Summer Rio Restaurante e Bar"></div>
    <p class="prog">${T("Música ao vivo com banda e DJ", "Live music with band and DJ")}<br><span>${T("Welcome drink e fogo de artifício", "Welcome drink and fireworks")}</span></p>
    <div class="botoes"><a class="bt cheio" href="#sep-${grupos[0]?.id}">${T("Ver o menu da festa", "See the party menu")}${I("seta")}</a><button type="button" class="bt reservar" aria-haspopup="dialog">${I("tel")}${T("Reservar mesas", "Book a table")}</button></div>
  </div>
  <img class="foto escura" src="/final-do-ano/champanhe.jpg" width="1131" height="625" alt="" loading="lazy">
  <img class="foto clara" src="/final-do-ano/champanhe-clara.webp" width="1400" height="1250" alt="" loading="lazy">
</header>
<main id="menu">
<div id="topo-menu">
<div class="busca" role="search">${I("lupa")}<input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Procurar no menu" aria-label="Procurar no menu"><button type="button" id="limpa" aria-label="Limpar a pesquisa" hidden>${I("fecha")}</button></div>
<nav id="tabs" aria-label="Menu"><span id="pilula" aria-hidden="true"></span>${grupos.map(s => `<a href="#sep-${s.id}" data-s="${s.id}">${I(s.icon)}<span>${T(s.name, s.nameEn)}</span></a>`).join("")}</nav>
</div>
<section id="res" aria-live="polite" hidden></section>
${grupos.map((s, i) => `<section class="sep" id="sep-${s.id}" data-s="${s.id}">
<h2 class="gr">${T(s.name, s.nameEn)}</h2>
<div class="cats">${s.categories.map(c => `<article><h3>${T(c.name, c.nameEn)}</h3>${FRASES[c.name] ? `<p class="sub">${T(...FRASES[c.name])}</p>` : ""}
${lista(c)}</article>`).join("\n")}</div>
${grupos[i + 1] ? `<a class="bt prox" href="#sep-${grupos[i + 1].id}">${T(`Ver ${grupos[i + 1].name.toLowerCase()}`, `See ${(grupos[i + 1].nameEn || grupos[i + 1].name).toLowerCase()}`)}${I("seta")}</a>` : ""}</section>`).join("\n")}
</main>
<footer><img class="logo" src="/final-do-ano/rio-logo.png" width="800" height="504" alt="Summer Rio Restaurante e Bar" loading="lazy">
<div class="botoes"><button type="button" class="bt reservar" aria-haspopup="dialog">${I("tel")}${T("Reservar mesas", "Book a table")}</button></div>
<div class="botoes"><a class="bt cheio" href="/final-do-ano/menu.pdf" download="Menu-Final-do-Ano-Rio.pdf">${I("baixar")}${T("Baixar menu em PDF", "Download menu (PDF, in Portuguese)")}</a></div></footer>
<dialog id="reservas" aria-labelledby="reservas-t">
<h2 id="reservas-t">${T("Reservar mesas", "Book a table")}</h2>
<p>${T("Toque num número para ligar", "Tap a number to call")}</p>
<a class="bt cheio" href="tel:+258850140636">${I("tel")}850140636</a>
<a class="bt cheio" href="tel:+258874547559">${I("tel")}874547559</a>
<button type="button" class="bt fechar">${I("fecha")}${T("Fechar", "Close")}</button>
</dialog>
<script>
  const root = document.documentElement, $ = s => [...document.querySelectorAll(s)], bs = $("#lang button");
  const lang = l => { root.dataset.l = root.lang = l; bs.forEach(b => b.setAttribute("aria-pressed", b.dataset.l === l)); try { localStorage.setItem("lang", l) } catch {} };
  bs.forEach(b => b.onclick = () => lang(b.dataset.l));
  try { if (localStorage.getItem("lang") === "en") lang("en") } catch {}
  // Claro ou escuro: a escolha fica guardada no aparelho
  const temas = $(".tema"), calmo = matchMedia("(prefers-reduced-motion: reduce)");
  let ultima = null;
  setTimeout(() => root.classList.remove("entrada"), 1600);
  const rotulo = () => { const en = root.dataset.l === "en", claro = root.dataset.t === "light"; temas.forEach(b => { b.title = claro ? (en ? "Dark mode" : "Modo escuro") : (en ? "Light mode" : "Modo claro"); b.setAttribute("aria-label", b.title) }) };
  temas.forEach(b => b.onclick = () => {
    const t = root.dataset.t === "light" ? "dark" : "light", foto = document.querySelector(t === "light" ? ".foto.clara" : ".foto.escura");
    const muda = () => { root.dataset.t = t; document.querySelector("meta[name=theme-color]").content = t === "light" ? "#f5f3f0" : "#151112"; rotulo() };
    try { localStorage.setItem("festa-tema", t) } catch {}
    root.classList.remove("entrada");
    if (!document.startViewTransition) return muda();
    // Espera um instante pela foto do outro modo, para não aparecer depois
    foto.loading = "eager";
    const c = b.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (!calmo.matches) root.classList.add("circulo");
    const vt = document.startViewTransition(async () => { await Promise.race([foto.decode().catch(() => {}), new Promise(f => setTimeout(f, 400))]); muda() });
    vt.ready.then(() => { if (!calmo.matches) root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + raio + "px at " + x + "px " + y + "px)"] }, { duration: 450, easing: "cubic-bezier(.77, 0, .175, 1)", pseudoElement: "::view-transition-new(root)" }) }).catch(() => {});
    vt.finished.finally(() => { if (vt === ultima) root.classList.remove("circulo") });
    ultima = vt;
  });
  bs.forEach(b => b.addEventListener("click", rotulo)); rotulo();

  // Reservas: os números abrem numa janela; fecha no botão, fora dela ou com Esc
  const reservas = document.getElementById("reservas");
  $(".reservar").forEach(b => b.onclick = () => reservas.showModal());
  reservas.onclick = e => { const c = reservas.getBoundingClientRect(), fora = e.target === reservas && (e.clientX < c.left || e.clientX > c.right || e.clientY < c.top || e.clientY > c.bottom); if (fora || e.target.closest(".fechar")) reservas.close() };

  // Uma só navegação: os 5 separadores. Dentro de cada um está tudo à vista.
  root.classList.add("js");
  const menu = document.getElementById("menu"), q = document.getElementById("q"), res = document.getElementById("res"), limpa = document.getElementById("limpa");
  const aoTopo = (suave) => scrollTo({ top: Math.ceil(menu.getBoundingClientRect().top + scrollY), behavior: suave ? "smooth" : "instant" });
  const seps = $(".sep"), pilula = document.getElementById("pilula");
  let atual = 0;
  const mostra = (suave) => {
    const alvo = document.getElementById(location.hash.slice(1)), sep = alvo?.closest(".sep");
    const on = sep || document.querySelector(".sep");
    q.value = ""; procura();
    if (!on) return;
    // O conteúdo entra do lado para onde a pílula anda
    const i = seps.indexOf(on);
    on.style.setProperty("--d", Math.sign(i - atual)); atual = i;
    pilula.style.transform = "translateX(calc(" + i * 100 + "% + " + i + " * var(--vao)))";
    seps.forEach(s => s.classList.toggle("on", s === on));
    $("#tabs a").forEach(a => a.dataset.s === on.dataset.s ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (alvo?.matches("article")) alvo.scrollIntoView(); else if (sep) aoTopo(suave);
  };
  // Da capa para o menu desce-se à vista, para se perceber onde ele está
  document.querySelector(".capa .bt.cheio").onclick = e => { if (calmo.matches) return; e.preventDefault(); history.pushState(null, "", e.currentTarget.hash); mostra(true) };
  document.getElementById("tabs").onclick = e => { const a = e.target.closest("a"); if (a && a.hash === location.hash) { e.preventDefault(); mostra() } };

  // Pesquisa em todo o menu, sem ligar a acentos nem maiúsculas, nas duas línguas
  const ITENS = ${JSON.stringify(grupos.flatMap(g => g.categories.flatMap(c => c.pratos.flatMap(q => q.v.map(x => ({ n: x.name, e: x.nameEn || x.name, t: x.size || "", u: x.sizeEn || x.size || "", c: c.name, f: c.nameEn || c.name, d: x.desc || "", g: x.descEn || "", p: x.price })))))).replace(/</g, "\\u003c")};
  const norma = s => s.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
  const html = s => s.replace(/[&<>"]/g, c => "&#" + c.charCodeAt() + ";");
  ITENS.forEach(x => { x.kn = " " + norma(x.n + " " + x.e + " " + x.t); x.kt = x.kn + " " + norma([x.c, x.f, x.d, x.g].join(" ")).replace(/[(),]/g, " ") });
  const num = n => String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g, "\\u00a0");
  function procura() {
    const en = root.dataset.l === "en", ps = norma(q.value).split(/\\s+/).filter(Boolean);
    limpa.hidden = !q.value; res.hidden = !ps.length; root.classList.toggle("buscar", !!ps.length);
    q.placeholder = en ? "Search the menu" : "Procurar no menu"; q.setAttribute("aria-label", q.placeholder); limpa.setAttribute("aria-label", en ? "Clear search" : "Limpar a pesquisa");
    if (!ps.length) { res.innerHTML = ""; return }
    // Cada palavra tem de começar uma palavra do item; as palavras inteiras no nome vêm primeiro
    const tem = (k, w) => k.includes(" " + w), certo = ITENS.filter(x => ps.every(w => tem(x.kt, w)));
    const nome = x => ps.every(w => tem(x.kn + " ", w + " ")) ? 0 : ps.every(w => tem(x.kt + " ", w + " ")) ? 1 : 2;
    certo.sort((a, b) => nome(a) - nome(b));
    res.innerHTML = certo.length
      ? '<div class="cartao"><p class="sub">' + certo.length + (en ? (certo.length > 1 ? " results" : " result") : (certo.length > 1 ? " resultados" : " resultado")) + '</p><ul class="lin">' + certo.map(x => "<li><div><b>" + html(en ? x.e : x.n) + "</b>" + (x.t ? " <small>" + html(en ? x.u : x.t) + "</small>" : "") + "<p>" + html(en ? x.f : x.c) + '</p></div><span class="p">' + num(x.p) + "<i>MT</i></span></li>").join("") + "</ul></div>"
      : '<div class="cartao nada"><b>' + (en ? "Nothing found" : "Não encontrámos nada") + "</b><p>" + (en ? "Try another word, such as “prawn” or “wine”." : "Tente outra palavra, como “camarão” ou “vinho”.") + '</p><button type="button" class="bt">${I("fecha")}' + (en ? "Clear search" : "Limpar a pesquisa") + "</button></div>";
  }
  const zera = () => { q.value = ""; procura(); q.focus({ preventScroll: true }) };
  q.oninput = () => { procura(); if (q.value) aoTopo() };
  q.onkeydown = e => { if (e.key === "Enter") q.blur(); if (e.key === "Escape") zera() };
  limpa.onclick = zera; res.onclick = e => { if (e.target.closest("button")) zera() };
  bs.forEach(b => b.addEventListener("click", procura));
  addEventListener("hashchange", () => mostra()); mostra();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("pronto")));
</script>
</body>
</html>
`;
}

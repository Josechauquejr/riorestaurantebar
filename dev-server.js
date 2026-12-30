// Servidor só para testar no computador: `npm run dev` e abrir http://localhost:3000
// - /api/*  → as mesmas funções que correm na Vercel
// - /admin  → o admin em React (Vite, com recarregamento automático)
// - /tablet → o menu do cliente como app instalável (gerado a partir do index.html)
// - resto   → o site público (index.html, menu.json, imagens)
// Sem BLOB_READ_WRITE_TOKEN, o menu gravado fica em .data/ (não vai para a Vercel).
// Palavra-passe local: "teste", ou outra com: $env:ADMIN_PASSWORD="..."; npm run dev
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { createServer as createVite } from "vite";
import { tabletHtml } from "./scripts/tablet.mjs";

// npm run preview → serve o admin já compilado (dist/admin), com service worker e cache como na Vercel
const DIST = process.argv.includes("--dist");

const PORT = Number(process.env.PORT) || 3000;
process.env.ADMIN_PASSWORD ||= "teste";
process.env.WAITER_PASSWORD ||= "garcom";
const ROOT = process.cwd();
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".pdf": "application/pdf", ".svg": "image/svg+xml", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json" };
const API = { menu: "./api/menu.js", login: "./api/login.js", history: "./api/history.js", ai: "./api/ai.js", "final-do-ano": "./api/final-do-ano.js" };
const PRIVATE = /[\\/](\.data|\.git|node_modules|lib|api|admin-app|scripts|dist)([\\/]|$)/;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const m = url.pathname.match(/^\/api\/([\w-]+)$/);
  if (m && API[m[1]]) return (await import(API[m[1]])).default(req, res);
  // O menu da festa: os mesmos endereços que o vercel.json define
  if (url.pathname === "/final-do-ano" || url.pathname === "/final-do-ano/menu.pdf") {
    req.url = "/api/final-do-ano" + (url.pathname.endsWith(".pdf") ? "?doc=menu" : "");
    return (await import(API["final-do-ano"])).default(req, res);
  }
  if (url.pathname === "/admin" || url.pathname === "/admin.html") { res.writeHead(302, { Location: "/admin/" }); return res.end(); }
  if (url.pathname === "/tablet") { res.writeHead(302, { Location: "/tablet/" }); return res.end(); }
  if (url.pathname === "/tablet/") {
    res.setHeader("Content-Type", TYPES[".html"]);
    return res.end(tabletHtml(await readFile(join(ROOT, "index.html"), "utf8")));
  }
  if (DIST && url.pathname.startsWith("/admin/")) {
    let rel = decodeURIComponent(url.pathname.slice("/admin/".length)) || "index.html";
    if (rel === "qr") rel = "qr.html"; // como na Vercel (cleanUrls)
    const f = normalize(join(ROOT, "dist", "admin", rel));
    if (!f.startsWith(join(ROOT, "dist", "admin"))) { res.statusCode = 404; return res.end("404"); }
    const body = await readFile(f).catch(() => readFile(join(ROOT, "dist", "admin", "index.html")));
    res.setHeader("Content-Type", TYPES[extname(f)] || TYPES[".html"]);
    if (/sw.js$|.webmanifest$|index.html$/.test(f)) res.setHeader("Cache-Control", "no-cache");
    return res.end(body);
  }
  if (url.pathname.startsWith("/admin/") || url.pathname.startsWith("/@") || url.pathname.startsWith("/node_modules/"))
    return vite.middlewares(req, res);

  let p = decodeURIComponent(url.pathname);
  if (p === "/") p = "/index.html";
  else if (!extname(p)) p += ".html";
  if (p.startsWith("/final-do-ano/") && !p.endsWith("/menu.json")) p = p.replace("/final-do-ano/", "/final-do-ano/public/");
  const file = normalize(join(ROOT, p));
  if (!file.startsWith(ROOT) || PRIVATE.test(file.slice(ROOT.length))) { res.statusCode = 404; return res.end("404"); }
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch { res.statusCode = 404; res.end("404"); }
});

const vite = DIST ? null : await createVite({
  configFile: "admin-app/vite.config.js",
  server: { middlewareMode: true, hmr: { server } },
  appType: "spa",
});

server.on("error", err => {
  if (err.code !== "EADDRINUSE") throw err;
  console.error(`\nA porta ${PORT} já está ocupada: o servidor do menu já está a correr noutro terminal.\nPare-o lá com Ctrl+C, ou use outra porta: $env:PORT="3001"; npm run dev\n`);
  process.exit(1);
}).listen(PORT, () => console.log(`\n  Site:  http://localhost:${PORT}\n  Admin: http://localhost:${PORT}/admin  (admin: ${process.env.ADMIN_PASSWORD} · garçom: ${process.env.WAITER_PASSWORD})\n`));

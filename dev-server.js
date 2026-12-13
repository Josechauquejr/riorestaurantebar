// Servidor só para testar no computador: `npm run dev` e abrir http://localhost:3000
// Sem BLOB_READ_WRITE_TOKEN, o menu gravado fica em .data/ (não vai para a Vercel).
// Defina a palavra-passe local com: $env:ADMIN_PASSWORD="teste"; npm run dev
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = Number(process.env.PORT) || 3000;
process.env.ADMIN_PASSWORD ||= "teste";
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".png": "image/png", ".pdf": "application/pdf", ".js": "text/javascript" };
const API = { menu: "./api/menu.js", login: "./api/login.js", history: "./api/history.js" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const m = url.pathname.match(/^\/api\/(\w+)$/);
  if (m && API[m[1]]) return (await import(API[m[1]])).default(req, res);
  let p = decodeURIComponent(url.pathname);
  if (p === "/") p = "/index.html";
  else if (!extname(p)) p += ".html";
  const file = normalize(join(process.cwd(), p));
  if (!file.startsWith(process.cwd()) || /[\\/](\.data|node_modules|lib|api)[\\/]/.test(file.slice(process.cwd().length))) { res.statusCode = 404; return res.end(); }
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch { res.statusCode = 404; res.end("404"); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}  (admin: /admin, palavra-passe: ${process.env.ADMIN_PASSWORD})`));

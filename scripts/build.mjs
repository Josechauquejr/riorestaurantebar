// Build para a Vercel: compila o admin (React) para dist/admin e copia o site público para dist/.
import { build } from "vite";
import { cp, readdir, rm, mkdir, readFile, writeFile } from "node:fs/promises";
import { tabletHtml } from "./tablet.mjs";

const STATIC = /\.(html|png|jpe?g|webp|svg|ico|pdf|txt)$/i;
const SKIP = new Set(["admin.html"]);

await rm("dist", { recursive: true, force: true });
await build({ configFile: "admin-app/vite.config.js" });
await mkdir("dist", { recursive: true });
const files = (await readdir(".", { withFileTypes: true }))
  .filter(f => f.isFile() && !SKIP.has(f.name) && (STATIC.test(f.name) || f.name === "menu.json"));
for (const f of files) await cp(f.name, `dist/${f.name}`);
// O menu do cliente como app para o tablet dos garçons
await cp("tablet", "dist/tablet", { recursive: true });
await writeFile("dist/tablet/index.html", tabletHtml(await readFile("index.html", "utf8")));
// O menu da festa: a página e os PDFs vêm de /api/final-do-ano; aqui vão as imagens e o menu inicial
await cp("final-do-ano/public", "dist/final-do-ano", { recursive: true });
await cp("final-do-ano/menu.json", "dist/final-do-ano/menu.json");
console.log(`Site copiado para dist/: ${files.map(f => f.name).join(", ")}`);

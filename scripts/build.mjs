// Build para a Vercel: compila o admin (React) para dist/admin e copia o site público para dist/.
import { build } from "vite";
import { cp, readdir, rm, mkdir } from "node:fs/promises";

const STATIC = /\.(html|png|jpe?g|webp|svg|ico|pdf|txt)$/i;
const SKIP = new Set(["admin.html"]);

await rm("dist", { recursive: true, force: true });
await build({ configFile: "admin-app/vite.config.js" });
await mkdir("dist", { recursive: true });
const files = (await readdir(".", { withFileTypes: true }))
  .filter(f => f.isFile() && !SKIP.has(f.name) && (STATIC.test(f.name) || f.name === "menu.json"));
for (const f of files) await cp(f.name, `dist/${f.name}`);
console.log(`Site copiado para dist/: ${files.map(f => f.name).join(", ")}`);

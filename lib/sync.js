// Sincronização automática: quando um deploy traz um menu.json diferente, as mudanças do ficheiro
// são juntadas ao menu do admin (merge a três vias, ver merge.js). Os esgotados ficam como no admin.
// Corre no servidor ao ler ou gravar o menu; cada instância lembra-se do ficheiro que já juntou.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { cleanMenu } from "./validate.js";
import { mergeMenu } from "./merge.js";
import { loadBase, saveBase, loadLatest, saveMenu } from "./store.js";

let done = null;   // hash do menu.json já sincronizado nesta instância
let running = null;

async function run() {
  const raw = await readFile(join(process.cwd(), "menu.json"), "utf8");
  const hash = createHash("sha256").update(raw).digest("hex");
  if (done === hash) return;
  const base = await loadBase();
  if (base?.hash === hash) { done = hash; return; }
  const file = cleanMenu(JSON.parse(raw));
  const latest = await loadLatest();
  if (latest) {
    const merged = cleanMenu(mergeMenu(base?.menu, latest.menu, file, { keepHidden: true }));
    if (JSON.stringify(merged) !== JSON.stringify(latest.menu)) await saveMenu(merged);
  }
  await saveBase({ hash, menu: file, at: new Date().toISOString() });
  done = hash;
}

// Nunca faz falhar a leitura do menu: se a sincronização der erro, fica para a próxima vez.
export async function syncMenuFile() {
  if (!running) running = run().catch(err => console.error("Sincronização do menu.json falhou", err)).finally(() => { running = null; });
  return running;
}

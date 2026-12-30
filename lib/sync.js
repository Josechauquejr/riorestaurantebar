// Sincronização automática: quando um deploy traz um menu.json diferente, as mudanças do ficheiro
// são juntadas ao menu do admin (merge a três vias, ver merge.js). Os esgotados ficam como no admin.
// Corre no servidor ao ler ou gravar o menu; cada instância lembra-se do ficheiro que já juntou.
import { createHash } from "node:crypto";
import { cleanMenu } from "./validate.js";
import { mergeMenu } from "./merge.js";
import { lerFicheiro, MENUS } from "./menus.js";
import { loadBase, saveBase, loadLatest, saveMenu } from "./store.js";

const done = {};      // menu → hash do ficheiro já sincronizado nesta instância
const running = {};

async function run(m) {
  const raw = await lerFicheiro(m);
  const hash = createHash("sha256").update(raw).digest("hex");
  if (done[m] === hash) return;
  const base = await loadBase(m);
  if (base?.hash === hash) { done[m] = hash; return; }
  const file = cleanMenu(JSON.parse(raw));
  const latest = await loadLatest(m);
  if (latest) {
    const merged = cleanMenu(mergeMenu(base?.menu, latest.menu, file, { keepHidden: true }));
    if (JSON.stringify(merged) !== JSON.stringify(latest.menu)) await saveMenu(merged, m);
  }
  await saveBase({ hash, menu: file, at: new Date().toISOString() }, m);
  done[m] = hash;
}

// Nunca faz falhar a leitura do menu: se a sincronização der erro, fica para a próxima vez.
export async function syncMenuFile(m = "menu") {
  running[m] ||= run(m).catch(err => console.error(`Sincronização de ${MENUS[m].ficheiro} falhou`, err)).finally(() => { delete running[m]; });
  return running[m];
}

// O menu que o site mostra agora: o gravado no admin ou, se não houver ou o armazenamento falhar, o do ficheiro.
export async function menuAtual(m) {
  let bom = true;
  try {
    await syncMenuFile(m);
    const l = await loadLatest(m);
    if (l) return { menu: l.menu, bom };
  } catch { bom = false; }
  return { menu: cleanMenu(JSON.parse(await lerFicheiro(m))), bom };
}

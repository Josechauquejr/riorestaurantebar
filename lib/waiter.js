// O garçom só pode mudar "esgotado/disponível". O servidor parte do menu gravado e copia apenas
// esse interruptor do que o garçom enviou, item a item (pelo nome do grupo, da categoria e do item).
// Assim, mesmo que alguém envie outras mudanças, preços e itens ficam como estavam.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadMenu } from "./store.js";

// Chave de cada item: categoria | subcategoria | nome | n.º de ordem entre itens com o mesmo nome
// (há nomes repetidos com porções diferentes, como duas "Picanha")
const norm = s => String(s).trim().toLowerCase();
function eachItem(menu, fn) {
  for (const g of menu.groups || []) for (const c of g.categories || []) {
    const seen = new Map();
    for (const i of c.items || []) { const n = norm(i.name) + "|" + norm(i.size), k = seen.get(n) || 0; seen.set(n, k + 1); fn(i, [norm(g.name), norm(c.name), n, k].join("|")); }
  }
}

export async function currentMenu() {
  return (await loadMenu()) || JSON.parse(await readFile(join(process.cwd(), "menu.json"), "utf8"));
}

export function applyAvailability(base, sent) {
  const wanted = new Map();
  eachItem(sent, (i, k) => wanted.set(k, !!i.hidden));
  const next = structuredClone(base);
  let changed = 0;
  eachItem(next, (i, k) => { if (wanted.has(k) && wanted.get(k) !== !!i.hidden) { i.hidden = wanted.get(k); changed++; } });
  return { menu: next, changed };
}

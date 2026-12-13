// O garçom só pode mudar "esgotado/disponível". O servidor parte do menu gravado e copia apenas
// esse interruptor do que o garçom enviou, item a item (pelo nome do grupo, da categoria e do item).
// Assim, mesmo que alguém envie outras mudanças, preços e itens ficam como estavam.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadMenu } from "./store.js";

const key = (g, c, i) => [g.name, c.name, i.name].map(s => String(s).trim().toLowerCase()).join("|");

export async function currentMenu() {
  return (await loadMenu()) || JSON.parse(await readFile(join(process.cwd(), "menu.json"), "utf8"));
}

export function applyAvailability(base, sent) {
  const wanted = new Map();
  for (const g of sent.groups || []) for (const c of g.categories || []) for (const i of c.items || []) wanted.set(key(g, c, i), !!i.hidden);
  const next = structuredClone(base);
  let changed = 0;
  for (const g of next.groups) for (const c of g.categories) for (const i of c.items) {
    const k = key(g, c, i);
    if (wanted.has(k) && wanted.get(k) !== !!i.hidden) { i.hidden = wanted.get(k); changed++; }
  }
  return { menu: next, changed };
}

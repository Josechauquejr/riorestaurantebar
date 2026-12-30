// Junção a três vias ("merge") do menu, como no git:
//   base   → a versão de partida comum
//   ours   → o que está gravado agora (admin)
//   theirs → a versão que chega (o menu.json novo, ou uma gravação feita sobre uma versão antiga)
// Regras, para categorias, subcategorias e itens (identificados pelo nome):
//   - o que "theirs" mudou em relação à base entra; o resto fica como em "ours";
//   - o que "theirs" acrescentou entra (na posição certa); o que "theirs" apagou sai;
//   - o que "ours" acrescentou ou apagou mantém-se;
//   - se os dois mudaram o mesmo campo, vence "theirs".
// Nomes repetidos na mesma lista (ex.: duas "Picanha", de 350 g e de 900 g) distinguem-se pela porção;
// só se também a porção for igual é que conta a ordem.
// keepHidden: o esgotado/disponível vem sempre de "ours" (sincronização com o menu.json, porque o
// ficheiro não sabe o que acabou hoje), também para itens que mudaram de subcategoria.

const norm = s => String(s ?? "").trim().toLowerCase();
const same = (a, b) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "");

// Chave de cada elemento: nome + porção + n.º de vezes que essa combinação já apareceu antes na lista
function keyed(list = []) {
  const seen = new Map();
  return list.map(x => { const n = norm(x.name) + "|" + norm(x.size), i = seen.get(n) || 0; seen.set(n, i + 1); return [`${n}#${i}`, x]; });
}

const GROUP_FIELDS = ["name", "nameEn", "icon"];
const CAT_FIELDS = ["name", "nameEn"];
const ITEM_FIELDS = ["name", "nameEn", "desc", "descEn", "size", "sizeEn", "price", "hidden", "ref"];

function mergeFields(base, ours, theirs, fields, keepHidden) {
  const out = { ...ours };
  for (const f of fields) {
    if (keepHidden && f === "hidden") continue;
    if (!base || !same(theirs[f], base[f])) out[f] = theirs[f];
  }
  return out;
}

// Junta duas listas ordenadas; child junta o que está dentro de cada elemento; fresh trata os que entram novos.
function mergeList(base, ours, theirs, fields, child, keepHidden, fresh = x => structuredClone(x)) {
  const B = new Map(keyed(base)), T = new Map(keyed(theirs));
  const out = [];
  for (const [key, o] of keyed(ours)) {
    const b = B.get(key), t = T.get(key);
    if (b && !t) continue;                         // "theirs" apagou
    if (!t) { out.push([key, o]); continue; }      // só existe em "ours" (acrescentado no admin)
    const m = mergeFields(b, o, t, fields, keepHidden);
    out.push([key, child ? child(m, b, o, t) : m]);
  }
  // Novos em "theirs": entram logo a seguir ao elemento que os antecede no "theirs"
  const tk = keyed(theirs);
  tk.forEach(([key, t], i) => {
    if (out.some(([k]) => k === key) || B.has(key)) return;   // já está, ou foi apagado de propósito no admin
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const p = out.findIndex(([k]) => k === tk[j][0]);
      if (p >= 0) { at = p + 1; break; }
    }
    out.splice(at, 0, [key, fresh(t)]);
  });
  // Se "theirs" mudou a ordem do que já existia, segue essa ordem (o que só existe em "ours"
  // continua colado ao elemento que tinha antes)
  const order = list => keyed(list).map(([k]) => k).filter(k => B.has(k) && T.has(k));
  if (order(base).join() !== order(theirs).join()) {
    const pos = new Map(tk.map(([k], i) => [k, i]));
    const blocks = [];
    for (const e of out) (pos.has(e[0]) || !blocks.length ? blocks.push([e]) : blocks.at(-1).push(e));
    blocks.sort((a, b) => (pos.get(a[0][0]) ?? -1) - (pos.get(b[0][0]) ?? -1));
    return blocks.flat().map(([, x]) => x);
  }
  return out.map(([, x]) => x);
}

export function mergeMenu(base, ours, theirs, { keepHidden = false } = {}) {
  base = base || { groups: [] };
  // Esgotados de hoje por nome (só os nomes sem ambiguidade), para itens que chegam noutro sítio
  const hiddenNow = new Map();
  if (keepHidden) for (const g of ours.groups) for (const c of g.categories) for (const i of c.items) {
    const n = norm(i.name), h = !!i.hidden;
    hiddenNow.set(n, hiddenNow.has(n) && hiddenNow.get(n) !== h ? null : h);
  }
  const freshItem = it => { const x = structuredClone(it); const h = hiddenNow.get(norm(it.name)); if (h != null) x.hidden = h; return x; };
  const freshCat = c => ({ ...structuredClone(c), items: c.items.map(freshItem) });
  const freshGroup = g => ({ ...structuredClone(g), categories: g.categories.map(freshCat) });
  return {
    groups: mergeList(base.groups, ours.groups, theirs.groups, GROUP_FIELDS, (g, bg, og, tg) => ({
      ...g,
      categories: mergeList(bg?.categories, og.categories, tg.categories, CAT_FIELDS, (c, bc, oc, tc) => ({
        ...c,
        items: mergeList(bc?.items, oc.items, tc.items, ITEM_FIELDS, null, keepHidden, freshItem),
      }), keepHidden, freshCat),
    }), keepHidden, freshGroup),
  };
}

// Junção a três vias ("merge") do menu, como no git:
//   base   → a versão de partida comum
//   ours   → o que está gravado agora (admin)
//   theirs → a versão que chega (o menu.json novo, ou uma gravação feita sobre uma versão antiga)
// Regras, para grupos, categorias e itens (identificados pelo nome):
//   - o que "theirs" mudou em relação à base entra; o resto fica como em "ours";
//   - o que "theirs" acrescentou entra (na posição certa); o que "theirs" apagou sai;
//   - o que "ours" acrescentou ou apagou mantém-se;
//   - se os dois mudaram o mesmo campo, vence "theirs".
// keepHidden: o esgotado/disponível vem sempre de "ours" (usado na sincronização com o menu.json,
// porque o ficheiro não sabe o que acabou hoje).

const k = s => String(s ?? "").trim().toLowerCase();
const same = (a, b) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "");

const GROUP_FIELDS = ["name", "nameEn", "icon"];
const CAT_FIELDS = ["name", "nameEn"];
const ITEM_FIELDS = ["name", "nameEn", "desc", "descEn", "size", "sizeEn", "price", "hidden"];

function mergeFields(base, ours, theirs, fields, keepHidden) {
  const out = { ...ours };
  for (const f of fields) {
    if (keepHidden && f === "hidden") continue;
    if (!base || !same(theirs[f], base[f])) out[f] = theirs[f];
  }
  return out;
}

// Junta duas listas ordenadas de elementos com nome; child faz a junção do que está dentro de cada um.
function mergeList(base = [], ours = [], theirs = [], fields, child, keepHidden) {
  const B = new Map(base.map(x => [k(x.name), x]));
  const T = new Map(theirs.map(x => [k(x.name), x]));
  const out = [];
  for (const o of ours) {
    const key = k(o.name), b = B.get(key), t = T.get(key);
    if (b && !t) continue;                       // "theirs" apagou
    if (!t) { out.push(o); continue; }           // só existe em "ours" (acrescentado no admin)
    const m = mergeFields(b, o, t, fields, keepHidden);
    out.push(child ? child(m, b, o, t) : m);
  }
  // Novos em "theirs": entram logo a seguir ao elemento que os antecede no "theirs"
  const have = new Set(out.map(x => k(x.name)));
  theirs.forEach((t, i) => {
    const key = k(t.name);
    if (have.has(key) || B.has(key)) return;     // já está, ou foi apagado de propósito no admin
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const p = out.findIndex(x => k(x.name) === k(theirs[j].name));
      if (p >= 0) { at = p + 1; break; }
    }
    out.splice(at, 0, structuredClone(t));
    have.add(key);
  });
  return out;
}

export function mergeMenu(base, ours, theirs, { keepHidden = false } = {}) {
  base = base || { groups: [] };
  return {
    groups: mergeList(base.groups, ours.groups, theirs.groups, GROUP_FIELDS, (g, bg, og, tg) => ({
      ...g,
      categories: mergeList(bg?.categories, og.categories, tg.categories, CAT_FIELDS, (c, bc, oc, tc) => ({
        ...c,
        items: mergeList(bc?.items, oc.items, tc.items, ITEM_FIELDS, null, keepHidden),
      }), keepHidden),
    }), keepHidden),
  };
}

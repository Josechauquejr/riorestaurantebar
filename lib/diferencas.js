// Compara o menu normal com o da festa: o que muda de preço, o que sai e o que só existe na festa.
// Cada item da festa diz a que item do menu normal corresponde (ref = "categoria|nome|porção").
// O resultado segue a ordem e os nomes do menu normal, que são os que estão no sistema de gestão.
const norm = s => String(s ?? "").trim().toLowerCase();
const chave = (c, n, t) => [c, n, t].map(norm).join("|");

export function diferencas(normal, festa) {
  const daFesta = new Map(), novos = [];
  const existe = new Set(normal.groups.flatMap(g => g.categories.flatMap(c => c.items.map(i => chave(c.name, i.name, i.size)))));
  for (const g of festa.groups) for (const c of g.categories) for (const i of c.items) {
    if (i.hidden) continue;
    const k = norm(i.ref);
    if (k && existe.has(k) && !daFesta.has(k)) daFesta.set(k, i);
    else novos.push({ seccao: `${g.name} · ${c.name}`, nome: i.name, porcao: i.size, festa: i.price });
  }
  const mudam = [], saem = [], iguais = [];
  for (const g of normal.groups) for (const c of g.categories) for (const i of c.items) {
    const f = daFesta.get(chave(c.name, i.name, i.size));
    const linha = { seccao: g.name === c.name ? c.name : `${g.name} · ${c.name}`, nome: i.name, porcao: i.size, normal: i.price };
    if (!f) { if (!i.hidden) saem.push(linha); }
    else if (f.price === i.price) iguais.push(linha);
    else mudam.push({ ...linha, festa: f.price, diferenca: f.price - i.price });
  }
  return { mudam, saem, novos, iguais };
}

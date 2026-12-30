// O mesmo prato em vários tamanhos fica numa só entrada
export function juntar(items) {
  const out = [];
  for (const x of items) {
    let q = out.find(y => y.name === x.name);
    if (!q) out.push(q = { name: x.name, nameEn: x.nameEn, desc: x.desc, descEn: x.descEn, v: [] });
    q.v.push(x);
  }
  return out;
}

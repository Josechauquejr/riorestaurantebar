import { HttpError } from "./http.js";

export const ICONS = ["food", "drinks", "wine", "cock", "spirit", "shot", "juice", "bottle"];

const str = (v, max, field) => {
  if (v == null) return "";
  if (typeof v !== "string") throw new HttpError(400, `Campo inválido: ${field}`);
  const s = v.trim();
  if (s.length > max) throw new HttpError(400, `Texto demasiado longo em ${field} (máx. ${max}).`);
  return s;
};
const req = (v, max, field) => {
  const s = str(v, max, field);
  if (!s) throw new HttpError(400, `Falta preencher: ${field}`);
  return s;
};
const list = (v, field, max) => {
  if (!Array.isArray(v)) throw new HttpError(400, `Lista inválida: ${field}`);
  if (v.length > max) throw new HttpError(400, `Demasiados elementos em ${field}.`);
  return v;
};

// Confirma a forma do menu e devolve uma cópia limpa (sem campos estranhos).
export function cleanMenu(menu) {
  if (!menu || typeof menu !== "object") throw new HttpError(400, "Menu inválido.");
  return {
    groups: list(menu.groups, "grupos", 12).map((g, gi) => {
      const gn = req(g?.name, 40, `nome do grupo ${gi + 1}`);
      return {
        name: gn,
        nameEn: str(g.nameEn, 40, `nome EN de ${gn}`) || gn,
        icon: ICONS.includes(g.icon) ? g.icon : "food",
        categories: list(g.categories, `categorias de ${gn}`, 40).map((c, ci) => {
          const cn = req(c?.name, 60, `nome da categoria ${ci + 1} em ${gn}`);
          return {
            name: cn,
            nameEn: str(c.nameEn, 60, `nome EN de ${cn}`) || cn,
            items: list(c.items, `itens de ${cn}`, 200).map((it, ii) => {
              const n = req(it?.name, 80, `nome do item ${ii + 1} em ${cn}`);
              const price = Number(it.price);
              if (!Number.isFinite(price) || price < 0 || price > 10_000_000)
                throw new HttpError(400, `Preço inválido em ${n} (${cn}).`);
              // ref: o item do menu normal a que este corresponde ("categoria|nome|porção"), para comparar preços
              const ref = str(it.ref, 180, `ligação de ${n}`);
              const size = str(it.size, 30, `porção de ${n}`);
              return {
                name: n,
                nameEn: str(it.nameEn, 80, `nome EN de ${n}`) || n,
                desc: str(it.desc, 200, `descrição de ${n}`),
                descEn: str(it.descEn, 200, `descrição EN de ${n}`),
                size,
                sizeEn: str(it.sizeEn, 30, `porção EN de ${n}`) || size,
                price: Math.round(price),
                hidden: it.hidden === true,
                ...(ref && { ref }),
              };
            }),
          };
        }),
      };
    }),
  };
}

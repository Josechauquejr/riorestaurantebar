import {
  UtensilsCrossed, CupSoda, Wine, Martini, GlassWater, Beef, Fish, Drumstick, Soup, Coffee, Beer,
  CakeSlice, Salad, Sandwich,
} from "lucide-react";

// Ícones dos grupos (os mesmos 5 que o site público conhece)
export const GROUP_ICONS = { food: UtensilsCrossed, drinks: CupSoda, wine: Wine, cock: Martini, spirit: GlassWater };
export const GROUP_LABEL = { food: "Comida", drinks: "Bebidas", wine: "Vinhos", cock: "Cocktails", spirit: "Destilados" };

export const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Ícone da categoria escolhido pelo nome: encontra-se a categoria sem ler (atenção pré-atenta)
const BY_NAME = [
  [/marisc|peixe|camar|lula/, Fish],
  [/frango|aves/, Drumstick],
  [/carne|grelhad|bife|picanha/, Beef],
  [/sopa|entrada/, Soup],
  [/cafe|\bcha/, Coffee],
  [/cervej|sidra/, Beer],
  [/vinho|espumante|sangria/, Wine],
  [/cocktail|caipir|mojito/, Martini],
  [/sobremesa|doce|bolo/, CakeSlice],
  [/acompanh|salada|legume/, Salad],
  [/refriger|sumo|agua|soda/, CupSoda],
  [/petisc|prato|lanche|hamb/, Sandwich],
  [/whisk|gin|vodka|aperit|destil|rum|tequila/, GlassWater],
];
export function catIcon(name, groupIcon) {
  const n = norm(name);
  for (const [re, Icon] of BY_NAME) if (re.test(n)) return Icon;
  return GROUP_ICONS[groupIcon] || UtensilsCrossed;
}

export const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

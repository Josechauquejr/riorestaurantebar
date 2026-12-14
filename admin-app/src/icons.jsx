import {
  UtensilsCrossed, CupSoda, Wine, Martini, GlassWater, Beef, Fish, Drumstick, Soup, Coffee, Beer,
  CakeSlice, Salad, Sandwich,
} from "lucide-react";

// Copo de shot: o mesmo desenho que o site público usa (o lucide não tem um)
export function Shot({ size = 24, strokeWidth = 2, className, ...rest }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...rest}>
      <path d="M6 7h12l-1.5 12.5A1.7 1.7 0 0 1 14.8 21H9.2a1.7 1.7 0 0 1-1.7-1.5ZM7.6 17h8.8M6.8 12h10.4M12 2v2M8.5 3l1 1.5M15.5 3l-1 1.5" />
    </svg>
  );
}

// Sumos e garrafa: também iguais aos do site público
const svgIcon = d => function Icon({ size = 24, strokeWidth = 2, className, ...rest }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...rest}>
      <path d={d} />
    </svg>
  );
};
export const Juice = svgIcon("M6 8h12l-1.2 12a1.5 1.5 0 0 1-1.5 1.3H8.7A1.5 1.5 0 0 1 7.2 20ZM12 8l3-6h3M7.2 13h9.6");
export const Bottle = svgIcon("M10 2h4M10 2v5l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l-2-3V2M8 14h8");

// Ícones das categorias (os mesmos que o site público conhece)
export const GROUP_ICONS = { food: UtensilsCrossed, drinks: CupSoda, wine: Wine, cock: Martini, spirit: GlassWater, shot: Shot, juice: Juice, bottle: Bottle };
export const GROUP_LABEL = { food: "Comida", drinks: "Bebidas", wine: "Vinhos", cock: "Cocktails", spirit: "Destilados", shot: "Shots", juice: "Sumos", bottle: "Garrafas" };

export const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Ícone da subcategoria escolhido pelo nome: encontra-se a subcategoria sem ler (atenção pré-atenta)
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
  [/shot/, Shot],
  [/whisk|gin|vodka|aperit|destil|rum|tequila/, GlassWater],
];
export function catIcon(name, groupIcon) {
  const n = norm(name);
  for (const [re, Icon] of BY_NAME) if (re.test(n)) return Icon;
  return GROUP_ICONS[groupIcon] || UtensilsCrossed;
}

export const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

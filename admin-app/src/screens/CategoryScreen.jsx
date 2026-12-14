import { Plus } from "lucide-react";
import { TopBar, MoreButton, ItemRow } from "./common.jsx";
import { State } from "../ui/Illustration.jsx";
import { plural } from "../icons.jsx";

export default function CategoryScreen({ menu, g, c, sync, onRetry, go, act, flash, admin }) {
  const G = menu.groups[g], C = G?.categories[c];
  if (!C) return (
    <div className="screen"><TopBar title="Subcategoria" back onBack={() => go("#/")} />
      <State kind="error" title="Esta subcategoria já não existe" text="Pode ter sido apagada ou mudada de sítio.">
        <button type="button" className="btn primary" onClick={() => go("#/")}>Voltar ao menu</button>
      </State></div>
  );
  const off = C.items.filter(x => x.hidden).length;
  return (
    <div className="screen">
      <TopBar title={C.name} back onBack={() => go("#/")} sync={sync} onRetry={onRetry}
        right={admin ? <MoreButton label={`Opções de ${C.name}`} onClick={() => act.categoryOptions(g, c)} /> : null} />
      <div className="section-t"><span>{G.name} · {plural(C.items.length, "item", "itens")}{off ? ` · ${plural(off, "esgotado", "esgotados")}` : ""}</span></div>
      {C.items.length ? (
        <>
        <div className="items">
          {C.items.map((it, i) => (
            <ItemRow key={i} it={it} flash={flash === `${g}.${c}.${i}`} onEdit={admin ? () => act.editItem(g, c, i) : undefined} onToggle={on => act.toggle(g, c, i, on)} />
          ))}
        </div>
        {admin && <button type="button" className="addcard" style={{ marginTop: 12 }} onClick={() => act.addItem(g, c)}><Plus size={20} />Novo item em {C.name}</button>}
        </>
      ) : (
        <State kind="empty" title="Ainda não há itens aqui" text={admin ? `Adicione o primeiro item de ${C.name}: basta o nome e o preço.` : "Esta subcategoria ainda não tem itens."}>
          {admin && <button type="button" className="btn primary" onClick={() => act.addItem(g, c)}><Plus size={18} />Novo item</button>}
        </State>
      )}
    </div>
  );
}

import { useState } from "react";
import { Search, X, ChevronRight, Plus, FolderPlus, EyeOff, FileDown } from "lucide-react";
import { TopBar, MoreButton, ItemRow } from "./common.jsx";
import { State } from "../ui/Illustration.jsx";
import { InstallCard } from "../ui/Install.jsx";
import { GROUP_ICONS, catIcon, norm, plural } from "../icons.jsx";

export default function MenuScreen({ qual, menu, curG, setCurG, sync, onRetry, go, act, admin }) {
  const [q, setQ] = useState("");
  const G = menu.groups[curG];
  const t = norm(q.trim());

  const results = [];
  if (t) menu.groups.forEach((gr, g) => gr.categories.forEach((C, c) => C.items.forEach((it, i) => {
    if (norm([it.name, it.nameEn, it.desc, C.name, C.nameEn].join(" ")).includes(t)) results.push({ it, g, c, i, C });
  })));

  return (
    <div className="screen">
      <TopBar title="Menu" sync={sync} onRetry={onRetry} />

      {!t && <InstallCard />}

      {!t && admin && qual === "final-do-ano" && (
        <button type="button" className="opt" style={{ marginBottom: 12 }} onClick={act.alteracoes}>
          <span className="tile sm"><FileDown size={19} /></span><span className="ct"><b>Baixar PDF das alterações</b><small>Preço normal, preço da festa e diferença de cada item</small></span><ChevronRight className="chev" size={19} />
        </button>
      )}

      {(
        <div className="search">
          <Search size={19} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Procurar um prato ou bebida…" aria-label="Procurar no menu" enterKeyHint="search" />
          {q && <button type="button" className="ib" onClick={() => setQ("")} aria-label="Limpar"><X size={18} /></button>}
        </div>
      )}

      {t ? (
        results.length ? <>
          <div className="section-t"><span>{plural(results.length, "resultado", "resultados")}</span></div>
          <div className="items">
            {results.slice(0, 60).map(({ it, g, c, i, C }) => (
              <ItemRow key={`${g}.${c}.${i}`} it={it} sub={C.name} onEdit={admin ? () => act.editItem(g, c, i) : undefined} onToggle={on => act.toggle(g, c, i, on)} />
            ))}
          </div>
        </> : <State kind="search" title="Nada encontrado" text={`Não há nada com “${q.trim()}”. Experimente outra palavra, em português ou inglês.`}>
          <button type="button" className="btn" onClick={() => setQ("")}><X size={18} />Limpar pesquisa</button>
        </State>
      ) : !menu.groups.length ? (
        <State kind="default" title="O menu está vazio" text="Comece por criar uma categoria, por exemplo “Comida”.">
          {admin && <button type="button" className="btn primary" onClick={act.addGroup}><Plus size={18} />Nova categoria</button>}
        </State>
      ) : <>
        <div className="chips" role="tablist" aria-label="Categorias">
          {menu.groups.map((gr, g) => { const Icon = GROUP_ICONS[gr.icon]; const n = gr.categories.reduce((s, c) => s + c.items.length, 0); return (
            <button key={g} type="button" role="tab" className="chip" style={{ "--i": g }} aria-pressed={g === curG} aria-selected={g === curG} onClick={() => setCurG(g)}>
              {Icon && <Icon size={22} />}<span className="cn">{gr.name}</span><b>{n}</b>
            </button>); })}
        </div>

        <div className="section-t swap" key={`t${curG}`}>
          <span>{G.name} · {plural(G.categories.length, "subcategoria", "subcategorias")}</span>
          {admin && <MoreButton label={`Opções da categoria ${G.name}`} onClick={() => act.groupOptions(curG)} />}
        </div>

        {G.categories.length ? (
          <div className="list" key={`l${curG}`}>
            {G.categories.map((C, c) => {
              const Icon = catIcon(C.name, G.icon), off = C.items.filter(x => x.hidden).length;
              return (
                <button key={c} type="button" className="card" style={{ "--i": c }} onClick={() => go(`#/c/${curG}/${c}`)}>
                  <span className="tile"><Icon size={26} /></span>
                  <span className="ct"><b>{C.name}</b>
                    <span className="meta">{plural(C.items.length, "item", "itens")}{off > 0 && <span className="tag"><EyeOff size={12} />{plural(off, "esgotado", "esgotados")}</span>}</span>
                  </span>
                  <ChevronRight className="chev" size={22} />
                </button>);
            })}
            {admin && <button type="button" className="addcard" onClick={() => act.addCategory(curG)}><FolderPlus size={20} />Nova subcategoria em {G.name}</button>}
          </div>
        ) : (
          <State kind="empty" title={`${G.name} ainda não tem subcategorias`} text="Crie a primeira e adicione logo os itens.">
            {admin && <button type="button" className="btn primary" onClick={() => act.addCategory(curG)}><FolderPlus size={18} />Nova subcategoria</button>}
          </State>
        )}
      </>}
    </div>
  );
}

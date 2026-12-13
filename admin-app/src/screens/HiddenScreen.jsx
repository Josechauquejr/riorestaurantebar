import { TopBar, ItemRow } from "./common.jsx";
import { State } from "../ui/Illustration.jsx";
import { plural } from "../icons.jsx";

// Tudo o que está esgotado num só sítio: voltar a ativar = interruptor + confirmação
export default function HiddenScreen({ menu, sync, onRetry, go, act, admin }) {
  const groups = [];
  menu.groups.forEach((G, g) => G.categories.forEach((C, c) => {
    const items = C.items.map((it, i) => ({ it, i })).filter(x => x.it.hidden);
    if (items.length) groups.push({ g, c, C, G, items });
  }));
  const total = groups.reduce((n, x) => n + x.items.length, 0);
  return (
    <div className="screen">
      <TopBar title="Esgotados" sync={sync} onRetry={onRetry} />
      {total ? <>
        <p style={{ color: "var(--muted)", margin: "4px 2px 4px", fontSize: 14 }}>
          {plural(total, "item não aparece", "itens não aparecem")} no site. Ligue o interruptor quando voltar a haver.
        </p>
        {groups.map(({ g, c, C, G, items }) => (
          <section key={`${g}.${c}`}>
            <div className="section-t"><span>{G.name} · {C.name}</span></div>
            <div className="items">
              {items.map(({ it, i }) => <ItemRow key={i} it={it} onEdit={admin ? () => act.editItem(g, c, i) : undefined} onToggle={on => act.toggle(g, c, i, on)} />)}
            </div>
          </section>
        ))}
      </> : (
        <State kind="allgood" title="Está tudo disponível" text="Quando um prato ou bebida acabar, desligue o interruptor dele no menu. Aparece aqui, pronto a voltar a ser ativado.">
          <button type="button" className="btn" onClick={() => go("#/")}>Ir para o menu</button>
        </State>
      )}
    </div>
  );
}

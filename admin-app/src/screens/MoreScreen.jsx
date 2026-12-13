import { ExternalLink, LogOut, Layers, Plus, ChevronRight } from "lucide-react";
import { TopBar } from "./common.jsx";
import { GROUP_ICONS, plural } from "../icons.jsx";

export default function MoreScreen({ menu, sync, onRetry, act, onLogout }) {
  return (
    <div className="screen">
      <TopBar title="Mais" sync={sync} onRetry={onRetry} />
      <div className="opts">
        <a className="opt" href="/" target="_blank" rel="noopener">
          <span className="tile sm"><ExternalLink size={19} /></span><span className="ct"><b>Ver o site</b><small>Como os clientes veem o menu</small></span>
        </a>
      </div>

      <div className="section-t"><span>Grupos</span></div>
      <div className="opts">
        {menu.groups.map((G, g) => { const Icon = GROUP_ICONS[G.icon] || Layers; const n = G.categories.reduce((s, c) => s + c.items.length, 0); return (
          <button key={g} type="button" className="opt" onClick={() => act.groupOptions(g)}>
            <span className="tile sm"><Icon size={19} /></span>
            <span className="ct"><b>{G.name}</b><small>{plural(G.categories.length, "categoria", "categorias")} · {plural(n, "item", "itens")}</small></span>
            <ChevronRight className="chev" size={19} />
          </button>); })}
        <button type="button" className="addcard" onClick={act.addGroup}><Plus size={19} />Novo grupo</button>
      </div>

      <div className="section-t"><span>Como usar</span></div>
      <ol className="steps">
        <li><span><b>Acabou um prato?</b> Desligue o interruptor dele. Fica em “Esgotados” e volta com 1 toque.</span></li>
        <li><span><b>Item novo?</b> Toque no <b>+</b>, depois “Novo item”, escreva nome e preço e toque em “Adicionar”.</span></li>
        <li><span><b>Errou?</b> Toque em “Desfazer” no aviso, ou volte a uma versão em “Histórico”.</span></li>
        <li><span>Tudo o que muda é publicado no site em segundos. Não há botão “Gravar”.</span></li>
      </ol>

      <div className="section-t"><span>Conta</span></div>
      <div className="opts">
        <button type="button" className="opt danger" onClick={onLogout}><span className="tile sm"><LogOut size={19} /></span><span className="ct"><b>Sair</b></span></button>
      </div>
    </div>
  );
}

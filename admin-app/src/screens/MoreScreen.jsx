import { useState } from "react";
import { ExternalLink, LogOut, Layers, Plus, ChevronRight, Download, CircleCheck, QrCode, UserRound, FileDown, Sun, Moon, Monitor } from "lucide-react";
import { getPref, setPref } from "../theme.js";
import { MENUS } from "../api.js";
import { useInstall } from "../ui/Install.jsx";
import { TopBar } from "./common.jsx";
import { GROUP_ICONS, plural } from "../icons.jsx";

export default function MoreScreen({ qual, menu, sync, onRetry, act, onLogout, admin }) {
  const { pwa, available, install, sheet } = useInstall();
  const [theme, setTheme] = useState(getPref());
  const pick = p => { setPref(p); setTheme(p); };
  return (
    <div className="screen">
      <TopBar title="Mais" sync={sync} onRetry={onRetry} />
      <div className="opts">
        <a className="opt" href={MENUS.find(m => m.id === qual).site} target="_blank" rel="noopener">
          <span className="tile sm"><ExternalLink size={19} /></span><span className="ct"><b>{qual === "menu" ? "Ver o site" : "Ver a página da festa"}</b><small>Como os clientes veem o menu</small></span>
        </a>
        {qual === "final-do-ano" && <a className="opt" href="/final-do-ano/menu.pdf" target="_blank" rel="noopener">
          <span className="tile sm"><FileDown size={19} /></span><span className="ct"><b>Menu da festa em PDF</b><small>Para mandar aos clientes ou imprimir</small></span>
        </a>}
        {qual === "final-do-ano" && admin && <button type="button" className="opt" onClick={act.alteracoes}>
          <span className="tile sm"><FileDown size={19} /></span><span className="ct"><b>PDF das alterações</b><small>O que mudar no sistema de gestão</small></span><ChevronRight className="chev" size={19} />
        </button>}
        {available && <button type="button" className="opt" onClick={install}><span className="tile sm"><Download size={19} /></span><span className="ct"><b>Instalar a app</b><small>Ícone no telemóvel, abre num toque e funciona sem rede</small></span><ChevronRight className="chev" size={19} /></button>}
        {pwa.installed && <div className="opt"><span className="tile sm"><CircleCheck size={19} /></span><span className="ct"><b>App instalada</b><small>Atualiza-se sozinha quando houver versão nova</small></span></div>}
      </div>

      <div className="section-t"><span>Aspeto</span></div>
      <div className="seg" role="group" aria-label="Tema">
        {[["light", "Claro", Sun], ["dark", "Escuro", Moon], ["auto", "Automático", Monitor]].map(([k, label, Icon]) => (
          <button key={k} type="button" aria-pressed={theme === k} onClick={() => pick(k)}><Icon size={18} />{label}</button>
        ))}
      </div>

      {admin && <>
      <div className="section-t"><span>Garçons</span></div>
      <div className="opts">
        <a className="opt" href={import.meta.env.BASE_URL + "qr"} target="_blank" rel="noopener">
          <span className="tile sm"><QrCode size={19} /></span><span className="ct"><b>Cartaz com QR code</b><small>Para imprimir: os garçons leem e instalam a app</small></span><ChevronRight className="chev" size={19} />
        </a>
      </div>

      <div className="section-t"><span>Categorias</span></div>
      <div className="opts">
        {menu.groups.map((G, g) => { const Icon = GROUP_ICONS[G.icon] || Layers; const n = G.categories.reduce((s, c) => s + c.items.length, 0); return (
          <button key={g} type="button" className="opt" onClick={() => act.groupOptions(g)}>
            <span className="tile sm"><Icon size={19} /></span>
            <span className="ct"><b>{G.name}</b><small>{plural(G.categories.length, "subcategoria", "subcategorias")} · {plural(n, "item", "itens")}</small></span>
            <ChevronRight className="chev" size={19} />
          </button>); })}
        <button type="button" className="addcard" onClick={act.addGroup}><Plus size={19} />Nova categoria</button>
      </div>

      <div className="section-t"><span>Importar</span></div>
      <div className="opts">
        <button type="button" className="opt" onClick={act.importJson}>
          <span className="tile sm"><FileDown size={19} /></span><span className="ct"><b>Importar menu.json</b><small>Normalmente não é preciso: o site junta sozinho as mudanças do menu.json</small></span><ChevronRight className="chev" size={19} />
        </button>
      </div>
      </>}

      <div className="section-t"><span>Como usar</span></div>
      {admin ? <ol className="steps">
        <li><span><b>Acabou um prato?</b> Desligue o interruptor dele. Fica em “Esgotados”, de onde volta a ativá-lo no mesmo interruptor.</span></li>
        <li><span><b>Item novo?</b> Toque no <b>+</b>, depois “Novo item”, escreva nome e preço e toque em “Adicionar”.</span></li>
        <li><span><b>Errou?</b> Toque em “Desfazer” no aviso, ou volte a uma versão em “Histórico”.</span></li>
        <li><span>Tudo o que muda é publicado no site em segundos. Não há botão “Gravar”.</span></li>
      </ol> : <ol className="steps">
        <li><span><b>Acabou um prato ou bebida?</b> Desligue o interruptor dele e confirme. Sai do menu dos clientes.</span></li>
        <li><span><b>Voltou a haver?</b> Abra “Esgotados” e ligue o interruptor.</span></li>
        <li><span><b>Preços e pratos novos</b> são mudados pelo responsável. Aqui pode consultá-los.</span></li>
      </ol>}

      <div className="section-t"><span>Conta</span></div>
      <div className="opts">
        <div className="opt"><span className="tile sm"><UserRound size={19} /></span><span className="ct"><b>{admin ? "Administrador" : "Garçom"}</b><small>{admin ? "Pode mudar tudo no menu" : "Vê o menu e marca o que está esgotado"}</small></span></div>
        <button type="button" className="opt danger" onClick={onLogout}><span className="tile sm"><LogOut size={19} /></span><span className="ct"><b>Sair</b></span></button>
      </div>
      {sheet}
    </div>
  );
}

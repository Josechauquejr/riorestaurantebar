const LOGO = import.meta.env.BASE_URL + "icons/icon-192.png";
import { ChevronLeft, MoreHorizontal } from "lucide-react";
import Toggle from "../ui/Toggle.jsx";
import { UpdateBanner } from "../ui/Install.jsx";
import { usePWA } from "../pwa.js";
import { fmt } from "../icons.jsx";

// Estado de publicação, sempre à vista no topo (Visibilidade do estado do sistema)
export function SyncPill({ sync, onRetry }) {
  const { online } = usePWA();
  if (!online) return <span className="sync offline" role="status"><i />{sync === "ok" ? "Sem rede" : "Sem rede · guardado aqui"}</span>;
  if (sync === "error") return <button type="button" className="sync error" onClick={onRetry}><i />Não publicado · tentar</button>;
  return <span className={"sync" + (sync === "saving" ? " saving" : "")} role="status"><i />{sync === "saving" ? "A publicar…" : "Publicado"}</span>;
}

export function TopBar({ title, back, onBack, right, sync, onRetry }) {
  return (<>
    <header className={"topbar" + (back ? " sub" : "")}>
      {back
        ? <button type="button" className="ib filled" onClick={onBack} aria-label="Voltar"><ChevronLeft size={22} /></button>
        : <span className="brandmark"><img src={LOGO} alt="Rio" /></span>}
      <h1>{title}</h1>
      {sync && <SyncPill sync={sync} onRetry={onRetry} />}
      {right}
    </header>
    <UpdateBanner />
  </>);
}

export function MoreButton({ onClick, label }) {
  return <button type="button" className="ib filled" onClick={onClick} aria-label={label}><MoreHorizontal size={20} /></button>;
}

// Linha de item: tocar no nome = editar; interruptor = disponível/esgotado (com confirmação)
export function ItemRow({ it, sub, onEdit, onToggle, flash }) {
  const line = sub ?? [it.size, it.desc].filter(Boolean).join(" · ");
  return (
    <div className={"irow" + (it.hidden ? " off" : "") + (flash ? " flash" : "")}>
      {/* Garçom: sem editar, a linha é só informação */}
      {onEdit ? <button type="button" className="irow-main" onClick={onEdit}>
        <b><span className="nm">{it.name}</span>{it.hidden && <span className="tag">Esgotado</span>}</b>
        {line && <small>{line}</small>}
      </button> : <div className="irow-main">
        <b><span className="nm">{it.name}</span>{it.hidden && <span className="tag">Esgotado</span>}</b>
        {line && <small>{line}</small>}
      </div>}
      {it.price > 0 ? <span className="price">{fmt(it.price)}<i>MT</i></span> : <span className="price none">Sem preço</span>}
      <Toggle on={!it.hidden} onChange={onToggle} label={`${it.name}: disponível`} caption={false} />
    </div>
  );
}

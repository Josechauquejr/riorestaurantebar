import Sheet from "./Sheet.jsx";
import Illustration from "./Illustration.jsx";
import { X } from "lucide-react";

// Confirmação: ilustração + pergunta + frase + dois botões iguais (Cancelar / acção)
export default function Confirm({ title, text, ok = "Confirmar", Icon, tone = "primary", illus = "error", onAnswer }) {
  return (
    <Sheet label={title} onClose={() => onAnswer(false)}
      footer={<div className="two">
        <button type="button" className="btn" onClick={() => onAnswer(false)}><X size={18} />Cancelar</button>
        <button type="button" className={"btn " + (tone === "danger" ? "danger solid" : "primary")} onClick={() => onAnswer(true)} autoFocus>{Icon && <Icon size={18} />}{ok}</button>
      </div>}>
      <div className="state" style={{ padding: "8px 0 0" }}>
        <Illustration kind={illus} />
        <h3>{title}</h3>
        {text && <p>{text}</p>}
      </div>
    </Sheet>
  );
}

import { useState } from "react";
import { Download, X, Share, SquarePlus, Check, Sparkles, RefreshCw } from "lucide-react";
import Sheet from "./Sheet.jsx";
import { usePWA, installApp, applyUpdate, dismissUpdate } from "../pwa.js";

const KEY = "rio-install-dismissed";

// Passos para o iPhone (o Safari não tem botão de instalar automático)
function IosSteps({ onClose }) {
  return (
    <Sheet title="Instalar no iPhone" subtitle="Abra esta página no Safari e siga 3 passos." onClose={onClose}
      footer={<button type="button" className="btn primary block" onClick={onClose}><Check size={19} />Percebi</button>}>
      <ol className="steps" style={{ paddingBottom: 8 }}>
        <li><span>Toque em <b>Partilhar</b> <Share size={16} style={{ verticalAlign: "-3px" }} /> na barra do Safari.</span></li>
        <li><span>Escolha <b>Adicionar ao ecrã principal</b> <SquarePlus size={16} style={{ verticalAlign: "-3px" }} />.</span></li>
        <li><span>Toque em <b>Adicionar</b>. O ícone do Rio aparece no telemóvel.</span></li>
      </ol>
    </Sheet>
  );
}

// Faz a instalação: no Android/Chrome abre a janela do Chrome; no iPhone mostra os passos
export function useInstall() {
  const pwa = usePWA();
  const [ios, setIos] = useState(false);
  const available = !pwa.installed && (pwa.canInstall || pwa.ios);
  const install = async () => { if (pwa.canInstall) await installApp(); else if (pwa.ios) setIos(true); };
  const sheet = ios ? <IosSteps onClose={() => setIos(false)} /> : null;
  return { pwa, available, install, sheet };
}

// Cartão no topo do Menu (some se a pessoa fechar ou instalar)
export function InstallCard() {
  const { available, install, sheet } = useInstall();
  const [hidden, setHidden] = useState(() => localStorage.getItem(KEY) === "1");
  if (!available || hidden) return sheet;
  return (
    <>
      <div className="promo">
        <span className="tile"><Download size={24} /></span>
        <span className="ct"><b>Instale a app no telemóvel</b><small>Abre num toque e funciona sem rede.</small></span>
        <button type="button" className="btn green" onClick={install}>Instalar</button>
        <button type="button" className="ib" aria-label="Agora não" onClick={() => { localStorage.setItem(KEY, "1"); setHidden(true); }}><X size={18} /></button>
      </div>
      {sheet}
    </>
  );
}

// Aviso de versão nova da app
export function UpdateBanner() {
  const pwa = usePWA();
  if (!pwa.needRefresh) return null;
  return (
    <div className="promo update" role="status">
      <span className="tile"><Sparkles size={22} /></span>
      <span className="ct"><b>Há uma versão nova</b><small>Atualize para ter as últimas melhorias.</small></span>
      <button type="button" className="btn primary" onClick={applyUpdate}><RefreshCw size={17} />Atualizar</button>
      <button type="button" className="ib" aria-label="Mais tarde" onClick={dismissUpdate}><X size={18} /></button>
    </div>
  );
}

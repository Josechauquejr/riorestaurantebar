import { useEffect, useState } from "react";
import { History, RotateCcw, RefreshCw } from "lucide-react";
import { TopBar } from "./common.jsx";
import { State } from "../ui/Illustration.jsx";
import { listVersions } from "../api.js";

const when = new Intl.DateTimeFormat("pt-PT", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function HistoryScreen({ sync, onRetry, act }) {
  const [state, setState] = useState({ loading: true });
  const load = () => {
    setState({ loading: true });
    listVersions().then(list => setState({ list }), err => setState({ err }));
  };
  useEffect(load, []);
  return (
    <div className="screen">
      <TopBar title="Histórico" sync={sync} onRetry={onRetry} />
      {state.loading ? <><div className="skel" /><div className="skel" /><div className="skel" /></>
        : state.err ? (
          <State kind={state.err.status === 0 ? "offline" : "error"} title={state.err.status === 0 ? "O histórico precisa de internet" : "Não foi possível ver o histórico"} text={state.err.status === 0 ? "As versões estão guardadas no servidor. O resto da app funciona sem rede." : state.err.message}>
            <button type="button" className="btn primary" onClick={load}><RefreshCw size={18} />Tentar de novo</button>
          </State>
        ) : !state.list.length ? (
          <State kind="history" title="Ainda não há versões" text="Cada vez que o menu é publicado fica aqui uma cópia, para poder voltar atrás." />
        ) : <>
          <p style={{ color: "var(--muted)", margin: "4px 2px 14px", fontSize: 14 }}>Toque numa versão para a pôr de volta no site.</p>
          <div className="opts">
            {state.list.map((v, k) => (
              <button key={v.id} type="button" className="opt" disabled={k === 0} onClick={() => act.restore(v)}>
                <span className="tile sm"><History size={19} /></span>
                <span className="ct"><b>{when.format(new Date(v.at))}</b><small>{k === 0 ? "Versão no site agora" : "Toque para restaurar"}</small></span>
                {k > 0 && <RotateCcw className="chev" size={19} />}
              </button>
            ))}
          </div>
        </>}
    </div>
  );
}

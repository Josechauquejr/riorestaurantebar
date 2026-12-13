import { useEffect } from "react";
import { Check, CircleAlert } from "lucide-react";

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    // Com "Desfazer" fica mais tempo: dá para ler e decidir
    const t = setTimeout(onDone, toast.bad ? 9000 : toast.action ? 8000 : 4000);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className={"toast" + (toast.bad ? " bad" : "")} role="status" key={toast.id}>
      {toast.bad ? <CircleAlert size={20} /> : <Check size={20} />}
      <span>{toast.msg}</span>
      {toast.action && <button type="button" onClick={() => { toast.action.run(); onDone(); }}>{toast.action.label}</button>}
    </div>
  );
}

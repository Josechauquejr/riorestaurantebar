import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Folha que sobe de baixo no telemóvel (zona do polegar) e janela central no computador.
export default function Sheet({ title, subtitle, onClose, children, footer, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) { d.showModal(); d.querySelector("[data-autofocus]")?.focus(); }
    return () => { if (d?.open) d.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label || title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === ref.current) onClose(); }}
    >
      <div className="sheet-in" onClick={e => { if (e.target === e.currentTarget) e.stopPropagation(); }}>
        <div className="grab" />
        {title && (
          <header className="sheet-h">
            <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
            <button type="button" className="ib filled" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
          </header>
        )}
        <div className="sheet-b">{children}</div>
        {footer && <footer className="sheet-f">{footer}</footer>}
      </div>
    </dialog>
  );
}

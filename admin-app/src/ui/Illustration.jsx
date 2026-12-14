// Ilustrações próprias: um quadrado arredondado (do logótipo do Pulso) com "barras de pulso"
// e o rio do Rio por baixo. Cada situação acrescenta o seu objecto.
const C = { bg: "var(--s2)", bg2: "var(--s3)", line: "var(--green)", cream: "var(--cream)", amber: "var(--amber)", red: "var(--red)", faint: "var(--faint)" };

function Base({ children, accent = C.line }) {
  return (
    <svg className="ill" viewBox="0 0 168 126" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x="34" y="6" width="100" height="100" rx="32" fill={C.bg} />
      <path d="M10 112c14-8 26 8 40 0s26-8 40 0 26 8 40 0 22-6 30-2" stroke={accent} strokeOpacity=".35" strokeWidth="4" />
      {children}
    </svg>
  );
}
const Bars = ({ x = 58, y = 56, color = C.faint }) => (
  <g stroke={color} strokeWidth="5">
    {[[0, 10], [10, 18], [20, 26], [30, 16], [40, 8], [50, 14]].map(([dx, h]) => <path key={dx} d={`M${x + dx} ${y - h / 2}v${h}`} />)}
  </g>
);

export default function Illustration({ kind }) {
  switch (kind) {
    case "empty": // subcategoria sem itens: prato vazio com garfo e faca
      return <Base><circle cx="84" cy="56" r="26" stroke={C.cream} strokeWidth="4" /><circle cx="84" cy="56" r="15" stroke={C.faint} strokeWidth="3" />
        <path d="M48 38v12a5 5 0 0 0 5 5v19M53 38v10M120 38c-6 4-7 12-7 18h7v18" stroke={C.line} strokeWidth="4" />
        <path d="M128 24l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={C.amber} /></Base>;
    case "search": // pesquisa sem resultados
      return <Base><Bars x={52} y={58} /><circle cx="96" cy="50" r="20" stroke={C.cream} strokeWidth="5" fill={C.bg2} /><path d="M110 64l14 14" stroke={C.cream} strokeWidth="6" />
        <path d="M90 50h12" stroke={C.faint} strokeWidth="4" /></Base>;
    case "allgood": // nada esgotado
      return <Base><Bars x={56} y={80} color={C.line} /><circle cx="84" cy="44" r="22" fill={C.line} /><path d="M73 44l8 8 15-16" stroke="var(--on-green)" strokeWidth="5" /></Base>;
    case "offline": // sem ligação
      return <Base accent={C.red}><path d="M62 70h44a14 14 0 0 0 0-28 20 20 0 0 0-38-4 16 16 0 0 0-6 32z" stroke={C.cream} strokeWidth="4" fill={C.bg2} />
        <path d="M56 32l62 52" stroke={C.red} strokeWidth="5" /></Base>;
    case "error": // algo correu mal
      return <Base accent={C.red}><Bars x={56} y={84} color={C.faint} /><path d="M84 24l28 48H56z" stroke={C.red} strokeWidth="4" fill={C.bg2} /><path d="M84 42v14M84 63v1" stroke={C.red} strokeWidth="5" /></Base>;
    case "lock": // palavra-passe
      return <Base><rect x="62" y="48" width="44" height="36" rx="10" fill={C.bg2} stroke={C.cream} strokeWidth="4" /><path d="M71 48v-8a13 13 0 0 1 26 0v8" stroke={C.cream} strokeWidth="4" />
        <path d="M84 62v8" stroke={C.line} strokeWidth="5" /></Base>;
    case "trash": // confirmar apagar
      return <Base accent={C.red}><path d="M64 40h40M78 40v-6h12v6M68 40l3 40h26l3-40" stroke={C.red} strokeWidth="4" fill={C.bg2} /><path d="M80 52v18M88 52v18" stroke={C.faint} strokeWidth="3" /></Base>;
    case "history": // versões
      return <Base><circle cx="84" cy="54" r="24" stroke={C.cream} strokeWidth="4" fill={C.bg2} /><path d="M84 42v12l8 6" stroke={C.line} strokeWidth="4" /><path d="M56 40l4 8 8-3" stroke={C.cream} strokeWidth="4" /></Base>;
    case "add": // confirmar criar: barras de pulso + um sinal de mais a brilhar
      return <Base><Bars x={52} y={78} color={C.faint} /><circle cx="84" cy="46" r="22" fill={C.cream} /><path d="M84 35v22M73 46h22" stroke="var(--on-cream)" strokeWidth="5" />
        <path d="M118 26l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={C.line} /></Base>;
    case "pause": // confirmar desativar: prato com o olho fechado
      return <Base accent={C.amber}><circle cx="84" cy="56" r="26" stroke={C.cream} strokeWidth="4" fill={C.bg2} />
        <path d="M70 56c8 8 20 8 28 0M73 62l-4 5M84 65v6M95 62l4 5" stroke={C.amber} strokeWidth="4" /></Base>;
    default: // menu vazio
      return <Base><Bars x={58} y={56} color={C.line} /></Base>;
  }
}

// Estado vazio / erro: ilustração + título + frase + 1–2 botões
export function State({ kind, title, text, children }) {
  return (
    <div className="state" role={kind === "error" || kind === "offline" ? "alert" : undefined}>
      <Illustration kind={kind} />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children && <div className="acts">{children}</div>}
    </div>
  );
}

// Interruptor grande com o estado escrito por baixo: "Disponível" (verde) ou "Esgotado" (âmbar)
export default function Toggle({ on, onChange, label, caption = true }) {
  return (
    <span className={"toggle-wrap " + (on ? "on" : "offl")}>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className="toggle" onClick={e => { e.stopPropagation(); onChange(!on); }} />
      {caption && (on ? "Disponível" : "Esgotado")}
    </span>
  );
}

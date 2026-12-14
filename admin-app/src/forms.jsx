import { useState } from "react";
import { Sparkles, LoaderCircle, Plus, Check, ChevronDown, ChevronRight, ArrowUp, ArrowDown, Trash2, CircleAlert, ListPlus, FolderPlus, Layers } from "lucide-react";
import Sheet from "./ui/Sheet.jsx";
import Toggle from "./ui/Toggle.jsx";
import { GROUP_ICONS, GROUP_LABEL } from "./icons.jsx";
import { suggestItem } from "./api.js";

const blankItem = { name: "", nameEn: "", desc: "", descEn: "", size: "", sizeEn: "", price: "", hidden: false };

function Field({ label, hint, children }) {
  return <label className="field"><span>{label}{hint && <em> · {hint}</em>}</span>{children}</label>;
}

// ---------- Item: criar e editar ----------
// Criar: Nome + Preço + "Adicionar" chegam (o resto é opcional e fica fechado).
export function ItemSheet({ mode, menu, at, item, again, onSubmit, onClose, onDelete, onMove, canUp, canDown, chooseCategory }) {
  const [v, setV] = useState(() => ({ ...blankItem, ...item, price: item?.price ?? "" }));
  const [where, setWhere] = useState(`${at.g}.${at.c}`);
  const [en, setEn] = useState(!!(item && (item.descEn || (item.nameEn && item.nameEn !== item.name))));
  const [err, setErr] = useState("");
  const [ai, setAi] = useState({ busy: false, done: false });
  const set = k => e => setV(s => ({ ...s, [k]: e.target.value }));
  const [g, c] = where.split(".").map(Number);
  const cat = menu.groups[g]?.categories[c];

  // IA: preenche só o que está vazio (o que a equipa escreveu fica como está). Nada é guardado até carregar em Guardar.
  async function askAI() {
    setErr(""); setAi({ busy: true, done: false });
    try {
      const r = await suggestItem({ name: v.name, group: menu.groups[g]?.name, category: cat?.name, size: v.size, desc: v.desc,
        categories: menu.groups.flatMap((G, gi) => G.categories.map((C, ci) => ({ id: `${gi}.${ci}`, label: `${G.name} · ${C.name}` }))) });
      setV(s => {
        const o = { ...s };
        for (const k of ["desc", "nameEn", "descEn", "sizeEn"]) if (!String(o[k] || "").trim() && r[k]) o[k] = r[k];
        return o;
      });
      // Só muda a subcategoria num item novo: ao editar, mover o item seria uma surpresa
      let moved = "";
      if (adding && r.categoryId && r.categoryId !== where) { setWhere(r.categoryId); const [a, b] = r.categoryId.split(".").map(Number); moved = menu.groups[a]?.categories[b]?.name || ""; }
      setEn(true);
      // o que a IA preencheu = o que estava vazio e ela devolveu
      const parts = [...(String(v.desc || "").trim() ? [] : r.desc ? ["descrição"] : []), ...((!String(v.nameEn || "").trim() && r.nameEn) || (!String(v.descEn || "").trim() && r.descEn) ? ["inglês"] : []), ...(moved ? ["subcategoria"] : [])];
      setAi({ busy: false, done: true, moved, parts });
    } catch (e) {
      setAi({ busy: false, done: false }); setErr(e.message || "A IA não respondeu.");
    }
  }

  function submit(e) {
    e.preventDefault();
    const name = v.name.trim(), price = String(v.price).replace(/\D/g, "");
    if (!name) return setErr("Escreva o nome do item.");
    if (price === "") return setErr("Escreva o preço em MT (pode ser 0).");
    const out = { ...v, name, price: Number(price) };
    for (const k of ["nameEn", "desc", "descEn", "size", "sizeEn"]) out[k] = (out[k] || "").trim();
    onSubmit(out, { g, c }, e.nativeEvent.submitter?.value === "again");
  }

  const adding = mode === "add";
  return (
    <Sheet title={adding ? (again ? "Mais um item" : "Novo item") : "Editar item"} subtitle={cat ? `em ${cat.name}` : ""} onClose={onClose}
      footer={<>
        {err && <div className="err-msg" role="alert"><CircleAlert size={16} />{err}</div>}
        {adding ? <>
          <button form="itemForm" className="btn primary block" type="submit" value="one"><Check size={19} />Adicionar</button>
          <button form="itemForm" className="btn block" type="submit" value="again"><Plus size={19} />Adicionar e criar outro</button>
        </> : <button form="itemForm" className="btn primary block" type="submit"><Check size={19} />Guardar</button>}
      </>}>
      <form id="itemForm" className="form" onSubmit={submit} noValidate>
        <Field label="Nome"><input className="input" value={v.name} onChange={set("name")} placeholder="ex.: Bolinhos de bacalhau" data-autofocus={adding || undefined} maxLength={80} enterKeyHint="next" autoCapitalize="sentences"
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.form.elements.price.focus(); } }} /></Field>

        <div className="row2">
          <Field label="Preço"><span className="money"><input name="price" className="input big" value={v.price} onChange={e => setV(s => ({ ...s, price: e.target.value.replace(/\D/g, "") }))} onFocus={e => e.target.select()} inputMode="numeric" placeholder="0" enterKeyHint="done" aria-label="Preço em meticais" /><i>MT</i></span></Field>
          <Field label="Porção" hint="opcional"><input className="input big sm" value={v.size} onChange={set("size")} maxLength={30} placeholder="300 g" enterKeyHint="next" /></Field>
        </div>

        <div className="aibox">
          <button type="button" className="aibtn" onClick={askAI} disabled={ai.busy || !v.name.trim()}>
            <span className="ico">{ai.busy ? <LoaderCircle size={20} className="spin" /> : <Sparkles size={20} />}</span>
            <span className="tx"><b>{ai.busy ? "A pensar…" : ai.done ? "Sugerir de novo" : "Preencher com IA"}</b>
              <small>{!v.name.trim() ? "Escreva primeiro o nome" : ai.done ? (ai.parts?.length ? `Preencheu: ${ai.parts.join(", ")}. Reveja antes de guardar.` : "Nada por preencher: já tem tudo escrito.") : "Descrição, inglês e subcategoria"}</small></span>
          </button>
        </div>

        <Field label="Descrição" hint="opcional"><input className="input" value={v.desc} onChange={set("desc")} placeholder="O que leva, como é feito" maxLength={200} enterKeyHint="done" /></Field>

        {chooseCategory && (
          <Field label="Subcategoria" hint={ai.moved ? `a IA escolheu “${ai.moved}”` : ""}>
            <select className="select" value={where} onChange={e => setWhere(e.target.value)}>
              {menu.groups.map((G, gi) => <optgroup key={gi} label={G.name}>{G.categories.map((C, ci) => <option key={ci} value={`${gi}.${ci}`}>{C.name}</option>)}</optgroup>)}
            </select>
          </Field>
        )}

        {!adding && (
          <label className="switchrow">
            <div><b>{v.hidden ? "Esgotado" : "Disponível"}</b><small>{v.hidden ? "Fica guardado, mas não aparece no site." : "Aparece no menu do site."}</small></div>
            <Toggle on={!v.hidden} onChange={on => setV(s => ({ ...s, hidden: !on }))} label="Disponível" />
          </label>
        )}

        <button type="button" className="more-t" onClick={() => setEn(m => !m)} aria-expanded={en}>{en ? <ChevronDown size={18} /> : <ChevronRight size={18} />}Em inglês <span style={{ color: "var(--faint)", fontWeight: 600 }}>(opcional{ai.done ? " · IA" : ""})</span></button>
        {en && <>
          <Field label="Nome em inglês" hint="vazio = igual ao português"><input className="input" value={v.nameEn} onChange={set("nameEn")} placeholder={v.name} maxLength={80} /></Field>
          <Field label="Descrição em inglês"><input className="input" value={v.descEn} onChange={set("descEn")} maxLength={200} /></Field>
          <Field label="Porção em inglês" hint="vazio = igual ao português"><input className="input" value={v.sizeEn} onChange={set("sizeEn")} placeholder={v.size} maxLength={30} /></Field>
        </>}

        {!adding && (
          <div className="edit-acts">
            <button type="button" className="ib filled" onClick={() => onMove(-1)} disabled={!canUp} aria-label="Subir na lista"><ArrowUp size={19} /></button>
            <button type="button" className="ib filled" onClick={() => onMove(1)} disabled={!canDown} aria-label="Descer na lista"><ArrowDown size={19} /></button>
            <span className="sp" />
            <button type="button" className="btn danger" onClick={onDelete}><Trash2 size={18} />Apagar</button>
          </div>
        )}
      </form>
    </Sheet>
  );
}

// ---------- Subcategoria: criar e mudar nome ----------
export function CategorySheet({ mode, menu, g: g0, cat, onSubmit, onClose }) {
  const [name, setName] = useState(cat?.name || "");
  const [nameEn, setNameEn] = useState(cat?.nameEn && cat.nameEn !== cat.name ? cat.nameEn : "");
  const [g, setG] = useState(g0);
  const [err, setErr] = useState("");
  const adding = mode === "add";
  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setErr("Escreva o nome da subcategoria.");
    onSubmit({ name: name.trim(), nameEn: nameEn.trim() }, g, e.nativeEvent.submitter?.value === "items");
  }
  return (
    <Sheet title={adding ? "Nova subcategoria" : "Mudar nome"} subtitle={adding ? "Depois pode logo adicionar os itens." : cat.name} onClose={onClose}
      footer={<>
        {err && <div className="err-msg" role="alert"><CircleAlert size={16} />{err}</div>}
        {adding ? <>
          <button form="catForm" className="btn primary block" type="submit" value="items"><ListPlus size={19} />Criar e adicionar itens</button>
          <button form="catForm" className="btn ghost block" type="submit" value="only">Só criar a subcategoria</button>
        </> : <button form="catForm" className="btn primary block" type="submit"><Check size={19} />Guardar</button>}
      </>}>
      <form id="catForm" className="form" onSubmit={submit} noValidate>
        <Field label="Nome"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="ex.: Sobremesas" data-autofocus maxLength={60} enterKeyHint="next" /></Field>
        <Field label="Nome em inglês" hint="opcional"><input className="input" value={nameEn} onChange={e => setNameEn(e.target.value)} placeholder="ex.: Desserts" maxLength={60} /></Field>
        {adding && menu.groups.length > 1 && (
          <Field label="Categoria">
            <div className="grouppick" role="radiogroup">
              {menu.groups.map((G, gi) => { const Icon = GROUP_ICONS[G.icon] || Layers; return (
                <button type="button" key={gi} className="chip" role="radio" aria-pressed={gi === g} aria-checked={gi === g} onClick={() => setG(gi)}><Icon size={17} />{G.name}</button>); })}
            </div>
          </Field>
        )}
      </form>
    </Sheet>
  );
}

// ---------- Categoria: criar e editar ----------
export function GroupSheet({ mode, group, onSubmit, onClose }) {
  const [name, setName] = useState(group?.name || "");
  const [nameEn, setNameEn] = useState(group?.nameEn || "");
  const [icon, setIcon] = useState(group?.icon || "food");
  const [err, setErr] = useState("");
  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setErr("Escreva o nome da categoria.");
    onSubmit({ name: name.trim(), nameEn: nameEn.trim(), icon });
  }
  return (
    <Sheet title={mode === "add" ? "Nova categoria" : "Editar categoria"} subtitle="As categorias aparecem na barra de baixo do site." onClose={onClose}
      footer={<>
        {err && <div className="err-msg" role="alert"><CircleAlert size={16} />{err}</div>}
        <button form="groupForm" className="btn primary block" type="submit">{mode === "add" ? <Plus size={19} /> : <Check size={19} />}{mode === "add" ? "Criar categoria" : "Guardar"}</button>
      </>}>
      <form id="groupForm" className="form" onSubmit={submit} noValidate>
        <Field label="Nome"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="ex.: Sobremesas" data-autofocus maxLength={40} /></Field>
        <Field label="Nome em inglês" hint="opcional"><input className="input" value={nameEn} onChange={e => setNameEn(e.target.value)} placeholder="ex.: Desserts" maxLength={40} /></Field>
        <Field label="Ícone">
          <div className="iconpick">
            {Object.entries(GROUP_ICONS).map(([k, Icon]) => <button type="button" key={k} aria-pressed={icon === k} onClick={() => setIcon(k)}><Icon size={22} />{GROUP_LABEL[k]}</button>)}
          </div>
        </Field>
      </form>
    </Sheet>
  );
}

// ---------- Botão + : o que quer criar? ----------
export function AddSheet({ onPick, onClose, hasCats }) {
  const Opt = ({ Icon, title, text, k, off }) => (
    <button type="button" className="opt" onClick={() => onPick(k)} disabled={off} style={off ? { opacity: .4 } : undefined}>
      <span className="tile"><Icon size={24} /></span><span className="ct"><b>{title}</b><small>{text}</small></span><ChevronRight className="chev" size={20} />
    </button>
  );
  return (
    <Sheet title="Adicionar" onClose={onClose}>
      <div className="opts" style={{ paddingBottom: 12 }}>
        <Opt Icon={Plus} k="item" title="Novo item" text="Um prato ou bebida numa subcategoria" off={!hasCats} />
        <Opt Icon={FolderPlus} k="cat" title="Nova subcategoria" text="ex.: Sobremesas, com os seus itens" />
        <Opt Icon={Layers} k="group" title="Nova categoria" text="ex.: Comida, Bebidas" />
      </div>
    </Sheet>
  );
}

// ---------- Menu de opções (lista de acções numa folha) ----------
export function OptionsSheet({ title, subtitle, options, onClose }) {
  return (
    <Sheet title={title} subtitle={subtitle} onClose={onClose}>
      <div className="opts" style={{ paddingBottom: 12 }}>
        {options.map(o => (
          <button key={o.label} type="button" className={"opt" + (o.danger ? " danger" : "")} disabled={o.off} style={o.off ? { opacity: .35 } : undefined} onClick={() => { onClose(); o.run(); }}>
            <span className="tile sm"><o.Icon size={20} /></span><span className="ct"><b>{o.label}</b></span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

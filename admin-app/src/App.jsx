const LOGO = import.meta.env.BASE_URL + "icons/icon-192.png";
import { useCallback, useEffect, useRef, useState } from "react";
import { LayoutGrid, EyeOff, Eye, History, Ellipsis, Plus, Pencil, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trash2, FolderPlus, RefreshCw, LogIn, RotateCcw, FileDown } from "lucide-react";
import { auth, device, offlineLogin, login, loadMenu, loadMenuJson, saveMenu, getVersion, baixarAlteracoes, MENUS } from "./api.js";
import { MenuSwitch } from "./screens/common.jsx";
import { State } from "./ui/Illustration.jsx";
import { plural } from "./icons.jsx";
import Toast from "./ui/Toast.jsx";
import Confirm from "./ui/Confirm.jsx";
import { ItemSheet, CategorySheet, GroupSheet, AddSheet, OptionsSheet } from "./forms.jsx";
import MenuScreen from "./screens/MenuScreen.jsx";
import CategoryScreen from "./screens/CategoryScreen.jsx";
import HiddenScreen from "./screens/HiddenScreen.jsx";
import HistoryScreen from "./screens/HistoryScreen.jsx";
import MoreScreen from "./screens/MoreScreen.jsx";

const go = h => { if (location.hash !== h) location.hash = h; };
function useHash() {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => { const f = () => setH(location.hash || "#/"); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return h;
}
const swap = (a, i, j) => { if (j < 0 || j >= a.length) return false; [a[i], a[j]] = [a[j], a[i]]; return true; };

// ---------- Entrada ----------
function Login({ onIn, notice }) {
  const [pw, setPw] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(notice ? { message: notice } : null);
  async function submit(e) {
    e.preventDefault(); if (!pw) return;
    setBusy(true); setErr(null);
    try { const { role = "admin" } = await login(pw); await offlineLogin.remember(pw, role); auth.set(pw, keep, role); onIn(); }
    catch (x) {
      // Sem rede: entra se for a mesma palavra-passe já usada neste aparelho
      const known = x.status === 0 && await offlineLogin.check(pw);
      if (known) { auth.set(pw, keep, known); return onIn(true); }
      if (x.status === 0 && !offlineLogin.available()) x = Object.assign(new Error("A primeira entrada neste aparelho precisa de internet. Depois já dá para entrar sem rede."), { status: 0 });
      setErr(x); setBusy(false);
    }
  }
  return (
    <main className="login">
      <form onSubmit={submit}>
        {err ? <State kind={err.status === 0 ? "offline" : "lock"} title={err.status === 0 ? "Sem ligação" : err.status === 401 ? "Palavra-passe errada" : "Entrar"}
            text={err.status === 0 ? (err.message.startsWith("A primeira") ? err.message : "Palavra-passe diferente da última usada neste aparelho. Com internet, tente de novo.") : err.status === 401 ? "Confirme as letras e tente de novo." : err.message} />
          : <><div className="logo"><img src={LOGO} alt="Rio Restaurante & Bar" /></div><h1>Menu do Rio</h1><p>Administração e garçons</p></>}
        <label className="field"><span>Palavra-passe</span><input className="input" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" autoFocus /></label>
        <label className="keep"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Manter sessão neste aparelho</label>
        <button className="btn primary block" disabled={busy || !pw}>{busy ? <RefreshCw className="spin" size={19} /> : <LogIn size={19} />}{busy ? "A entrar…" : "Entrar"}</button>
      </form>
    </main>
  );
}

// Cada menu (normal ou da festa) é uma app à parte: ao trocar, começa de novo com os dados do outro.
export default function App() {
  const [qual, setQual] = useState(() => { const q = localStorage.getItem("rio-qual"); return MENUS.some(m => m.id === q) ? q : "menu"; });
  const trocar = id => { localStorage.setItem("rio-qual", id); if (location.hash.startsWith("#/c/")) go("#/"); setQual(id); };
  return <MenuSwitch.Provider value={{ qual, trocar }}><Gestao key={qual} qual={qual} /></MenuSwitch.Provider>;
}

function Gestao({ qual }) {
  const [authed, setAuthed] = useState(!!auth.get());
  const [role, setRole] = useState(auth.role());
  const admin = role === "admin";
  useEffect(() => {
    if (!authed) return;
    setRole(auth.role());
    login(auth.get()).then(r => { if (r.role) { auth.setRole(r.role); setRole(r.role); } }, () => {});
  }, [authed]);
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState(null);
  const [loadErr, setLoadErr] = useState(null);
  const [sync, setSync] = useState("ok");
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [ask, setAsk] = useState(null);
  const [flash, setFlash] = useState("");
  const [curG, setCurGState] = useState(() => +(localStorage.getItem(`rio-group-${qual}`) || 0));
  const menuRef = useRef(null), pending = useRef(null), busy = useRef(false);
  const hash = useHash();

  const setCurG = g => { setCurGState(g); localStorage.setItem(`rio-group-${qual}`, g); };
  const showToast = (msg, action, bad) => setToast({ msg, action, bad, id: Date.now() });
  const hideToast = useCallback(() => setToast(null), []);
  const confirm = opts => new Promise(res => setAsk({ ...opts, res }));

  useEffect(() => {
    const out = () => { auth.clear(); setAuthed(false); setNotice("A sessão terminou. Entre de novo."); };
    addEventListener("rio:logout", out); return () => removeEventListener("rio:logout", out);
  }, []);

  // ---------- Publicar sozinho (sem botão Gravar) ----------
  // Cada alteração é enviada logo; se vierem várias seguidas, só a última é enviada.
  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      while (pending.current) {
        const m = pending.current; pending.current = null;
        setSync("saving");
        try {
          const r = await saveMenu(m, qual);
          const saved = r?.menu || m;
          device.saveMenu(saved, qual);
          // O servidor juntou esta gravação com outra mais recente (ou é garçom): mostra o resultado
          if ((auth.role() !== "admin" || r?.merged) && !pending.current) { menuRef.current = saved; setMenu(saved); }
        }
        catch (e) {
          if (!pending.current) pending.current = m;
          setSync("error");
          if (e.status !== 401) showToast(e.status === 0 ? "Sem ligação. Fica guardado aqui e é publicado quando a rede voltar." : e.message, { label: "Tentar", run: () => flush() }, true);
          return;
        }
      }
      device.clearPending(qual);
      setToast(t => (t?.bad ? null : t));   // o aviso de erro sai quando volta a publicar
      setSync("ok");
    } finally { busy.current = false; }
  }, [qual]);

  // ---------- Carregar ----------
  // Se ficaram alterações por publicar neste aparelho (app fechada sem rede), essas ganham e são enviadas.
  // Sem rede, usa a última cópia do menu guardada no aparelho.
  const load = useCallback(() => {
    setLoadErr(null); setMenu(null);
    const show = m => { menuRef.current = m; setMenu(m); setCurGState(g => (g < m.groups.length ? g : 0)); };
    const waiting = device.pending(qual);
    if (waiting) {
      show(waiting); pending.current = waiting; flush();
      showToast("Havia alterações por publicar neste aparelho. A enviar…");
      return;
    }
    loadMenu(qual).then(m => { device.saveMenu(m, qual); show(m); }, err => {
      const saved = device.menu(qual);
      if (!saved) return setLoadErr(err);
      show(saved); showToast("Sem ligação: está a ver a última cópia guardada neste aparelho.", null, true);
    });
  }, [flush, qual]);
  useEffect(() => { if (authed) load(); }, [authed, load]);
  useEffect(() => { const on = () => { if (pending.current) flush(); }; addEventListener("online", on); return () => removeEventListener("online", on); }, [flush]);
  const retry = () => { if (!pending.current) pending.current = menuRef.current; flush(); };

  function commit(next, msg, { undo = true } = {}) {
    const prev = menuRef.current;
    menuRef.current = next; setMenu(next);
    device.setPending(next, qual);   // guardado no aparelho até estar publicado: não se perde se a app fechar
    pending.current = next; flush();
    if (msg) showToast(msg, undo ? { label: "Desfazer", run: () => commit(prev, "Desfeito", { undo: false }) } : null);
  }
  function update(fn, msg, opts) { const next = structuredClone(menuRef.current); const r = fn(next); commit(next, msg, opts); return r; }
  const pulse = key => { setFlash(key); setTimeout(() => setFlash(f => (f === key ? "" : f)), 1900); };

  // ---------- Acções ----------
  const route = hash.slice(2).split("/");
  const here = route[0] === "c" ? { g: +route[1], c: +route[2] } : null;
  const itemAt = (g, c, i) => menuRef.current.groups[g].categories[c].items[i];

  const act = {
    async toggle(g, c, i, on) {
      const it = itemAt(g, c, i);
      // Desativar e voltar a ativar perguntam primeiro
      if (on && !await confirm({ title: `Voltar a ativar “${it.name}”?`, text: `Volta a aparecer no site por ${Number(it.price).toLocaleString("pt-PT")} MT.`, ok: "Ativar", Icon: Eye, illus: "allgood" })) return;
      if (!on && !await confirm({ title: `Desativar “${it.name}”?`, text: "Deixa de aparecer no site e fica em Esgotados, de onde pode voltar a ativá-lo.", ok: "Desativar", Icon: EyeOff, tone: "danger", illus: "pause" })) return;
      update(m => { m.groups[g].categories[c].items[i].hidden = !on; }, on ? `“${it.name}” está disponível` : `“${it.name}” marcado como esgotado`);
    },
    addItem(g, c) { setSheet({ kind: "item", mode: "add", at: { g, c }, key: Date.now() }); },
    addItemAnywhere() {
      const m = menuRef.current;
      let at = here && m.groups[here.g]?.categories[here.c] ? here : null;
      if (!at) { const g = m.groups[curG]?.categories.length ? curG : m.groups.findIndex(G => G.categories.length); at = { g, c: 0 }; }
      setSheet({ kind: "item", mode: "add", at, chooseCategory: true, key: Date.now() });
    },
    editItem(g, c, i) { setSheet({ kind: "item", mode: "edit", at: { g, c }, i, item: itemAt(g, c, i), chooseCategory: true, key: `${g}.${c}.${i}` }); },
    async deleteItem(g, c, i) {
      const it = itemAt(g, c, i);
      if (!await confirm({ title: `Apagar “${it.name}”?`, text: "Se só acabou, é melhor desligar o interruptor: fica em Esgotados e pode voltar a ativá-lo quando quiser.", ok: "Apagar", Icon: Trash2, tone: "danger", illus: "trash" })) return;
      setSheet(null);
      update(m => { m.groups[g].categories[c].items.splice(i, 1); }, `“${it.name}” apagado`);
    },
    moveItem(g, c, i, d) {
      if (!update(m => swap(m.groups[g].categories[c].items, i, i + d), "Ordem alterada")) return;
      setSheet(s => s && { ...s, i: i + d }); pulse(`${g}.${c}.${i + d}`);
    },
    addCategory(g) { setSheet({ kind: "cat", mode: "add", g: g ?? curG, key: Date.now() }); },
    categoryOptions(g, c) {
      const G = menuRef.current.groups[g], C = G.categories[c];
      setSheet({ kind: "opts", title: C.name, subtitle: `${G.name} · ${C.items.length} itens`, key: Date.now(), options: [
        { Icon: Plus, label: "Novo item aqui", run: () => act.addItem(g, c) },
        { Icon: Pencil, label: "Mudar nome", run: () => setSheet({ kind: "cat", mode: "edit", g, c, cat: C, key: Date.now() }) },
        { Icon: ArrowUp, label: "Subir na lista", off: c === 0, run: () => act.moveCategory(g, c, -1) },
        { Icon: ArrowDown, label: "Descer na lista", off: c === G.categories.length - 1, run: () => act.moveCategory(g, c, 1) },
        { Icon: Trash2, label: "Apagar subcategoria", danger: true, run: () => act.deleteCategory(g, c) },
      ] });
    },
    moveCategory(g, c, d) { if (update(m => swap(m.groups[g].categories, c, c + d), "Ordem alterada") && here) go(`#/c/${g}/${c + d}`); },
    async deleteCategory(g, c) {
      const C = menuRef.current.groups[g].categories[c];
      if (!await confirm({ title: `Apagar “${C.name}”?`, text: `A subcategoria e ${C.items.length === 1 ? "o seu item saem" : `os ${C.items.length} itens dela saem`} do menu.`, ok: "Apagar", Icon: Trash2, tone: "danger", illus: "trash" })) return;
      go("#/"); update(m => { m.groups[g].categories.splice(c, 1); }, `“${C.name}” apagada`);
    },
    groupOptions(g) {
      const G = menuRef.current.groups[g], n = menuRef.current.groups.length;
      setSheet({ kind: "opts", title: G.name, subtitle: "Categoria do menu", key: Date.now(), options: [
        { Icon: FolderPlus, label: "Nova subcategoria aqui", run: () => act.addCategory(g) },
        { Icon: Pencil, label: "Editar nome e ícone", run: () => setSheet({ kind: "group", mode: "edit", g, group: G, key: Date.now() }) },
        { Icon: ArrowLeft, label: "Mover para a esquerda", off: g === 0, run: () => { if (update(m => swap(m.groups, g, g - 1), "Ordem alterada")) setCurG(g - 1); } },
        { Icon: ArrowRight, label: "Mover para a direita", off: g === n - 1, run: () => { if (update(m => swap(m.groups, g, g + 1), "Ordem alterada")) setCurG(g + 1); } },
        { Icon: Trash2, label: "Apagar categoria", danger: true, run: () => act.deleteGroup(g) },
      ] });
    },
    addGroup() { setSheet({ kind: "group", mode: "add", key: Date.now() }); },
    async deleteGroup(g) {
      const G = menuRef.current.groups[g], items = G.categories.reduce((s, c) => s + c.items.length, 0);
      if (!await confirm({ title: `Apagar a categoria “${G.name}”?`, text: `Saem do menu ${G.categories.length} subcategorias e ${items} itens.`, ok: "Apagar", Icon: Trash2, tone: "danger", illus: "trash" })) return;
      update(m => { m.groups.splice(g, 1); }, `“${G.name}” apagado`); setCurG(0); go("#/");
    },
    async restore(v) {
      if (!await confirm({ title: "Voltar a esta versão?", text: "O menu do site passa a ser o desta versão. Pode desfazer logo a seguir.", ok: "Restaurar", Icon: RotateCcw, illus: "history" })) return;
      try { const m = await getVersion(v.id, qual); commit(m, "Versão restaurada"); go("#/"); }
      catch (e) { if (e.status !== 401) showToast(e.message, null, true); }
    },
    async alteracoes() {
      if (pending.current) return showToast("Ainda há alterações por publicar. Tire o PDF depois de aparecer “Publicado”.", null, true);
      try { await baixarAlteracoes(); showToast("PDF das alterações pronto"); }
      catch (e) { showToast(e.message, null, true); }
    },
    async importJson() {
      let m;
      try { m = await loadMenuJson(qual); } catch (e) { return showToast(e.message, null, true); }
      // Mantém o esgotado/disponível de hoje em cada item que já existe (pelo nome): o menu.json traz
      // os pratos e preços, o admin sabe o que acabou agora.
      const key = it => String(it.name).trim().toLowerCase() + "|" + String(it.size || "").trim().toLowerCase();
      const now = new Map();
      menuRef.current.groups.forEach(G => G.categories.forEach(C => C.items.forEach(it => now.set(key(it), !!it.hidden))));
      let added = 0;
      m.groups.forEach(G => G.categories.forEach(C => C.items.forEach(it => { if (now.has(key(it))) it.hidden = now.get(key(it)); else added++; })));
      const names = new Set(); m.groups.forEach(G => G.categories.forEach(C => C.items.forEach(it => names.add(key(it)))));
      const gone = [...now.keys()].filter(k => !names.has(k)).length;
      const cats = m.groups.reduce((s, G) => s + G.categories.length, 0);
      const items = m.groups.reduce((s, G) => s + G.categories.reduce((t, C) => t + C.items.length, 0), 0);
      if (!await confirm({ title: "Importar o menu.json?", text: `O site passa a ter ${m.groups.length} categorias, ${cats} subcategorias e ${items} itens: ${plural(added, "item novo", "itens novos")}${gone ? ` e ${plural(gone, "item sai", "itens saem")}` : ""}. Os esgotados de agora mantêm-se. Pode desfazer logo a seguir.`, ok: "Importar", Icon: FileDown, illus: "history" })) return;
      commit(m, "menu.json importado"); setCurG(0); go("#/");
    },
  };

  // ---------- Submissões dos formulários ----------
  const fmtPrice = p => `${Number(p).toLocaleString("pt-PT")} MT`;
  async function submitItem(it, to, again) {
    const s = sheet;
    const where = menuRef.current.groups[to.g]?.categories[to.c]?.name || "";
    if (s.mode === "add") {
      if (!await confirm({ title: `Adicionar “${it.name}”?`, text: `Entra em ${where} por ${fmtPrice(it.price)}${it.hidden ? ", como esgotado" : " e aparece logo no site"}.`, ok: "Adicionar", Icon: Plus, illus: "add" })) return;
      const i = update(m => m.groups[to.g].categories[to.c].items.push(it) - 1, `“${it.name}” adicionado`);
      go(`#/c/${to.g}/${to.c}`); pulse(`${to.g}.${to.c}.${i}`);
      setSheet(again ? { ...s, at: to, again: true, key: Date.now() } : null);
    } else {
      if (it.hidden && !s.item?.hidden && !await confirm({ title: `Desativar “${it.name}”?`, text: "Deixa de aparecer no site e fica em Esgotados, de onde pode voltar a ativá-lo.", ok: "Guardar e desativar", Icon: EyeOff, tone: "danger", illus: "pause" })) return;
      if (!it.hidden && s.item?.hidden && !await confirm({ title: `Voltar a ativar “${it.name}”?`, text: `Volta a aparecer no site por ${Number(it.price).toLocaleString("pt-PT")} MT.`, ok: "Guardar e ativar", Icon: Eye, illus: "allgood" })) return;
      const { g, c } = s.at;
      let key;
      update(m => {
        if (to.g === g && to.c === c) { m.groups[g].categories[c].items[s.i] = it; key = `${g}.${c}.${s.i}`; }
        else { m.groups[g].categories[c].items.splice(s.i, 1); key = `${to.g}.${to.c}.${m.groups[to.g].categories[to.c].items.push(it) - 1}`; }
      }, `“${it.name}” atualizado`);
      if (to.g !== g || to.c !== c) go(`#/c/${to.g}/${to.c}`);
      pulse(key); setSheet(null);
    }
  }
  async function submitCategory(v, g, withItems) {
    const s = sheet;
    if (s.mode === "add") {
      if (!await confirm({ title: `Criar a subcategoria “${v.name}”?`, text: `Fica em ${menuRef.current.groups[g].name}.${withItems ? " A seguir adiciona os itens." : " Só aparece no site quando tiver itens."}`, ok: "Criar", Icon: FolderPlus, illus: "add" })) return;
      const c = update(m => m.groups[g].categories.push({ ...v, items: [] }) - 1, `Subcategoria “${v.name}” criada`);
      setCurG(g); go(`#/c/${g}/${c}`);
      setSheet(withItems ? { kind: "item", mode: "add", at: { g, c }, key: Date.now() } : null);
    } else {
      update(m => { Object.assign(m.groups[s.g].categories[s.c], v); }, "Nome alterado"); setSheet(null);
    }
  }
  async function submitGroup(v) {
    const s = sheet;
    if (s.mode === "add") {
      if (!await confirm({ title: `Criar a categoria “${v.name}”?`, text: "Aparece como um novo separador no menu. Depois crie as subcategorias dela.", ok: "Criar", Icon: FolderPlus, illus: "add" })) return; const g = update(m => m.groups.push({ ...v, categories: [] }) - 1, `Categoria “${v.name}” criada`); setCurG(g); go("#/"); }
    else update(m => { Object.assign(m.groups[s.g], v); }, "Categoria atualizada");
    setSheet(null);
  }

  // ---------- Ecrãs ----------
  if (!authed) return <Login notice={notice} onIn={off => { setNotice(""); setAuthed(true); if (off) showToast("Entrou sem rede. As alterações são publicadas quando a internet voltar."); }} />;
  if (loadErr) return <main className="app"><div className="screen" style={{ paddingTop: "12vh" }}>
    <State kind={loadErr.status === 0 ? "offline" : "error"} title={loadErr.status === 0 ? "Sem ligação" : "Não foi possível abrir o menu"} text={loadErr.message}>
      <button type="button" className="btn primary" onClick={load}><RefreshCw size={18} />Tentar de novo</button>
    </State></div></main>;
  if (!menu) return <main className="app"><div className="screen" style={{ paddingTop: 80 }}>{[0, 1, 2, 3, 4].map(k => <div key={k} className="skel" />)}</div></main>;

  const hiddenCount = menu.groups.reduce((n, G) => n + G.categories.reduce((s, C) => s + C.items.filter(x => x.hidden).length, 0), 0);
  const common = { qual, menu, sync, onRetry: retry, go, act, admin };
  const tab = route[0] === "esgotados" ? "hidden" : route[0] === "historico" ? "history" : route[0] === "mais" ? "more" : "menu";
  const sheetItemCount = sheet?.kind === "item" && sheet.mode === "edit" ? menu.groups[sheet.at.g]?.categories[sheet.at.c]?.items.length ?? 0 : 0;

  return (
    <div className="app">
      <main>
        {here ? <CategoryScreen {...common} g={here.g} c={here.c} flash={flash} />
          : tab === "hidden" ? <HiddenScreen {...common} />
          : tab === "history" && admin ? <HistoryScreen {...common} />
          : tab === "more" ? <MoreScreen {...common} onLogout={async () => { if (await confirm({ title: "Sair?", text: "Vai precisar da palavra-passe para voltar a entrar.", ok: "Sair", Icon: LogIn, tone: "danger", illus: "lock" })) { auth.clear(); setAuthed(false); setNotice(""); } }} />
          : <MenuScreen {...common} curG={Math.min(curG, Math.max(0, menu.groups.length - 1))} setCurG={setCurG} />}
      </main>

      <div className={"tabbar" + (admin ? "" : " few")}><nav aria-label="Secções">
        <button type="button" className="tab" aria-current={tab === "menu" ? "page" : undefined} onClick={() => go("#/")}><LayoutGrid size={22} />Menu</button>
        <button type="button" className="tab" aria-current={tab === "hidden" ? "page" : undefined} onClick={() => go("#/esgotados")}><EyeOff size={22} />Esgotados{hiddenCount > 0 && <span className="badge">{hiddenCount}</span>}</button>
        {admin && <button type="button" className="fab" aria-label="Adicionar" onClick={() => setSheet({ kind: "add", key: Date.now() })}><Plus size={28} strokeWidth={2.6} /></button>}
        {admin && <button type="button" className="tab" aria-current={tab === "history" ? "page" : undefined} onClick={() => go("#/historico")}><History size={22} />Histórico</button>}
        <button type="button" className="tab" aria-current={tab === "more" ? "page" : undefined} onClick={() => go("#/mais")}><Ellipsis size={22} />Mais</button>
      </nav></div>

      {sheet?.kind === "add" && <AddSheet key={sheet.key} hasCats={menu.groups.some(G => G.categories.length)} onClose={() => setSheet(null)}
        onPick={k => k === "item" ? act.addItemAnywhere() : k === "cat" ? act.addCategory(here ? here.g : curG) : act.addGroup()} />}
      {sheet?.kind === "item" && <ItemSheet key={sheet.key} {...sheet} menu={menu} onClose={() => setSheet(null)} onSubmit={submitItem}
        onDelete={() => act.deleteItem(sheet.at.g, sheet.at.c, sheet.i)} onMove={d => act.moveItem(sheet.at.g, sheet.at.c, sheet.i, d)}
        canUp={sheet.i > 0} canDown={sheet.i < sheetItemCount - 1} />}
      {sheet?.kind === "cat" && <CategorySheet key={sheet.key} {...sheet} menu={menu} onClose={() => setSheet(null)} onSubmit={submitCategory} />}
      {sheet?.kind === "group" && <GroupSheet key={sheet.key} {...sheet} onClose={() => setSheet(null)} onSubmit={submitGroup} />}
      {sheet?.kind === "opts" && <OptionsSheet key={sheet.key} {...sheet} onClose={() => setSheet(null)} />}
      {ask && <Confirm {...ask} onAnswer={v => { ask.res(v); setAsk(null); }} />}
      <Toast toast={toast} onDone={hideToast} />
    </div>
  );
}

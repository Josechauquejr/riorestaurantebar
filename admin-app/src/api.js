// Ligação ao servidor (/api). A palavra-passe fica guardada neste aparelho se a pessoa escolher "Manter sessão".
const KEY = "rio-admin";
const ROLE = "rio-role";
export const auth = {
  get: () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || "",
  set(pw, keep, role = "admin") { this.clear(); const st = keep ? localStorage : sessionStorage; st.setItem(KEY, pw); st.setItem(ROLE, role); },
  clear() { for (const st of [localStorage, sessionStorage]) { st.removeItem(KEY); st.removeItem(ROLE); } },
  // "admin" muda tudo; "waiter" (garçom) só vê e marca esgotado/disponível
  role: () => localStorage.getItem(ROLE) || sessionStorage.getItem(ROLE) || "admin",
  setRole(role) { for (const st of [localStorage, sessionStorage]) if (st.getItem(KEY)) st.setItem(ROLE, role); },
};

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function call(path, opts = {}, pw = auth.get()) {
  let r;
  try {
    r = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-admin-password": pw, ...opts.headers } });
  } catch {
    throw new ApiError(0, "Sem ligação à internet.");
  }
  const body = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/api/login") window.dispatchEvent(new Event("rio:logout"));
  if (!r.ok) throw new ApiError(r.status, body.error || `Erro ${r.status}`);
  return body;
}

// O site tem dois menus: o normal ("menu") e o da festa ("final-do-ano"). Tudo o que lê ou grava recebe qual é.
export const MENUS = [
  { id: "menu", nome: "Menu normal", site: "/", ficheiro: "/menu.json" },
  { id: "final-do-ano", nome: "Final do ano", site: "/final-do-ano", ficheiro: "/final-do-ano/menu.json" },
];
const comMenu = (path, m) => path + (m === "menu" ? "" : (path.includes("?") ? "&" : "?") + "m=" + m);
const chave = (k, m) => (m === "menu" ? k : `${k}-${m}`);
const ficheiro = m => MENUS.find(x => x.id === m).ficheiro;

// IA (Gemini): sugere descrição e traduções de um item
export const suggestItem = body => call("/api/ai", { method: "POST", body: JSON.stringify(body) });
export const login = pw => call("/api/login", { method: "POST" }, pw);
// Versão do servidor sobre a qual este aparelho está a trabalhar. Vai com cada gravação: se entretanto
// alguém gravou outra (ou o site juntou um menu.json novo), o servidor junta as duas em vez de apagar.
const VER = "rio-version";
const version = { get: m => localStorage.getItem(chave(VER, m)) || "", set: (m, v) => { if (v) localStorage.setItem(chave(VER, m), v); } };
export async function saveMenu(menu, m) {
  const r = await call(comMenu("/api/menu", m), { method: "PUT", body: JSON.stringify(menu), headers: { "x-menu-base": version.get(m) } });
  version.set(m, r.version);
  return r;
}
export const listVersions = m => call(comMenu("/api/history", m));
export const getVersion = (id, m) => call(comMenu("/api/history?id=" + encodeURIComponent(id), m));

// PDF com o que muda do menu normal para o da festa (precisa da palavra-passe, por isso não é um link)
export async function baixarAlteracoes() {
  let r;
  try { r = await fetch("/api/final-do-ano?doc=alteracoes", { headers: { "x-admin-password": auth.get() } }); }
  catch { throw new ApiError(0, "O PDF precisa de internet. Tente de novo quando a rede voltar."); }
  if (!r.ok) throw new ApiError(r.status, (await r.json().catch(() => ({}))).error || "Não foi possível fazer o PDF.");
  const url = URL.createObjectURL(await r.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: "Alteracoes-Final-do-Ano.pdf" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function loadMenu(m) {
  try {
    const r = await fetch(comMenu("/api/menu?t=" + Date.now(), m), { cache: "no-store" });
    if (r.ok) { version.set(m, r.headers.get("x-menu-version")); return r.json(); }
  } catch { /* usa o menu.json */ }
  let r;
  try { r = await fetch(ficheiro(m), { cache: "no-store" }); } catch { throw new ApiError(0, "Sem ligação à internet."); }
  if (!r.ok) throw new ApiError(r.status, "Não foi possível carregar o menu.");
  return r.json();
}

// O menu.json do repositório (o que se edita no código), para o importar para o site
export async function loadMenuJson(qual) {
  let r;
  try { r = await fetch(ficheiro(qual) + "?t=" + Date.now(), { cache: "no-store" }); } catch { throw new ApiError(0, "Sem ligação à internet."); }
  if (!r.ok) throw new ApiError(r.status, "Não foi possível ler o menu.json.");
  const m = await r.json().catch(() => null);
  if (!Array.isArray(m?.groups)) throw new ApiError(0, "O menu.json não é um menu válido.");
  return m;
}

// Cópia do menu guardada neste aparelho (memória local):
// - "rio-menu": a última versão publicada, para abrir sem rede;
// - "rio-pending": alterações ainda não publicadas, para não se perderem se a app fechar sem rede.
const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* memória cheia: segue sem cópia */ } };
export const device = {
  menu: m => read(chave("rio-menu", m)),
  saveMenu: (menu, m) => write(chave("rio-menu", m), menu),
  pending: m => read(chave("rio-pending", m)),
  setPending: (menu, m) => write(chave("rio-pending", m), menu),
  clearPending: m => localStorage.removeItem(chave("rio-pending", m)),
};

// Entrar sem rede: depois de uma entrada com rede guarda-se só uma impressão (SHA-256) da palavra-passe.
// Sem rede, aceita-se a mesma palavra-passe neste aparelho; o servidor volta a confirmá-la ao publicar.
const PW_KEY = "rio-pw-check";
async function digest(pw) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("rio-admin:" + pw));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export const offlineLogin = {
  // Guarda { impressão: acesso } para cada palavra-passe já usada neste aparelho
  remember: async (pw, role) => { try { const m = JSON.parse(localStorage.getItem(PW_KEY) || "{}"); if (typeof m !== "object") throw 0; m[await digest(pw)] = role; localStorage.setItem(PW_KEY, JSON.stringify(m)); } catch { try { localStorage.setItem(PW_KEY, JSON.stringify({ [await digest(pw)]: role })); } catch { /* sem crypto */ } } },
  check: async pw => { try { const m = JSON.parse(localStorage.getItem(PW_KEY) || "{}"); return m[await digest(pw)] || null; } catch { return null; } },
  available: () => { try { return Object.keys(JSON.parse(localStorage.getItem(PW_KEY) || "{}")).length > 0; } catch { return false; } },
};

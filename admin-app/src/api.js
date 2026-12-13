// Ligação ao servidor (/api). A palavra-passe fica guardada neste aparelho se a pessoa escolher "Manter sessão".
const KEY = "rio-admin";
export const auth = {
  get: () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || "",
  set(pw, keep) { this.clear(); (keep ? localStorage : sessionStorage).setItem(KEY, pw); },
  clear() { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); },
};

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function call(path, opts = {}, pw = auth.get()) {
  let r;
  try {
    r = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-admin-password": pw } });
  } catch {
    throw new ApiError(0, "Sem ligação à internet.");
  }
  const body = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/api/login") window.dispatchEvent(new Event("rio:logout"));
  if (!r.ok) throw new ApiError(r.status, body.error || `Erro ${r.status}`);
  return body;
}

export const login = pw => call("/api/login", { method: "POST" }, pw);
export const saveMenu = menu => call("/api/menu", { method: "PUT", body: JSON.stringify(menu) });
export const listVersions = () => call("/api/history");
export const getVersion = id => call("/api/history?id=" + encodeURIComponent(id));

export async function loadMenu() {
  try {
    const r = await fetch("/api/menu?t=" + Date.now(), { cache: "no-store" });
    if (r.ok) return r.json();
  } catch { /* usa o menu.json */ }
  let r;
  try { r = await fetch("/menu.json", { cache: "no-store" }); } catch { throw new ApiError(0, "Sem ligação à internet."); }
  if (!r.ok) throw new ApiError(r.status, "Não foi possível carregar o menu.");
  return r.json();
}

// Cópia do menu guardada neste aparelho (memória local):
// - "rio-menu": a última versão publicada, para abrir sem rede;
// - "rio-pending": alterações ainda não publicadas, para não se perderem se a app fechar sem rede.
const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* memória cheia: segue sem cópia */ } };
export const device = {
  menu: () => read("rio-menu"),
  saveMenu: m => write("rio-menu", m),
  pending: () => read("rio-pending"),
  setPending: m => write("rio-pending", m),
  clearPending: () => localStorage.removeItem("rio-pending"),
};

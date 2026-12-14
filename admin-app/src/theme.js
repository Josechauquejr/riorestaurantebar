// Tema do admin: "dark" (por omissão), "light" ou "auto" (segue o telemóvel/computador).
const KEY = "rio-theme";
const mq = matchMedia("(prefers-color-scheme: light)");
export const getPref = () => localStorage.getItem(KEY) || "dark";
export const resolve = (pref = getPref()) => (pref === "auto" ? (mq.matches ? "light" : "dark") : pref);
export function applyTheme(pref = getPref()) {
  const t = resolve(pref);
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#fffdf9" : "#000000");
}
export function setPref(pref) { localStorage.setItem(KEY, pref); applyTheme(pref); }
mq.addEventListener("change", () => { if (getPref() === "auto") applyTheme(); });

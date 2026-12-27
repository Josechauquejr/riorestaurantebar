// O menu do cliente como app no tablet dos garçons (/tablet/):
// botão "Instalar app", funcionamento sem rede e menu sempre atual mesmo com a app aberta o dia todo.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/tablet/sw.js", { scope: "/tablet/" }).catch(() => {});

// ---------- Instalar ----------
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// O iPad apresenta-se como um Mac, mas tem ecrã tátil
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const button = document.getElementById("install");
const steps = document.getElementById("steps");
let promptEvent = null;

button.hidden = standalone;
steps.querySelector(ios ? ".chrome" : ".ios").remove();
addEventListener("beforeinstallprompt", e => { e.preventDefault(); promptEvent = e; });
addEventListener("appinstalled", () => { promptEvent = null; button.hidden = true; });
button.onclick = async () => {
  if (!promptEvent) return steps.showModal();   // o browser não ofereceu a janela: mostram-se os passos
  const e = promptEvent;
  promptEvent = null;
  await e.prompt();
};
steps.querySelector("button").onclick = () => steps.close();

// ---------- Manter o menu atual ----------
// Uma mudança no admin (preço, esgotado) chega ao tablet sem ninguém recarregar.
// Só recarrega quando ninguém está a mexer, e volta ao mesmo sítio do menu.
const EVERY = 60_000, IDLE = 15_000, SPOT = "rio-tablet-y";
let touched = 0, changed = false;
for (const ev of ["pointerdown", "keydown", "scroll"]) addEventListener(ev, () => { touched = Date.now(); }, { passive: true });

function reloadWhenIdle() {
  if (!changed || steps.open || document.activeElement?.id === "q" || Date.now() - touched < IDLE) return;
  sessionStorage.setItem(SPOT, scrollY);
  location.reload();
}
async function check() {
  if (!changed && window.rioMenu && navigator.onLine) {
    try {
      const r = await fetch("/api/menu?t=" + Date.now(), { cache: "no-store" });
      if (r.ok) changed = JSON.stringify(await r.json()) !== JSON.stringify(window.rioMenu);
    } catch { /* sem rede: fica o menu que está no ecrã */ }
  }
  reloadWhenIdle();
}
setInterval(check, EVERY);
setInterval(reloadWhenIdle, 5_000);
addEventListener("online", check);
document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });

const spot = sessionStorage.getItem(SPOT);
if (spot !== null) {
  sessionStorage.removeItem(SPOT);
  history.scrollRestoration = "manual";
  const back = () => scrollTo({ top: +spot, behavior: "instant" });
  if (document.querySelector("#list section")) back();
  else new MutationObserver((_, o) => { o.disconnect(); requestAnimationFrame(back); }).observe(document.getElementById("list"), { childList: true });
}

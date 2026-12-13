// Tudo o que faz do admin uma app instalável: registo do service worker, botão "Instalar",
// aviso de versão nova e estado da rede.
import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";

const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ua = navigator.userAgent;

let state = {
  installed: isStandalone(),
  canInstall: false,                                   // o Chrome ofereceu a instalação (Android, computador)
  ios: /iphone|ipad|ipod/i.test(ua) && !/crios|fxios/i.test(ua), // no iPhone instala-se pelo Safari: Partilhar → Ecrã principal
  needRefresh: false,                                  // há uma versão nova da app
  offlineReady: false,                                 // a app já está guardada no aparelho
  online: navigator.onLine,
};
const subs = new Set();
const set = patch => { state = { ...state, ...patch }; subs.forEach(f => f()); };

let promptEvent = null, updateSW = null, started = false;

export function startPWA() {
  if (started) return; started = true;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); promptEvent = e; set({ canInstall: true }); });
  addEventListener("appinstalled", () => { promptEvent = null; set({ installed: true, canInstall: false }); });
  addEventListener("online", () => set({ online: true }));
  addEventListener("offline", () => set({ online: false }));
  matchMedia("(display-mode: standalone)").addEventListener?.("change", () => set({ installed: isStandalone() }));
  if ("serviceWorker" in navigator) {
    updateSW = registerSW({
      immediate: true,
      onNeedRefresh: () => set({ needRefresh: true }),
      onOfflineReady: () => set({ offlineReady: true }),
      // Procura versões novas de hora a hora enquanto a app está aberta
      onRegisteredSW: (_url, reg) => { if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000); },
    });
  }
}

export async function installApp() {
  if (!promptEvent) return false;
  promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  promptEvent = null; set({ canInstall: false });
  return outcome === "accepted";
}

export const applyUpdate = () => updateSW?.(true);
export const dismissUpdate = () => set({ needRefresh: false });

export function usePWA() {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
}

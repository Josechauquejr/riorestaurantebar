// Com ?m=final-do-ano, tudo isto é para o menu da festa em vez do menu normal.
// GET  /api/menu  → menu atual (público). 404 se ainda não foi gravado nenhum: o site usa então /menu.json.
// PUT  /api/menu  → grava um menu novo (admin), ou só o esgotado/disponível (garçom).
// Antes de ler ou gravar, junta-se ao menu as mudanças de um menu.json novo (lib/sync.js).
// Cada resposta diz a versão (cabeçalho x-menu-version). Quem grava diz sobre que versão trabalhou
// (x-menu-base); se entretanto houve outra gravação, as duas são juntadas em vez de uma apagar a outra.
import { send, fail, readJson, HttpError } from "../lib/http.js";
import { requireUser } from "../lib/auth.js";
import { cleanMenu } from "../lib/validate.js";
import { readById, loadLatest, saveMenu } from "../lib/store.js";
import { currentMenu, applyAvailability } from "../lib/waiter.js";
import { syncMenuFile } from "../lib/sync.js";
import { mergeMenu } from "../lib/merge.js";
import { qualMenu } from "../lib/menus.js";
import { headersCache } from "../lib/cache.js";

export default async function handler(req, res) {
  try {
    const m = qualMenu(req);
    if (req.method === "GET") {
      await syncMenuFile(m);
      const latest = await loadLatest(m);
      if (!latest) return send(res, 404, { error: "Ainda não há menu gravado." }, { "Cache-Control": "no-store" });
      // A CDN da Vercel guarda a resposta; cada gravação limpa-a, e as alterações aparecem logo no site.
      return send(res, 200, latest.menu, { ...headersCache([m]), "x-menu-version": latest.id });
    }
    if (req.method === "PUT") {
      const role = await requireUser(req);
      const sent = cleanMenu(await readJson(req));
      await syncMenuFile(m);
      let menu = sent, merged = false;
      if (role === "waiter") {
        // Garçom: só o interruptor esgotado/disponível passa; o resto vem do menu gravado
        const r = applyAvailability(await currentMenu(m), sent);
        menu = r.menu;
        if (!r.changed) return send(res, 200, { ok: true, version: null, menu }, { "Cache-Control": "no-store" });
      } else {
        // Gravação feita sobre uma versão que já não é a última: junta as duas
        const baseId = String(req.headers["x-menu-base"] || "");
        const latest = await loadLatest(m);
        if (baseId && latest && latest.id !== baseId) {
          const base = await readById(baseId, m);
          if (base) { menu = cleanMenu(mergeMenu(base, latest.menu, sent)); merged = true; }
        }
      }
      const id = await saveMenu(menu, m);
      return send(res, 200, { ok: true, version: id, menu, merged }, { "Cache-Control": "no-store" });
    }
    res.setHeader("Allow", "GET, PUT");
    throw new HttpError(405, "Método não permitido.");
  } catch (err) {
    fail(res, err);
  }
}

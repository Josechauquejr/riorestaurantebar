// GET  /api/menu  → menu atual (público). 404 se ainda não foi gravado nenhum: o site usa então /menu.json.
// PUT  /api/menu  → grava um menu novo (admin), ou só o esgotado/disponível (garçom).
import { send, fail, readJson, HttpError } from "../lib/http.js";
import { requireUser } from "../lib/auth.js";
import { currentMenu, applyAvailability } from "../lib/waiter.js";
import { cleanMenu } from "../lib/validate.js";
import { loadMenu, saveMenu } from "../lib/store.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const menu = await loadMenu();
      if (!menu) return send(res, 404, { error: "Ainda não há menu gravado." }, { "Cache-Control": "no-store" });
      // A CDN da Vercel guarda a resposta 10 s: as alterações aparecem no site em segundos.
      return send(res, 200, menu, { "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=60" });
    }
    if (req.method === "PUT") {
      const role = await requireUser(req);
      const sent = cleanMenu(await readJson(req));
      let menu = sent;
      if (role === "waiter") {
        // Garçom: só o interruptor esgotado/disponível passa; o resto vem do menu gravado
        const r = applyAvailability(await currentMenu(), sent);
        menu = r.menu;
        if (!r.changed) return send(res, 200, { ok: true, version: null, menu }, { "Cache-Control": "no-store" });
      }
      const id = await saveMenu(menu);
      return send(res, 200, { ok: true, version: id, menu }, { "Cache-Control": "no-store" });
    }
    res.setHeader("Allow", "GET, PUT");
    throw new HttpError(405, "Método não permitido.");
  } catch (err) {
    fail(res, err);
  }
}

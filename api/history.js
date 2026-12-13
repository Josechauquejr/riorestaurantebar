// GET /api/history        → lista das últimas versões gravadas (admin).
// GET /api/history?id=... → o menu dessa versão, para o admin o rever e voltar a gravar.
import { send, fail, HttpError } from "../lib/http.js";
import { requireAdmin } from "../lib/auth.js";
import { listVersions, readVersion } from "../lib/store.js";

export default async function handler(req, res) {
  try {
    if (req.method !== "GET") throw new HttpError(405, "Método não permitido.");
    await requireAdmin(req);
    const versions = await listVersions();
    const id = new URL(req.url, "http://x").searchParams.get("id");
    if (id) {
      const v = versions.find(x => x.id === id);
      if (!v) throw new HttpError(404, "Versão não encontrada.");
      return send(res, 200, await readVersion(v), { "Cache-Control": "no-store" });
    }
    send(res, 200, versions.map(({ id, at }) => ({ id, at })), { "Cache-Control": "no-store" });
  } catch (err) {
    fail(res, err);
  }
}

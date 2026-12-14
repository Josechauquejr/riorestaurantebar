// POST /api/ai → sugere descrição e traduções de um item (só o administrador).
// Corpo: { name, group, category, size, desc, categories:[{id,label}] }  →  { desc, nameEn, descEn, sizeEn, categoryId }
import { send, fail, readJson, HttpError } from "../lib/http.js";
import { requireAdmin } from "../lib/auth.js";
import { suggestItem } from "../lib/gemini.js";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") throw new HttpError(405, "Método não permitido.");
    await requireAdmin(req);
    const body = await readJson(req, 20_000).catch(() => null);
    if (!body || typeof body !== "object") throw new HttpError(400, "Pedido inválido.");
    send(res, 200, { ok: true, ...(await suggestItem(body)) }, { "Cache-Control": "no-store" });
  } catch (err) {
    fail(res, err);
  }
}

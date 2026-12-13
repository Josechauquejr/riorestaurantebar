// POST /api/login → confirma a palavra-passe do admin (200 ou 401).
import { send, fail, HttpError } from "../lib/http.js";
import { requireAdmin } from "../lib/auth.js";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") throw new HttpError(405, "Método não permitido.");
    await requireAdmin(req);
    send(res, 200, { ok: true }, { "Cache-Control": "no-store" });
  } catch (err) {
    fail(res, err);
  }
}

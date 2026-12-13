// POST /api/login → confirma a palavra-passe e diz qual é o acesso: { role: "admin" | "waiter" }.
import { send, fail, HttpError } from "../lib/http.js";
import { requireUser } from "../lib/auth.js";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") throw new HttpError(405, "Método não permitido.");
    const role = await requireUser(req);
    send(res, 200, { ok: true, role }, { "Cache-Control": "no-store" });
  } catch (err) {
    fail(res, err);
  }
}

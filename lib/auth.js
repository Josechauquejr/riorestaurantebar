import { createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";

const digest = s => createHash("sha256").update(String(s)).digest();
const same = (a, b) => !!a && !!b && timingSafeEqual(digest(a), digest(b));
const wait = ms => new Promise(r => setTimeout(r, ms));

// Dois acessos, cada um com a sua palavra-passe (variáveis de ambiente na Vercel):
// - ADMIN_PASSWORD  → "admin": muda tudo (preços, itens, categorias, histórico);
// - WAITER_PASSWORD → "waiter" (garçom): só vê o menu e marca esgotado/disponível.
export async function requireUser(req) {
  const admin = process.env.ADMIN_PASSWORD, waiter = process.env.WAITER_PASSWORD;
  if (!admin) throw new HttpError(500, "ADMIN_PASSWORD não está configurada na Vercel.");
  const given = req.headers["x-admin-password"] || "";
  if (same(given, admin)) return "admin";
  if (same(given, waiter)) return "waiter";
  await wait(600); // abranda tentativas repetidas
  throw new HttpError(401, "Palavra-passe errada.");
}

export async function requireAdmin(req) {
  const role = await requireUser(req);
  if (role !== "admin") throw new HttpError(403, "Só o administrador pode fazer isto.");
  return role;
}

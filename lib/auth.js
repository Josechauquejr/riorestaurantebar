import { createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";

const digest = s => createHash("sha256").update(String(s)).digest();
const wait = ms => new Promise(r => setTimeout(r, ms));

// A palavra-passe do admin vem da variável de ambiente ADMIN_PASSWORD (definida na Vercel).
export async function requireAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new HttpError(500, "ADMIN_PASSWORD não está configurada na Vercel.");
  const given = req.headers["x-admin-password"] || "";
  if (!given || !timingSafeEqual(digest(given), digest(expected))) {
    await wait(600); // abranda tentativas repetidas
    throw new HttpError(401, "Palavra-passe errada.");
  }
}

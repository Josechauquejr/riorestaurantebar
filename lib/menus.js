// Os menus que o site tem. Cada um é guardado, editado e versionado à parte.
// Nos endereços da API escolhe-se com ?m=final-do-ano; sem nada, é o menu normal.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { HttpError } from "./http.js";

export const MENUS = {
  "menu": { ficheiro: "menu.json" },
  "final-do-ano": { ficheiro: "final-do-ano/menu.json" },
};

export function qualMenu(req) {
  const m = new URL(req.url, "http://x").searchParams.get("m") || "menu";
  if (!Object.hasOwn(MENUS, m)) throw new HttpError(400, "Esse menu não existe.");
  return m;
}

export const lerFicheiro = m => readFile(join(process.cwd(), MENUS[m].ficheiro), "utf8");

// O menu da festa de Final do Ano, sempre com os preços gravados no admin:
// GET /final-do-ano                      → a página (vercel.json traz esse endereço para aqui)
// GET /final-do-ano/menu.pdf             → ?doc=menu, o menu em PDF para os clientes
// GET /api/final-do-ano?doc=alteracoes   → PDF do que muda em relação ao menu normal (só admin)
import { fail, HttpError } from "../lib/http.js";
import { requireAdmin } from "../lib/auth.js";
import { menuAtual } from "../lib/sync.js";
import { headersCache } from "../lib/cache.js";
import { diferencas } from "../lib/diferencas.js";
import { pagina } from "../final-do-ano/pagina.mjs";

const FESTA = "final-do-ano";

function enviar(res, tipo, corpo, headers) {
  res.statusCode = 200;
  res.setHeader("Content-Type", tipo);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(corpo);
}

export default async function handler(req, res) {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") throw new HttpError(405, "Método não permitido.");
    const doc = new URL(req.url, "http://x").searchParams.get("doc");
    if (doc === "alteracoes") {
      await requireAdmin(req);
      const [normal, festa] = await Promise.all([menuAtual("menu"), menuAtual(FESTA)]);
      const { alteracoesPdf } = await import("../final-do-ano/pdf.mjs");
      return enviar(res, "application/pdf", await alteracoesPdf(diferencas(normal.menu, festa.menu)), { "Cache-Control": "no-store" });
    }
    const { menu, bom } = await menuAtual(FESTA);
    if (doc === "menu") {
      const { menuPdf } = await import("../final-do-ano/pdf.mjs");
      return enviar(res, "application/pdf", await menuPdf(menu), { ...headersCache([FESTA], bom), "Content-Disposition": 'inline; filename="Menu-Final-do-Ano-Rio.pdf"' });
    }
    enviar(res, "text/html; charset=utf-8", pagina(menu), headersCache([FESTA], bom));
  } catch (err) {
    fail(res, err);
  }
}

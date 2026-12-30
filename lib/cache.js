// O site é servido da cache da Vercel, que só volta a pedir o menu depois de uma gravação (ou de 30 min).
// Assim o Blob é lido poucas vezes: o plano gratuito tem um limite mensal e, se for passado, o
// armazenamento fica parado 30 dias.
export const headersCache = (tags, bom = true) => ({
  "Cache-Control": "public, max-age=0, must-revalidate",
  "Vercel-CDN-Cache-Control": bom ? "max-age=1800, stale-while-revalidate=86400" : "max-age=60",
  "Vercel-Cache-Tag": tags.join(","),
});

export async function limparCache(tag) {
  if (!process.env.VERCEL) return;
  try {
    const { dangerouslyDeleteByTag } = await import("@vercel/functions");
    await dangerouslyDeleteByTag(tag);
  } catch (err) { console.error("Não foi possível limpar a cache do site", err); } // atualiza-se sozinha em 30 min
}

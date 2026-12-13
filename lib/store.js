// Onde o menu fica guardado.
// Na Vercel: Vercel Blob (precisa de BLOB_READ_WRITE_TOKEN, que a Vercel cria ao ligar um Blob store).
// No computador, sem esse token: ficheiros na pasta .data/ (só para testes locais).
// Cada gravação cria uma versão nova; guardamos as últimas KEEP para se poder voltar atrás.
import { HttpError } from "./http.js";

const KEEP = 60;
const PREFIX = "menu/";
const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const blob = () => import("@vercel/blob");
const idOf = p => p.slice(p.lastIndexOf("/") + 1).replace(/\.json$/, "");

// Um Blob store pode ser público ou privado (escolhe-se ao criá-lo na Vercel).
// O URL diz qual é (".private.blob" / ".public.blob"); para gravar, tenta-se o tipo
// conhecido e, se o store recusar, o outro. BLOB_ACCESS=public|private fixa o tipo.
let access = process.env.BLOB_ACCESS || null;
const accessOf = url => (/\.private\.blob\./.test(url) ? "private" : "public");

// Mostra a causa verdadeira em vez de "Erro no servidor."
function blobError(what, err) {
  console.error(what, err);
  return new HttpError(500, `${what}: ${err?.message || err}`);
}

function noStorage() {
  if (process.env.VERCEL) throw new HttpError(500, "Falta ligar um Blob store ao projeto na Vercel.");
}

async function local() {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const dir = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "menu");
  await fs.mkdir(dir, { recursive: true });
  return { fs, path, dir };
}

export async function listVersions() {
  if (useBlob()) {
    const { list } = await blob();
    let cursor, all = [];
    do {
      const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
      all.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return all
      .map(b => ({ id: idOf(b.pathname), url: b.url, at: new Date(b.uploadedAt).toISOString() }))
      .sort((a, b) => b.id.localeCompare(a.id));
  }
  noStorage();
  const { fs, dir } = await local();
  const files = (await fs.readdir(dir)).filter(f => f.endsWith(".json"));
  return files
    .map(f => ({ id: idOf(f), file: f, at: new Date(Number(idOf(f))).toISOString() }))
    .sort((a, b) => b.id.localeCompare(a.id));
}

export async function readVersion(v) {
  if (!v) return null;
  if (useBlob()) {
    const { get } = await blob();
    try {
      const r = await get(v.url, { access: accessOf(v.url), useCache: false });
      if (!r || r.statusCode !== 200) throw new Error("versão não encontrada");
      return await new Response(r.stream).json();
    } catch (err) { throw blobError("Não foi possível ler o menu do Blob", err); }
  }
  const { fs, path, dir } = await local();
  return JSON.parse(await fs.readFile(path.join(dir, v.file), "utf8"));
}

export async function loadMenu() {
  const [latest] = await listVersions();
  return readVersion(latest);
}

// A última versão com o seu id (para saber sobre que versão cada gravação foi feita)
export async function loadLatest() {
  const [latest] = await listVersions();
  return latest ? { id: latest.id, menu: await readVersion(latest) } : null;
}

// "Base" da sincronização: o último menu.json que já foi juntado ao menu do admin.
const BASE = "base/menu.json";
export async function loadBase() {
  if (useBlob()) {
    const { list } = await blob();
    const { blobs } = await list({ prefix: BASE, limit: 1 });
    return blobs[0] ? readVersion({ url: blobs[0].url }) : null;
  }
  noStorage();
  const { fs, path, dir } = await local();
  try { return JSON.parse(await fs.readFile(path.join(dir, "..", "base.json"), "utf8")); } catch { return null; }
}
export async function saveBase(data) {
  const body = JSON.stringify(data);
  if (useBlob()) {
    const { put } = await blob();
    if (!access) { const [last] = await listVersions(); if (last) access = accessOf(last.url); }
    let lastErr;
    for (const a of access ? [access] : ["public", "private"]) {
      try {
        await put(BASE, body, { access: a, contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
        access = a; return;
      } catch (err) { lastErr = err; }
    }
    throw blobError("Não foi possível gravar a base da sincronização", lastErr);
  }
  noStorage();
  const { fs, path, dir } = await local();
  await fs.writeFile(path.join(dir, "..", "base.json"), body);
}

export async function saveMenu(menu) {
  const id = String(Date.now()).padStart(15, "0");
  const body = JSON.stringify(menu);
  if (useBlob()) {
    const { put, del } = await blob();
    if (!access) { const [last] = await listVersions(); if (last) access = accessOf(last.url); }
    const tries = access ? [access] : ["public", "private"];
    let lastErr;
    for (const a of tries) {
      try {
        await put(`${PREFIX}${id}.json`, body, {
          access: a,
          contentType: "application/json",
          addRandomSuffix: false,
          cacheControlMaxAge: 31536000, // cada versão tem um nome único, por isso pode ficar em cache
        });
        access = a; lastErr = null; break;
      } catch (err) { lastErr = err; }
    }
    if (lastErr) throw blobError("Não foi possível gravar no Blob", lastErr);
    try {
      const old = (await listVersions()).slice(KEEP);
      if (old.length) await del(old.map(v => v.url));
    } catch (err) { console.error("Limpeza de versões antigas falhou", err); } // o menu já ficou gravado
  } else {
    noStorage();
    const { fs, path, dir } = await local();
    await fs.writeFile(path.join(dir, `${id}.json`), body);
    for (const v of (await listVersions()).slice(KEEP)) await fs.unlink(path.join(dir, v.file));
  }
  return id;
}

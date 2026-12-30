// Onde o menu fica guardado.
// Na Vercel: Supabase, na tabela rio_menus (supabase.sql). Precisa de SUPABASE_URL e SUPABASE_SECRET_KEY.
// Sem ele, Vercel Blob (BLOB_READ_WRITE_TOKEN), como era antes. Se houver os dois, usa-se o Supabase.
// No computador, sem nenhum deles: ficheiros na pasta .data/ (só para testes locais).
// Cada gravação cria uma versão nova; guardamos as últimas KEEP para se poder voltar atrás.
// Há mais do que um menu (lib/menus.js): `m` diz qual; cada um tem as suas versões.
// Limites do Blob gratuito: listar e gravar são as operações caras (2 000 por mês). Por isso o menu atual
// tem também uma cópia num sítio fixo (atual/<menu>.json), que se lê sem listar nada.
import { HttpError } from "./http.js";
import { limparCache } from "./cache.js";

const KEEP = 60;
const prefixo = m => `${m}/`;
const atual = m => `atual/${m}.json`;
const base = m => `base/${m}.json`;
const supaUrl = () => process.env.SUPABASE_URL;
const supaKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupa = () => !!(supaUrl() && supaKey());
const useBlob = () => !useSupa() && !!process.env.BLOB_READ_WRITE_TOKEN;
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

// ---------- Supabase (pela API REST, sem biblioteca) ----------
// Linhas de rio_menus: "atual/<menu>" = { id, menu } · "base/<menu>" · "versao/<menu>/<id>" = menu
const LER = "Não foi possível ler o menu do Supabase", GRAVAR = "Não foi possível gravar no Supabase";
const versao = (m, id = "") => `versao/${m}/${id}`;

async function supa(what, method, query, linhas) {
  try {
    const key = supaKey();
    const r = await fetch(`${supaUrl().replace(/\/$/, "")}/rest/v1/rio_menus?${new URLSearchParams(query)}`, {
      method,
      headers: {
        apikey: key,
        ...(key.startsWith("eyJ") && { Authorization: `Bearer ${key}` }), // só as chaves antigas são JWT
        "Content-Type": "application/json",
        Prefer: "return=minimal,resolution=merge-duplicates",
      },
      body: linhas && JSON.stringify(linhas),
      signal: AbortSignal.timeout(8000),
    });
    const txt = await r.text();
    if (!r.ok) { let m; try { m = JSON.parse(txt).message; } catch {} throw new Error(m || `HTTP ${r.status}`); }
    return txt ? JSON.parse(txt) : null;
  } catch (err) { throw blobError(what, err); }
}
async function lerSupa(chave) {
  const [l] = await supa(LER, "GET", { select: "valor", chave: `eq.${chave}` });
  return l ? JSON.parse(l.valor) : null;
}
// Todas as linhas de um pedido entram juntas, ou nenhuma
const gravarSupa = linhas => supa(GRAVAR, "POST", { on_conflict: "chave" }, Object.entries(linhas).map(([chave, v]) => ({ chave, valor: JSON.stringify(v) })));

function noStorage() {
  if (process.env.VERCEL) throw new HttpError(500, "Falta ligar o Supabase ao projeto na Vercel.");
}

async function local(m) {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const dir = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), m);
  await fs.mkdir(dir, { recursive: true });
  return { fs, path, dir };
}

// Lê um ficheiro do Blob pelo caminho, sem listar. null se não existir.
async function lerBlob(pathname) {
  const { get } = await blob();
  let erro = null;
  for (const a of access ? [access] : ["private", "public"]) {
    try {
      const r = await get(pathname, { access: a, useCache: false });
      if (r?.statusCode === 200) { access = a; return await new Response(r.stream).json(); }
    } catch (err) { erro = err; }
  }
  if (erro) throw blobError("Não foi possível ler o menu do Blob", erro);
  return null;
}

async function gravarBlob(pathname, body, opts, m) {
  const { put } = await blob();
  if (!access) { const [last] = await listVersions(m); if (last) access = accessOf(last.url); }
  let erro;
  for (const a of access ? [access] : ["public", "private"]) {
    try {
      await put(pathname, body, { access: a, contentType: "application/json", addRandomSuffix: false, ...opts });
      access = a; return;
    } catch (err) { erro = err; }
  }
  throw blobError("Não foi possível gravar no Blob", erro);
}
const FIXO = { allowOverwrite: true, cacheControlMaxAge: 60 };

export async function listVersions(m = "menu") {
  if (useSupa()) {
    const l = await supa(LER, "GET", { select: "chave", chave: `like.${versao(m)}*`, order: "chave.desc", limit: KEEP });
    return l.map(x => idOf(x.chave)).map(id => ({ id, at: new Date(Number(id)).toISOString() }));
  }
  if (useBlob()) {
    const { list } = await blob();
    let cursor, all = [];
    do {
      const r = await list({ prefix: prefixo(m), cursor, limit: 1000 });
      all.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return all
      .map(b => ({ id: idOf(b.pathname), url: b.url, at: new Date(b.uploadedAt).toISOString() }))
      .sort((a, b) => b.id.localeCompare(a.id));
  }
  noStorage();
  const { fs, dir } = await local(m);
  const files = (await fs.readdir(dir)).filter(f => f.endsWith(".json"));
  return files
    .map(f => ({ id: idOf(f), file: f, at: new Date(Number(idOf(f))).toISOString() }))
    .sort((a, b) => b.id.localeCompare(a.id));
}

export async function readVersion(v, m = "menu") {
  if (!v) return null;
  if (useSupa()) {
    const menu = await lerSupa(versao(m, v.id));
    if (!menu) throw new HttpError(404, "Versão não encontrada.");
    return menu;
  }
  if (useBlob()) {
    const { get } = await blob();
    try {
      const r = await get(v.url, { access: accessOf(v.url), useCache: false });
      if (!r || r.statusCode !== 200) throw new Error("versão não encontrada");
      return await new Response(r.stream).json();
    } catch (err) { throw blobError("Não foi possível ler o menu do Blob", err); }
  }
  const { fs, path, dir } = await local(m);
  return JSON.parse(await fs.readFile(path.join(dir, v.file), "utf8"));
}

// Uma versão pelo id, sem listar as outras. null se já não existir.
export async function readById(id, m = "menu") {
  if (!/^\d{1,20}$/.test(id)) return null;
  if (useSupa()) return lerSupa(versao(m, id));
  if (useBlob()) return lerBlob(`${prefixo(m)}${id}.json`);
  noStorage();
  try { return await readVersion({ file: `${id}.json` }, m); } catch { return null; }
}

export async function loadMenu(m = "menu") {
  return (await loadLatest(m))?.menu ?? null;
}

// A última versão com o seu id (para saber sobre que versão cada gravação foi feita)
export async function loadLatest(m = "menu") {
  if (useSupa()) return lerSupa(`atual/${m}`);
  if (useBlob()) {
    const a = await lerBlob(atual(m));
    if (a?.id) return a;
  }
  const [latest] = await listVersions(m);
  if (!latest) return null;
  const a = { id: latest.id, menu: await readVersion(latest, m) };
  // Menus gravados antes de haver cópia fixa: cria-a agora, para não voltar a listar
  if (useBlob()) await gravarBlob(atual(m), JSON.stringify(a), FIXO, m).catch(err => console.error(err));
  return a;
}

// "Base" da sincronização: o último ficheiro do código que já foi juntado ao menu do admin.
const baseLocal = m => (m === "menu" ? "base.json" : `base-${m}.json`);
export async function loadBase(m = "menu") {
  if (useSupa()) return lerSupa(`base/${m}`);
  if (useBlob()) return lerBlob(base(m));
  noStorage();
  const { fs, path, dir } = await local(m);
  try { return JSON.parse(await fs.readFile(path.join(dir, "..", baseLocal(m)), "utf8")); } catch { return null; }
}
export async function saveBase(data, m = "menu") {
  const body = JSON.stringify(data);
  if (useSupa()) return void await gravarSupa({ [`base/${m}`]: data });
  if (useBlob()) return gravarBlob(base(m), body, FIXO, m);
  noStorage();
  const { fs, path, dir } = await local(m);
  await fs.writeFile(path.join(dir, "..", baseLocal(m)), body);
}

export async function saveMenu(menu, m = "menu") {
  const id = String(Date.now()).padStart(15, "0");
  if (useSupa()) {
    await gravarSupa({ [versao(m, id)]: menu, [`atual/${m}`]: { id, menu } });
    // Só ficam as últimas KEEP versões. Se isto falhar, o menu já ficou gravado.
    try {
      const velha = (await listVersions(m))[KEEP - 1];
      if (velha) await supa(GRAVAR, "DELETE", { and: `(chave.like.${versao(m)}*,chave.lt.${versao(m, velha.id)})` });
    } catch {}
  } else if (useBlob()) {
    // cada versão tem um nome único, por isso pode ficar em cache
    await gravarBlob(`${prefixo(m)}${id}.json`, JSON.stringify(menu), { cacheControlMaxAge: 31536000 }, m);
    await gravarBlob(atual(m), JSON.stringify({ id, menu }), FIXO, m);
    // Limpar as versões antigas obriga a listar: basta fazê-lo de vez em quando
    if (Math.random() < 0.1) try {
      const { del } = await blob();
      const old = (await listVersions(m)).slice(KEEP);
      if (old.length) await del(old.map(v => v.url));
    } catch (err) { console.error("Limpeza de versões antigas falhou", err); } // o menu já ficou gravado
  } else {
    noStorage();
    const { fs, path, dir } = await local(m);
    await fs.writeFile(path.join(dir, `${id}.json`), JSON.stringify(menu));
    for (const v of (await listVersions(m)).slice(KEEP)) await fs.unlink(path.join(dir, v.file));
  }
  await limparCache(m);
  return id;
}

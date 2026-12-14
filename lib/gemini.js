// Ajuda de IA (Google Gemini) para descrições e traduções do menu.
// A chave fica só no servidor (variável GEMINI_API_KEY na Vercel): nunca vai para o telemóvel.
import { HttpError } from "./http.js";

const BASE = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
const MODEL = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const SCHEMA = {
  type: "OBJECT",
  properties: {
    desc: { type: "STRING" },
    nameEn: { type: "STRING" },
    descEn: { type: "STRING" },
    sizeEn: { type: "STRING" },
  },
  required: ["desc", "nameEn", "descEn", "sizeEn"],
};

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

function prompt({ name, group, category, size, desc }) {
  return `És o redator do menu do "Rio Restaurante & Bar", em Marracuene (Moçambique), junto ao rio Incomati.
Ajuda a preencher UM item do menu.

Item: ${JSON.stringify(name)}
Categoria: ${JSON.stringify(group)} · Subcategoria: ${JSON.stringify(category)}
Porção: ${JSON.stringify(size || "")}
Descrição já escrita pela equipa (pode estar vazia): ${JSON.stringify(desc || "")}

Devolve JSON com:
- "desc": descrição curta em português de Portugal (máx. 70 caracteres, sem ponto final, sem emojis). Se a equipa já escreveu uma descrição, devolve-a igual (corrige só a ortografia). Se o nome for só uma marca ou for evidente (ex.: "Heineken"), escreve algo muito curto e neutro (ex.: "Cerveja"), ou "" se não houver nada útil a dizer.
- "nameEn": o nome em inglês. Se o nome for um nome próprio, marca ou cocktail conhecido, mantém-no igual.
- "descEn": a tradução natural da descrição para inglês (máx. 70 caracteres); "" se "desc" for "".
- "sizeEn": a porção em inglês (ex.: "para 2" → "for 2"; "450 g" → "450 g"); "" se não houver porção.

Regras: não inventes ingredientes, preços, origens nem promessas que o nome e a categoria não sugiram; na dúvida, escreve de forma genérica. Se a equipa deu ingredientes, usa-os (e só esses).`;
}

export async function suggestItem(input) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(503, "A IA ainda não está ligada: falta a chave GEMINI_API_KEY na Vercel.");
  const clean = {
    name: clip(input.name, 80), group: clip(input.group, 40), category: clip(input.category, 60),
    size: clip(input.size, 30), desc: clip(input.desc, 200),
  };
  if (!clean.name) throw new HttpError(400, "Escreva primeiro o nome do item.");

  let r;
  try {
    r = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(MODEL())}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt(clean) }] }],
        // O "pensar" do 2.5 gasta os tokens de saída e deixava o JSON cortado: desligado, e com folga
        generationConfig: {
          temperature: 0.4, maxOutputTokens: 1024, responseMimeType: "application/json", responseSchema: SCHEMA,
          ...(/2.5-flash/.test(MODEL()) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new HttpError(504, "A IA demorou demasiado a responder. Tente outra vez.");
  }
  if (!r.ok) {
    console.error("Gemini", r.status, (await r.text().catch(() => "")).slice(0, 300));
    if (r.status === 429) throw new HttpError(429, "A IA está ocupada ou chegou ao limite. Tente daqui a um minuto.");
    if (r.status === 400 || r.status === 403) throw new HttpError(502, "A chave da IA não foi aceite. Confirme a GEMINI_API_KEY na Vercel.");
    throw new HttpError(502, "A IA não respondeu bem. Tente outra vez.");
  }
  const data = await r.json().catch(() => ({}));
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  let out;
  try { out = JSON.parse(text); } catch {
    console.error("Gemini resposta inválida", data?.candidates?.[0]?.finishReason, data?.promptFeedback?.blockReason, text.slice(0, 200));
    throw new HttpError(502, "A IA devolveu uma resposta que não percebi. Tente outra vez.");
  }
  return {
    desc: clip(out.desc, 200), nameEn: clip(out.nameEn, 80), descEn: clip(out.descEn, 200), sizeEn: clip(out.sizeEn, 30),
  };
}

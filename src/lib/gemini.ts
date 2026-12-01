import "server-only";
import { MenuReadError, extractJson } from "./menu-reader-shared";
import { PROMPT } from "./prompt";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

// Sırayla denenir: bir model yoğunsa (503/429) ya da kaldırılmışsa (404) sıradakine geçilir.
// Ölçüm (1-6 Aralık listesi): 3.1-flash-lite kırpılmış fotoğrafta 6/6 günü hatasız okudu, ~25-35 sn.
const DEFAULT_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"];

function models(): string[] {
  const fromEnv = (process.env.GEMINI_MODELS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

const RETRYABLE = new Set([404, 408, 429, 500, 502, 503, 504]);

export async function readWithGemini(base64: string, mime: string): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new MenuReadError("Sunucuda GEMINI_API_KEY tanımlı değil.");

  // Önce her model bir kez denenir; hepsi yoğunsa (503) kısa bir aradan sonra liste baştan bir tur daha.
  const attempts = [...models(), ...models()];
  let lastStatus = 0;
  for (const [i, model] of attempts.entries()) {
    if (i === attempts.length / 2) {
      if (lastStatus !== 503 && lastStatus !== 429) break;
      await new Promise((r) => setTimeout(r, 4000));
    }
    let res: Response;
    try {
      res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ inline_data: { mime_type: mime, data: base64 } }, { text: PROMPT }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(75_000),
      });
    } catch (e) {
      console.error("[gemini]", model, e);
      lastStatus = 504;
      continue;
    }

    if (res.ok) {
      const data = (await res.json()) as GeminiResponse;
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("");
      const parsed = extractJson(text);
      if (parsed) return parsed;
      console.error("[gemini]", model, "JSON çıkmadı:", text.slice(0, 300));
      lastStatus = 502;
      continue;
    }

    lastStatus = res.status;
    const body = await res.text().catch(() => "");
    console.error("[gemini]", model, res.status, body.slice(0, 300));
    if (!RETRYABLE.has(res.status)) break;
  }

  if (lastStatus === 429 || lastStatus === 503) {
    throw new MenuReadError("Okuma servisi şu an yoğun. Bir dakika sonra tekrar dene.");
  }
  throw new MenuReadError("Fotoğraf okunamadı. Tekrar dene.");
}

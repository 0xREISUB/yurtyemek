import "server-only";
import { MenuReadError, extractJson } from "./menu-reader-shared";
import { PROMPT } from "./prompt";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "qwen/qwen3.8-27b";

export const groqConfigured = () => Boolean(process.env.GROQ_API_KEY);

export async function readWithGroq(base64: string, mime: string): Promise<unknown> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new MenuReadError("Sunucuda GROQ_API_KEY tanımlı değil.");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT },
            { type: "image_url", image_url: { url: `data:${mime};base64,${base64}` } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("[groq]", res.status, body.slice(0, 500));
    if (res.status === 429) throw new MenuReadError("Okuma servisi şu an yoğun. Bir dakika sonra tekrar dene.");
    if (res.status === 413) throw new MenuReadError("Fotoğraf çok büyük.");
    throw new MenuReadError("Fotoğraf okunamadı. Tekrar dene.");
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return extractJson(data.choices?.[0]?.message?.content ?? "");
}

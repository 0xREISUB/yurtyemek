import "server-only";
import { geminiConfigured, readWithGemini } from "./gemini";
import { groqConfigured, readWithGroq } from "./groq";
import { MenuReadError } from "./menu-reader-shared";

export { MenuReadError };

/** Gemini birincil (tabloları çok daha iyi okuyor); yoksa ya da başarısızsa Groq'a düşer. */
export async function readMenuImage(base64: string, mime: string): Promise<unknown> {
  const readers = [
    geminiConfigured() && readWithGemini,
    groqConfigured() && readWithGroq,
  ].filter((r): r is typeof readWithGemini => Boolean(r));

  if (readers.length === 0) throw new MenuReadError("Sunucuda okuma servisi anahtarı (GEMINI_API_KEY) tanımlı değil.");

  let lastError: unknown;
  for (const read of readers) {
    try {
      return await read(base64, mime);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

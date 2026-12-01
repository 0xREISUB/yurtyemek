/** Kullanıcıya olduğu gibi gösterilebilecek okuma hatası. */
export class MenuReadError extends Error {}

/** Model cevabından ilk JSON nesnesini çıkarır (<think> blokları ve kod çitleri atlanır). */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

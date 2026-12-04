import { fail, fromResult, readJson, requireUser } from "@/lib/api";
import { addComment } from "@/lib/services";

/** Yorum ekler: { "date": "YYYY-MM-DD", "meal": "aksam", "text": "…" } (yalnızca bugüne) */
export async function POST(req: Request) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const { date, meal, text } = await readJson(req);
  if (typeof date !== "string" || typeof meal !== "string" || typeof text !== "string") return fail("date, meal ve text gerekli.");
  return fromResult(await addComment(date, meal, text), 201);
}

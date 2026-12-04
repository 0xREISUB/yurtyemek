import { fail, fromResult, ok, readJson, requireUser } from "@/lib/api";
import { getRating } from "@/lib/queries";
import { rateMeal } from "@/lib/services";

/** Puan verir ya da değiştirir: { "date": "YYYY-MM-DD", "meal": "aksam", "value": 1-5 } (yalnızca bugüne) */
export async function PUT(req: Request) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const { date, meal, value } = await readJson(req);
  if (typeof date !== "string" || typeof meal !== "string" || typeof value !== "number") return fail("date, meal ve value gerekli.");
  const res = await rateMeal(date, meal, value);
  if (!res.ok) return fromResult(res);
  return ok({ rating: await getRating(date, meal as "kahvalti" | "aksam", r.user.id) });
}

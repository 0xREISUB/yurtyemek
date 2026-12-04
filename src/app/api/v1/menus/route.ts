import { fromResult, readJson, requireUser } from "@/lib/api";
import { saveMenu } from "@/lib/services";

/**
 * POST /api/parse ile okunan listeyi (kullanıcının düzelttiği haliyle) yayınlar:
 * { "uploadId": "…", "meal": "aksam", "days": [{ "date", "kcal", "items": [{ "category", "name", "gram" }] }] }
 */
export async function POST(req: Request) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  return fromResult(await saveMenu(await readJson(req)), 201);
}

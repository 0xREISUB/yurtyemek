import { recordVisit } from "@/lib/visits";

/** Sayfa açılınca tarayıcıdan gelen cihaz kimliği (bkz. src/lib/visits.ts). */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { d?: unknown } | null;
    await recordVisit(req.headers, body?.d);
  } catch (e) {
    console.error("[visit]", e);
  }
  return new Response(null, { status: 204 });
}

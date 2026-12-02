import { recordVisit } from "@/lib/visits";

/** Sayfa açılınca tarayıcıdan gelen "buradayım" sinyali (bkz. src/lib/visits.ts). */
export async function POST(req: Request) {
  try {
    await recordVisit(req.headers);
  } catch (e) {
    console.error("[visit]", e);
  }
  return new Response(null, { status: 204 });
}

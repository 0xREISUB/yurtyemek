import { createHash } from "node:crypto";
import { Binary } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { ensureIndexes, menus, uploads } from "@/lib/db";
import { MenuReadError, readMenuImage } from "@/lib/menu-reader";
import { todayIso } from "@/lib/menu";
import { normalizeParsed } from "@/lib/menu-schema";

const MAX_BYTES = 3.5 * 1024 * 1024;
const PER_HOUR = Number(process.env.UPLOADS_PER_HOUR ?? 8);
const PER_DAY = Number(process.env.UPLOADS_PER_DAY ?? 20);
/** Bütün site için saatte en fazla bu kadar okuma: ücretsiz Gemini kotası tek kişiye harcanmasın. */
const GLOBAL_PER_HOUR = Number(process.env.PARSE_GLOBAL_PER_HOUR ?? 120);
/** 24 saatte bu kadar "menü değil" fotoğraf yükleyen 24 saat boyunca yükleyemez. */
const NOT_MENU_STRIKES = 3;

function fail(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Liste eklemek için giriş yap.", 401);
  if (user.isBanned) return fail("Hesabın liste eklemeye kapatıldı.", 403);

  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return fail("Fotoğraf seçilmedi.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return fail("Yalnızca JPEG, PNG ya da WebP yüklenebilir.");
  if (file.size > MAX_BYTES) return fail("Fotoğraf 3,5 MB'tan büyük.");

  await ensureIndexes();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (!user.isAdmin) {
    const [hour, day, strikes, global] = await Promise.all([
      uploads().countDocuments({ userId: user.id, createdAt: { $gte: hourAgo } }),
      uploads().countDocuments({ userId: user.id, createdAt: { $gte: dayAgo } }),
      uploads().countDocuments({ userId: user.id, notMenu: true, createdAt: { $gte: dayAgo } }),
      uploads().countDocuments({ createdAt: { $gte: hourAgo } }),
    ]);
    if (strikes >= NOT_MENU_STRIKES) {
      return fail("Yemek listesi olmayan fotoğraflar yüklediğin için 24 saat boyunca yükleme yapamazsın.", 429);
    }
    if (hour >= PER_HOUR) return fail("Bir saatte en fazla " + PER_HOUR + " fotoğraf yükleyebilirsin.", 429);
    if (day >= PER_DAY) return fail("Bir günde en fazla " + PER_DAY + " fotoğraf yükleyebilirsin.", 429);
    if (global >= GLOBAL_PER_HOUR) return fail("Şu an çok fazla yükleme var. Biraz sonra tekrar dene.", 429);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(bytes).digest("hex");
  const dupe = await uploads().findOne({ hash, status: "applied" }, { projection: { _id: 1 } });
  if (dupe) return fail("Bu fotoğraf daha önce yüklenip yayınlanmış.", 409);

  let raw: unknown;
  try {
    raw = await readMenuImage(bytes.toString("base64"), file.type);
  } catch (e) {
    const msg = e instanceof MenuReadError ? e.message : "Fotoğraf okunamadı. Tekrar dene.";
    if (!(e instanceof MenuReadError)) console.error("[parse]", e);
    await uploads().insertOne({
      userId: user.id, userName: user.name, hash, mime: file.type, image: new Binary(bytes),
      status: "error", reason: msg, parsed: null, createdAt: new Date(),
    });
    return fail(msg, 502);
  }

  const result = normalizeParsed(raw, {
    today: todayIso(),
    allowAnyDate: process.env.ALLOW_ANY_MENU_DATE === "true",
  });

  const { insertedId } = await uploads().insertOne({
    userId: user.id,
    userName: user.name,
    hash,
    mime: file.type,
    image: new Binary(bytes),
    status: result.ok ? "parsed" : "rejected",
    notMenu: (raw as { is_menu?: unknown } | null)?.is_menu === false,
    reason: result.ok ? null : result.reason,
    parsed: result.ok ? { meal: result.meal, title: result.title, days: result.days } : raw,
    createdAt: new Date(),
  });

  if (!result.ok) return Response.json({ ok: false, error: result.reason }, { status: 422 });

  const existing = await menus()
    .find({ meal: result.meal, date: { $in: result.days.map((d) => d.date) } }, { projection: { date: 1 } })
    .toArray();

  return Response.json({
    ok: true,
    uploadId: insertedId.toHexString(),
    meal: result.meal,
    title: result.title,
    days: result.days,
    existing: existing.map((e) => e.date),
  });
}

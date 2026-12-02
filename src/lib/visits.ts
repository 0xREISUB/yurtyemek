import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { auth, authUsers, isAdminEmail } from "./auth";
import { db } from "./db";
import { addDays, todayIso } from "./menu";

// Günlük tekil kişi sayacı.
// Her tarayıcı rastgele bir cihaz kimliği üretir (localStorage). Giriş yapılan
// cihazın kimliği hesaba bağlanır; böylece aynı hesapla girilen telefon,
// tablet ve bilgisayar tek kişi sayılır. Kişi anahtarı: "u:<hesap>" ya da hesaba
// bağlanmamış cihazlar için "d:<cihaz>". IP kullanılmaz, yöneticiler sayılmaz.

type DailyDoc = { day: string; k: string; kind: "user" | "guest"; createdAt: Date };
type DeviceDoc = { _id: string; userId: string; linkedAt: Date; lastSeen: Date };

export const dailyVisitors = () => db.collection<DailyDoc>("daily_visitors");
export const devices = () => db.collection<DeviceDoc>("devices");

const DAY = 24 * 60 * 60;
const g = globalThis as unknown as { __visitIdx?: Promise<unknown> };
function ensureVisitIndexes() {
  return (g.__visitIdx ??= Promise.all([
    dailyVisitors().createIndex({ day: 1, k: 1 }, { unique: true }),
    dailyVisitors().createIndex({ createdAt: 1 }, { expireAfterSeconds: 400 * DAY }),
    devices().createIndex({ userId: 1 }),
    // Uzun süre görülmeyen cihaz bağlantıları kendiliğinden silinir.
    devices().createIndex({ lastSeen: 1 }, { expireAfterSeconds: 400 * DAY }),
  ]));
}

const BOT_RE = /bot|crawl|spider|slurp|preview|headless|playwright|lighthouse|curl|wget|python|httpclient|monitor/i;
const DEVICE_RE = /^[A-Za-z0-9_-]{16,64}$/;

const adminCache = new Map<string, boolean>();
async function isAdminUser(userId: string): Promise<boolean> {
  if (adminCache.has(userId)) return adminCache.get(userId)!;
  const u = ObjectId.isValid(userId)
    ? await authUsers().findOne({ _id: new ObjectId(userId) }, { projection: { email: 1 } })
    : null;
  const admin = !!u && isAdminEmail(u.email);
  adminCache.set(userId, admin);
  return admin;
}

/** Bugünün kişi kaydını ekler; giriş yapılmışsa cihazı hesaba bağlar. */
export async function recordVisit(headers: Headers, deviceId: unknown): Promise<void> {
  const ua = headers.get("user-agent") ?? "";
  if (!ua || BOT_RE.test(ua)) return;
  if (typeof deviceId !== "string" || !DEVICE_RE.test(deviceId)) return;
  await ensureVisitIndexes();

  const now = new Date();
  const day = todayIso();
  const session = await auth.api.getSession({ headers }).catch(() => null);
  let userId: string | null = session?.user.id ?? null;

  if (userId) {
    // Cihazı hesaba bağla; bugün misafir olarak sayıldıysa o kaydı kaldır.
    await devices().updateOne(
      { _id: deviceId },
      { $set: { userId, lastSeen: now }, $setOnInsert: { linkedAt: now } },
      { upsert: true },
    );
    await dailyVisitors().deleteOne({ day, k: `d:${deviceId}` });
  } else {
    const link = await devices().findOneAndUpdate({ _id: deviceId }, { $set: { lastSeen: now } });
    userId = link?.userId ?? null;
  }

  if (userId && (await isAdminUser(userId))) return;

  const k = userId ? `u:${userId}` : `d:${deviceId}`;
  await dailyVisitors().updateOne(
    { day, k },
    { $setOnInsert: { day, k, kind: userId ? "user" : "guest", createdAt: now } },
    { upsert: true },
  );
}

/** Hesap silinince: cihaz bağlantıları silinir, geçmiş sayımlar anonimleşir. */
export async function forgetUserVisits(userId: string): Promise<void> {
  await devices().deleteMany({ userId });
  const anon = "x:" + createHash("sha256").update(randomBytes(16)).update(userId).digest("base64url").slice(0, 16);
  await dailyVisitors().updateMany({ k: `u:${userId}` }, { $set: { k: anon } });
}

export type DayCount = { date: string; total: number; users: number; guests: number };
export type VisitStats = {
  today: DayCount;
  yesterday: DayCount;
  /** Bugün hariç son 7 günün ortalaması. */
  avg7: number;
  /** En eskiden bugüne, 14 gün. */
  days: DayCount[];
};

export async function getVisitStats(): Promise<VisitStats> {
  await ensureVisitIndexes();
  const today = todayIso();
  const from = addDays(today, -13);
  const rows = await dailyVisitors()
    .aggregate<{ _id: { day: string; kind: string }; n: number }>([
      { $match: { day: { $gte: from, $lte: today } } },
      { $group: { _id: { day: "$day", kind: "$kind" }, n: { $sum: 1 } } },
    ])
    .toArray();
  const days: DayCount[] = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(from, i);
    const users = rows.find((r) => r._id.day === date && r._id.kind === "user")?.n ?? 0;
    const guests = rows.find((r) => r._id.day === date && r._id.kind === "guest")?.n ?? 0;
    return { date, users, guests, total: users + guests };
  });
  const last7 = days.slice(6, 13);
  return {
    today: days[13],
    yesterday: days[12],
    avg7: Math.round((last7.reduce((a, d) => a + d.total, 0) / 7) * 10) / 10,
    days,
  };
}

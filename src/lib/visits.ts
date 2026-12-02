import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { addDays, todayIso } from "./menu";

// Tekil ziyaretçi sayacı (çerezsiz, IP saklamadan):
// her gün için rastgele bir tuz üretilir ve iki gün sonra silinir. Ziyaretçi
// = sha256(tuz + IP + tarayıcı). Tuz silindikten sonra özet kimseye geri
// bağlanamaz; aynı kişi farklı günlerde farklı özet alır (günler arası izleme yok).

type VisitDoc = { day: string; h: string; createdAt: Date };
type SaltDoc = { _id: string; salt: string; createdAt: Date };

const visits = () => db.collection<VisitDoc>("visits");
const salts = () => db.collection<SaltDoc>("visit_salts");

const g = globalThis as unknown as { __visitIdx?: Promise<unknown> };
function ensureVisitIndexes() {
  return (g.__visitIdx ??= Promise.all([
    visits().createIndex({ day: 1, h: 1 }, { unique: true }),
    // Günlük satırlar 400 gün sonra kendiliğinden silinir.
    visits().createIndex({ createdAt: 1 }, { expireAfterSeconds: 400 * 24 * 60 * 60 }),
    salts().createIndex({ createdAt: 1 }, { expireAfterSeconds: 2 * 24 * 60 * 60 }),
  ]));
}

async function saltFor(day: string): Promise<string> {
  const doc = await salts().findOneAndUpdate(
    { _id: day },
    { $setOnInsert: { salt: randomBytes(32).toString("hex"), createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  return doc!.salt;
}

const BOT_RE = /bot|crawl|spider|slurp|preview|headless|playwright|lighthouse|curl|wget|python|httpclient|monitor/i;

export function clientIp(headers: Headers): string | null {
  return (
    headers.get("cf-connecting-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    null
  );
}

/** Bugünün tekil ziyaretçi kaydını ekler (aynı kişi gün içinde bir kez sayılır). */
export async function recordVisit(headers: Headers): Promise<void> {
  const ua = headers.get("user-agent") ?? "";
  const ip = clientIp(headers);
  if (!ip || !ua || BOT_RE.test(ua)) return;
  await ensureVisitIndexes();
  const day = todayIso();
  const salt = await saltFor(day);
  const h = createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("base64url").slice(0, 22);
  await visits().updateOne({ day, h }, { $setOnInsert: { day, h, createdAt: new Date() } }, { upsert: true });
}

export type VisitStats = {
  today: number;
  yesterday: number;
  /** Bugün hariç son 7 günün ortalaması. */
  avg7: number;
  /** En eskiden bugüne, 14 gün. */
  days: { date: string; count: number }[];
};

export async function getVisitStats(): Promise<VisitStats> {
  await ensureVisitIndexes();
  const today = todayIso();
  const from = addDays(today, -13);
  const rows = await visits()
    .aggregate<{ _id: string; n: number }>([
      { $match: { day: { $gte: from, $lte: today } } },
      { $group: { _id: "$day", n: { $sum: 1 } } },
    ])
    .toArray();
  const byDay = new Map(rows.map((r) => [r._id, r.n]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(from, i);
    return { date, count: byDay.get(date) ?? 0 };
  });
  const last7 = days.slice(6, 13);
  return {
    today: days[13].count,
    yesterday: days[12].count,
    avg7: Math.round((last7.reduce((a, d) => a + d.count, 0) / 7) * 10) / 10,
    days,
  };
}

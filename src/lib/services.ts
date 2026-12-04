import "server-only";
// Yorum, puan ve menü yayınlama kuralları. Site (server actions) ve mobil API (/api/v1) aynı kuralları kullanır.

import { ObjectId } from "mongodb";
import { MAX_FOREIGN_ITEMS_PER_DAY, badTextReason, foreignItems } from "@/lib/abuse";
import { getCurrentUser } from "@/lib/auth";
import { comments, ensureIndexes, menuHistory, menus, ratings, uploads } from "@/lib/db";
import { WEEKDAYS, formatDayMonth, isIsoDate, isMeal, todayIso, weekdayIndex, type DayMenu } from "@/lib/menu";
import { saveMenuSchema } from "@/lib/menu-schema";

export type Result = { ok: true } | { ok: false; error: string };

const PUBLISH_PER_DAY = Number(process.env.PUBLISH_PER_DAY ?? 4);

export async function addComment(date: string, meal: string, text: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Yorum yazmak için giriş yap." };
  if (user.isBanned) return { ok: false, error: "Hesabın yorum yazmaya kapatıldı." };
  if (!isIsoDate(date) || !isMeal(meal)) return { ok: false, error: "Geçersiz gün." };
  if (date !== todayIso()) return { ok: false, error: "Yorumlar yalnızca günün kendisinde yazılabilir." };

  const body = text.replace(/\s+\n/g, "\n").trim();
  if (body.length < 2) return { ok: false, error: "Yorum çok kısa." };
  if (body.length > 500) return { ok: false, error: "Yorum en fazla 500 karakter olabilir." };
  const bad = badTextReason(body);
  if (bad) return { ok: false, error: `Yorum gönderilmedi: ${bad}` };

  await ensureIndexes();
  const last = await comments().findOne({ userId: user.id }, { sort: { createdAt: -1 } });
  if (last && Date.now() - last.createdAt.getTime() < 15_000) {
    return { ok: false, error: "Biraz yavaş: 15 saniye sonra tekrar yaz." };
  }

  await comments().insertOne({
    date,
    meal,
    userId: user.id,
    userName: user.name,
    userImage: user.image,
    text: body,
    createdAt: new Date(),
  });
  return { ok: true };
}

export async function deleteComment(id: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Giriş yapmalısın." };
  if (!ObjectId.isValid(id)) return { ok: false, error: "Yorum bulunamadı." };

  const filter = user.isAdmin ? { _id: new ObjectId(id) } : { _id: new ObjectId(id), userId: user.id };
  const res = await comments().deleteOne(filter);
  if (res.deletedCount === 0) return { ok: false, error: "Yorum bulunamadı." };
  return { ok: true };
}

export async function rateMeal(date: string, meal: string, value: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Puan vermek için giriş yap." };
  if (user.isBanned) return { ok: false, error: "Hesabın puan vermeye kapatıldı." };
  if (!isIsoDate(date) || !isMeal(meal)) return { ok: false, error: "Geçersiz gün." };
  if (!Number.isInteger(value) || value < 1 || value > 5) return { ok: false, error: "Geçersiz puan." };
  if (date !== todayIso()) return { ok: false, error: "Puan yalnızca günün kendisinde verilebilir." };

  await ensureIndexes();
  const exists = await menus().countDocuments({ date, meal }, { limit: 1 });
  if (!exists) return { ok: false, error: "Bu öğünün listesi yok." };

  await ratings().updateOne(
    { date, meal, userId: user.id },
    { $set: { value, updatedAt: new Date() } },
    { upsert: true },
  );
  return { ok: true };
}

export async function saveMenu(input: unknown): Promise<Result & { firstDate?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Liste eklemek için giriş yap." };
  if (user.isBanned) return { ok: false, error: "Hesabın liste eklemeye kapatıldı." };

  const parsed = saveMenuSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Listede eksik ya da hatalı alan var." };
  const { uploadId, meal, days } = parsed.data;

  const upload = await uploads().findOne({ _id: new ObjectId(uploadId), userId: user.id });
  if (!upload || upload.status !== "parsed") return { ok: false, error: "Bu yükleme bulunamadı ya da zaten yayınlandı." };

  // Yalnızca fotoğraftan okunan tarihler yayınlanabilir.
  const readDays = new Map(((upload.parsed as { days?: DayMenu[] })?.days ?? []).map((d) => [d.date, d]));
  if (days.some((d) => !readDays.has(d.date))) return { ok: false, error: "Listedeki tarihler fotoğrafla uyuşmuyor." };

  for (const day of days) {
    const label = `${WEEKDAYS[weekdayIndex(day.date)]}, ${formatDayMonth(day.date)}`;
    for (const text of [...day.items.map((i) => i.name), day.kcal ?? ""]) {
      const bad = badTextReason(text);
      if (bad) return { ok: false, error: `${label}: “${text}” yayınlanamaz. ${bad}` };
    }
    // Önizlemede okuma hataları düzeltilebilir ama liste baştan uydurulamaz.
    if (!user.isAdmin) {
      const foreign = foreignItems(day.items.map((i) => i.name), readDays.get(day.date)!.items.map((i) => i.name));
      if (foreign.length > MAX_FOREIGN_ITEMS_PER_DAY) {
        return {
          ok: false,
          error: `${label}: fotoğrafta olmayan çok fazla kalem var (${foreign.length}). En fazla ${MAX_FOREIGN_ITEMS_PER_DAY} kalem eklenebilir ya da tamamen değiştirilebilir.`,
        };
      }
    }
  }

  await ensureIndexes();
  if (!user.isAdmin) {
    const published = await uploads().countDocuments({
      userId: user.id,
      status: "applied",
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (published >= PUBLISH_PER_DAY) return { ok: false, error: `Bir günde en fazla ${PUBLISH_PER_DAY} liste yayınlayabilirsin.` };
  }
  const now = new Date();
  for (const day of days) {
    const previous = await menus().findOne({ date: day.date, meal });
    if (previous) {
      const { _id, ...rest } = previous;
      await menuHistory().insertOne({ ...rest, menuId: _id, replacedAt: now, replacedBy: user.id });
    }
    await menus().updateOne(
      { date: day.date, meal },
      {
        $set: {
          items: day.items.map((i) => ({ ...i, gram: i.gram || null })),
          kcal: day.kcal || null,
          uploadId: upload._id,
          updatedBy: user.id,
          updatedByName: user.name,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
  }

  await uploads().updateOne({ _id: upload._id }, { $set: { status: "applied" } });
  return { ok: true, firstDate: days.map((d) => d.date).sort()[0] };
}

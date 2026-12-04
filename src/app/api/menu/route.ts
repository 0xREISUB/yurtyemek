import { ensureIndexes, menus } from "@/lib/db";
import {
  CATEGORY_LABEL,
  MEALS,
  WEEKDAYS,
  addDays,
  defaultMeal,
  formatGram,
  isIsoDate,
  todayIso,
  weekdayIndex,
  type Meal,
} from "@/lib/menu";

// Herkese açık, salt okunur menü verisi (mobil uygulama ve ana ekran widget'ı için).
//   GET /api/menu                 → bugün
//   GET /api/menu?date=2026-12-08 → o gün
//   GET /api/menu?days=7          → bugünden itibaren 7 gün (en fazla 14)
// Kullanıcıya ait hiçbir veri (yorum, puan, ad) dönmez.

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const today = todayIso();
  const qDate = url.searchParams.get("date");
  const start = qDate && isIsoDate(qDate) ? qDate : today;
  const count = Math.min(14, Math.max(1, Number(url.searchParams.get("days")) || 1));
  const end = addDays(start, count - 1);

  await ensureIndexes();
  const docs = await menus()
    .find({ date: { $gte: start, $lte: end } }, { projection: { _id: 0, date: 1, meal: 1, items: 1, kcal: 1, updatedAt: 1 } })
    .toArray();

  const days = Array.from({ length: count }, (_, i) => {
    const date = addDays(start, i);
    const meals = Object.fromEntries(
      MEALS.map((meal: Meal) => {
        const m = docs.find((d) => d.date === date && d.meal === meal);
        return [
          meal,
          m
            ? {
                kcal: m.kcal,
                updatedAt: m.updatedAt.toISOString(),
                items: m.items.map((it) => ({
                  category: it.category,
                  categoryLabel: CATEGORY_LABEL[it.category],
                  name: it.name,
                  gram: it.gram,
                  gramLabel: it.gram ? formatGram(it.gram) : null,
                })),
              }
            : null,
        ];
      }),
    );
    return { date, weekday: WEEKDAYS[weekdayIndex(date)], isToday: date === today, meals };
  });

  return Response.json(
    {
      timezone: "Europe/Istanbul",
      today,
      /** Sitenin varsayılanı: İstanbul saatiyle 12:00'den önce kahvaltı, sonra akşam. */
      currentMeal: defaultMeal(),
      generatedAt: new Date().toISOString(),
      days,
    },
    { headers: { ...CORS, "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } },
  );
}

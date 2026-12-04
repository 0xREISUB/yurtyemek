import { ok, fail } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { defaultMeal, isIsoDate, isMeal, todayIso } from "@/lib/menu";
import { getComments, getMenu, getRating } from "@/lib/queries";

/**
 * Bir günün bir öğünü: menü, puan özeti ve yorumlar.
 * GET /api/v1/day?date=YYYY-MM-DD&meal=kahvalti|aksam  (ikisi de isteğe bağlı: bugün / şu anki öğün)
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const today = todayIso();
  const qd = url.searchParams.get("date");
  const qm = url.searchParams.get("meal");
  if (qd && !isIsoDate(qd)) return fail("Geçersiz tarih.");
  if (qm && !isMeal(qm)) return fail("Geçersiz öğün.");
  const date = qd ?? today;
  const meal = qm && isMeal(qm) ? qm : defaultMeal();

  const user = await getCurrentUser();
  const [menu, rating, list] = await Promise.all([
    getMenu(date, meal),
    getRating(date, meal, user?.id ?? null),
    getComments(date, meal),
  ]);
  const isToday = date === today;

  return ok({
    date,
    meal,
    isToday,
    menu,
    rating: { ...rating, open: isToday && !!menu },
    comments: list.map((c) => ({ ...c, canDelete: !!user && (user.id === c.userId || user.isAdmin) })),
    /** Yorum ve puan yalnızca günün kendisinde açık. */
    canComment: isToday && !!user && !user.isBanned,
    canRate: isToday && !!menu && !!user && !user.isBanned,
    signedIn: !!user,
  });
}

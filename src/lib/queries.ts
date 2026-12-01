import "server-only";
import { comments, ensureIndexes, menus, ratings } from "./db";
import { addDays, type Meal, type MenuDoc } from "./menu";

export type CommentView = {
  id: string;
  userId: string;
  userName: string;
  userImage: string | null;
  text: string;
  createdAt: string;
};

export type RatingSummary = { avg: number | null; count: number; mine: number | null };

export async function getMenu(date: string, meal: Meal): Promise<MenuDoc | null> {
  await ensureIndexes();
  const m = await menus().findOne({ date, meal });
  if (!m) return null;
  return {
    date: m.date,
    meal: m.meal,
    items: m.items,
    kcal: m.kcal,
    updatedAt: m.updatedAt.toISOString(),
    updatedByName: m.updatedByName,
  };
}

/** Haftanın günleri için hangi öğünlerin menüsü var. */
export async function getWeekMenus(start: string) {
  await ensureIndexes();
  const end = addDays(start, 6);
  const docs = await menus()
    .find({ date: { $gte: start, $lte: end } }, { projection: { date: 1, meal: 1, items: 1, kcal: 1 } })
    .toArray();
  return docs.map((d) => ({ date: d.date, meal: d.meal, items: d.items, kcal: d.kcal }));
}

export async function getRating(date: string, meal: Meal, userId: string | null): Promise<RatingSummary> {
  const [agg] = await ratings()
    .aggregate<{ avg: number; count: number }>([
      { $match: { date, meal } },
      { $group: { _id: null, avg: { $avg: "$value" }, count: { $sum: 1 } } },
    ])
    .toArray();
  const mine = userId ? await ratings().findOne({ date, meal, userId }) : null;
  return { avg: agg?.avg ?? null, count: agg?.count ?? 0, mine: mine?.value ?? null };
}

export async function getComments(date: string, meal: Meal): Promise<CommentView[]> {
  const docs = await comments().find({ date, meal }).sort({ createdAt: -1 }).limit(200).toArray();
  return docs.map((c) => ({
    id: c._id.toHexString(),
    userId: c.userId,
    userName: c.userName,
    userImage: c.userImage,
    text: c.text,
    createdAt: c.createdAt.toISOString(),
  }));
}

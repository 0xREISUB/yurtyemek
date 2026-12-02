import { z } from "zod";
import {
  CATEGORIES,
  MEALS,
  WEEKDAYS,
  addDays,
  diffDays,
  formatDayMonth,
  isIsoDate,
  weekdayIndex,
  type Category,
  type DayMenu,
  type Meal,
  type MenuItem,
} from "./menu";

/* ---------- Kullanıcının önizlemede düzenleyip gönderdiği veri ---------- */

const itemSchema = z.object({
  category: z.enum(CATEGORIES),
  name: z.string().trim().min(1).max(80),
  gram: z.string().trim().max(60).nullable(),
});

const daySchema = z.object({
  date: z.string().refine(isIsoDate, "Geçersiz tarih"),
  kcal: z.string().trim().max(30).nullable(),
  items: z.array(itemSchema).min(1).max(30),
});

export const saveMenuSchema = z.object({
  uploadId: z.string().regex(/^[a-f0-9]{24}$/),
  meal: z.enum(MEALS),
  days: z.array(daySchema).min(1).max(14),
});
export type SaveMenuInput = z.infer<typeof saveMenuSchema>;

/* ---------- Modelden gelen ham JSON'un normalleştirilmesi ---------- */

const CATEGORY_ALIASES: Record<string, Category> = {
  corba: "corba", çorba: "corba", soup: "corba",
  ana_yemek: "ana_yemek", anayemek: "ana_yemek", main: "ana_yemek",
  alternatif: "alternatif", alternative: "alternatif",
  yardimci: "yardimci", yardımcı: "yardimci", pilav: "yardimci", side: "yardimci",
  ek: "ek", tatli: "ek", tatlı: "ek", salata: "ek", meyve: "ek", dessert: "ek",
  kahvalti: "kahvalti", kahvaltı: "kahvalti", breakfast: "kahvalti",
  icecek: "icecek", içecek: "icecek", drink: "icecek",
  diger: "diger", diğer: "diger", other: "diger",
};

const SMALL_WORDS = new Set(["ile", "ve", "ya", "da", "de", "veya"]);

/** "TAVUK KÜLBASTI (PATATES CİPS İLE)" → "Tavuk Külbastı (Patates Cips ile)" */
export function tidyName(raw: string): string {
  let s = raw.replace(/\s+/g, " ").trim();
  const letters = s.replace(/[^\p{L}]/gu, "");
  const upperRatio = letters
    ? [...letters].filter((c) => c === c.toLocaleUpperCase("tr-TR") && c !== c.toLocaleLowerCase("tr-TR")).length / letters.length
    : 0;
  if (upperRatio > 0.7) {
    s = s
      .toLocaleLowerCase("tr-TR")
      .split(" ")
      .map((w, i) => {
        const bare = w.replace(/[()]/g, "");
        if (i > 0 && SMALL_WORDS.has(bare)) return w;
        return w.replace(/\p{L}/u, (c) => c.toLocaleUpperCase("tr-TR"));
      })
      .join(" ");
  }
  return spaceName(s.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")"));
}

/** "90g Köfte+Marul" → "90 g Köfte + Marul": okunur ve satır "+" yanından kırılabilir. */
export function spaceName(s: string): string {
  return s
    .replace(/\s*\+\s*/g, " + ")
    .replace(/(\d)\s*(gr|g)(?=[\s+)]|$)/gi, "$1 g")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function tidyGram(raw: unknown): string | null {
  if (raw == null) return null;
  // Boşluklar korunur ("1 adet L boy"); yalnızca sayıdan sonra gelen "g/gr/gram" atılır.
  const s = String(raw)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(\d)\s*(gr|gram|g)\.?$/i, "$1")
    .replace(/\s*([/–-])\s*/g, "$1")
    .replace(/(\d)(\p{L})/gu, "$1 $2");
  return s && /\d/.test(s) ? s.slice(0, 60) : null;
}

function tidyKcal(raw: unknown): string | null {
  if (raw == null) return null;
  const nums = String(raw).match(/\d{2,5}/g);
  if (!nums || nums.length === 0) return null;
  return nums.slice(0, 2).join("–");
}

/** "3.06.2024", "03/06/2024", "2024-06-03" → "2024-06-03" */
export function parseDate(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (isIsoDate(s as unknown)) return s;
  const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/);
  if (!m) return null;
  const year = m[3].length === 2 ? `20${m[3]}` : m[3];
  const iso = `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
}

function normWeekday(s: string) {
  return s.toLocaleLowerCase("tr-TR").replace(/\s/g, "");
}

export type ParseResult =
  | { ok: true; meal: Meal; title: string | null; days: DayMenu[] }
  | { ok: false; reason: string };

type RawItem = { category?: unknown; name?: unknown; gram?: unknown };
type RawDay = { date?: unknown; weekday?: unknown; items?: unknown; kcal?: unknown };

export function normalizeParsed(
  raw: unknown,
  opts: { today: string; allowAnyDate: boolean },
): ParseResult {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "Fotoğraf okunamadı. Tekrar dene." };
  const r = raw as Record<string, unknown>;

  if (r.is_menu !== true) {
    const why = typeof r.reason === "string" && r.reason.trim() ? ` (${r.reason.trim().slice(0, 160)})` : "";
    return { ok: false, reason: `Bu fotoğraf bir yemek listesine benzemiyor${why}.` };
  }

  const meal = r.meal === "kahvalti" || r.meal === "aksam" ? (r.meal as Meal) : null;
  if (!meal) {
    return { ok: false, reason: "Listenin kahvaltı mı akşam yemeği mi olduğu anlaşılamadı. Başlık da fotoğrafta görünsün." };
  }

  const rawDays = Array.isArray(r.days) ? (r.days as RawDay[]) : [];
  const days: DayMenu[] = [];
  const seen = new Set<string>();

  for (const d of rawDays) {
    const date = parseDate(d?.date);
    if (!date || seen.has(date)) continue;

    if (typeof d.weekday === "string" && d.weekday.trim()) {
      const expected = normWeekday(WEEKDAYS[weekdayIndex(date)]);
      const given = normWeekday(d.weekday);
      if (WEEKDAYS.some((w) => normWeekday(w) === given) && given !== expected) {
        return { ok: false, reason: `Tarih ile gün adı uyuşmuyor (${date} bir ${WEEKDAYS[weekdayIndex(date)]}). Daha net bir fotoğraf çek.` };
      }
    }

    const items: MenuItem[] = [];
    const names = new Set<string>();
    for (const it of (Array.isArray(d.items) ? d.items : []) as RawItem[]) {
      if (typeof it?.name !== "string") continue;
      const name = tidyName(it.name).slice(0, 80);
      if (name.length < 2) continue;
      const key = name.toLocaleLowerCase("tr-TR");
      if (names.has(key)) continue;
      names.add(key);
      const catKey = String(it.category ?? "").toLocaleLowerCase("tr-TR").trim();
      items.push({ category: CATEGORY_ALIASES[catKey] ?? "diger", name, gram: tidyGram(it.gram) });
    }

    const realItems = items.filter((i) => i.category !== "diger" && i.category !== "icecek");
    if (realItems.length < 2) continue;

    seen.add(date);
    days.push({ date, items, kcal: tidyKcal(d.kcal) });
  }

  if (days.length === 0) {
    return { ok: false, reason: "Listede hiçbir günün menüsü okunamadı. Tablonun tamamı görünecek şekilde, düz ve net çek." };
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const span = diffDays(days[days.length - 1].date, days[0].date);
  if (span > 13) {
    return { ok: false, reason: "Okunan tarihler tutarsız (iki haftadan geniş bir aralık çıktı). Tekrar dene." };
  }

  if (!opts.allowAnyDate) {
    const min = addDays(opts.today, -35);
    const max = addDays(opts.today, 45);
    if (days[days.length - 1].date < min || days[0].date > max) {
      return { ok: false, reason: `Bu liste ${formatDayMonth(days[0].date)} – ${formatDayMonth(days[days.length - 1].date)} ${days[0].date.slice(0, 4)} tarihlerine ait, güncel değil.` };
    }
  }

  const title = typeof r.title === "string" ? r.title.trim().slice(0, 120) || null : null;
  return { ok: true, meal, title, days };
}

// İstemci ve sunucuda ortak kullanılan tipler ve tarih yardımcıları.

export const MEALS = ["kahvalti", "aksam"] as const;
export type Meal = (typeof MEALS)[number];

export const MEAL_LABEL: Record<Meal, string> = {
  kahvalti: "Kahvaltı",
  aksam: "Akşam",
};

export const CATEGORIES = [
  "corba",
  "ana_yemek",
  "alternatif",
  "yardimci",
  "ek",
  "kahvalti",
  "icecek",
  "diger",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  corba: "Çorba",
  ana_yemek: "Ana yemek",
  alternatif: "Alternatif",
  yardimci: "Yanında",
  ek: "Ek",
  kahvalti: "Kahvaltılık",
  icecek: "İçecek",
  diger: "Ayrıca",
};

export type MenuItem = { category: Category; name: string; gram: string | null };

export type DayMenu = {
  date: string; // YYYY-MM-DD
  items: MenuItem[];
  kcal: string | null;
};

export type MenuDoc = DayMenu & {
  meal: Meal;
  updatedAt: string;
  updatedByName: string | null;
};

export const dayHref = (date: string, meal: Meal) => `/?d=${date}&m=${meal}`;

export function isMeal(v: unknown): v is Meal {
  return v === "kahvalti" || v === "aksam";
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !ISO_RE.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const TZ = "Europe/Istanbul";

/** İstanbul saatine göre bugünün tarihi (YYYY-MM-DD). */
export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

/** İstanbul saatine göre dakika cinsinden günün saati. */
export function minutesOfDay(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

/** Kahvaltı 12:00'ye kadar, sonrası akşam. */
export function defaultMeal(now = new Date()): Meal {
  return minutesOfDay(now) < 12 * 60 ? "kahvalti" : "aksam";
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = Pazartesi … 6 = Pazar */
export function weekdayIndex(iso: string): number {
  return (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;
}

export function weekStart(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

export function diffDays(a: string, b: string): number {
  return Math.round(
    (new Date(a + "T00:00:00Z").getTime() - new Date(b + "T00:00:00Z").getTime()) / 86_400_000,
  );
}

export const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
export const WEEKDAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
export const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

export function dayNumber(iso: string): number {
  return Number(iso.slice(8, 10));
}

export function formatDayMonth(iso: string): string {
  return `${dayNumber(iso)} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

export function relativeLabel(iso: string, today: string): string | null {
  const d = diffDays(iso, today);
  if (d === 0) return "Bugün";
  if (d === 1) return "Yarın";
  if (d === -1) return "Dün";
  return null;
}

/** Menünün öne çıkan yemeği: ana yemek, yoksa ilk kalem. */
/**
 * Kartın büyük başlığı: ilk ana yemek ve "ya da" ile seçilebilen ikincisi.
 * İkinci ana yemek yoksa alternatif (genelde %20'lik sebze yemeği) gösterilir.
 */
export function headline(items: MenuItem[]): { main: MenuItem | null; alt: MenuItem | null } {
  const mains = items.filter((i) => i.category === "ana_yemek");
  const main = mains[0] ?? items.find((i) => i.category !== "diger") ?? null;
  const alt = mains[1] ?? items.find((i) => i.category === "alternatif") ?? null;
  return { main, alt };
}

/**
 * "Hamburger (90 g Köfte + Marul + … ile)" → base "Hamburger", detail "90 g Köfte + …".
 * Kısa açıklamalar ("(Kruton ile)") isimde kalır; uzunlar başlıkta ayrı, küçük yazılır.
 */
export function splitDetail(name: string): { base: string; detail: string | null } {
  const m = name.match(/^(.+?)\s*\((.+)\)\s*$/);
  if (!m || m[2].length < 24) return { base: name, detail: null };
  return { base: m[1], detail: m[2] };
}

/** Yalnızca sayı ve ayraçtan oluşan gramaj ("40", "100/200"). */
export function isPlainGram(gram: string): boolean {
  return /^[\d\s.,/–-]+$/.test(gram.trim());
}

/** "40" → "40 g", "100/200" → "100/200 g"; "1 adet", "170-200 ML" olduğu gibi kalır. */
export function formatGram(gram: string): string {
  const s = gram.trim();
  return isPlainGram(s) ? `${s} g` : s;
}

export function fmtDecimal(n: number): string {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "az önce";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} dk önce`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} sa önce`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR");
}

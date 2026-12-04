// Kötüye kullanıma karşı ortak kontroller: küfür/link filtresi, düzenleme sınırı, yasaklı hesaplar.

/** Türkçe harfleri ve sık kullanılan kaçamakları sadeleştirir: "Ş1kT!r" → "siktir". */
function normalize(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/[ıİ]/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[0@]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/(.)\1{2,}/g, "$1$1");
}

// Kelimenin tamamı eşleşirse yasak (yemek adlarında geçen "sıkma", "kaşar" gibi masum kelimelere dokunmasın diye).
const BAD_WORDS = new Set([
  "amk", "aq", "amq", "sik", "sikik", "sikim", "got", "pic", "ibne", "oc", "pust", "gavat", "kahpe",
  "yarak", "yarrak", "dalyarak", "shit", "bitch", "porn", "porno", "sex", "seks",
]);
// Bu köklerle başlayan her kelime yasak.
const BAD_PREFIXES = [
  "orospu", "siktir", "sikey", "siker", "sikis", "sikti", "amina", "amcik", "yarrag", "pezeven", "yavsak",
  "serefsiz", "kaltak", "surtuk", "gotveren", "anani", "fuck",
];

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|xyz|io|me|tr|co|ly|gg|info|app|site)\b|t\.me\/|@[a-z0-9_]{3,})/i;

/** Küfür, hakaret ya da link/hesap adı içeriyorsa sebebini döner; temizse null. */
export function badTextReason(raw: string): string | null {
  if (LINK_RE.test(raw)) return "Link ya da hesap adı paylaşılamaz.";
  return profanityReason(raw);
}

/**
 * Kullanıcı adları için: "yusuf.me", "ali.app" gibi noktalı adlar serbest; yalnızca açıkça
 * adres olanlar ("www.", "http", ".com/.net/.org/.xyz" ile biten) ve küfür engellenir.
 */
export function badUsernameReason(raw: string): string | null {
  if (/^(https?|www\.)|\.(com|net|org|xyz)$/i.test(raw)) return "Site adresi kullanıcı adı olamaz.";
  return profanityReason(raw);
}

function profanityReason(raw: string): string | null {
  const words = normalize(raw).split(/[^a-z]+/).filter(Boolean);
  for (const w of words) {
    if (BAD_WORDS.has(w) || BAD_PREFIXES.some((p) => w.startsWith(p))) return "Uygunsuz ifade içeriyor.";
  }
  return null;
}

/** 0–1 arası benzerlik (1 = aynı). Büyük/küçük harf ve Türkçe karakter farkı sayılmaz. */
export function similarity(a: string, b: string): number {
  const x = normalize(a).replace(/[^a-z0-9]/g, "");
  const y = normalize(b).replace(/[^a-z0-9]/g, "");
  if (!x.length && !y.length) return 1;
  const prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (x[i - 1] === y[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

/**
 * Önizlemede yapılan düzenlemeler fotoğraftan okunana yakın kalmalı. Okuma hatalarını düzeltmeye
 * yetecek kadar serbest; ama listeyi baştan uydurmaya izin vermez.
 */
export const MAX_FOREIGN_ITEMS_PER_DAY = 3;
const MATCH_THRESHOLD = 0.5;

export function foreignItems(saved: string[], read: string[]): string[] {
  return saved.filter((name) => !read.some((r) => similarity(name, r) >= MATCH_THRESHOLD));
}

const banned = new Set(
  (process.env.BANNED_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

export function isBannedEmail(email: string): boolean {
  return banned.has(email.toLowerCase());
}

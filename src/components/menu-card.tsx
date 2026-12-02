import Link from "next/link";
import { CATEGORY_LABEL, MEAL_LABEL, formatGram, headline, isPlainGram, splitDetail, type Category, type Meal, type MenuDoc, type MenuItem } from "@/lib/menu";
import { CameraIcon } from "./icons";

const DINNER_ORDER: Category[] = ["ana_yemek", "alternatif", "corba", "yardimci", "ek", "kahvalti", "icecek"];
const BREAKFAST_ORDER: Category[] = ["kahvalti", "corba", "ana_yemek", "alternatif", "yardimci", "ek", "icecek"];

function Gram({ value }: { value: string | null }) {
  if (!value) return null;
  return <span className="text-[0.78rem] whitespace-nowrap tabular-nums text-ink-faint">{formatGram(value)}</span>;
}

export function MenuCard({ menu }: { menu: MenuDoc }) {
  const extras = menu.items.filter((i) => i.category === "diger");
  const food = menu.items.filter((i) => i.category !== "diger");

  return (
    <article className="glass glass-sheen rounded-[2.2rem] px-6 pt-6 pb-5">
      <div className="relative z-10">
        <header className="flex items-baseline justify-between gap-3 text-sm text-ink-soft">
          <span className="font-semibold">{menu.meal === "aksam" ? "Akşam yemeği" : "Kahvaltı"}</span>
          {menu.kcal && <span className="tabular-nums">{menu.kcal} kcal</span>}
        </header>

        {menu.meal === "kahvalti" ? <BreakfastBody items={food} /> : <DinnerBody items={food} />}

        {extras.length > 0 && (
          <p className="mt-5 text-sm text-ink-soft">
            Ayrıca {extras.map((e) => e.name.toLocaleLowerCase("tr-TR")).join(", ")}.
          </p>
        )}

        <footer className="hairline mt-5 flex items-center justify-between gap-3 border-t pt-3.5 text-[0.78rem] text-ink-faint">
          <span>{menu.updatedByName ? `Listeyi ${menu.updatedByName} ekledi` : "Liste eklendi"}</span>
          <Link href={`/ekle?m=${menu.meal}`} className="inline-flex items-center gap-1.5 font-semibold text-ink-soft">
            <CameraIcon className="size-4" />
            Yeni liste ekle
          </Link>
        </footer>
      </div>
    </article>
  );
}

function DinnerBody({ items }: { items: MenuItem[] }) {
  const { main, alt } = headline(items);
  // Başlıkta gösterilenler tekrar listelenmez; geri kalan ana yemek/alternatifler de kaybolmasın diye satırlarda.
  const rest = items.filter((i) => i !== main && i !== alt);

  return (
    <>
      {main && (
        <div className="mt-4">
          <Headline name={main.name} size="text-[2.35rem]" />
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 text-ink-soft">
            {alt && (
              <span className="min-w-0 font-display text-[1.15rem] font-medium">
                ya da <Breakable text={splitDetail(alt.name).base} />
              </span>
            )}
            {main.gram && <Gram value={main.gram} />}
          </div>
          {alt && splitDetail(alt.name).detail && (
            <p className="mt-0.5 text-[0.85rem] leading-snug text-ink-faint">{splitDetail(alt.name).detail}</p>
          )}
        </div>
      )}

      <ItemRows items={rest} order={DINNER_ORDER} className="mt-6" />
    </>
  );
}

/** "Patatesli/Ispanaklı" gibi bitişik yazımlar dar ekranda "/" sonrasından kırılabilsin. */
function Breakable({ text }: { text: string }) {
  const parts = text.split("/");
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && (
            <>
              /<wbr />
            </>
          )}
        </span>
      ))}
    </>
  );
}

/** Büyük başlık; uzun parantezli açıklama ("90 g Köfte + Marul + …") altında küçük yazılır. */
function Headline({ name, size }: { name: string; size: string }) {
  const { base, detail } = splitDetail(name);
  return (
    <>
      <h2 className={`font-display ${size} leading-[1.03] font-bold tracking-[-0.025em] text-balance`}><Breakable text={base} /></h2>
      {detail && <p className="mt-1.5 text-[0.95rem] leading-snug text-ink-soft">{detail}</p>}
    </>
  );
}

/** Kategori etiketi solda, kalemler alt alta, gramaj sağda (akşam ve kahvaltı aynı düzen). */
function ItemRows({ items, order, className = "" }: { items: MenuItem[]; order: Category[]; className?: string }) {
  const rows = order.map((c) => [c, items.filter((i) => i.category === c)] as const).filter(([, list]) => list.length > 0);
  return (
    <dl className={`space-y-3.5 ${className}`}>
      {rows.map(([cat, list]) => (
        <div key={cat} className="grid grid-cols-[4.6rem_minmax(0,1fr)] gap-3 sm:grid-cols-[5.4rem_minmax(0,1fr)]">
          <dt className="pt-[0.2rem] text-[0.8rem] font-semibold text-ink-faint">{CATEGORY_LABEL[cat]}</dt>
          <dd className="min-w-0 space-y-1">
            {list.map((it, i) => (
              <div key={i} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-[1.05rem] leading-snug font-medium">
                  <Breakable text={it.name} />
                  {/* "1 adet L boy yumurta + 25 g sucuk" gibi açıklamalı gramaj sağ sütuna sığmaz; ismin altına. */}
                  {it.gram && !isPlainGram(it.gram) && (
                    <span className="mt-0.5 block text-[0.78rem] leading-snug font-normal text-ink-faint">{it.gram}</span>
                  )}
                </span>
                {it.gram && isPlainGram(it.gram) && <Gram value={it.gram} />}
              </div>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Kahvaltıda kalemler birlikte gelir: listenin ilk iki kahvaltılığı (genelde sıcak yemek satırları) başlık olur. */
function BreakfastBody({ items }: { items: MenuItem[] }) {
  const mains = items.filter((i) => i.category === "kahvalti").slice(0, 2);
  const [main, second] = mains;
  const rest = items.filter((i) => !mains.includes(i));

  return (
    <>
      {main && (
        <div className="mt-4">
          <Headline name={main.name} size="text-[2.1rem]" />
          {(second || main.gram) && (
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 text-ink-soft">
              {second && <span className="min-w-0 font-display text-[1.15rem] font-medium">ve {second.name}</span>}
            </div>
          )}
          {(main.gram || second?.gram) && (
            <p className="mt-1 text-[0.78rem] leading-snug text-ink-faint">
              {[main.gram, second?.gram].filter(Boolean).map((g) => formatGram(g!)).join(" · ")}
            </p>
          )}
        </div>
      )}
      <ItemRows items={rest} order={BREAKFAST_ORDER} className="mt-6" />
    </>
  );
}

export function EmptyMenu({ meal, isFuture }: { meal: Meal; isFuture: boolean }) {
  return (
    <div className="glass glass-sheen rounded-[2.2rem] px-6 py-9 text-center">
      <div className="relative z-10">
        <p className="font-display text-[1.6rem] leading-tight font-bold tracking-tight text-balance">
          {MEAL_LABEL[meal]} listesi henüz eklenmemiş
        </p>
        <p className="mx-auto mt-2 max-w-[30ch] text-ink-soft">
          {isFuture
            ? "Yemekhanedeki haftalık listenin fotoğrafını çek, bütün hafta dolsun."
            : "Yemekhanedeki listenin fotoğrafını çekersen herkes görebilir."}
        </p>
        <Link href={`/ekle?m=${meal}`} className="btn btn-accent mt-6">
          <CameraIcon className="size-5" />
          Listeyi çek
        </Link>
      </div>
    </div>
  );
}

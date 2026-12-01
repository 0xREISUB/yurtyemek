import Link from "next/link";
import { CATEGORY_LABEL, MEAL_LABEL, headline, type Category, type Meal, type MenuDoc, type MenuItem } from "@/lib/menu";
import { CameraIcon } from "./icons";

const ROW_ORDER: Category[] = ["ana_yemek", "alternatif", "corba", "yardimci", "ek", "kahvalti", "icecek"];

function Gram({ value }: { value: string | null }) {
  if (!value) return null;
  return <span className="text-[0.78rem] whitespace-nowrap tabular-nums text-ink-faint">{value} g</span>;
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
  const rows = ROW_ORDER.map((c) => [c, rest.filter((i) => i.category === c)] as const).filter(([, list]) => list.length > 0);

  return (
    <>
      {main && (
        <div className="mt-4">
          <h2 className="font-display text-[2.35rem] leading-[1.02] font-bold tracking-[-0.025em] text-balance">{main.name}</h2>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 text-ink-soft">
            {alt && (
              <span className="font-display text-[1.15rem] font-medium">
                ya da {alt.name}
              </span>
            )}
            {main.gram && <Gram value={main.gram} />}
          </div>
        </div>
      )}

      <dl className="mt-6 space-y-3.5">
        {rows.map(([cat, list]) => (
          <div key={cat} className="grid grid-cols-[4.6rem_1fr] gap-3 sm:grid-cols-[5.4rem_1fr]">
            <dt className="pt-[0.2rem] text-[0.8rem] font-semibold text-ink-faint">{CATEGORY_LABEL[cat]}</dt>
            <dd className="space-y-1">
              {list.map((it, i) => (
                <div key={i} className="flex items-baseline justify-between gap-3">
                  <span className="text-[1.05rem] leading-snug font-medium">{it.name}</span>
                  <Gram value={it.gram} />
                </div>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function BreakfastBody({ items }: { items: MenuItem[] }) {
  return (
    <p className="mt-4 font-display text-[clamp(1.3rem,5.6vw,1.6rem)] leading-[1.3] font-semibold tracking-[-0.01em] text-pretty">
      {items.map((it, i) => (
        <span key={i}>
          {it.name}
          {it.gram && <span className="ml-1 font-sans text-[0.7rem] font-medium whitespace-nowrap text-ink-faint">{it.gram}</span>}
          {i < items.length - 1 && <span className="text-ink-faint">, </span>}
        </span>
      ))}
    </p>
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

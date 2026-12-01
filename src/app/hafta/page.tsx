import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { CameraIcon, ChevronLeft, ChevronRight } from "@/components/icons";
import {
  MEALS,
  MEAL_LABEL,
  WEEKDAYS,
  addDays,
  dayHref,
  dayNumber,
  formatDayMonth,
  headline,
  isIsoDate,
  todayIso,
  weekStart,
  type MenuItem,
} from "@/lib/menu";
import { getWeekMenus } from "@/lib/queries";

export const metadata = { title: "Bu hafta" };

export default function Page({ searchParams }: PageProps<"/hafta">) {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)] lg:max-w-3xl">
      <Header />
      <Suspense fallback={<div className="skeleton mt-4 h-[70vh] w-full rounded-[2rem]!" />}>
        <WeekView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function summary(items: MenuItem[], meal: (typeof MEALS)[number]) {
  const food = items.filter((i) => i.category !== "diger" && i.category !== "icecek");
  if (meal === "kahvalti") return food.slice(0, 4).map((i) => i.name).join(", ");
  const { main } = headline(food);
  const soup = food.find((i) => i.category === "corba");
  return [main?.name, soup?.name].filter(Boolean).join(", ");
}

async function WeekView({ searchParams }: { searchParams: PageProps<"/hafta">["searchParams"] }) {
  const sp = await searchParams;
  await connection();
  const today = todayIso();
  const start = weekStart(isIsoDate(sp.w) ? sp.w : today);
  const end = addDays(start, 6);
  const menus = await getWeekMenus(start);
  const byKey = new Map(menus.map((m) => [`${m.date}:${m.meal}`, m]));

  return (
    <>
      <div className="flex items-end justify-between gap-3 pt-3 pb-4">
        <div>
          <p className="text-[0.95rem] font-semibold text-ink-soft">
            {start <= today && today <= end ? "Bu hafta" : "Hafta"}
          </p>
          <h1 className="font-display text-[clamp(2.2rem,10vw,3.6rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
            {start.slice(5, 7) === end.slice(5, 7) ? `${dayNumber(start)}–${formatDayMonth(end)}` : `${formatDayMonth(start)} – ${formatDayMonth(end)}`}
          </h1>
        </div>
        <div className="flex gap-1.5">
          <Link href={`/hafta?w=${addDays(start, -7)}`} aria-label="Önceki hafta" className="glass glass-thin grid size-11 place-items-center rounded-full">
            <ChevronLeft className="size-5" />
          </Link>
          <Link href={`/hafta?w=${addDays(start, 7)}`} aria-label="Sonraki hafta" className="glass glass-thin grid size-11 place-items-center rounded-full">
            <ChevronRight className="size-5" />
          </Link>
        </div>
      </div>

      {menus.length === 0 && end >= today && (
        <div className="glass glass-sheen mb-3 rounded-[1.8rem] px-5 py-5">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-48 text-ink-soft">
              Bu haftanın listesi henüz eklenmemiş. Yemekhanedeki listenin fotoğrafını çek, bütün hafta dolsun.
            </p>
            <Link href="/ekle" className="btn btn-accent shrink-0">
              <CameraIcon className="size-5" />
              Listeyi çek
            </Link>
          </div>
        </div>
      )}

      <ol className="space-y-3">
        {Array.from({ length: 7 }, (_, i) => {
          const date = addDays(start, i);
          const isToday = date === today;
          return (
            <li
              key={date}
              className="glass glass-sheen rounded-[1.8rem] p-4"
              style={isToday ? { boxShadow: "inset 0 0 0 1.5px var(--accent), 0 22px 48px -18px var(--glass-drop)" } : undefined}
            >
              <div className="relative z-10 grid grid-cols-[3.4rem_1fr] gap-3">
                <div>
                  <p className="text-[0.72rem] font-semibold" style={{ color: isToday ? "var(--accent)" : "var(--ink-faint)" }}>
                    {isToday ? "Bugün" : WEEKDAYS[i]}
                  </p>
                  <p className="font-display text-[2rem] leading-none font-bold tabular-nums">{dayNumber(date)}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {MEALS.map((meal) => {
                    const m = byKey.get(`${date}:${meal}`);
                    return (
                      <Link key={meal} href={dayHref(date, meal)} className="block rounded-2xl px-3 py-2 hover:bg-white/10">
                        <span className="text-[0.75rem] font-semibold text-ink-faint">{MEAL_LABEL[meal]}</span>
                        <span className={`block leading-snug ${m ? "font-medium" : "text-ink-faint"}`}>
                          {m ? summary(m.items, meal) || "Liste var" : "Liste yok"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Comments } from "@/components/comments";
import { MealSwitch, Swipe } from "@/components/day-nav";
import { Header } from "@/components/header";
import { EmptyMenu, MenuCard } from "@/components/menu-card";
import { Rating } from "@/components/rating";
import { getCurrentUser } from "@/lib/auth";
import {
  WEEKDAYS,
  addDays,
  dayHref,
  defaultMeal,
  formatDayMonth,
  isIsoDate,
  isMeal,
  relativeLabel,
  todayIso,
  weekdayIndex,
} from "@/lib/menu";
import { getComments, getMenu, getRating } from "@/lib/queries";

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)] lg:max-w-5xl">
      <Header />
      <Suspense fallback={<DaySkeleton />}>
        <DayView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DayView({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  await connection();
  const today = todayIso();
  const date = isIsoDate(sp.d) ? sp.d : today;
  const meal = isMeal(sp.m) ? sp.m : defaultMeal();

  const user = await getCurrentUser();
  const [menu, rating, comments] = await Promise.all([
    getMenu(date, meal),
    getRating(date, meal, user?.id ?? null),
    getComments(date, meal),
  ]);

  const rel = relativeLabel(date, today);
  const weekday = WEEKDAYS[weekdayIndex(date)];

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8">
      <section className="space-y-4">
        <div className="pt-3 pb-1">
          <p className="text-[0.95rem] font-semibold text-ink-soft">
            {rel ? `${rel}, ${weekday}` : weekday}
          </p>
          <h1 className="font-display text-[clamp(3.2rem,15vw,5.2rem)] leading-[0.92] font-extrabold tracking-[-0.045em]">
            {formatDayMonth(date)}
          </h1>
          {date !== today && (
            <Link href={dayHref(today, meal)} scroll={false} className="mt-2 inline-block text-sm font-semibold text-accent">
              Bugüne dön
            </Link>
          )}
        </div>

        <MealSwitch date={date} meal={meal} />

        <Swipe prev={dayHref(addDays(date, -1), meal)} next={dayHref(addDays(date, 1), meal)}>
          {menu ? <MenuCard menu={menu} /> : <EmptyMenu meal={meal} isFuture={date >= today} />}
        </Swipe>
      </section>

      <section className="mt-4 space-y-4 lg:mt-[7.4rem]">
        {menu && (
          <Rating
            date={date}
            meal={meal}
            avg={rating.avg}
            count={rating.count}
            mine={rating.mine}
            loggedIn={!!user}
            open={date === today}
          />
        )}
        <Comments date={date} meal={meal} items={comments} viewer={user && { id: user.id, name: user.name, image: user.image, isAdmin: user.isAdmin }} open={date === today} />
        <p className="pt-2 text-center text-xs text-ink-faint">
          <Link href="/gizlilik">Gizlilik ve kullanım koşulları</Link>
        </p>
      </section>
    </div>
  );
}

function DaySkeleton() {
  return (
    <div className="space-y-4 pt-3" aria-busy>
      <div className="skeleton h-5 w-28" />
      <div className="skeleton h-16 w-64" />
      <div className="skeleton h-16 w-full rounded-[1.6rem]!" />
      <div className="skeleton h-12 w-full rounded-full!" />
      <div className="skeleton h-80 w-full rounded-[2.2rem]!" />
    </div>
  );
}

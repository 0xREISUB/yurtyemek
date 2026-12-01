"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, BowlIcon, CameraIcon } from "./icons";

const TABS = [
  { href: "/", label: "Bugün", Icon: BowlIcon },
  { href: "/hafta", label: "Hafta", Icon: CalendarIcon },
] as const;

/** Seçili sekmeyi adres satırından bulur. Layout'ta <Suspense> içinde kullanılmalı. */
export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}

/** Adres henüz bilinmezken (Suspense yedeği) seçili sekmesiz aynı çubuk. */
export function TabBarView({ pathname }: { pathname: string | null }) {
  const active = TABS.findIndex((t) => t.href === pathname);

  return (
    <nav
      aria-label="Ana menü"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center gap-3 px-4"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
    >
      <div className="glass glass-sheen relative grid grid-cols-2 rounded-full p-1.5">
        {active >= 0 && (
          <span
            className="lens top-1.5 bottom-1.5 left-1.5"
            style={{ width: "calc(50% - 0.375rem)", translate: `${active * 100}% 0` }}
          />
        )}
        {TABS.map(({ href, label, Icon }, i) => (
          <Link
            key={href}
            href={href}
            aria-current={i === active ? "page" : undefined}
            className="relative z-10 flex w-24 flex-col items-center gap-0.5 rounded-full py-2 text-[0.72rem] font-semibold"
            style={{ color: i === active ? "var(--ink)" : "var(--ink-soft)" }}
          >
            <Icon className="size-[1.35rem]" />
            {label}
          </Link>
        ))}
      </div>
      <Link
        href="/ekle"
        aria-label="Liste ekle"
        className="glass glass-sheen grid size-[4.1rem] place-items-center self-center rounded-full"
        style={{ color: pathname === "/ekle" ? "var(--accent)" : "var(--ink)" }}
      >
        <CameraIcon className="size-7" />
      </Link>
    </nav>
  );
}

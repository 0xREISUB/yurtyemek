"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MEALS, MEAL_LABEL, dayHref, type Meal } from "@/lib/menu";

/** Seçim değişince merceğe kısa bir "sıvı" esneme verir. */
function useWobble(index: number) {
  const [moving, setMoving] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setMoving(true);
    const t = setTimeout(() => setMoving(false), 560);
    return () => clearTimeout(t);
  }, [index]);
  return moving;
}

/** Prop değiştiğinde yerel seçimi sıfırlar; tıklamada mercek hemen kayar. */
function useLocalSelection<T>(value: T) {
  const [sel, setSel] = useState(value);
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    setSel(value);
  }
  return [sel, setSel] as const;
}

export function MealSwitch({ date, meal }: { date: string; meal: Meal }) {
  const [sel, setSel] = useLocalSelection(meal);
  const idx = MEALS.indexOf(sel);
  const moving = useWobble(idx);

  useEffect(() => {
    document.documentElement.dataset.meal = meal;
  }, [meal]);

  return (
    <div role="tablist" aria-label="Öğün" className="glass glass-thin relative grid grid-cols-2 rounded-full p-1">
      <span
        className={`lens top-1 bottom-1 left-1 ${moving ? "is-moving" : ""}`}
        style={{ width: "calc(50% - 0.25rem)", translate: `${idx * 100}% 0` }}
      />
      {MEALS.map((m) => (
        <Link
          key={m}
          role="tab"
          aria-selected={m === sel}
          href={dayHref(date, m)}
          scroll={false}
          onClick={() => {
            setSel(m);
            document.documentElement.dataset.meal = m;
          }}
          className="relative z-10 rounded-full py-2.5 text-center text-[0.95rem] font-semibold transition-colors"
          style={{ color: m === sel ? "var(--ink)" : "var(--ink-soft)" }}
        >
          {MEAL_LABEL[m]}
        </Link>
      ))}
    </div>
  );
}

/** Menü kartında sağa/sola kaydırma ve klavye okları ile gün değiştirme. */
export function Swipe({ prev, next, children }: { prev: string; next: string; children: ReactNode }) {
  const router = useRouter();
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") router.push(prev, { scroll: false });
      if (e.key === "ArrowRight") router.push(next, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router]);

  return (
    <div
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.current.x;
        const dy = t.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 70 && Math.abs(dy) < 50) router.push(dx < 0 ? next : prev, { scroll: false });
      }}
    >
      {children}
    </div>
  );
}

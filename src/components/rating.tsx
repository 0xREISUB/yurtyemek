"use client";

import { useOptimistic, useState, useTransition } from "react";
import { rateMeal } from "@/app/actions";
import { signInWithGoogle } from "@/lib/auth-client";
import { fmtDecimal, type Meal } from "@/lib/menu";

const FACES = [
  { v: 1, e: "😖", label: "Berbat" },
  { v: 2, e: "🙁", label: "Kötü" },
  { v: 3, e: "😐", label: "İdare eder" },
  { v: 4, e: "🙂", label: "İyi" },
  { v: 5, e: "😋", label: "Harika" },
];

export function Rating({
  date,
  meal,
  avg,
  count,
  mine,
  loggedIn,
  open,
}: {
  date: string;
  meal: Meal;
  avg: number | null;
  count: number;
  mine: number | null;
  loggedIn: boolean;
  open: boolean;
}) {
  const [optimisticMine, setOptimisticMine] = useOptimistic(mine);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const selectedIdx = optimisticMine ? optimisticMine - 1 : -1;

  const choose = (v: number) => {
    if (!loggedIn) {
      signInWithGoogle();
      return;
    }
    setError(null);
    start(async () => {
      setOptimisticMine(v);
      const res = await rateMeal(date, meal, v);
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <section className="glass glass-sheen rounded-[2rem] p-5">
      <div className="relative z-10">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-xl font-bold tracking-tight">Nasıldı?</h3>
          <p className="text-sm text-ink-soft tabular-nums">
            {count > 0 && avg != null ? (
              <>
                <span className="mr-1">{FACES[Math.round(avg) - 1]?.e}</span>
                <b className="font-semibold text-ink">{fmtDecimal(avg)}</b> ortalama, {count} oy
              </>
            ) : open ? (
              "İlk oyu sen ver"
            ) : null}
          </p>
        </div>

        {open ? (
          <div className="glass-thin relative mt-4 grid grid-cols-5 rounded-full p-1" style={{ background: "rgb(255 255 255 / 0.1)" }}>
            {selectedIdx >= 0 && (
              <span
                className="lens top-1 bottom-1 left-1"
                style={{ width: "calc((100% - 0.5rem) / 5)", translate: `${selectedIdx * 100}% 0` }}
              />
            )}
            {FACES.map((f, i) => (
              <button
                key={f.v}
                type="button"
                disabled={pending}
                onClick={() => choose(f.v)}
                aria-label={f.label}
                aria-pressed={i === selectedIdx}
                className="relative z-10 grid h-12 place-items-center rounded-full text-[1.65rem] transition-[scale,filter] duration-300 active:scale-90"
                style={{ filter: selectedIdx >= 0 && i !== selectedIdx ? "grayscale(0.7) opacity(0.65)" : undefined }}
              >
                {f.e}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">Puan yalnızca günün kendisinde verilebilir.</p>
        )}
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      </div>
    </section>
  );
}

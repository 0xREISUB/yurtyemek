"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteUserComments } from "@/app/account-actions";
import { deleteComment } from "@/app/actions";
import { MEAL_LABEL, WEEKDAYS, dayHref, formatDayMonth, timeAgo, weekdayIndex, type Meal } from "@/lib/menu";

export type AdminComment = { id: string; date: string; meal: Meal; text: string; createdAt: string };

export function AdminCommentList({ userId, items: initial }: { userId: string; items: AdminComment[] }) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const removeOne = (id: string) => {
    if (!confirm("Bu yorum silinsin mi?")) return;
    setError(null);
    start(async () => {
      const res = await deleteComment(id);
      if (res.ok) setItems((all) => all.filter((c) => c.id !== id));
      else setError(res.error);
    });
  };

  const removeAll = () => {
    if (!confirm(`${items.length} yorumun hepsi silinsin mi? Geri alınamaz.`)) return;
    setError(null);
    start(async () => {
      const res = await deleteUserComments(userId);
      if (res.ok) setItems([]);
      else setError(res.error);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="font-semibold">
          {items.length} yorum
        </p>
        {items.length > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={removeAll}
            className="btn px-4! py-1.5! text-sm"
            style={{ background: "#c8321e", color: "#fff" }}
          >
            Hepsini sil
          </button>
        )}
      </div>
      {error && <p className="px-1 text-sm text-accent">{error}</p>}

      {items.length === 0 ? (
        <p className="px-1 py-8 text-center text-ink-faint">Bu kullanıcının yorumu yok.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.id} className="glass glass-sheen rounded-[1.6rem] p-4">
              <div className="relative z-10">
                <div className="flex items-baseline justify-between gap-3 text-[0.8rem]">
                  <Link href={dayHref(c.date, c.meal)} className="font-semibold text-ink-soft underline-offset-2 hover:underline">
                    {WEEKDAYS[weekdayIndex(c.date)]}, {formatDayMonth(c.date)} · {MEAL_LABEL[c.meal]}
                  </Link>
                  <span className="shrink-0 text-ink-faint">{timeAgo(c.createdAt)}</span>
                </div>
                <p className="mt-1.5 leading-snug whitespace-pre-line">{c.text}</p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => removeOne(c.id)}
                  className="mt-2 text-sm font-semibold text-ink-faint hover:text-accent"
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

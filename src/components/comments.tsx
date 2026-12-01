"use client";

import { useState, useTransition } from "react";
import { addComment, deleteComment } from "@/app/actions";
import { timeAgo, type Meal } from "@/lib/menu";
import type { CommentView } from "@/lib/queries";
import { Avatar, SignInButton } from "./auth-buttons";
import { SendIcon } from "./icons";

type Viewer = { id: string; name: string; image: string | null; isAdmin: boolean } | null;

export function Comments({
  date,
  meal,
  items,
  viewer,
  open,
}: {
  date: string;
  meal: Meal;
  items: CommentView[];
  viewer: Viewer;
  /** Yalnızca bugünün yemeğine yorum yazılabilir; diğer günlerde yorumlar sadece okunur. */
  open: boolean;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () => {
    setError(null);
    start(async () => {
      const res = await addComment(date, meal, text);
      if (res.ok) setText("");
      else setError(res.error);
    });
  };

  return (
    <section className="glass glass-sheen rounded-[2rem] p-5">
      <div className="relative z-10">
        <h3 className="font-display text-xl font-bold tracking-tight">
          Yorumlar {items.length > 0 && <span className="font-sans text-base font-medium text-ink-faint">{items.length}</span>}
        </h3>

        {!open ? (
          <p className="mt-3 text-sm text-ink-soft">Yorumlar yalnızca günün kendisinde yazılabilir.</p>
        ) : viewer ? (
          <form
            className="mt-4 flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim().length >= 2) submit();
            }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (text.trim().length >= 2) submit();
                }
              }}
              rows={1}
              maxLength={500}
              placeholder="Köfte bugün nasıldı?"
              aria-label="Yorum"
              className="field field-sizing-content max-h-40 min-h-12 resize-none"
            />
            <button
              type="submit"
              disabled={pending || text.trim().length < 2}
              aria-label="Gönder"
              className="btn btn-accent size-12 shrink-0 p-0!"
            >
              <SendIcon className="size-5" />
            </button>
          </form>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SignInButton label="Google ile giriş yap" />
            <span className="text-sm text-ink-soft">ve yorum yaz.</span>
          </div>
        )}
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}

        {items.length === 0 ? (
          open && <p className="mt-5 text-sm text-ink-faint">Henüz yorum yok.</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {items.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar name={c.userName} image={c.userImage} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 text-sm">
                    <span className="truncate font-semibold">{c.userName}</span>
                    <time dateTime={c.createdAt} suppressHydrationWarning className="shrink-0 text-ink-faint">
                      {timeAgo(c.createdAt)}
                    </time>
                    {viewer && (viewer.id === c.userId || viewer.isAdmin) && (
                      <button
                        type="button"
                        onClick={() => start(async () => void (await deleteComment(c.id)))}
                        className="ml-auto shrink-0 text-xs text-ink-faint hover:text-ink"
                      >
                        Sil
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 leading-relaxed break-words whitespace-pre-line text-ink-soft">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

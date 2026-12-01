"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { deleteUserComments, setBanned } from "@/app/account-actions";
import { Avatar } from "./auth-buttons";

export type AdminUserRow = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  image: string | null;
  createdAt: string;
  banned: boolean;
  isAdmin: boolean;
  isMe: boolean;
  comments: number;
  published: number;
  /** Son 24 saatte yüklenen, yemek listesi olmayan fotoğraf sayısı. */
  strikes: number;
};

type Filter = "all" | "banned" | "flagged";

export function AdminUserList({ rows }: { rows: AdminUserRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const shown = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase("tr-TR");
    return rows.filter((r) => {
      if (filter === "banned" && !r.banned) return false;
      if (filter === "flagged" && r.strikes === 0) return false;
      if (!needle) return true;
      return [r.name, r.username ?? "", r.email].some((s) => s.toLocaleLowerCase("tr-TR").includes(needle));
    });
  }, [rows, q, filter]);

  const counts = { all: rows.length, banned: rows.filter((r) => r.banned).length, flagged: rows.filter((r) => r.strikes > 0).length };
  const labels: Record<Filter, string> = { all: "Hepsi", banned: "Engelli", flagged: "Şüpheli" };

  return (
    <div className="space-y-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ad, kullanıcı adı ya da e-posta ara"
        aria-label="Kullanıcı ara"
        className="field text-base"
      />
      <div className="flex flex-wrap gap-2">
        {(Object.keys(labels) as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`btn px-4! py-1.5! text-sm ${filter === f ? "btn-accent" : "glass glass-thin"}`}
          >
            {labels[f]} <span className="tabular-nums opacity-70">{counts[f]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="px-1 py-6 text-center text-ink-faint">Kullanıcı bulunamadı.</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((r) => (
            <UserRow key={r.id} row={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UserRow({ row }: { row: AdminUserRow }) {
  const [banned, setBannedLocal] = useState(row.banned);
  const [comments, setComments] = useState(row.comments);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const joined = new Date(row.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });

  return (
    <li className="glass glass-sheen rounded-[1.8rem] p-4" style={banned ? { boxShadow: "inset 0 0 0 1.5px #e0452b" } : undefined}>
      <div className="relative z-10">
        <div className="flex items-start gap-3">
          <Avatar name={row.username ?? row.name} image={row.image} size={42} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 font-semibold">
              <span className="truncate">{row.username ?? row.name}</span>
              {row.isAdmin && <Badge>Yönetici</Badge>}
              {banned && <Badge danger>Engelli</Badge>}
              {row.strikes > 0 && <Badge danger>{row.strikes} uygunsuz foto</Badge>}
            </p>
            {row.username && <p className="truncate text-sm text-ink-soft">{row.name}</p>}
            <p className="truncate text-sm text-ink-soft">{row.email}</p>
            <p className="mt-1 text-[0.8rem] text-ink-faint">
              {joined} katıldı · {comments} yorum · {row.published} liste
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
          {comments > 0 && (
            <Link href={`/admin/kullanici/${row.id}`} className="btn px-4! py-1.5! text-sm" style={{ background: "rgb(255 255 255 / 0.14)" }}>
              Yorumlarını gör
            </Link>
          )}
          {!row.isAdmin && !row.isMe && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!banned && !confirm(`${row.username ?? row.name} engellensin mi? Yorum, puan ve liste ekleyemez.`)) return;
                setError(null);
                start(async () => {
                  const res = await setBanned(row.id, !banned);
                  if (res.ok) setBannedLocal(!banned);
                  else setError(res.error);
                });
              }}
              className="btn px-4! py-1.5! text-sm"
              style={banned ? { background: "rgb(255 255 255 / 0.14)" } : { background: "#c8321e", color: "#fff" }}
            >
              {banned ? "Engeli kaldır" : "Engelle"}
            </button>
          )}
          {!row.isAdmin && !row.isMe && comments > 0 && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!confirm(`${row.username ?? row.name} kullanıcısının ${comments} yorumu silinsin mi? Geri alınamaz.`)) return;
                setError(null);
                start(async () => {
                  const res = await deleteUserComments(row.id);
                  if (res.ok) setComments(0);
                  else setError(res.error);
                });
              }}
              className="btn px-4! py-1.5! text-sm"
              style={{ background: "rgb(255 255 255 / 0.14)" }}
            >
              Yorumlarını sil
            </button>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      </div>
    </li>
  );
}

function Badge({ children, danger }: { children: React.ReactNode; danger?: boolean }) {
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[0.7rem] font-semibold"
      style={danger ? { background: "#e0452b", color: "#fff" } : { background: "var(--accent)", color: "var(--accent-ink)" }}
    >
      {children}
    </span>
  );
}

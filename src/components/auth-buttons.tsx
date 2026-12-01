"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { GoogleIcon } from "./icons";

export function SignInButton({ label = "Giriş yap", className = "" }: { label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        signInWithGoogle().catch(() => setBusy(false));
      }}
      className={`btn glass glass-thin text-sm ${className}`}
    >
      <GoogleIcon className="size-4" />
      {busy ? "Yönlendiriliyor…" : label}
    </button>
  );
}

export function Avatar({ name, image, size = 36 }: { name: string; image: string | null; size?: number }) {
  const initial = name.trim().charAt(0).toLocaleUpperCase("tr-TR") || "?";
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className="shrink-0 rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-full font-display font-bold"
      style={{ width: size, height: size, background: "var(--accent)", color: "var(--accent-ink)", fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  );
}

export function UserMenu({ name, image, isAdmin }: { name: string; image: string | null; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Hesap"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="glass glass-thin grid size-11 place-items-center rounded-full"
      >
        <Avatar name={name} image={image} size={34} />
      </button>
      {/* absolute! : .glass kendi "position: relative" kuralıyla Tailwind'in absolute'unu eziyordu. */}
      {open && (
        <div className="glass glass-dense absolute! top-13 right-0 z-50 w-56 rounded-3xl p-2">
          <p className="truncate px-3 pt-2 pb-1 text-sm font-semibold">{name}</p>
          <Link href="/profil" onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-2.5 text-sm text-ink-soft hover:bg-white/15">
            Profil
          </Link>
          {isAdmin && (
            <Link href="/admin" onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-2.5 text-sm text-ink-soft hover:bg-white/15">
              Yönetim
            </Link>
          )}
          <button
            type="button"
            className="w-full rounded-2xl px-3 py-2.5 text-left text-sm text-ink-soft hover:bg-white/15"
            onClick={async () => {
              await authClient.signOut();
              setOpen(false);
              router.refresh();
            }}
          >
            Çıkış yap
          </button>
        </div>
      )}
    </div>
  );
}

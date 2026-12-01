"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAccount, setUsername } from "@/app/account-actions";
import { authClient } from "@/lib/auth-client";

export function UsernameForm({ current }: { current: string | null }) {
  const [value, setValue] = useState(current ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const changed = value.trim() !== (current ?? "");

  return (
    <form
      className="mt-4"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const res = await setUsername(value);
          setMsg(res.ok ? { ok: true, text: "Kaydedildi." } : { ok: false, text: res.error });
        });
      }}
    >
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="ör. yusuf.enes"
          aria-label="Kullanıcı adı"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          className="field min-w-0 flex-1 text-base"
        />
        <button type="submit" disabled={pending || !changed || value.trim().length < 3} className="btn btn-accent shrink-0">
          {pending ? "…" : "Kaydet"}
        </button>
      </div>
      <p className={`mt-2 text-sm ${msg && !msg.ok ? "text-accent" : "text-ink-faint"}`} role={msg ? "status" : undefined}>
        {msg ? msg.text : "3–20 karakter: harf, rakam, alt çizgi ve nokta."}
      </p>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
      className="btn glass glass-thin"
    >
      Çıkış yap
    </button>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 text-sm font-semibold text-accent">
        Hesabımı kalıcı olarak sil
      </button>
    );
  }

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await deleteAccount(confirm);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.push("/");
          router.refresh();
        });
      }}
    >
      <label className="block text-sm text-ink-soft">
        Onaylamak için <b className="text-ink">SİL</b> yaz:
        <input
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          className="field mt-2 text-base"
        />
      </label>
      {error && <p className="text-sm text-accent">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn glass-thin flex-1" style={{ background: "rgb(255 255 255 / 0.12)" }}>
          Vazgeç
        </button>
        <button
          type="submit"
          disabled={pending || !["SİL", "SIL"].includes(confirm.trim().toLocaleUpperCase("tr-TR"))}
          className="btn flex-[2] text-white"
          style={{ background: "#c8321e" }}
        >
          {pending ? "Siliniyor…" : "Hesabımı sil"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useEffect } from "react";

const KEY = "yurt-cihaz";

function deviceId(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
    const id = crypto.randomUUID().replaceAll("-", "");
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    // Depolama kapalıysa (gizli sekme vb.) bu açılışa özel kimlik.
    return crypto.randomUUID().replaceAll("-", "");
  }
}

/**
 * Her tam sayfa açılışında cihaz kimliğini gönderir; sunucu günde bir kez sayar.
 * Giriş yapılmışsa sunucu bu cihazı hesaba bağlar (aynı hesap = tek kişi).
 */
export function VisitBeacon() {
  useEffect(() => {
    const body = JSON.stringify({ d: deviceId() });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/visit", blob)) {
      fetch("/api/visit", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(
        () => undefined,
      );
    }
  }, []);
  return null;
}

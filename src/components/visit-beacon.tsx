"use client";

import { useEffect } from "react";
import { todayIso } from "@/lib/menu";

/** Sekme başına günde bir kez ziyaret sinyali gönderir (çerez yok; sunucu IP saklamaz). */
export function VisitBeacon() {
  useEffect(() => {
    const key = `ziyaret:${todayIso()}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Gizli sekme vb.: yine de bir kez gönder.
    }
    if (!navigator.sendBeacon?.("/api/visit")) {
      fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => undefined);
    }
  }, []);
  return null;
}

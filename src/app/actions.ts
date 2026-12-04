"use server";

import { refresh } from "next/cache";
import * as svc from "@/lib/services";

// Site için ince sarmalayıcılar: kurallar src/lib/services.ts'te, burada yalnızca sayfa yenilenir.
async function withRefresh<T extends { ok: boolean }>(p: Promise<T>): Promise<T> {
  const res = await p;
  if (res.ok) refresh();
  return res;
}

export async function addComment(date: string, meal: string, text: string) {
  return withRefresh(svc.addComment(date, meal, text));
}

export async function deleteComment(id: string) {
  return withRefresh(svc.deleteComment(id));
}

export async function rateMeal(date: string, meal: string, value: number) {
  return withRefresh(svc.rateMeal(date, meal, value));
}

export async function saveMenu(input: unknown) {
  return withRefresh(svc.saveMenu(input));
}

"use server";

import { refresh } from "next/cache";
import * as svc from "@/lib/account-service";

// Site için ince sarmalayıcılar: kurallar src/lib/account-service.ts'te.
async function withRefresh<T extends { ok: boolean }>(p: Promise<T>): Promise<T> {
  const res = await p;
  if (res.ok) refresh();
  return res;
}

export async function setUsername(raw: string) {
  return withRefresh(svc.setUsername(raw));
}

export async function deleteAccount(confirm: string) {
  return withRefresh(svc.deleteAccount(confirm));
}

export async function setBanned(userId: string, banned: boolean) {
  return withRefresh(svc.setBanned(userId, banned));
}

export async function deleteUserComments(userId: string) {
  return withRefresh(svc.deleteUserComments(userId));
}

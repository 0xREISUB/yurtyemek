import "server-only";
import { getCurrentUser, type CurrentUser } from "./auth";

// Mobil API (/api/v1) için ortak yardımcılar. Kimlik: "Authorization: Bearer <token>"
// (better-auth bearer eklentisi) ya da sitenin oturum çerezi.

export type ApiError = { ok: false; error: string };

export function ok<T extends object>(data: T, status = 200) {
  return Response.json({ ok: true, ...data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(error: string, status = 400) {
  return Response.json({ ok: false, error } satisfies ApiError, { status, headers: { "Cache-Control": "no-store" } });
}

/** Servis sonucunu HTTP cevabına çevirir; hata mesajına göre uygun durum kodunu seçer. */
export function fromResult<T extends { ok: boolean; error?: string }>(res: T, okStatus = 200) {
  if (res.ok) {
    const { ok: _ok, ...rest } = res;
    void _ok;
    return ok(rest as object, okStatus);
  }
  const msg = res.error ?? "İşlem yapılamadı.";
  const status = /giriş yap/i.test(msg)
    ? 401
    : /kapatıldı|yetkin/i.test(msg)
      ? 403
      : /bulunamadı/i.test(msg)
        ? 404
        : /yavaş|en fazla|yoğun|saatte|günde/i.test(msg)
          ? 429
          : 400;
  return fail(msg, status);
}

/** Giriş zorunlu uçlar için: kullanıcı ya da hazır 401 cevabı. */
export async function requireUser(): Promise<{ user: CurrentUser } | { response: Response }> {
  const user = await getCurrentUser();
  if (!user) return { response: fail("Giriş yapmalısın.", 401) };
  return { user };
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

export function publicUser(u: CurrentUser) {
  return {
    id: u.id,
    name: u.name,
    googleName: u.googleName,
    username: u.username,
    image: u.image,
    isAdmin: u.isAdmin,
    isBanned: u.isBanned,
  };
}

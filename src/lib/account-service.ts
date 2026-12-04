import "server-only";
// Profil ve yönetim kuralları. Site (server actions) ve mobil API (/api/v1) aynı kuralları kullanır.

import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { badUsernameReason } from "@/lib/abuse";
import { auth, authUsers, getCurrentUser, isAdminEmail } from "@/lib/auth";
import { comments, db, ensureIndexes, menuHistory, menus, ratings, uploads } from "@/lib/db";
import { forgetUserVisits } from "@/lib/visits";

export type Result = { ok: true } | { ok: false; error: string };

const USERNAME_RE = /^[a-zA-Z0-9çğıöşüÇĞİÖŞÜ_.]{3,20}$/;

/** Kullanıcı adını belirler; eski yorumlarda ve eklediği listelerde görünen adı da günceller. */
export async function setUsername(raw: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Giriş yapmalısın." };

  const username = raw.trim();
  if (!USERNAME_RE.test(username)) {
    return { ok: false, error: "3–20 karakter olmalı; yalnızca harf, rakam, alt çizgi ve nokta kullanılabilir." };
  }
  if (/^[._]|[._]$|\.\./.test(username)) return { ok: false, error: "Nokta ya da alt çizgiyle başlayıp bitemez." };
  const bad = badUsernameReason(username);
  if (bad) return { ok: false, error: `Bu kullanıcı adı kullanılamaz. ${bad}` };
  if (/^(admin|yonetici|yönetici|moderator|destek|yurt|resmi)/i.test(username) && !user.isAdmin) {
    return { ok: false, error: "Bu kullanıcı adı ayrılmış." };
  }

  await ensureIndexes();
  const usernameLower = username.toLocaleLowerCase("tr-TR");
  const _id = new ObjectId(user.id);
  const taken = await authUsers().findOne({ usernameLower, _id: { $ne: _id } }, { projection: { _id: 1 } });
  if (taken) return { ok: false, error: "Bu kullanıcı adı alınmış." };

  try {
    await authUsers().updateOne({ _id }, { $set: { username, usernameLower } });
  } catch {
    return { ok: false, error: "Bu kullanıcı adı alınmış." };
  }
  await Promise.all([
    comments().updateMany({ userId: user.id }, { $set: { userName: username } }),
    menus().updateMany({ updatedBy: user.id }, { $set: { updatedByName: username } }),
    uploads().updateMany({ userId: user.id }, { $set: { userName: username } }),
  ]);
  return { ok: true };
}

/**
 * Hesabı kalıcı olarak siler: kullanıcı, oturumlar, Google bağlantısı, yorumlar, puanlar ve
 * yüklenen fotoğraflar. Yayınladığı menüler topluluğun ortak verisi olduğundan kalır, adı kaldırılır.
 */
export async function deleteAccount(confirm: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Giriş yapmalısın." };
  if (!["SİL", "SIL"].includes(confirm.trim().toLocaleUpperCase("tr-TR"))) return { ok: false, error: "Onaylamak için SİL yaz." };

  const hdrs = await headers();
  // Önce oturumu kapat ki çerezler temizlensin.
  await auth.api.signOut({ headers: hdrs }).catch(() => undefined);

  const _id = new ObjectId(user.id);
  await Promise.all([
    comments().deleteMany({ userId: user.id }),
    ratings().deleteMany({ userId: user.id }),
    uploads().deleteMany({ userId: user.id }),
    menus().updateMany({ updatedBy: user.id }, { $set: { updatedBy: "silinmis", updatedByName: null } }),
    menuHistory().updateMany({ updatedBy: user.id }, { $set: { updatedBy: "silinmis", updatedByName: null } }),
    menuHistory().updateMany({ replacedBy: user.id }, { $set: { replacedBy: "silinmis" } }),
    db.collection("session").deleteMany({ userId: _id }),
    db.collection("account").deleteMany({ userId: _id }),
    forgetUserVisits(user.id),
  ]);
  await authUsers().deleteOne({ _id });
  return { ok: true };
}

/** Yönetici: kullanıcıyı engeller ya da engelini kaldırır. Yöneticiler engellenemez. */
export async function setBanned(userId: string, banned: boolean): Promise<Result> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return { ok: false, error: "Yetkin yok." };
  if (!ObjectId.isValid(userId)) return { ok: false, error: "Kullanıcı bulunamadı." };
  if (userId === admin.id) return { ok: false, error: "Kendini engelleyemezsin." };

  const target = await authUsers().findOne({ _id: new ObjectId(userId) }, { projection: { email: 1 } });
  if (!target) return { ok: false, error: "Kullanıcı bulunamadı." };
  if (isAdminEmail(target.email)) return { ok: false, error: "Yöneticiler engellenemez." };

  await authUsers().updateOne({ _id: target._id }, { $set: { banned } });
  return { ok: true };
}

/** Yönetici: engellenen kullanıcının bütün yorumlarını siler. */
export async function deleteUserComments(userId: string): Promise<Result & { deleted?: number }> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return { ok: false, error: "Yetkin yok." };
  if (!ObjectId.isValid(userId)) return { ok: false, error: "Kullanıcı bulunamadı." };
  const res = await comments().deleteMany({ userId });
  return { ok: true, deleted: res.deletedCount };
}

import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { isBannedEmail } from "./abuse";
import { db } from "./db";

export const auth = betterAuth({
  database: mongodbAdapter(db),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 60, // 60 gün
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  plugins: [nextCookies()],
});

export type CurrentUser = {
  id: string;
  /** Görünen ad: kullanıcı adı varsa o, yoksa Google'daki ad. */
  name: string;
  googleName: string;
  email: string;
  username: string | null;
  image: string | null;
  isAdmin: boolean;
  /** Yönetici tarafından ya da BANNED_EMAILS ile engellenen hesaplar okuyabilir ama yükleme, yorum ve puan veremez. */
  isBanned: boolean;
};

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

/** Uygulamanın user belgesine eklediği alanlar (better-auth bunlara dokunmaz). */
export type UserExtras = { username?: string; usernameLower?: string; banned?: boolean };

export const authUsers = () => db.collection<{ _id: ObjectId; name: string; email: string; image?: string | null; createdAt: Date } & UserExtras>("user");

export function isAdminEmail(email: string): boolean {
  return adminEmails.includes(email.toLowerCase());
}

/**
 * Oturumdaki kullanıcıyı döner; giriş yoksa null. Suspense içinde çağrılmalı.
 * Kullanıcı adı ve yasak bilgisi her istekte veritabanından okunur: yasak anında işlesin,
 * silinen hesabın çerezde önbelleklenmiş oturumu da hemen geçersiz olsun.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { user } = session;
  if (!ObjectId.isValid(user.id)) return null;
  const doc = await authUsers().findOne(
    { _id: new ObjectId(user.id) },
    { projection: { username: 1, banned: 1 } },
  );
  if (!doc) return null;
  return {
    id: user.id,
    name: doc.username || user.name || "Öğrenci",
    googleName: user.name || "",
    email: user.email,
    username: doc.username ?? null,
    image: user.image ?? null,
    isAdmin: isAdminEmail(user.email),
    isBanned: doc.banned === true || isBannedEmail(user.email),
  };
}

import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminStats } from "@/components/admin-stats";
import { AdminUserList, type AdminUserRow } from "@/components/admin-users";
import { Header } from "@/components/header";
import { authUsers, getCurrentUser, isAdminEmail } from "@/lib/auth";
import { comments, uploads } from "@/lib/db";
import { getVisitStats } from "@/lib/visits";

export const metadata = { title: "Yönetim", robots: { index: false } };

export default function Page() {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)] lg:max-w-3xl">
      <Header />
      <h1 className="pt-3 pb-5 font-display text-[clamp(2.4rem,11vw,3.8rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
        Yönetim
      </h1>
      <Suspense fallback={<div className="skeleton h-96 w-full rounded-[2.2rem]!" />}>
        <Users />
      </Suspense>
    </main>
  );
}

async function countBy(coll: ReturnType<typeof comments> | ReturnType<typeof uploads>, match: object) {
  const rows = await coll
    .aggregate<{ _id: string; n: number }>([{ $match: match }, { $group: { _id: "$userId", n: { $sum: 1 } } }])
    .toArray();
  return new Map(rows.map((r) => [r._id, r.n]));
}

/** Son 24 saatte "yemek listesi değil" diye reddedilen yüklemeler. */
function recentStrikes() {
  return countBy(uploads(), { notMenu: true, createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
}

async function Users() {
  const me = await getCurrentUser();
  if (!me?.isAdmin) notFound();

  const [users, commentCounts, publishCounts, strikeCounts, visitStats] = await Promise.all([
    authUsers()
      .find({}, { projection: { name: 1, email: 1, image: 1, username: 1, banned: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(2000)
      .toArray(),
    countBy(comments(), {}),
    countBy(uploads(), { status: "applied" }),
    recentStrikes(),
    getVisitStats(),
  ]);

  const rows: AdminUserRow[] = users.map((u) => {
    const id = u._id.toHexString();
    return {
      id,
      name: u.name,
      username: u.username ?? null,
      email: u.email,
      image: u.image ?? null,
      createdAt: u.createdAt.toISOString(),
      banned: u.banned === true,
      isAdmin: isAdminEmail(u.email),
      isMe: id === me.id,
      comments: commentCounts.get(id) ?? 0,
      published: publishCounts.get(id) ?? 0,
      // Yöneticiler yükleme cezasından muaf; testleri onları "şüpheli" göstermesin.
      strikes: isAdminEmail(u.email) ? 0 : (strikeCounts.get(id) ?? 0),
    };
  });

  return (
    <div className="space-y-5">
      <AdminStats stats={visitStats} users={users.length} />
      <AdminUserList rows={rows} />
    </div>
  );
}

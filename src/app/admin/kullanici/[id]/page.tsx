import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { Suspense } from "react";
import { AdminCommentList, type AdminComment } from "@/components/admin-comments";
import { Avatar } from "@/components/auth-buttons";
import { Header } from "@/components/header";
import { authUsers, getCurrentUser } from "@/lib/auth";
import { comments } from "@/lib/db";

export const metadata = { title: "Kullanıcının yorumları", robots: { index: false } };

export default function Page({ params }: PageProps<"/admin/kullanici/[id]">) {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)] lg:max-w-3xl">
      <Header />
      <Link href="/admin" className="inline-block pt-2 text-sm font-semibold text-ink-soft">
        ‹ Yönetim
      </Link>
      <Suspense fallback={<div className="skeleton mt-4 h-96 w-full rounded-[2.2rem]!" />}>
        <UserComments params={params} />
      </Suspense>
    </main>
  );
}

async function UserComments({ params }: { params: PageProps<"/admin/kullanici/[id]">["params"] }) {
  const [{ id }, me] = await Promise.all([params, getCurrentUser()]);
  if (!me?.isAdmin || !ObjectId.isValid(id)) notFound();

  const [user, docs] = await Promise.all([
    authUsers().findOne({ _id: new ObjectId(id) }, { projection: { name: 1, email: 1, image: 1, username: 1, banned: 1 } }),
    comments().find({ userId: id }).sort({ createdAt: -1 }).limit(1000).toArray(),
  ]);
  if (!user) notFound();

  const items: AdminComment[] = docs.map((c) => ({
    id: c._id.toHexString(),
    date: c.date,
    meal: c.meal,
    text: c.text,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <>
      <div className="flex items-center gap-4 pt-3 pb-5">
        <Avatar name={user.username ?? user.name} image={user.image ?? null} size={56} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[clamp(1.8rem,8vw,2.6rem)] leading-tight font-extrabold tracking-[-0.03em]">
            {user.username ?? user.name}
          </h1>
          <p className="truncate text-sm text-ink-soft">
            {user.username ? `${user.name} · ` : ""}
            {user.email}
          </p>
          {user.banned && <p className="text-sm font-semibold text-accent">Engelli</p>}
        </div>
      </div>
      <AdminCommentList userId={id} items={items} />
    </>
  );
}

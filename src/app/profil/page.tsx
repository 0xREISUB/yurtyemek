import Link from "next/link";
import { Suspense } from "react";
import { Avatar, SignInButton } from "@/components/auth-buttons";
import { Header } from "@/components/header";
import { DeleteAccount, SignOutButton, UsernameForm } from "@/components/profile-forms";
import { getCurrentUser } from "@/lib/auth";
import { comments, uploads } from "@/lib/db";

export const metadata = { title: "Profil" };

export default function Page() {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <Header />
      <h1 className="pt-3 pb-5 font-display text-[clamp(2.4rem,11vw,3.8rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
        Profil
      </h1>
      <Suspense fallback={<div className="skeleton h-72 w-full rounded-[2.2rem]!" />}>
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="glass glass-sheen rounded-[2.2rem] px-6 py-9 text-center">
        <div className="relative z-10">
          <p className="font-display text-2xl font-bold tracking-tight">Önce giriş yap</p>
          <SignInButton label="Google ile giriş yap" className="mt-6" />
        </div>
      </div>
    );
  }

  const [commentCount, publishCount] = await Promise.all([
    comments().countDocuments({ userId: user.id }),
    uploads().countDocuments({ userId: user.id, status: "applied" }),
  ]);

  return (
    <div className="space-y-4">
      <section className="glass glass-sheen rounded-[2rem] p-5">
        <div className="relative z-10 flex items-center gap-4">
          <Avatar name={user.name} image={user.image} size={60} />
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-bold tracking-tight">{user.name}</p>
            <p className="truncate text-sm text-ink-soft">{user.email}</p>
            <p className="mt-1 text-sm text-ink-faint">
              {commentCount} yorum · {publishCount} liste
            </p>
          </div>
        </div>
        {user.isBanned && (
          <p className="relative z-10 mt-4 text-sm text-accent">
            Hesabın kurallara aykırı kullanım nedeniyle yorum, puan ve liste eklemeye kapatıldı.
          </p>
        )}
      </section>

      <section className="glass glass-sheen rounded-[2rem] p-5">
        <div className="relative z-10">
          <h2 className="font-display text-xl font-bold tracking-tight">Kullanıcı adı</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Yorumlarında ve eklediğin listelerde Google adın yerine bu görünür.
          </p>
          <UsernameForm current={user.username} />
        </div>
      </section>

      {user.isAdmin && (
        <Link href="/admin" className="glass glass-sheen block rounded-[2rem] p-5">
          <span className="relative z-10 flex items-center justify-between gap-3">
            <span>
              <span className="block font-display text-xl font-bold tracking-tight">Yönetim</span>
              <span className="text-sm text-ink-soft">Kullanıcıları listele, engelle.</span>
            </span>
            <span aria-hidden className="text-2xl text-ink-soft">›</span>
          </span>
        </Link>
      )}

      <div className="flex justify-center pt-1">
        <SignOutButton />
      </div>

      <section className="glass rounded-[2rem] p-5">
        <div className="relative z-10">
          <h2 className="font-display text-xl font-bold tracking-tight">Hesabı sil</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Hesabın, bütün yorumların, puanların ve yüklediğin fotoğraflar kalıcı olarak silinir. Yayınladığın
            menüler herkesin kullandığı listeler olduğu için kalır, ama adın kaldırılır. Bu işlem geri alınamaz.
          </p>
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}

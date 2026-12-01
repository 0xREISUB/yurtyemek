import { Suspense } from "react";
import { SignInButton } from "@/components/auth-buttons";
import { Header } from "@/components/header";
import { UploadFlow } from "@/components/upload-flow";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Liste ekle" };

export default function Page() {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <Header />
      <div className="pt-3 pb-5">
        <h1 className="font-display text-[clamp(2.4rem,11vw,3.8rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
          Liste ekle
        </h1>
        <p className="mt-2 max-w-[38ch] text-ink-soft">
          Yemekhanedeki haftalık listenin fotoğrafını çek. Günler otomatik ayrılır, sen kontrol edip yayınlarsın.
        </p>
      </div>
      <Suspense fallback={<div className="skeleton h-72 w-full rounded-[2.2rem]!" />}>
        <Gate />
      </Suspense>
    </main>
  );
}

async function Gate() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="glass glass-sheen rounded-[2.2rem] px-6 py-9 text-center">
        <div className="relative z-10">
          <p className="font-display text-2xl font-bold tracking-tight">Önce giriş yap</p>
          <p className="mx-auto mt-2 max-w-[30ch] text-ink-soft">Liste ekleyenleri tanıyabilmek için Google hesabınla giriş yapman gerekiyor.</p>
          <SignInButton label="Google ile giriş yap" className="mt-6" />
        </div>
      </div>
    );
  }
  if (user.isBanned) {
    return (
      <div className="glass glass-sheen rounded-[2.2rem] px-6 py-9 text-center">
        <div className="relative z-10">
          <p className="font-display text-2xl font-bold tracking-tight">Liste ekleyemezsin</p>
          <p className="mx-auto mt-2 max-w-[32ch] text-ink-soft">Hesabın kurallara aykırı kullanım nedeniyle liste eklemeye kapatıldı.</p>
        </div>
      </div>
    );
  }
  return <UploadFlow />;
}

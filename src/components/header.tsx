import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { SignInButton, UserMenu } from "./auth-buttons";

export function Header() {
  return (
    <header className="flex items-center justify-between gap-4 py-3">
      <Link href="/" className="font-display text-[1.2rem] font-bold tracking-tight">
        Yurtta ne var?
      </Link>
      <Suspense fallback={<span className="skeleton size-11 rounded-full!" />}>
        <UserSlot />
      </Suspense>
    </header>
  );
}

async function UserSlot() {
  const user = await getCurrentUser();
  if (!user) return <SignInButton />;
  return <UserMenu name={user.name} image={user.image} isAdmin={user.isAdmin} />;
}

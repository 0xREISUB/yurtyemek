"use client";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export function signInWithGoogle(callbackURL?: string) {
  return authClient.signIn.social({
    provider: "google",
    callbackURL: callbackURL ?? window.location.pathname + window.location.search,
  });
}

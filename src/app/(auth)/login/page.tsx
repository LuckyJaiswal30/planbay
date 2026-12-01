import type { Metadata } from "next";
import { SignInForm, type Notice } from "@/features/auth/forms";
import { OAUTH_PROVIDERS } from "@/lib/oauth";
import { authSettings } from "@/server/auth-settings";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Notice[] = ["reauth", "idle", "deleted"];

export default async function SignInPage({ searchParams }: PageProps<"/login">) {
  const { next, notice, error } = await searchParams;
  const settings = await authSettings();
  return (
    <SignInForm
      next={typeof next === "string" ? next : undefined}
      notice={NOTICES.find((n) => n === notice)}
      error={typeof error === "string" ? error.slice(0, 200) : undefined}
      providers={OAUTH_PROVIDERS.filter((p) => settings.external?.[p] === true)}
      passkeys={settings.passkeys_enabled === true}
    />
  );
}

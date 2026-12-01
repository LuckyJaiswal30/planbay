import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/forms";
import { OAUTH_PROVIDERS } from "@/lib/oauth";
import { authSettings } from "@/server/auth-settings";

export const metadata: Metadata = { title: "Create your workspace" };

export default async function SignUpPage() {
  const settings = await authSettings();
  return <SignUpForm providers={OAUTH_PROVIDERS.filter((p) => settings.external?.[p] === true)} />;
}

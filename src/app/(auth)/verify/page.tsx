import type { Metadata } from "next";
import { VerifyForm } from "@/features/auth/verify-form";
import { safeNext } from "@/server/proxy/routes";

export const metadata: Metadata = { title: "Two-step check" };

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const { next } = await searchParams;
  return <VerifyForm next={safeNext(typeof next === "string" ? next : null)} />;
}

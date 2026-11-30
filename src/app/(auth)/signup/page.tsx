import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Create your workspace" };

export default function SignUpPage() {
  return <SignUpForm />;
}

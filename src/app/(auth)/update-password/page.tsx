import type { Metadata } from "next";
import { NewPasswordForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Choose a new password" };

export default function UpdatePasswordPage() {
  return <NewPasswordForm />;
}

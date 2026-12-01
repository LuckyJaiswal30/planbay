import type { Metadata } from "next";
import { HelpView } from "@/features/help/help-view";
import { serverEnv } from "@/server/env";

export const metadata: Metadata = { title: "Help" };

export default function HelpPage() {
  return <HelpView contact={serverEnv().CONTACT_EMAIL} />;
}

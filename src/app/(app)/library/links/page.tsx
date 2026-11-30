import type { Metadata } from "next";
import { LinksView } from "@/features/library/links-view";

export const metadata: Metadata = { title: "Links" };

export default function LinksPage() {
  return <LinksView />;
}

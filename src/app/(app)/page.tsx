"use client";

import { PageHeader } from "@/components/ui/card";
import { useWorkspace } from "@/features/workspace/store";
import { greeting } from "@/lib/dates";
import { firstName } from "@/lib/names";

export default function OverviewPage() {
  const { ws } = useWorkspace();
  const name = firstName(ws.profile.full_name);
  return <PageHeader title={name ? `${greeting()}, ${name}` : greeting()} sub="Your week at a glance." />;
}

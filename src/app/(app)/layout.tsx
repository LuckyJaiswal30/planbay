import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BrowserOnly, Shell, ShellSkeleton } from "@/features/shell/shell";
import { WorkspaceProvider } from "@/features/workspace/store";
import { addDays, today } from "@/lib/dates";
import { requireMember } from "@/server/session";
import { loadWorkspace } from "@/server/workspace";

/** Workspaces are private, so search engines are asked not to index them. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Workspace>{children}</Workspace>
    </Suspense>
  );
}

/** Loads the member's workspace on the server: everything they own, plus time blocks from about three months back to four ahead. */
async function Workspace({ children }: { children: React.ReactNode }) {
  await connection();
  const { userId, email } = await requireMember();
  const now = today();
  const range = { from: addDays(now, -100), to: addDays(now, 120) };
  const workspace = await loadWorkspace(range);
  return (
    <WorkspaceProvider initial={workspace} account={{ id: userId, email }} range={range}>
      <Suspense fallback={<ShellSkeleton />}>
        <BrowserOnly>
          <Shell>{children}</Shell>
        </BrowserOnly>
      </Suspense>
    </WorkspaceProvider>
  );
}

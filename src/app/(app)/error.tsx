"use client";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";

export default function WorkspaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Empty icon="flag" title="This page hit a problem">
      <p>{error.digest ? `Reference ${error.digest}. ` : ""}Your saved work is safe. Try again, or reload the page.</p>
      <Button variant="primary" onClick={reset}>
        Try again
      </Button>
    </Empty>
  );
}

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "80dvh", padding: 20 }}>
      <Empty icon="search" title="There's nothing here">
        <p>The page may have moved, or the link has a typo.</p>
        <Link href="/" className={buttonClass({ variant: "primary" })}>
          Go to Shipdeck
        </Link>
      </Empty>
    </main>
  );
}

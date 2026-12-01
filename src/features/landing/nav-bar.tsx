"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClass } from "@/components/ui/button";
import styles from "./landing.module.css";

const LINKS = [
  ["features", "Features"],
  ["how", "How it works"],
  ["compare", "Why Shipdeck"],
  ["faq", "FAQ"],
] as const;

/** A floating glass pill that always stays in view. A soft highlight slides to the section you're reading. */
export function NavBar() {
  const nav = useRef<HTMLElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id === "top" ? null : e.target.id)), {
      rootMargin: "-45% 0px -50% 0px",
    });
    ["top", ...LINKS.map(([id]) => id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const place = () => {
      const link = active ? nav.current?.querySelector<HTMLElement>(`[href="#${active}"]`) : null;
      const el = glow.current;
      if (!el) return;
      if (link) Object.assign(el.style, { transform: `translateX(${link.offsetLeft}px)`, width: `${link.offsetWidth}px` });
      el.style.opacity = link ? "1" : "0";
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [active]);

  return (
    <header className={styles.nav}>
      <div className={`${styles.navInner} glass`}>
        <Link href="/" className={styles.brand}>
          <BrandMark size={20} />
          Shipdeck
        </Link>
        <nav ref={nav} aria-label="Page" className={styles.links}>
          <span ref={glow} className={styles.glow} aria-hidden="true" />
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className={styles.navActions}>
          <Link href="/login" className={styles.signIn}>
            Sign in
          </Link>
          <Link href="/signup" className={buttonClass({ variant: "primary", size: "sm" })}>
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { readTheme, saveTheme } from "@/lib/theme";

type Connection = { saveData?: boolean; effectiveType?: string };

/** True when the visitor saves data or is on a slow link, so smooth scrolling is skipped. */
function lightMode() {
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  return !!c && (c.saveData === true || c.effectiveType === "slow-2g" || c.effectiveType === "2g");
}

/**
 * The landing page's behaviour, without an animation library: it follows the device's light or dark
 * setting (and hands back the saved choice when you leave), cards fade up the first time they scroll
 * into view, cards with .spot follow the pointer with a soft light, and Lenis smooths scrolling unless
 * the visitor prefers reduced motion or is on a slow connection.
 */
export function LandingMotion() {
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      document.documentElement.dataset.theme = media.matches ? "dark" : "light";
      document.documentElement.dataset.themeChoice = "system";
    };
    follow();
    media.addEventListener("change", follow);
    return () => {
      media.removeEventListener("change", follow);
      saveTheme(readTheme());
    };
  }, []);

  useEffect(() => {
    const spot = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".spot");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    addEventListener("pointermove", spot, { passive: true });
    return () => removeEventListener("pointermove", spot);
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          observer.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.88) return;
      el.classList.add("reveal");
      el.style.setProperty("--i", String(Number(el.dataset.reveal) || 0));
      observer.observe(el);
    });
    const lenis = lightMode() ? null : new Lenis({ lerp: 0.12, autoRaf: true, anchors: { offset: -96 } });
    return () => {
      observer.disconnect();
      lenis?.destroy();
    };
  }, []);

  return null;
}

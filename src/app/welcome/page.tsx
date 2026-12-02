import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { COMPARE, FAQ, HUB, PILLARS, STEPS } from "@/features/landing/content";
import { Hero } from "@/features/landing/hero";
import { LandingMotion } from "@/features/landing/landing-motion";
import styles from "@/features/landing/landing.module.css";
import { NavBar } from "@/features/landing/nav-bar";
import { FeatureTiles } from "@/features/landing/tiles";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import { serverEnv } from "@/server/env";

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

/** What search engines read about the site: the app itself, the website, and the FAQ shown on the page. */
function structuredData() {
  const url = `${siteUrl()}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${url}#website`, url, name: SITE_NAME, description: SITE_DESCRIPTION, inLanguage: "en" },
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: SITE_NAME,
        alternateName: SITE_TITLE,
        url,
        description: SITE_DESCRIPTION,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Any, in a web browser",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: ["Weekly planner with focus blocks", "Tasks and projects", "Calendar", "Notes, links and encrypted files", "Weekly reports", "GitHub automation"],
      },
      { "@type": "FAQPage", mainEntity: FAQ.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
    ],
  };
}

/** The public landing page, shown at / to visitors who aren't signed in. It always follows the device's light or dark setting. */
export default async function LandingPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const contact = serverEnv().CONTACT_EMAIL;
  return (
    <div className={styles.landing}>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript(true) }} />
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }} />
      <LandingMotion />
      <NavBar />
      <main>
        <Hero />

        <section id="what" className={styles.section} aria-labelledby="what-title">
          <div className={`${styles.head} ${styles.center}`} data-reveal>
            <h2 id="what-title">One plan, from Monday to shipped</h2>
            <p>Planbay brings your week into one place and keeps it honest, so you spend less time managing work and more time doing it.</p>
          </div>
          <ol className={styles.pillars}>
            {PILLARS.map((p, i) => (
              <li key={p.title} className={`${styles.pillar} spot`} data-reveal={i}>
                <span>
                  <Icon name={p.icon} size={20} />
                </span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className={styles.section} aria-labelledby="features-title">
          <div className={styles.head} data-reveal>
            <h2 id="features-title">Everything a week needs</h2>
            <p>Each tile is a small working piece of Planbay. Drag the blocks in the planner to try it.</p>
          </div>
          <FeatureTiles />
        </section>

        <section className={styles.section} aria-labelledby="hub-title">
          <div className={`${styles.head} ${styles.center}`} data-reveal>
            <h2 id="hub-title">Everything is connected</h2>
            <p>A merged pull request moves its task, the task becomes a focus block, and the block becomes this week&apos;s report.</p>
          </div>
          <div className={styles.hub} aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              {HUB.map((n, i) => {
                const d = `M ${n.x} ${n.y} Q ${(n.x + 50) / 2} ${n.y < 50 ? 50 : 70} 50 55`;
                return (
                  <g key={n.label}>
                    <path d={d} className={styles.path} pathLength={100} />
                    <path d={d} className={styles.beam} pathLength={100} style={{ animationDelay: `${i * 0.45}s` }} />
                  </g>
                );
              })}
            </svg>
            <div className={styles.hubCore}>
              <BrandMark size={28} />
              <b>Planbay</b>
            </div>
            {HUB.map((n) => (
              <span key={n.label} className={`${styles.node} glass`} style={{ left: `${n.x}%`, top: `${n.y}%` }}>
                <Icon name={n.icon} size={16} />
                {n.label}
              </span>
            ))}
          </div>
        </section>

        <section id="how" className={styles.section} aria-labelledby="how-title">
          <div className={styles.head} data-reveal>
            <h2 id="how-title">Up and running in three steps</h2>
            <p>No card and no setup call. Load a sample week first if you want to look around.</p>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={`${styles.step} spot`} data-reveal={i}>
                <span className={styles.stepNum}>{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="compare" className={styles.section} aria-labelledby="compare-title">
          <div className={styles.head} data-reveal>
            <h2 id="compare-title">Why Planbay is better</h2>
            <p>Most tools hold your work. Planbay also keeps the plan up to date while you do it.</p>
          </div>
          <div className={styles.compare}>
            <div className={`${styles.column} ${styles.old}`} data-reveal>
              <h3>The usual way</h3>
              <ul>
                {COMPARE.map(([usual]) => (
                  <li key={usual}>
                    <Icon name="x" size={16} />
                    {usual}
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${styles.column} ${styles.better} spot`} data-reveal="1">
              <h3>
                <BrandMark size={18} />
                With Planbay
              </h3>
              <ul>
                {COMPARE.map(([, better]) => (
                  <li key={better}>
                    <Icon name="check" size={16} />
                    {better}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" className={`${styles.section} ${styles.faqLayout}`} aria-labelledby="faq-title">
          <div className={styles.head} data-reveal>
            <h2 id="faq-title">Questions, answered</h2>
            <p>
              What it costs, who it&apos;s for and how your data is kept.
              {contact && (
                <>
                  {" "}
                  Something else? Write to <a href={`mailto:${contact}`}>{contact}</a>.
                </>
              )}
            </p>
          </div>
          <div className={styles.faq}>
            {FAQ.map(([question, answer]) => (
              <details key={question} data-reveal>
                <summary>
                  {question}
                  <Icon name="plus" size={18} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="start" className={styles.section} aria-labelledby="start-title">
          <div className={styles.cta} data-reveal>
            <h2 id="start-title">Your week is waiting</h2>
            <p>Create your free workspace in a minute. It&apos;s private to you, and it works on your phone too.</p>
            <div className={styles.actions}>
              <Link href="/signup" className={buttonClass({ variant: "primary", size: "lg" }, styles.light)}>
                Get started free
              </Link>
              <Link href="/login" className={buttonClass({ variant: "ghost", size: "lg" }, styles.onDark)}>
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.foot}>
        <div>
          <span className={styles.brand}>
            <BrandMark size={18} />
            Planbay
          </span>
          <p>A free workspace for planning, focus and shipping.</p>
        </div>
        <nav aria-label="Footer">
          <div>
            <b>Product</b>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#compare">Why Planbay</a>
          </div>
          <div>
            <b>Account</b>
            <Link href="/signup">Get started</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/forgot-password">Reset password</Link>
          </div>
          <div>
            <b>Legal</b>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            {contact && <a href={`mailto:${contact}`}>Contact</a>}
          </div>
        </nav>
        <small className={styles.copyright}>© {new Date().getFullYear()} Planbay</small>
      </footer>
    </div>
  );
}

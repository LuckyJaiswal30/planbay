/** The public address of the site, for absolute links in metadata, the sitemap and robots.txt. */
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const SITE_NAME = "Shipdeck";
export const SITE_DESCRIPTION = "A free workspace for developers: focus blocks that make room, tasks that GitHub moves for you, notes, files and an honest weekly report.";

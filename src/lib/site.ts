/** The public address of the site, for absolute links in metadata, the sitemap and robots.txt. */
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const SITE_NAME = "Planbay";
export const SITE_TITLE = "Planbay: free weekly planner for tasks, projects and focus";
export const SITE_DESCRIPTION =
  "Plan your week, run projects and tasks, protect focus time and keep notes and files in one free, private workspace, for developers and anyone with a busy week.";

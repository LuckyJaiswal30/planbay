import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Public pages can be indexed. Workspaces, account pages and the API never are. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/terms", "/signup", "/login"],
      disallow: ["/api/", "/auth/", "/verify", "/update-password", "/settings", "/planner", "/tasks", "/projects", "/calendar", "/library", "/people", "/reports", "/help"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}

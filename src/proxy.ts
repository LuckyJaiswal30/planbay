import type { NextRequest } from "next/server";
import { handleRequest } from "@/server/proxy/session";

export function proxy(request: NextRequest) {
  return handleRequest(request);
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|icon.svg|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|apple-icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};

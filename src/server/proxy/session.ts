import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { needsSecondStep } from "@/lib/two-step";
import { contentSecurityPolicy, createNonce } from "./csp";
import { decide, type Visitor } from "./routes";

const CACHE_HEADERS = ["cache-control", "expires", "pragma"];

/**
 * Runs before every page: refreshes the Supabase session cookie, gives the request a fresh CSP nonce,
 * and applies the route rules. Redirects and rewrites carry over any refreshed cookies so nobody is
 * signed out by accident.
 */
export async function handleRequest(request: NextRequest) {
  const nonce = createNonce();
  const csp = contentSecurityPolicy(nonce, new URL(SUPABASE_URL).origin, process.env.NODE_ENV === "development");

  const forwardedHeaders = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", csp);
    return headers;
  };

  let response = NextResponse.next({ request: { headers: forwardedHeaders() } });
  let cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: forwardedHeaders() } });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        cacheHeaders = headers;
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const visitor: Visitor = !claims ? "guest" : needsSecondStep(claims) ? "unverified" : "member";
  // Route rules are for page visits. Server actions post back to the page they were called from and check the
  // session themselves; redirecting one (say, the event logged right after the two-step check) breaks it.
  const visit = request.method === "GET" || request.method === "HEAD";
  const decision = visit ? decide(request.nextUrl.pathname, visitor, request.nextUrl.searchParams.get("next")) : ({ type: "next" } as const);

  if (decision.type === "rewrite") {
    const rewritten = NextResponse.rewrite(new URL(decision.to, request.url), { request: { headers: forwardedHeaders() } });
    response.cookies.getAll().forEach((cookie) => rewritten.cookies.set(cookie));
    response = rewritten;
  } else if (decision.type === "redirect") {
    const redirected = NextResponse.redirect(new URL(decision.to, request.url));
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie));
    response = redirected;
  }

  for (const [key, value] of Object.entries(cacheHeaders)) if (CACHE_HEADERS.includes(key.toLowerCase())) response.headers.set(key, value);
  response.headers.set("content-security-policy", csp);
  return response;
}

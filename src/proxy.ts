import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "platform.vn";

async function readSession(request: NextRequest) {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const envUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL || "";
  // Cookie Secure flag follows NEXTAUTH_URL, not the public https host.
  // Production currently has NEXTAUTH_URL=http://localhost:3000, so the cookie
  // is the non-secure name. Try both so a later URL fix does not log everyone out.
  const secureFromEnv = envUrl.startsWith("https://");
  const primary = await getToken({ req: request, secret, secureCookie: secureFromEnv });
  if (primary) return primary;
  return getToken({ req: request, secret, secureCookie: !secureFromEnv });
}

export async function proxy(request: NextRequest) {
  try {
    const { pathname, search } = request.nextUrl;
    const hostname = request.headers.get("host") || "";
    const currentHost = hostname.split(":")[0].toLowerCase();

    // 1. Multi-tenant Subdomain Routing
    if (
      currentHost !== "localhost" &&
      currentHost !== "127.0.0.1" &&
      currentHost !== ROOT_DOMAIN &&
      currentHost !== `www.${ROOT_DOMAIN}`
    ) {
      if (currentHost === `app.${ROOT_DOMAIN}`) {
        return NextResponse.rewrite(new URL(`/so${pathname}`, request.url));
      }
      if (currentHost.endsWith(`.${ROOT_DOMAIN}`)) {
        const tenantSlug = currentHost.replace(`.${ROOT_DOMAIN}`, "");
        return NextResponse.rewrite(
          new URL(`/storefront/${tenantSlug}${pathname === "/" ? "" : pathname}`, request.url)
        );
      }
    }

    const token = await readSession(request);
    const isLoggedIn = Boolean(token?.email || token?.sub);

    // Public routes that don't need authentication
    const isPublicRoute =
      pathname === "/" ||
      pathname.startsWith("/campaigns") ||
      pathname.startsWith("/products") ||
      pathname.startsWith("/storefront") ||
      pathname.startsWith("/cart") ||
      pathname.startsWith("/lookup") ||
      pathname.startsWith("/hoa-don") ||
      pathname.startsWith("/chung-tu") ||
      pathname.startsWith("/huong-dan") ||
      pathname.startsWith("/policy") ||
      pathname.startsWith("/gioi-thieu") ||
      pathname.startsWith("/blog") ||
      pathname.startsWith("/projects") ||
      pathname.startsWith("/payment-success") ||
      pathname.startsWith("/t/") ||
      (pathname.startsWith("/profile/") && !pathname.startsWith("/profile/edit")) ||
      pathname.startsWith("/users/search");

    // API routes that are public
    const isPublicApiRoute =
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/api/stats") ||
      pathname.startsWith("/api/projects") ||
      pathname.startsWith("/api/campaigns") ||
      pathname.startsWith("/api/lookup") ||
      pathname.startsWith("/api/users/search") ||
      pathname.startsWith("/api/stats/users") ||
      pathname.startsWith("/api/blog") ||
      pathname.startsWith("/api/shipping") ||
      pathname.startsWith("/api/v1/webhooks") ||
      pathname.startsWith("/api/v1/orders/split-checkout");

    // Auth routes
    const isAuthRoute =
      pathname.startsWith("/auth/login") ||
      pathname.startsWith("/auth/register") ||
      pathname.startsWith("/auth/forgot-password") ||
      pathname.startsWith("/auth/reset-password");

    // Already signed in: leave the login screen for the platform home.
    if (isLoggedIn && (pathname.startsWith("/auth/login") || pathname.startsWith("/auth/register"))) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    // Allow public API routes and auth routes
    if (isPublicApiRoute || isAuthRoute) {
      return NextResponse.next();
    }

    // Allow public routes
    if (isPublicRoute) {
      return NextResponse.next();
    }

    // Require authentication for protected routes
    if (!isLoggedIn) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  } catch (error) {
    console.error("Proxy error:", error);
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

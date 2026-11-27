import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./lib/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requiresSuperAdmin = pathname.startsWith("/super-admin");
  const requiresAdmin = pathname.startsWith("/admin");
  const requiresStaff = pathname.startsWith("/staff") && !pathname.startsWith("/staff-login");
  const requiresKitchen = pathname.startsWith("/kitchen");
  const requiresStatusPage =
    pathname.startsWith("/pending-approval") || pathname.startsWith("/suspended");

  if (
    !requiresSuperAdmin &&
    !requiresAdmin &&
    !requiresStaff &&
    !requiresKitchen &&
    !requiresStatusPage
  ) {
    return NextResponse.next();
  }

  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    const loginPath = requiresStaff || requiresKitchen ? "/staff-login" : "/login";
    return NextResponse.redirect(new URL(loginPath, request.url));
  }

  const payload = await verifySessionToken(rawToken);
  if (!payload) {
    const loginPath = requiresStaff || requiresKitchen ? "/staff-login" : "/login";
    const response = NextResponse.redirect(new URL(loginPath, request.url));
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }

  if (requiresSuperAdmin && payload.globalRole !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    requiresAdmin &&
    payload.restaurantRole !== "OWNER" &&
    payload.restaurantRole !== "MANAGER"
  ) {
    return NextResponse.redirect(
      new URL(
        payload.globalRole === "SUPER_ADMIN" ? "/super-admin" : "/login",
        request.url,
      ),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/super-admin/:path*",
    "/admin/:path*",
    "/staff/:path*",
    "/kitchen/:path*",
    "/pending-approval",
    "/suspended",
  ],
};

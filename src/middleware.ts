// Edge middleware. Protects /admin, /counter, /app.
// Authenticated user with wrong role is redirected to their own role's home.

import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { isRole, ROLE_HOME, type Role } from "@/lib/roles";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;
    if (!token) return NextResponse.redirect(new URL("/login", req.url));

    const role = token.role;
    if (!isRole(role)) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    // Wrong-role access → redirect to user's own home.
    if (path.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL(ROLE_HOME[role as Role], req.url));
    }
    if (path.startsWith("/counter") && role !== "COUNTER" && role !== "ADMIN") {
      return NextResponse.redirect(new URL(ROLE_HOME[role as Role], req.url));
    }
    if (path.startsWith("/app") && role !== "ACCOUNT_MANAGER" && role !== "ADMIN") {
      return NextResponse.redirect(new URL(ROLE_HOME[role as Role], req.url));
    }

    return NextResponse.next();
  },
  {
    pages: { signIn: "/login" },
    callbacks: {
      // Reject if no token at all; the function above handles the role check.
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/counter/:path*", "/app/:path*"],
};

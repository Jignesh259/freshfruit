import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-admin_session" : "ff_admin_session";

function applySecurityHeaders(res: NextResponse) {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  return res;
}

async function hasValidAdminJwt(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) return false;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload.role === "admin" && Boolean(payload.sub) && Boolean(payload.jti);
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const ok = await hasValidAdminJwt(req);
    if (!ok) {
      if (pathname.startsWith("/api/admin")) {
        return applySecurityHeaders(
          NextResponse.json({ error: "Not found" }, { status: 404 })
        );
      }
      // Rewrite to /not-found so it returns a real 404 without revealing admin exists
      const url = req.nextUrl.clone();
      url.pathname = "/_not-found";
      return applySecurityHeaders(NextResponse.rewrite(url, { status: 404 }));
    }
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

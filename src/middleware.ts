import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "ibadyet_session";

async function hasValidSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const secret =
    process.env.AUTH_SECRET ??
    process.env.DATABASE_URL ??
    "ibadyet-dev-only-secret-change-me";
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authed = await hasValidSession(req);

  // Signed-in users shouldn't sit on the login page
  if (pathname === "/login") {
    if (authed) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (authed) return NextResponse.next();

  // API calls get 401 JSON; pages get redirected to /login
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    /*
     * Everything except:
     * - Next internals and static files (icons, manifest, images)
     * - the auth endpoints themselves (login/register/logout must stay open)
     */
    "/((?!_next/static|_next/image|_next/data|favicon.ico|icon.png|manifest.webmanifest|api/auth/).*)",
  ],
};

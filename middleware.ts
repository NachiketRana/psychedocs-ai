import { updateSession } from "@/lib/supabase/middleware";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canAccessRoute, type AppRole, type DoctorStatus } from "@/lib/auth/roles";

const PUBLIC_ROUTES = ["/login", "/signup", "/apply", "/unauthorized"];
const AUTH_ROUTES = ["/login", "/signup"];
// Routes a pending/rejected doctor is still allowed to reach.
const DOCTOR_GATE_EXEMPT_ROUTES = ["/clinician/pending"];

function homeFor(role: AppRole, doctorStatus: DoctorStatus): string {
  if (role === "admin") return "/admin";
  if (role === "doctor") {
    return doctorStatus === "approved" ? "/clinician" : "/clinician/pending";
  }
  return "/dashboard";
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const response = await updateSession(request);

  // API routes handle their own auth and return proper 401/403 JSON;
  // never redirect them to the login page.
  if (pathname.startsWith("/api")) {
    return response;
  }

  const { url, anonKey, isConfigured } = getSupabaseConfig();

  let user = null;
  let supabase: ReturnType<typeof createServerClient> | null = null;

  if (isConfigured) {
    try {
      supabase = createServerClient(url, anonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
          },
        },
      });

      const { data } = await supabase.auth.getUser();
      user = data.user;
    } catch {
      // Catch fetch/network failures if Supabase is unreachable
    }
  }

  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!user && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && supabase) {
    let profile = (
      await supabase
        .from("profiles")
        .select("role, doctor_status, is_active")
        .eq("id", user.id)
        .single()
    ).data;

    if (!profile) {
      await supabase.rpc("ensure_user_profile");
      profile = (
        await supabase
          .from("profiles")
          .select("role, doctor_status, is_active")
          .eq("id", user.id)
          .single()
      ).data;
    }

    if (!profile) {
      // Auth account exists but profile row is missing (e.g. signed up before
      // the DB trigger was applied). Don't treat as inactive — show setup error.
      if (!AUTH_ROUTES.includes(pathname) && pathname !== "/") {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.search = "";
        loginUrl.searchParams.set("error", "setup");
        return NextResponse.redirect(loginUrl);
      }
      return response;
    }

    if (!profile.is_active) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "inactive");
      return NextResponse.redirect(loginUrl);
    }

    const role = profile.role as AppRole;
    const doctorStatus = profile.doctor_status as DoctorStatus;

    // Signed-in users don't belong on login/signup; send them home by role.
    if (AUTH_ROUTES.includes(pathname)) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = homeFor(role, doctorStatus);
      homeUrl.search = "";
      return NextResponse.redirect(homeUrl);
    }

    // Doctors must be admin-approved before touching anything doctor-only.
    if (role === "doctor" && doctorStatus !== "approved") {
      const isExempt = DOCTOR_GATE_EXEMPT_ROUTES.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`),
      );

      if (!isExempt && pathname !== "/") {
        const pendingUrl = request.nextUrl.clone();
        pendingUrl.pathname = "/clinician/pending";
        pendingUrl.search = "";
        return NextResponse.redirect(pendingUrl);
      }
    }

    if (!canAccessRoute(pathname, role)) {
      const unauthorizedUrl = request.nextUrl.clone();
      unauthorizedUrl.pathname = "/unauthorized";
      unauthorizedUrl.search = "";
      return NextResponse.redirect(unauthorizedUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

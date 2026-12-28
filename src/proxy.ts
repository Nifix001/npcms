import {
  updateSession,
} from "@/lib/supabase/proxy";

import {
  NextResponse,
  type NextRequest,
} from "next/server";

// Preserve your existing
// updateSession import.

export async function proxy(
  request: NextRequest
) {
  const pathname =
    request.nextUrl.pathname;

  const isPublicVerificationRoute =
    pathname === "/verify/card" ||
    pathname ===
      "/api/public/id-cards/verify" ||
      pathname === "/auth/accept-invitation";

  if (isPublicVerificationRoute) {
    return NextResponse.next();
  }

  return await updateSession(
    request
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

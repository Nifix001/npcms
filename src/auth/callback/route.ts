
import {
  NextResponse,
} from "next/server";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  resolveAdmin,
} from "@/features/auth/services/auth.service";

export async function GET(
  request: Request
) {
  const requestUrl = new URL(request.url);

  const code =
    requestUrl.searchParams.get("code");

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    return new NextResponse(
      "Application URL is not configured.",
      { status: 500 }
    );
  }

  const failureUrl = new URL(
    "/forgot-password?error=invalid-link",
    appUrl
  );

  if (!code) {
    return NextResponse.redirect(
      failureUrl
    );
  }

  const supabase = await createClient();

  const { error } =
    await supabase.auth.exchangeCodeForSession(
      code
    );

  if (error) {
    return NextResponse.redirect(
      failureUrl
    );
  }

  const admin =
    await resolveAdmin(supabase);

  if (!admin) {
    await supabase.auth.signOut({
      scope: "local",
    });

    return NextResponse.redirect(
      new URL("/login", appUrl)
    );
  }

  return NextResponse.redirect(
    new URL("/reset-password", appUrl)
  );
}

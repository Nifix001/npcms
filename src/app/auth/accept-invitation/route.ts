import {
  NextResponse,
} from "next/server";

import {
  createClient,
} from "@/lib/supabase/server";

export async function GET(
  request: Request
) {
  const configuredUrl =
    process.env.NPCMS_PUBLIC_APP_URL;

  if (!configuredUrl) {
    return new NextResponse(
      "Application URL unavailable.",

      {
        status: 500,
      }
    );
  }

  let appUrl: URL;

  try {
    appUrl = new URL(
      configuredUrl
    );
  } catch {
    return new NextResponse(
      "Application URL unavailable.",

      {
        status: 500,
      }
    );
  }

  const failureUrl =
    new URL(
      "/login?error=invalid-invitation",

      appUrl.origin
    );

  function redirect(
    destination: URL
  ) {
    const response =
      NextResponse.redirect(
        destination
      );

    response.headers.set(
      "Cache-Control",

      "private, no-store"
    );

    response.headers.set(
      "Referrer-Policy",

      "no-referrer"
    );

    return response;
  }

  const requestUrl =
    new URL(request.url);

  const tokenHash =
    requestUrl.searchParams.get(
      "token_hash"
    );

  const type =
    requestUrl.searchParams.get(
      "type"
    );

  if (
    !tokenHash ||

    tokenHash.length > 512 ||

    type !== "invite"
  ) {
    return redirect(
      failureUrl
    );
  }

  const supabase =
    await createClient();

  const {
    error: verificationError,
  } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,

    type: "invite",
  });

  if (verificationError) {
    return redirect(
      failureUrl
    );
  }

  const {
    data: accepted,
    error: acceptanceError,
  } = await supabase.rpc(
    "accept_administrator_invitation"
  );

  if (
    acceptanceError ||
    accepted !== true
  ) {
    await supabase.auth.signOut({
      scope: "local",
    });

    return redirect(
      failureUrl
    );
  }

  return redirect(
    new URL(
      "/reset-password",

      appUrl.origin
    )
  );
}
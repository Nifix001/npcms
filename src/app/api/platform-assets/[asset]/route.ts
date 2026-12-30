import {
  downloadBrandingAsset,
} from "@/features/settings/services/branding-assets.service";

import {
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

interface RouteContext {
  params: Promise<{
    asset: string;
  }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const { asset } = await context.params;

  if (
    asset !== "logo" &&
    asset !== "registration-form"
  ) {
    return new Response(null, {
      status: 404,
    });
  }

  try {
    const isLogo = asset === "logo";

    const data = await downloadBrandingAsset(
      isLogo ? "LOGO" : "REGISTRATION_FORM"
    );

    if (!data) {
      return new Response(null, {
        status: 404,
      });
    }

    return new Response(
      await data.arrayBuffer(),
      {
        headers: {
          "Content-Type": isLogo
            ? "image/png"
            : "application/pdf",

          "Content-Disposition": isLogo
            ? 'inline; filename="npcms-logo.png"'
            : 'attachment; filename="npcms-registration-form.pdf"',

          "Cache-Control": "private, no-store",

          "X-Content-Type-Options": "nosniff",

          "Cross-Origin-Resource-Policy":
            "same-origin",

          "Content-Security-Policy":
            "default-src 'none'; sandbox",
        },
      }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return new Response(null, {
        status: error.status,
      });
    }

    return new Response(null, {
      status: 500,
    });
  }
}
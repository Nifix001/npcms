
import { NextResponse } from "next/server";

import {
  getCurrentAdmin,
} from "@/features/auth/services/auth.service";

import {
  ROLE_PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
};

export async function GET() {
  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        {
          status: 401,
          headers,
        }
      );
    }

    return NextResponse.json(
      {
        success: true,

        data: {
          admin,
          permissions:
            ROLE_PERMISSIONS[admin.role],
        },
      },
      {
        status: 200,
        headers,
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to retrieve administrator information.",
      },
      {
        status: 500,
        headers,
      }
    );
  }
}

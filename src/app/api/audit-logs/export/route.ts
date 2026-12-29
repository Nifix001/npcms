import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  auditQuerySchema,
} from "@/features/audit-logs/schemas/audit-query.schema";

import {
  auditExportFormatSchema,
} from "@/features/audit-logs/schemas/audit-details.schema";

import {
  generateAuditExport,
  AuditExportLimitError,
} from "@/features/audit-logs/services/audit-export.service";

import {
  AuditSnapshotError,
} from "@/features/audit-logs/services/audit-snapshot.service";

export const maxDuration = 60;

export async function POST(
  request: NextRequest
) {

  try {

    // Restrict cross-origin browser requests.

    const origin = request.headers.get("origin");

    if (
      !origin ||
      origin !== request.nextUrl.origin
    ) {

      return NextResponse.json(
        {
          error: "Invalid request origin.",
        },
        {
          status: 403,
        }
      );

    }

    const contentType =
      request.headers.get("content-type") ?? "";

    if (!contentType.includes("application/json")) {

      return NextResponse.json(
        {
          error: "Invalid request content type.",
        },
        {
          status: 415,
        }
      );

    }

    const rawBody = await request.text();

    if (rawBody.length > 4096) {

      return NextResponse.json(
        {
          error: "Request is too large.",
        },
        {
          status: 413,
        }
      );

    }

    let body: unknown;

    try {

      body = JSON.parse(rawBody);

    } catch {

      return NextResponse.json(
        {
          error: "Invalid JSON request.",
        },
        {
          status: 400,
        }
      );

    }

    if (
      !body ||
      typeof body !== "object" ||
      !("query" in body) ||
      !("format" in body)
    ) {

      return NextResponse.json(
        {
          error: "Invalid audit export request.",
        },
        {
          status: 400,
        }
      );

    }

    const query = auditQuerySchema.safeParse(
      body.query
    );

    const format = auditExportFormatSchema.safeParse(
      body.format
    );

    if (!query.success || !format.success) {

      return NextResponse.json(
        {
          error: "Invalid export filters or format.",
        },
        {
          status: 400,
        }
      );

    }

    const result = await generateAuditExport(
      query.data,
      format.data
    );

    const responseBody = new ArrayBuffer(
      result.bytes.byteLength
    );

    new Uint8Array(responseBody).set(
      result.bytes
    );

    return new NextResponse(
      responseBody,
      {
        status: 200,

        headers: {

          "Content-Type": result.contentType,

          "Content-Disposition":
            `attachment; filename="${result.filename}"`,

          "Cache-Control":
            "private, no-store, max-age=0",

          "X-Content-Type-Options": "nosniff",

        },

      }
    );

  } catch (error) {

    if (error instanceof AuditSnapshotError) {

      return NextResponse.json(

        {

          error: error.message,

        },

        {

          status: error.status,

          headers: {

            "Cache-Control": "no-store",

            ...(error.status === 429

              ? {
                "Retry-After": "60",
              }

              : {}

            ),

          },

        }

      );

    }

    if (error instanceof AuditExportLimitError) {

      return NextResponse.json(
        {
          error: error.message,
        },
        {
          status: 409,
        }
      );

    }

    console.error("Audit export generation failed");

    return NextResponse.json(
      {
        error: "Unable to generate the audit export.",
      },
      {
        status: 500,
      }
    );

  }

}
import {
  NextResponse,
} from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,

      error:
        "This export endpoint has been retired. Use the secure Export Centre.",
    },
    {
      status: 410,

      headers: {
        "Cache-Control":
          "private, no-store",
      },
    }
  );
}
import { NextResponse } from "next/server";
import { ApiError } from "@/lib/errors";

export function jsonError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details ?? null
        }
      },
      { status: error.status }
    );
  }

  console.error("Unhandled error", error);
  return NextResponse.json(
    {
      error: {
        code: "BAD_REQUEST",
        message: "Unexpected server error.",
        details: null
      }
    },
    { status: 500 }
  );
}


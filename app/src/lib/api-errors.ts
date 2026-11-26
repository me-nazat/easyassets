import { NextResponse } from "next/server";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function apiSuccess<T>(data: T, status = 200, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
  headers?: HeadersInit
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status, headers }
  );
}

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return apiError(err.status, err.code, err.message, err.details);
  }
  const message = err instanceof Error ? err.message : "An unexpected error occurred.";
  return apiError(500, "INTERNAL_ERROR", message);
}

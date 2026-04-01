export type ErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_SCHEME"
  | "PRIVATE_HOST_BLOCKED"
  | "PHISHING_RISK_HIGH"
  | "DOMAIN_BLOCKED"
  | "ALIAS_TAKEN"
  | "RATE_LIMITED"
  | "INVALID_ALIAS"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "BAD_REQUEST";

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}


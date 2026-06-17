import type { ConstructorParamsApiError, ErrorTypes } from "../types/error";

export class ApiError extends Error {
  private code: ErrorTypes = "INTERNAL_SERVER_ERROR";
  public statusCode: number = 500;
  private details?: any;
  private reason?: string | undefined;

  constructor({
    message,
    statusCode,
    code,
    details,
    reason,
  }: ConstructorParamsApiError) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.reason = reason;
  }

  toJSON() {
    return {
      message: this.message,
      code: this.code,
      details: this.details,
      reason: this.reason ?? "No additional information provided.",
    };
  }
}

export function throwNotFound(message: string): void {
  throw new ApiError({
    message,
    statusCode: 404,
    code: "NOT_FOUND",
    reason: "This error occurs when the requested resource is not found.",
  });
}

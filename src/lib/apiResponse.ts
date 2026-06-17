import type { Response } from "express";

interface ApiResponseOptions {
  message: string;
  data?: unknown;
  statusCode?: number;
}

export function successResponse(
  res: Response,
  { message, data, statusCode = 200 }: ApiResponseOptions
): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors/apiError.error";
import { logger } from "../lib/logger";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof ApiError) {
    logger.error(`API Error: ${err.toJSON()}`);
    return res.status(err.statusCode).json(err.toJSON());
  }

  logger.error(`Unexpected Error: ${err.message} - ${err.stack}`);
  return res.status(500).json({
    message: "Internal Server Error",
  });
}

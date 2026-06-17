import type { NextFunction, Request, Response } from "express";
import { httpLogger, logger } from "../lib/logger";

export function loggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  httpLogger(req, res, next);
}

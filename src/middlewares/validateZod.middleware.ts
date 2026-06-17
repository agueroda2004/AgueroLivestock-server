import type { NextFunction, Request, Response } from "express";
import type z from "zod";
import { ZodError } from "zod";
import { ApiError } from "../errors/apiError.error";

export const validateZod = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const nextError = new ApiError({
          message: "Validation error",
          statusCode: 400,
          code: "VALIDATION_ZOD_ERROR",
          details: error.issues,
          reason:
            "This error occurs when the request data does not conform to the expected schema defined using Zod.",
        });

        next(nextError);
      }
    }
  };
};

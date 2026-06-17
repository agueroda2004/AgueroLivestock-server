import express, {
  type Application,
  type NextFunction,
  type Router,
  type Request,
  type Response,
} from "express";
import { ZodError } from "zod";
import { ApiError } from "../errors/apiError.error";

export function createTestApp(routes: Router): Application {
  const app = express();
  app.use(express.json());
  app.use(routes);

  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof ApiError) {
      return res.status(err.statusCode).json(err.toJSON());
    } else if (err instanceof ZodError) {
      return res.status(400).json({
        code: "VALIDATION_ZOD_ERROR",
        message: "Validation failed",
        issues: err.issues,
      });
    } else {
      return res.status(500).json({
        message: "Internal Server Error",
      });
    }
  });

  return app;
}

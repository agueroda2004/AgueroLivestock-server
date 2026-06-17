import { Router } from "express";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { AuthController } from "../controllers/auth.controller";
import type { Request, Response, NextFunction } from "express";
import { loginSchema } from "../schemas/auth.schema";
import { validateZod } from "../middlewares/validateZod.middleware";

export function authRoute(authService: IAuthService): Router {
  const router = Router();
  const controller = new AuthController(authService);

  router.post("/login", validateZod(loginSchema), controller.login);

  return router;
}

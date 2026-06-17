import { Router } from "express";
import type { IDashboardService } from "../services/interfaces/dashboard.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { DashboardController } from "../controllers/dashboard.controller";
import { getDashboardStatsSchema } from "../schemas/dashboard.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function dashboardRoutes(
  dashboardService: IDashboardService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new DashboardController(dashboardService);

  router.get(
    "/stats",
    authMiddleware(authService),
    validateZod(getDashboardStatsSchema),
    controller.getStats,
  );

  return router;
}

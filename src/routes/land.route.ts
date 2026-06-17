import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { ILandService } from "../services/interfaces/land.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { LandController } from "../controllers/land.controller";
import {
  createLandSchema,
  deleteLandSchema,
  updateLandSchema,
  getLandSchema,
} from "../schemas/land.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function landRoutes(
  landService: ILandService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new LandController(landService);

  router.post(
    "/",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(createLandSchema),
    controller.createLand,
  );
  router.patch(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(updateLandSchema),
    controller.updateLand,
  );
  router.delete(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(deleteLandSchema),
    controller.deleteLand,
  );
  router.get("/", authMiddleware(authService), controller.getLands);
  router.get(
    "/dropdown",
    authMiddleware(authService),
    adminMiddleware,
    controller.getLandsToDropdown,
  );
  router.get("/:id", validateZod(getLandSchema), controller.getLand);

  return router;
}

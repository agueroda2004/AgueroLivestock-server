import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { ICattleService } from "../services/interfaces/cattle.interface";
import type { ICattleMovementService } from "../services/interfaces/cattle-movement.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { CattleController } from "../controllers/cattle.controller";
import { CattleMovementController } from "../controllers/cattle-movement.controller";
import {
  createCattleSchema,
  deleteCattleSchema,
  updateCattleSchema,
  getCattleSchema,
  getCattlesSchema,
} from "../schemas/cattle.schema";
import { createCattleMovementSchema } from "../schemas/cattle-movement.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function cattleRoutes(
  cattleService: ICattleService,
  cattleMovementService: ICattleMovementService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new CattleController(cattleService);
  const movementController = new CattleMovementController(
    cattleMovementService,
  );

  router.post(
    "/",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(createCattleSchema),
    controller.createCattle,
  );
  router.post(
    "/:id/movements",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(createCattleMovementSchema),
    movementController.createMovement,
  );
  router.patch(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(updateCattleSchema),
    controller.updateCattle,
  );
  router.delete(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(deleteCattleSchema),
    controller.deleteCattle,
  );
  router.get(
    "/",
    authMiddleware(authService),
    validateZod(getCattlesSchema),
    controller.getCattles,
  );
  router.get(
    "/:id",
    authMiddleware(authService),
    validateZod(getCattleSchema),
    controller.getCattle,
  );

  return router;
}

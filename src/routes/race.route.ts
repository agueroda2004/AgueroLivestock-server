import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { IRaceService } from "../services/interfaces/race.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { RaceController } from "../controllers/race.controller";
import {
  createRaceSchema,
  deleteRaceSchema,
  updateRaceSchema,
  getRaceSchema,
} from "../schemas/race.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function raceRoutes(
  raceService: IRaceService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new RaceController(raceService);

  router.post(
    "/",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(createRaceSchema),
    controller.createRace,
  );
  router.patch(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(updateRaceSchema),
    controller.updateRace,
  );
  router.delete(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(deleteRaceSchema),
    controller.deleteRace,
  );
  router.get("/", controller.getRaces);
  router.get(
    "/dropdown",
    authMiddleware(authService),
    adminMiddleware,
    controller.getRacesToDropdown,
  );
  router.get("/:id", validateZod(getRaceSchema), controller.getRace);

  return router;
}

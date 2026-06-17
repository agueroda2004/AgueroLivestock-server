import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { IUserService } from "../services/interfaces/user.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { UserController } from "../controllers/user.controller";
import {
  createUserSchema,
  deleteUserSchema,
  updateUserSchema,
} from "../schemas/user.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function userRoutes(
  userService: IUserService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new UserController(userService);

  router.post("/", validateZod(createUserSchema), controller.createUser);
  router.patch(
    "/:userId",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(updateUserSchema),
    controller.updateUser,
  );
  router.delete(
    "/:userId",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(deleteUserSchema),
    controller.deleteUser,
  );

  return router;
}

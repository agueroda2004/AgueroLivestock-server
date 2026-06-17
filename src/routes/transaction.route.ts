import { Router } from "express";
import type { ITransactionService } from "../services/interfaces/transaction.interface";
import type { IAuthService } from "../services/interfaces/auth.interface";
import { TransactionController } from "../controllers/transaction.controller";
import {
  createTransactionSchema,
  deleteTransactionSchema,
  updateTransactionSchema,
  getTransactionSchema,
  getTransactionsSchema,
} from "../schemas/transaction.schema";
import { validateZod } from "../middlewares/validateZod.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import { authMiddleware } from "../middlewares/auth.middleware";

export function transactionRoutes(
  transactionService: ITransactionService,
  authService: IAuthService,
): Router {
  const router = Router();
  const controller = new TransactionController(transactionService);

  router.post(
    "/",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(createTransactionSchema),
    controller.createTransaction,
  );
  router.patch(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(updateTransactionSchema),
    controller.updateTransaction,
  );
  router.delete(
    "/:id",
    authMiddleware(authService),
    adminMiddleware,
    validateZod(deleteTransactionSchema),
    controller.deleteTransaction,
  );
  router.get(
    "/",
    authMiddleware(authService),
    validateZod(getTransactionsSchema),
    controller.getTransactions,
  );
  router.get(
    "/:id",
    authMiddleware(authService),
    validateZod(getTransactionSchema),
    controller.getTransaction,
  );

  return router;
}
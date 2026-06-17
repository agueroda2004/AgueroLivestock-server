import { z } from "zod";
import type {
  createTransactionSchema,
  updateTransactionSchema,
  deleteTransactionSchema,
  getTransactionSchema,
} from "../schemas/transaction.schema";

export type CreateTransactionDTO = z.infer<
  typeof createTransactionSchema
>["body"];
export type UpdateTransactionDTO = z.infer<
  typeof updateTransactionSchema
>["body"];
export type DeleteTransactionDTO = z.infer<
  typeof deleteTransactionSchema
>["params"];
export type GetTransactionDTO = z.infer<typeof getTransactionSchema>["params"];

export type Transaction = {
  id: string;
  type: "INCOME" | "EXPENSE";
  category: "SALE" | "PURCHASE" | "SALARY" | "SUPPLY";
  amount: number;
  date: Date;
  description: string;
};

export type TransactionFilters = {
  search?: string;
  type?: "INCOME" | "EXPENSE" | "ALL";
  category?: "SALE" | "PURCHASE" | "SALARY" | "SUPPLY" | "ALL";
  dateFrom?: string;
  dateTo?: string;
};

export type TransactionTypes = "ALL" | "INCOME" | "EXPENSE";
export type TransactionCategories =
  | "ALL"
  | "SALE"
  | "PURCHASE"
  | "SALARY"
  | "SUPPLY";

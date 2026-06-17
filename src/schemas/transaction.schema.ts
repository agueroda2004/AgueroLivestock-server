import { z } from "zod";

export const createTransactionSchema = z.object({
  body: z.object({
    type: z.enum(["INCOME", "EXPENSE"], {
      message: "Type must be 'INCOME' or 'EXPENSE'",
    }),
    category: z.enum(["SALE", "PURCHASE", "SALARY", "SUPPLY"], {
      message: "Category must be 'SALE', 'PURCHASE', 'SALARY', or 'SUPPLY'",
    }),
    amount: z
      .string()
      .nonempty("El monto es requerido")
      .refine(
        (val) => {
          const num = parseFloat(val);
          return !isNaN(num) && num > 0;
        },
        { message: "El monto debe ser un número mayor a 0" },
      ),
    date: z.string().refine(
      (val) => {
        const date = new Date(val);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return date <= today;
      },
      { message: "Date cannot be in the future" },
    ),
    description: z
      .string()
      .min(1, "Description is required")
      .max(500, "Description must be at most 500 characters"),
  }),
});

export const updateTransactionSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
  body: z.object({
    type: z.enum(["INCOME", "EXPENSE"]).optional(),
    category: z.enum(["SALE", "PURCHASE", "SALARY", "SUPPLY"]).optional(),
    amount: z
      .string()
      .nonempty("El monto es requerido")
      .refine(
        (val) => {
          const num = parseFloat(val);
          return !isNaN(num) && num > 0;
        },
        { message: "El monto debe ser un número mayor a 0" },
      )
      .optional(),
    date: z.string().optional(),
    description: z
      .string()
      .min(1, "Description is required")
      .max(500, "Description must be at most 500 characters")
      .optional(),
  }),
});

export const deleteTransactionSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getTransactionSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getTransactionsSchema = z.object({
  query: z.object({
    page: z
      .string()
      .transform((val) => parseInt(val, 10))
      .refine(
        (val) => !isNaN(val) && val > 0,
        "Page must be a positive integer",
      )
      .default(1),
    limit: z
      .string()
      .transform((val) => parseInt(val, 10))
      .refine(
        (val) => !isNaN(val) && val > 0 && val <= 100,
        "Limit must be a positive integer between 1 and 100",
      )
      .default(10),
    type: z.enum(["INCOME", "EXPENSE", "ALL"]).optional(),
    category: z
      .enum(["SALE", "PURCHASE", "SALARY", "SUPPLY", "ALL"])
      .optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    search: z.string().optional(),
  }),
});

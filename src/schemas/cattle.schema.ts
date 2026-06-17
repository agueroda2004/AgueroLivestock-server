import { z } from "zod";

export const createCattleSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required"),
    gender: z.enum(
      ["MALE", "FEMALE"],
      "Gender must be either 'MALE' or 'FEMALE'",
    ),
    landId: z.string().uuid("Invalid land ID format"),
    raceId: z.string().uuid("Invalid race ID format"),
  }),
});

export const updateCattleSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
  body: z
    .object({
      name: z.string().min(1).optional(),
      gender: z
        .enum(["MALE", "FEMALE"], "Gender must be either 'MALE' or 'FEMALE'")
        .optional(),
      raceId: z.string().uuid("Invalid race ID format").optional(),
    })
    .strict(),
});

export const deleteCattleSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getCattleSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getCattlesSchema = z.object({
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
    search: z.string().optional(),
    gender: z.enum(["MALE", "FEMALE", "ALL"]).optional(),
    landId: z.string().optional(),
    raceId: z.string().optional(),
  }),
});

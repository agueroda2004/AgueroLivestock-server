import { z } from "zod";

export const createRaceSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required"),
  }),
});

export const updateRaceSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    active: z.boolean().optional(),
  }),
});

export const deleteRaceSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getRaceSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

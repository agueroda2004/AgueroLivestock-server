import { z } from "zod";

export const createLandSchema = z.object({
  body: z.object({
    name: z
      .string()
      .nonempty("Name is required")
      .min(1, "Name must be at least 1 character")
      .max(255, "Name must be less than 255 characters"),
    ubication: z
      .string()
      .nonempty("Ubication is required")
      .min(1, "Ubication must be at least 1 character")
      .max(255, "Ubication must be less than 255 characters"),
    isRented: z.boolean().optional(),
    active: z.boolean().optional(),
  }),
});

export const updateLandSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
  body: z.object({
    name: z
      .string()
      .min(1, "Name must be at least 1 character")
      .max(255, "Name must be less than 255 characters")
      .optional(),
    ubication: z
      .string()
      .min(1, "Ubication must be at least 1 character")
      .max(255, "Ubication must be less than 255 characters")
      .optional(),
    isRented: z.boolean().optional(),
    active: z.boolean().optional(),
  }),
});

export const deleteLandSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

export const getLandSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid ID format"),
  }),
});

import { z } from "zod";

export const createUserSchema = z.object({
  body: z.object({
    name: z
      .string()
      .nonempty("Name is required")
      .min(2, "Name must be at least 2 characters")
      .max(50, "Name must be at most 50 characters"),
    email: z
      .string()
      .nonempty("Email is required")
      .email("Invalid email format")
      .max(100, "Email must be at most 100 characters"),
    password: z
      .string()
      .nonempty("Password is required")
      .min(6, "Password must be at least 6 characters")
      .max(100, "Password must be at most 100 characters"),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().nonempty("User ID is required"),
  }),
  body: z.object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(50, "Name must be at most 50 characters")
      .optional(),
    email: z
      .string()
      .email("Invalid email format")
      .max(100, "Email must be at most 100 characters")
      .optional(),
  }),
});

export const deleteUserSchema = z.object({
  params: z.object({
    id: z.string().nonempty("User ID is required"),
  }),
});

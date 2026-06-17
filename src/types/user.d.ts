import { z } from "zod";
import type {
  createUserSchema,
  updateUserSchema,
  deleteUserSchema,
} from "../schemas/user.schema";

export type CreateUserDTO = z.infer<typeof createUserSchema>["body"];
export type UpdateUserDTO = z.infer<typeof updateUserSchema>["body"];
export type DeleteUserDTO = z.infer<typeof deleteUserSchema>["params"];

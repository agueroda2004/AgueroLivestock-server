import { z } from "zod";
import type { loginSchema } from "../schemas/auth.schema";

export interface JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}

export type LoginDTO = z.infer<typeof loginSchema>["body"];

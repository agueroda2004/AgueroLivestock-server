import pino from "pino";
import { prisma } from "../lib/prisma";
import type { LoginDTO } from "../types/auth";
import type { IAuthService, UserPayload } from "./interfaces/auth.interface";
import * as bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { logger } from "../lib/logger";

const TOKEN_EXPIRATION = "1h";

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "test-secret";
}

export class AuthService implements IAuthService {
  async validateUser(
    data: LoginDTO,
  ): Promise<{ id: string; role: string } | null> {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) return null;

    const isValid = await bcrypt.compare(data.password, user.password);

    if (!isValid) return null;

    return { id: user.id, role: user.role };
  }

  generateToken(userId: string, role: string): string {
    return jwt.sign({ sub: userId, role }, getJwtSecret(), {
      expiresIn: TOKEN_EXPIRATION,
    });
  }

  verifyToken(token: string): UserPayload {
    const payload = jwt.verify(token, getJwtSecret()) as {
      sub: string;
      role: string;
    };
    return { userId: payload.sub, role: payload.role };
  }
}

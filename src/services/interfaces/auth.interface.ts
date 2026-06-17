import type { LoginDTO } from "../../types/auth";

export interface UserPayload {
  userId: string;
  role: string;
}

export interface IAuthService {
  validateUser(data: LoginDTO): Promise<{ id: string; role: string } | null>;
  generateToken(userId: string, role: string): string;
  verifyToken(token: string): UserPayload;
}

import type { IAuthService } from "../services/interfaces/auth.interface";
import type { Request, Response, NextFunction } from "express";

interface AuthRequest extends Request {
  userId?: string;
  role?: string;
}

export function authMiddleware(authService: IAuthService) {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing or invalid token" });
    }

    const token = authHeader.split(" ")[1];

    try {
      const payload = authService.verifyToken(token!);
      (req as AuthRequest).userId = payload.userId;
      (req as AuthRequest).role = payload.role;
      next();
    } catch (error) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}

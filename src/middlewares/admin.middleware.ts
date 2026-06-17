import type { Request, Response, NextFunction } from "express";

interface AuthRequest extends Request {
  role?: string;
}

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const role = (req as AuthRequest).role;

  if (role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access required" });
  }

  next();
}
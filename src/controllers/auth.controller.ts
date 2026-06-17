import type { IAuthService } from "../services/interfaces/auth.interface";
import type { NextFunction, Request, Response } from "express";
import type { LoginDTO } from "../types/auth";
import { successResponse } from "../lib/apiResponse";
import { ApiError } from "../errors/apiError.error";

export class AuthController {
  constructor(private _authService: IAuthService) {}

  login = async (req: Request, res: Response, _next: NextFunction) => {
    const data: LoginDTO = req.body;
    const user = await this._authService.validateUser(data);

    if (user === null) {
      throw new ApiError({
        statusCode: 401,
        message: "Invalid email or password",
        code: "INVALID_CREDENTIALS",
        reason:
          "This error occurs when the provided email or password does not match any user in the system.",
      });
    }

    const token = this._authService.generateToken(user.id, user.role);
    successResponse(res, { message: "Login successful", data: { token } });
  };
}

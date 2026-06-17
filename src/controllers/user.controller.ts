import type { IUserService } from "../services/interfaces/user.interface";
import type { NextFunction, Request, Response } from "express";
import type { CreateUserDTO, UpdateUserDTO } from "../types/user";
import { successResponse } from "../lib/apiResponse";

export class UserController {
  constructor(private _userService: IUserService) {}

  createUser = async (req: Request, res: Response, _next: NextFunction) => {
    const data: CreateUserDTO = req.body;

    const userId = await this._userService.createUser(data);

    successResponse(res, { message: "User created successfully", data: { id: userId }, statusCode: 201 });
  };

  updateUser = async (req: Request, res: Response, _next: NextFunction) => {
    const { userId } = req.params as { userId: string };
    const data: UpdateUserDTO = req.body;

    const userIdUpdated = await this._userService.updateUser(userId, data);

    successResponse(res, { message: "User updated successfully", data: { id: userIdUpdated } });
  };

  deleteUser = async (req: Request, res: Response, _next: NextFunction) => {
    const { userId } = req.params as { userId: string };

    const userIdDeleted = await this._userService.deleteUser(userId);

    successResponse(res, { message: "User deleted successfully", data: { id: userIdDeleted } });
  };
}

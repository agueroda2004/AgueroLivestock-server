import type { ICattleMovementService } from "../services/interfaces/cattle-movement.interface";
import type { NextFunction, Request, Response } from "express";
import type {
  CreateCattleMovementDTO,
  CreateCattleMovementParamsDTO,
} from "../types/cattle-movement";
import { successResponse } from "../lib/apiResponse";

export class CattleMovementController {
  constructor(private _cattleMovementService: ICattleMovementService) {}

  createMovement = async (
    req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const params = req.params as unknown as CreateCattleMovementParamsDTO;
    const data: CreateCattleMovementDTO = req.body;

    const movementId = await this._cattleMovementService.createMovement(
      params,
      data,
    );

    successResponse(res, {
      message: "Cattle movement registered successfully",
      data: { id: movementId },
      statusCode: 201,
    });
  };
}

import type { ILandService } from "../services/interfaces/land.interface";
import type { NextFunction, Request, Response } from "express";
import type { CreateLandDTO, UpdateLandDTO, GetLandDTO } from "../types/land";
import { successResponse } from "../lib/apiResponse";

export class LandController {
  constructor(private _landService: ILandService) {}

  createLand = async (req: Request, res: Response, _next: NextFunction) => {
    const data: CreateLandDTO = req.body;

    const landId = await this._landService.createLand(data);

    successResponse(res, {
      message: "Land created successfully",
      data: { id: landId },
      statusCode: 201,
    });
  };

  updateLand = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetLandDTO;
    const data: UpdateLandDTO = req.body;

    const landIdUpdated = await this._landService.updateLand(id, data);

    successResponse(res, {
      message: "Land updated successfully",
      data: { id: landIdUpdated },
    });
  };

  deleteLand = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetLandDTO;

    const landIdDeleted = await this._landService.deleteLand(id);

    successResponse(res, {
      message: "Land deleted successfully",
      data: { id: landIdDeleted },
    });
  };

  getLand = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetLandDTO;

    const landId = await this._landService.getLand(id);

    successResponse(res, {
      message: "Land retrieved successfully",
      data: { id: landId },
    });
  };

  getLands = async (_req: Request, res: Response, _next: NextFunction) => {
    const lands = await this._landService.getLands();

    successResponse(res, {
      message: "Lands retrieved successfully",
      data: lands,
    });
  };

  getLandsToDropdown = async (
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const lands = await this._landService.getLandsToDropdown();

    successResponse(res, {
      message: "Lands retrieved successfully",
      data: lands,
    });
  };
}

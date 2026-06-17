import type { ICattleService } from "../services/interfaces/cattle.interface";
import type { NextFunction, Request, Response } from "express";
import type {
  CreateCattleDTO,
  UpdateCattleDTO,
  GetCattleDTO,
} from "../types/cattle";
import { successResponse } from "../lib/apiResponse";
import type { Gender } from "../generated/prisma/enums";

export class CattleController {
  constructor(private _cattleService: ICattleService) {}

  createCattle = async (req: Request, res: Response, _next: NextFunction) => {
    const data: CreateCattleDTO = req.body;

    const cattleId = await this._cattleService.createCattle(data);

    successResponse(res, {
      message: "Cattle created successfully",
      data: { id: cattleId },
      statusCode: 201,
    });
  };

  updateCattle = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetCattleDTO;
    const data: UpdateCattleDTO = req.body;

    const cattleIdUpdated = await this._cattleService.updateCattle(id, data);

    successResponse(res, {
      message: "Cattle updated successfully",
      data: { id: cattleIdUpdated },
    });
  };

  deleteCattle = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as GetCattleDTO;

    const cattleIdDeleted = await this._cattleService.deleteCattle(id);

    successResponse(res, {
      message: "Cattle deleted successfully",
      data: { id: cattleIdDeleted },
    });
  };

  getCattle = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetCattleDTO;

    const cattleId = await this._cattleService.getCattle(id);

    successResponse(res, {
      message: "Cattle retrieved successfully",
      data: { id: cattleId },
    });
  };

  getCattles = async (req: Request, res: Response, _next: NextFunction) => {
    const { page = 1, limit = 10 } = req.query as {
      page?: string;
      limit?: string;
      search?: string;
      gender?: string;
      landId?: string;
      raceId?: string;
    };

    const filters: {
      search?: string;
      gender?: Gender | "ALL";
      landId?: string;
      raceId?: string;
    } = {};

    if (req.query.search) filters.search = String(req.query.search);
    if (req.query.gender) filters.gender = req.query.gender as Gender | "ALL";
    if (req.query.landId) filters.landId = String(req.query.landId);
    if (req.query.raceId) filters.raceId = String(req.query.raceId);

    const cattles = await this._cattleService.getCattles(
      Number(page),
      Number(limit),
      filters,
    );

    successResponse(res, {
      message: "Cattles retrieved successfully",
      data: cattles,
    });
  };
}

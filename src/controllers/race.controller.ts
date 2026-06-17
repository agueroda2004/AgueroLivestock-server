import type { IRaceService } from "../services/interfaces/race.interface";
import type { NextFunction, Request, Response } from "express";
import type { CreateRaceDTO, UpdateRaceDTO, GetRaceDTO } from "../types/race";
import { successResponse } from "../lib/apiResponse";

export class RaceController {
  constructor(private _raceService: IRaceService) {}

  createRace = async (req: Request, res: Response, _next: NextFunction) => {
    const data: CreateRaceDTO = req.body;

    const raceId = await this._raceService.createRace(data);

    successResponse(res, {
      message: "Race created successfully",
      data: { id: raceId },
      statusCode: 201,
    });
  };

  updateRace = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetRaceDTO;
    const data: UpdateRaceDTO = req.body;

    const raceIdUpdated = await this._raceService.updateRace(id, data);

    successResponse(res, {
      message: "Race updated successfully",
      data: { id: raceIdUpdated },
    });
  };

  deleteRace = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetRaceDTO;

    const raceIdDeleted = await this._raceService.deleteRace(id);

    successResponse(res, {
      message: "Race deleted successfully",
      data: { id: raceIdDeleted },
    });
  };

  getRace = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetRaceDTO;

    const raceId = await this._raceService.getRace(id);

    successResponse(res, {
      message: "Race retrieved successfully",
      data: { id: raceId },
    });
  };

  getRaces = async (_req: Request, res: Response, _next: NextFunction) => {
    const races = await this._raceService.getRaces();

    successResponse(res, {
      message: "Races retrieved successfully",
      data: races,
    });
  };

  getRacesToDropdown = async (
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const races = await this._raceService.getRacesToDropdown();

    successResponse(res, {
      message: "Races for dropdown retrieved successfully",
      data: races,
    });
  };
}

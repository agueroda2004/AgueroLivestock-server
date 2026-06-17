import type { IDashboardService } from "../services/interfaces/dashboard.interface";
import type { NextFunction, Request, Response } from "express";
import type { DashboardFilters } from "../types/dashboard";
import { successResponse } from "../lib/apiResponse";

export class DashboardController {
  constructor(private _dashboardService: IDashboardService) {}

  getStats = async (req: Request, res: Response, _next: NextFunction) => {
    const { dateFrom, dateTo, landId } = req.query as {
      dateFrom?: string;
      dateTo?: string;
      landId?: string;
    };

    const filters: DashboardFilters = {};
    if (dateFrom) filters.dateFrom = String(dateFrom);
    if (dateTo) filters.dateTo = String(dateTo);
    if (landId) filters.landId = String(landId);

    const stats = await this._dashboardService.getStats(filters);

    successResponse(res, {
      message: "Dashboard stats retrieved successfully",
      data: stats,
    });
  };
}

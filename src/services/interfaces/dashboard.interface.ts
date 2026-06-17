import type {
  DashboardFilters,
  DashboardStats,
} from "../../types/dashboard";

export interface IDashboardService {
  getStats(filters: DashboardFilters): Promise<DashboardStats>;
}

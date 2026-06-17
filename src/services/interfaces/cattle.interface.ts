import type {
  Cattle,
  CattleFilters,
  CreateCattleDTO,
  UpdateCattleDTO,
} from "../../types/cattle";
import type { PaginatedResponse } from "../../types/pagination";

export interface ICattleService {
  createCattle(data: CreateCattleDTO): Promise<string>;
  updateCattle(id: string, data: UpdateCattleDTO): Promise<string>;
  deleteCattle(id: string): Promise<void>;
  getCattle(id: string): Promise<string>;
  getCattles(
    page: number,
    limit: number,
    filters: CattleFilters,
  ): Promise<PaginatedResponse<Cattle>>;
}

import type {
  CreateLandDTO,
  Land,
  LandToDropdown,
  UpdateLandDTO,
} from "../../types/land";

export interface ILandService {
  createLand(data: CreateLandDTO): Promise<string>;
  updateLand(id: string, data: UpdateLandDTO): Promise<string>;
  deleteLand(id: string): Promise<string>;
  getLand(id: string): Promise<Land>;
  getLands(): Promise<Land[]>;
  getLandsToDropdown(): Promise<LandToDropdown[]>;
}

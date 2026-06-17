import type {
  CreateRaceDTO,
  Race,
  RaceToDropdown,
  UpdateRaceDTO,
} from "../../types/race";

export interface DeleteResult {
  id: string;
  status: "deleted" | "soft-deleted";
}

export interface IRaceService {
  createRace(data: CreateRaceDTO): Promise<string>;
  updateRace(id: string, data: UpdateRaceDTO): Promise<string>;
  deleteRace(id: string): Promise<string>;
  getRace(id: string): Promise<string>;
  getRaces(): Promise<Race[]>;
  getRacesToDropdown(): Promise<RaceToDropdown[]>;
}

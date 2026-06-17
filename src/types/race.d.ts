import { z } from "zod";
import type {
  createRaceSchema,
  updateRaceSchema,
  deleteRaceSchema,
  getRaceSchema,
} from "../schemas/race.schema";

export type CreateRaceDTO = z.infer<typeof createRaceSchema>["body"];
export type UpdateRaceDTO = z.infer<typeof updateRaceSchema>["body"];
export type DeleteRaceDTO = z.infer<typeof deleteRaceSchema>["params"];
export type GetRaceDTO = z.infer<typeof getRaceSchema>["params"];
export type Race = {
  id: string;
  name: string;
  active: boolean;
  _count: {
    Cattles: number;
  };
};

export type RaceToDropdown = {
  id: string;
  name: string;
};

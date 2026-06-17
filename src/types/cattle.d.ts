import { z } from "zod";
import type {
  createCattleSchema,
  updateCattleSchema,
  deleteCattleSchema,
  getCattleSchema,
} from "../schemas/cattle.schema";
import type { Gender } from "../generated/prisma/enums";

export type CreateCattleDTO = z.infer<typeof createCattleSchema>["body"];
export type UpdateCattleDTO = z.infer<typeof updateCattleSchema>["body"];
export type DeleteCattleDTO = z.infer<typeof deleteCattleSchema>["params"];
export type GetCattleDTO = z.infer<typeof getCattleSchema>["params"];

export type Cattle = {
  id: string;
  name: string;
  gender: string;
  race: {
    id: string;
    name: string;
  };
  land: {
    id: string;
    name: string;
  };
};

export type CattleFilters = {
  search?: string;
  gender?: Gender | "ALL";
  landId?: string;
  raceId?: string;
};



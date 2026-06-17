import { z } from "zod";
import type {
  createLandSchema,
  updateLandSchema,
  deleteLandSchema,
  getLandSchema,
} from "../schemas/land.schema";

export type CreateLandDTO = z.infer<typeof createLandSchema>["body"];
export type UpdateLandDTO = z.infer<typeof updateLandSchema>["body"];
export type DeleteLandDTO = z.infer<typeof deleteLandSchema>["params"];
export type GetLandDTO = z.infer<typeof getLandSchema>["params"];

export type LandToDropdown = {
  id: string;
  name: string;
};

export type Land = {
  id: string;
  active: boolean;
  isRented: boolean;
  name: string;
  ubication: string;
  _count: {
    Cattles: number;
  };
};

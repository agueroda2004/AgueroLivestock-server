import { z } from "zod";
import type { createCattleMovementSchema } from "../schemas/cattle-movement.schema";

export type CreateCattleMovementDTO = z.infer<
  typeof createCattleMovementSchema
>["body"];

export type CreateCattleMovementParamsDTO = z.infer<
  typeof createCattleMovementSchema
>["params"];

export type CattleMovementType =
  | "PURCHASED"
  | "MOVED"
  | "SOLD"
  | "DIED"
  | "TRANSFERRED";

export const CATTLE_MOVEMENT_EXIT_TYPES: CattleMovementType[] = [
  "SOLD",
  "DIED",
  "TRANSFERRED",
];

export const CATTLE_MOVEMENT_LABELS: Record<CattleMovementType, string> = {
  PURCHASED: "Compra",
  MOVED: "Movimiento",
  SOLD: "Venta",
  DIED: "Fallecimiento",
  TRANSFERRED: "Traslado",
};

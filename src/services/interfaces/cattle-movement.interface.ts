import type {
  CreateCattleMovementDTO,
  CreateCattleMovementParamsDTO,
} from "../../types/cattle-movement";

export interface ICattleMovementService {
  createMovement(
    params: CreateCattleMovementParamsDTO,
    data: CreateCattleMovementDTO,
  ): Promise<string>;
}

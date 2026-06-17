import { prisma } from "../lib/prisma";
import type { ICattleMovementService } from "./interfaces/cattle-movement.interface";
import type {
  CreateCattleMovementDTO,
  CreateCattleMovementParamsDTO,
} from "../types/cattle-movement";
import { ApiError, throwNotFound } from "../errors/apiError.error";

export class CattleMovementService implements ICattleMovementService {
  async createMovement(
    params: CreateCattleMovementParamsDTO,
    data: CreateCattleMovementDTO,
  ): Promise<string> {
    const cattle = await prisma.cattle.findUnique({
      where: { id: params.id },
    });

    if (!cattle) {
      throwNotFound("Ganado no encontrado");
    }

    const fromLand = await prisma.land.findUnique({
      where: { id: data.fromLandId },
    });
    if (!fromLand) {
      throw new ApiError({
        message: "Finca no encontrada",
        statusCode: 404,
        code: "LAND_NOT_FOUND",
        reason: "El fromLandId no hace referencia a una finca existente.",
      });
    }

    if (cattle!.landId !== data.fromLandId) {
      throw new ApiError({
        message:
          "El fromLandId no coincide con la finca actual del ganado. Utilice la finca actual del ganado como fromLandId.",
        statusCode: 400,
        code: "CATTLE_MOVEMENT_INVALID_FROM_LAND",
        reason:
          "El fromLandId en el movimiento debe ser la finca en la que se encuentra actualmente el ganado.",
      });
    }

    if (data.type === "MOVED") {
      if (data.toLandId === data.fromLandId) {
        throw new ApiError({
          message: "MOVED requiere un toLandId diferente",
          statusCode: 400,
          code: "CATTLE_MOVEMENT_SAME_LAND",
          reason:
            "La finca de destino debe ser diferente de la finca actual.",
        });
      }

      const toLand = await prisma.land.findUnique({
        where: { id: data.toLandId! },
      });
      if (!toLand) {
        throw new ApiError({
          message: "Finca no encontrada",
          statusCode: 404,
          code: "LAND_NOT_FOUND",
          reason: "El toLandId no hace referencia a una finca existente.",
        });
      }
    }

    const occurredAt = data.occurredAt ? new Date(data.occurredAt) : new Date();

    const result = await prisma.$transaction(async (tx) => {
      const movement = await tx.cattleMovement.create({
        data: {
          cattleId: params.id,
          type: data.type,
          fromLandId: data.fromLandId,
          toLandId: data.type === "MOVED" ? data.toLandId! : null,
          occurredAt,
          notes: data.notes ?? null,
        },
        select: { id: true },
      });

      if (data.type === "MOVED") {
        await tx.cattle.update({
          where: { id: params.id },
          data: { landId: data.toLandId! },
        });
      } else {
        await tx.cattle.update({
          where: { id: params.id },
          data: { active: false },
        });
      }

      return movement.id;
    });

    return result;
  }
}

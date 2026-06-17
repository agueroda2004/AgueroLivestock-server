import { prisma } from "../lib/prisma";
import type { ICattleService } from "./interfaces/cattle.interface";
import type {
  Cattle,
  CattleFilters,
  CreateCattleDTO,
  UpdateCattleDTO,
} from "../types/cattle";
import { ApiError, throwNotFound } from "../errors/apiError.error";
import type { PaginatedResponse } from "../types/pagination";

export class CattleService implements ICattleService {
  async createCattle(data: CreateCattleDTO): Promise<string> {
    const existingCattle = await prisma.cattle.findUnique({
      where: { name: data.name },
    });

    if (existingCattle) {
      throw new ApiError({
        message: "Nombre de ganado ya en uso",
        statusCode: 400,
        code: "CATTLE_NAME_ALREADY_IN_USE",
        reason:
          "Este error ocurre cuando se intenta crear un ganado con un nombre que ya existe en el sistema.",
      });
    }

    const landExists = await prisma.land.findUnique({
      where: { id: data.landId },
    });

    if (!landExists) {
      throw new ApiError({
        message: "Finca no encontrada",
        statusCode: 404,
        code: "LAND_NOT_FOUND",
        reason: "No se puede crear ganado con una finca que no existe.",
      });
    }

    const raceExists = await prisma.race.findUnique({
      where: { id: data.raceId },
    });

    if (!raceExists) {
      throw new ApiError({
        message: "Raza no encontrada",
        statusCode: 404,
        code: "RACE_NOT_FOUND",
        reason: "No se puede crear ganado con una raza que no existe.",
      });
    }

    const cattle = await prisma.$transaction(async (tx) => {
      const created = await tx.cattle.create({
        data: {
          name: data.name,
          gender: data.gender,
          landId: data.landId,
          raceId: data.raceId,
        },
        select: { id: true },
      });

      await tx.cattleMovement.create({
        data: {
          cattleId: created.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: data.landId,
          occurredAt: new Date(),
        },
        select: { id: true },
      });

      return created;
    });

    return cattle.id;
  }

  async updateCattle(id: string, data: UpdateCattleDTO): Promise<string> {
    const existingCattle = await prisma.cattle.findUnique({
      where: { id },
    });

    if (!existingCattle) {
      throwNotFound("Ganado no encontrado");
    }

    if (data.name && data.name !== existingCattle!.name) {
      const nameInUse = await prisma.cattle.findUnique({
        where: { name: data.name },
      });

      if (nameInUse) {
        throw new ApiError({
          message: "Nombre de ganado ya en uso",
          statusCode: 400,
          code: "CATTLE_NAME_ALREADY_IN_USE",
          reason:
            "Este error ocurre cuando se intenta actualizar un ganado con un nombre que ya existe en el sistema.",
        });
      }
    }

    if (data.raceId && data.raceId !== existingCattle!.raceId) {
      const raceExists = await prisma.race.findUnique({
        where: { id: data.raceId },
      });

      if (!raceExists) {
        throw new ApiError({
          message: "Raza no encontrada",
          statusCode: 404,
          code: "RACE_NOT_FOUND",
          reason: "No se puede actualizar ganado con una raza que no existe.",
        });
      }
    }

    const updatedCattle = await prisma.cattle.update({
      where: { id },
      data: {
        name: data.name ?? existingCattle!.name,
        gender: data.gender ?? existingCattle!.gender,
        raceId: data.raceId ?? existingCattle!.raceId,
      },
      select: {
        id: true,
      },
    });

    return updatedCattle.id;
  }

  async deleteCattle(id: string): Promise<void> {
    const existingCattle = await prisma.cattle.findUnique({
      where: { id },
    });

    if (!existingCattle) {
      throwNotFound("Ganado no encontrado");
    }

    await prisma.cattle.delete({
      where: { id },
      select: {
        id: true,
      },
    });
  }

  async getCattle(id: string): Promise<string> {
    const cattle = await prisma.cattle.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });

    if (!cattle) {
      throwNotFound("Ganado no encontrado");
    }

    return cattle!.id;
  }

  async getCattles(
    page: number,
    limit: number,
    filters: CattleFilters,
  ): Promise<PaginatedResponse<Cattle>> {
    const where = {
      active: true,
      ...(filters.search && { name: { contains: filters.search } }),
      ...(filters.gender &&
        filters.gender !== "ALL" && { gender: filters.gender }),
      ...(filters.landId && { landId: filters.landId }),
      ...(filters.raceId && { raceId: filters.raceId }),
    };

    const [items, total] = await Promise.all([
      prisma.cattle.findMany({
        where,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          gender: true,
          name: true,
          race: {
            select: {
              id: true,
              name: true,
            },
          },
          land: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.cattle.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      pagination: {
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }
}

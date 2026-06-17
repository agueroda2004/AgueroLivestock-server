import { prisma } from "../lib/prisma";
import type { IRaceService } from "./interfaces/race.interface";
import type {
  CreateRaceDTO,
  RaceToDropdown,
  UpdateRaceDTO,
} from "../types/race";
import { ApiError, throwNotFound } from "../errors/apiError.error";

export class RaceService implements IRaceService {
  async createRace(data: CreateRaceDTO): Promise<string> {
    const existingRace = await prisma.race.findUnique({
      where: { name: data.name },
    });

    if (existingRace) {
      throw new ApiError({
        message: "Nombre de raza ya existe",
        statusCode: 400,
        code: "RACE_NAME_ALREADY_IN_USE",
        reason:
          "Este error ocurre cuando se intenta crear una raza con un nombre que ya existe en el sistema.",
      });
    }

    const race = await prisma.race.create({
      data: {
        name: data.name,
      },
      select: {
        id: true,
      },
    });

    return race.id;
  }

  async updateRace(id: string, data: UpdateRaceDTO): Promise<string> {
    const existingRace = await prisma.race.findUnique({
      where: { id },
    });

    if (!existingRace) {
      throwNotFound("Raza no encontrada");
    }

    if (data.name && data.name !== existingRace!.name) {
      const nameInUse = await prisma.race.findUnique({
        where: { name: data.name },
      });

      if (nameInUse) {
        throw new ApiError({
          message: "Nombre de raza ya existe",
          statusCode: 400,
          code: "RACE_NAME_ALREADY_IN_USE",
          reason:
            "Este error ocurre cuando se intenta actualizar una raza con un nombre que ya existe en el sistema.",
        });
      }
    }

    const updatedRace = await prisma.race.update({
      where: { id },
      data: {
        name: data.name ?? existingRace!.name,
        active: data.active ?? existingRace!.active,
      },
      select: {
        id: true,
      },
    });

    return updatedRace.id;
  }

  async deleteRace(id: string): Promise<string> {
    const existingRace = await prisma.race.findUnique({
      where: { id },
      select: {
        Cattles: {
          take: 1,
        },
      },
    });

    if (!existingRace) {
      throwNotFound("Raza no encontrada");
    }

    if (existingRace!.Cattles.length > 0) {
      throw new ApiError({
        message: "No se puede eliminar una raza con ganado asociado",
        statusCode: 400,
        code: "RACE_HAS_CATTLE_ASSOCIATED",
        reason:
          "Este error ocurre cuando se intenta eliminar una raza que tiene ganado asociado. Por favor, elimine o reasigne el ganado antes de eliminar la raza.",
      });
    }

    const deletedRace = await prisma.race.delete({
      where: { id },
      select: {
        id: true,
      },
    });

    return deletedRace.id;
  }

  async getRace(id: string): Promise<string> {
    const race = await prisma.race.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });

    if (!race) {
      throwNotFound("Raza no encontrada");
    }

    return race!.id;
  }

  async getRaces() {
    return await prisma.race.findMany({
      select: {
        id: true,
        name: true,
        active: true,
        _count: {
          select: { Cattles: true },
        },
      },
    });
  }

  async getRacesToDropdown(): Promise<RaceToDropdown[]> {
    return await prisma.race.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
      },
    });
  }
}

import { prisma } from "../lib/prisma";
import type { ILandService } from "./interfaces/land.interface";
import type {
  CreateLandDTO,
  Land,
  LandToDropdown,
  UpdateLandDTO,
} from "../types/land";
import { ApiError, throwNotFound } from "../errors/apiError.error";

export class LandService implements ILandService {
  async createLand(data: CreateLandDTO): Promise<string> {
    const existingLand = await prisma.land.findUnique({
      where: { name: data.name },
    });

    if (existingLand) {
      throw new ApiError({
        message: "Nombre de finca ya en uso",
        statusCode: 400,
        code: "LAND_NAME_ALREADY_IN_USE",
        reason:
          "Este error ocurre cuando se intenta crear una finca con un nombre que ya existe en el sistema.",
      });
    }

    const land = await prisma.land.create({
      data: {
        name: data.name,
        ubication: data.ubication,
        isRented: data.isRented ?? false,
        active: data.active ?? true,
      },
      select: {
        id: true,
      },
    });

    return land.id;
  }

  async updateLand(id: string, data: UpdateLandDTO): Promise<string> {
    const existingLand = await prisma.land.findUnique({
      where: { id },
    });

    if (!existingLand) {
      throwNotFound("Finca no encontrada");
    }

    if (data.name && data.name !== existingLand!.name) {
      const nameInUse = await prisma.land.findUnique({
        where: { name: data.name },
      });

      if (nameInUse) {
        throw new ApiError({
          message: "Nombre de finca ya en uso",
          statusCode: 400,
          code: "LAND_NAME_ALREADY_IN_USE",
          reason:
            "Este error ocurre cuando se intenta actualizar una finca con un nombre que ya existe en el sistema.",
        });
      }
    }

    const updatedLand = await prisma.land.update({
      where: { id },
      data: {
        name: data.name ?? existingLand!.name,
        ubication: data.ubication ?? existingLand!.ubication,
        isRented: data.isRented ?? existingLand!.isRented,
        active: data.active ?? existingLand!.active,
      },
      select: {
        id: true,
      },
    });

    return updatedLand.id;
  }

  async deleteLand(id: string): Promise<string> {
    const existingLand = await prisma.land.findUnique({
      where: { id },
      select: {
        Cattles: {
          take: 1,
        },
      },
    });

    if (!existingLand) {
      throwNotFound("Finca no encontrada");
    }

    if (existingLand!.Cattles.length > 0) {
      throw new ApiError({
        message: "No se puede eliminar una finca con ganado asociado",
        statusCode: 400,
        code: "LAND_HAS_CATTLE_ASSOCIATED",
        reason:
          "Este error ocurre cuando se intenta eliminar una finca que tiene ganado asociado. Por favor, elimine o reasigne el ganado antes de eliminar la finca.",
      });
    }

    const deletedLand = await prisma.land.delete({
      where: { id },
      select: {
        id: true,
      },
    });

    return deletedLand!.id;
  }

  async getLand(id: string): Promise<Land> {
    const land = await prisma.land.findUnique({
      where: { id },
      select: {
        id: true,
        active: true,
        isRented: true,
        name: true,
        ubication: true,
        _count: {
          select: {
            Cattles: true,
          },
        },
      },
    });

    if (!land) {
      throwNotFound("Finca no encontrada");
    }

    return land!;
  }

  async getLands(): Promise<Land[]> {
    const lands = await prisma.land.findMany({
      select: {
        id: true,
        active: true,
        isRented: true,
        name: true,
        ubication: true,
        _count: {
          select: {
            Cattles: true,
          },
        },
      },
    });

    return lands;
  }

  async getLandsToDropdown(): Promise<LandToDropdown[]> {
    const lands = await prisma.land.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
      },
    });

    return lands;
  }
}

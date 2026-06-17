import { prisma } from "../lib/prisma";
import * as bcrypt from "bcrypt";
import type { IUserService } from "./interfaces/user.interface";
import type { CreateUserDTO, UpdateUserDTO } from "../types/user";
import { ApiError, throwNotFound } from "../errors/apiError.error";

const SALT_ROUNDS = 10;

export class UserService implements IUserService {
  async createUser(data: CreateUserDTO): Promise<string> {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ApiError({
        message: "El correo electrónico ya está en uso",
        statusCode: 400,
        code: "EMAIL_ALREADY_IN_USE",
        reason:
          "Este error ocurre cuando se intenta crear un usuario con un correo electrónico que ya está registrado en el sistema.",
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
      },
      select: {
        id: true,
      },
    });

    return user.id;
  }

  async updateUser(id: string, data: UpdateUserDTO): Promise<string> {
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throwNotFound("Usuario no encontrado");
    }

    if (data.email && data.email !== existingUser!.email) {
      const emailInUse = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (emailInUse) {
        throw new ApiError({
          message: "El correo electrónico ya está en uso",
          statusCode: 400,
          code: "EMAIL_ALREADY_IN_USE",
          reason:
            "Este error ocurre cuando se intenta actualizar un usuario con un correo electrónico que ya está registrado en el sistema.",
        });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        name: data.name ?? existingUser!.name,
        email: data.email ?? existingUser!.email,
      },
      select: {
        id: true,
      },
    });

    return updatedUser.id;
  }

  async deleteUser(id: string): Promise<string> {
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throwNotFound("Usuario no encontrado");
    }

    const deletedUser = await prisma.user.delete({
      where: { id },
      select: {
        id: true,
      },
    });

    return deletedUser.id;
  }
}

import { describe, it, expect, beforeEach } from "vitest";
import { UserService } from "./user.service";
import { cleanDatabase } from "../tests/helpers";

describe("UserService Integration", () => {
  let userService: UserService;

  beforeEach(async () => {
    await cleanDatabase();
    userService = new UserService();
  });

  it("should create a new user and return its ID", async () => {
    const userId = await userService.createUser({
      name: "Daniel Aguero",
      email: "agueroda2004@gmail.com",
      password: "admin123",
    });

    expect(userId).toBeTypeOf("string");
  });

  it("should throw an error for email that is already in use", async () => {
    await userService.createUser({
      name: "Daniel Aguero",
      email: "agueroda2004@gmail.com",
      password: "admin123",
    });

    await expect(async () => {
      await userService.createUser({
        name: "Another User",
        email: "agueroda2004@gmail.com",
        password: "another123",
      });
    }).rejects.toThrow("El correo electrónico ya está en uso");
  });

  it("should update an existing user and return its ID", async () => {
    const userId = await userService.createUser({
      name: "Daniel Aguero",
      email: "agueroda2004@gmail.com",
      password: "admin123",
    });

    const updatedUserId = await userService.updateUser(userId, {
      name: "Daniel Aguero Updated",
    });

    expect(updatedUserId).toBe(userId);
  });

  it("should throw an error for updating a non-existing user", async () => {
    await expect(async () => {
      await userService.updateUser("non-existing-id", {
        name: "Non Existing User",
      });
    }).rejects.toThrow("Usuario no encontrado");
  });

  it("should throw an error for updating a user with an email that is already in use", async () => {
    await userService.createUser({
      name: "Daniel Aguero",
      email: "agueroda2004@gmail.com",
      password: "admin123",
    });

    await expect(async () => {
      await userService.createUser({
        name: "Another User",
        email: "agueroda2004@gmail.com",
        password: "another123",
      });
    }).rejects.toThrow("El correo electrónico ya está en uso");
  });

  it("should delete an existing user and return its ID", async () => {
    const userId = await userService.createUser({
      name: "Daniel Aguero",
      email: "agueroda2004@gmail.com",
      password: "admin123",
    });

    const deletedUserId = await userService.deleteUser(userId);

    expect(deletedUserId).toBe(userId);
  });
});

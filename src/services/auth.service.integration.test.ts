import { describe, it, expect, beforeEach } from "vitest";
import { AuthService } from "./auth.service";
import { cleanDatabase, createTestUser } from "../tests/helpers";

describe("AuthService Integration", () => {
  let authService: AuthService;

  beforeEach(async () => {
    await cleanDatabase();
    authService = new AuthService();
  });

  it("should validate existing user", async () => {
    const user = await createTestUser({ email: "test@test.com" });

    const result = await authService.validateUser({
      email: "test@test.com",
      password: "admin123",
    });

    expect(result?.id).toBe(user.id);
    expect(result?.role).toBe(user.role);
  });

  it("should return a generated token for valid user", async () => {
    const user = await createTestUser({ email: "test2@test.com" });

    const validated = await authService.validateUser({
      email: "test2@test.com",
      password: "admin123",
    });

    const token = authService.generateToken(validated!.id, validated!.role);
    expect(token).toBeTypeOf("string");
  });

  it("should verify a valid token", async () => {
    const user = await createTestUser({ email: "test3@test.com" });

    const validated = await authService.validateUser({
      email: "test3@test.com",
      password: "admin123",
    });

    const token = authService.generateToken(validated!.id, validated!.role);

    const verified = authService.verifyToken(token);

    expect(verified.userId).toBe(user.id);
    expect(verified.role).toBe(user.role);
  });
});

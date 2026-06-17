import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { authRoute } from "./auth.route";
import { cleanDatabase, createTestUser } from "../tests/helpers";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;

beforeAll(async () => {
  await cleanDatabase();
  const container = createContainer();
  app = createTestApp(authRoute(container.authService));
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
});

describe("POST /auth/login", () => {
  it("should return token for valid credentials", async () => {
    const user = await createTestUser({ email: "test@test.com" });

    const response = await request(app)
      .post("/login")
      .send({
        email: "test@test.com",
        password: "admin123",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.data).toHaveProperty("token");
    expect(typeof response.body.data.token).toBe("string");
  });

  it("should return 401 for invalid password", async () => {
    await createTestUser({ email: "test@test.com" });

    const response = await request(app)
      .post("/login")
      .send({
        email: "test@test.com",
        password: "wrongpassword",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("should return 401 for non-existent user", async () => {
    const response = await request(app)
      .post("/login")
      .send({
        email: "nonexistent@test.com",
        password: "admin123",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("should return 400 when email is missing", async () => {
    const response = await request(app)
      .post("/login")
      .send({
        password: "admin123",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when password is missing", async () => {
    const response = await request(app)
      .post("/login")
      .send({
        email: "test@test.com",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 for invalid email format", async () => {
    const response = await request(app)
      .post("/login")
      .send({
        email: "not-an-email",
        password: "admin123",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});
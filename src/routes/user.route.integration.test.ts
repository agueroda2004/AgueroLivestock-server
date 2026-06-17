import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { userRoutes } from "./user.route";
import { cleanDatabase, createTestUser, generateAdminToken } from "../tests/helpers";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

beforeAll(async () => {
  await cleanDatabase();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(userRoutes(container.userService, container.authService));
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
});

describe("POST /users", () => {
  it("should return 201 with valid data", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Test User",
        email: "agueroda2004@gmail.com",
        password: "admin123",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("User created successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 400 when name is missing", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ email: "john@test.com", password: "123456" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when email is invalid", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "John", email: "not-email", password: "123456" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when password is too short", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "John", email: "john@test.com", password: "123" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 for duplicate email", async () => {
    await createTestUser({ email: "exists@test.com" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "John", email: "exists@test.com", password: "123456" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("EMAIL_ALREADY_IN_USE");
  });

  it("should return 201 without token since POST /users is public", async () => {
    const response = await request(app).post("/").send({
      name: "Public Test User",
      email: "public@test.com",
      password: "admin123",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });
});
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { landRoutes } from "./land.route";
import { cleanDatabase, createTestLand, generateAdminToken } from "../tests/helpers";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

beforeAll(async () => {
  await cleanDatabase();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(landRoutes(container.landService, container.authService));
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
});

describe("POST /lands", () => {
  it("should return 201 with valid data", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Test Land",
        ubication: "Test Ubication",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Land created successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 400 when name is missing", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ubication: "Test Ubication" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when ubication is missing", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Test Land" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 for duplicate name", async () => {
    await createTestLand({ name: "Existing Land" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Existing Land", ubication: "Some Ubication" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("LAND_NAME_ALREADY_IN_USE");
  });

  it("should return 401 without token", async () => {
    const response = await request(app).post("/").send({
      name: "Test Land",
      ubication: "Test Ubication",
    });

    expect(response.status).toBe(401);
  });

  it("should return 403 with non-admin token", async () => {
    const { createTestUser } = await import("../tests/helpers");
    const user = await createTestUser();
    const jwt = await import("jsonwebtoken");
    const token = jwt.default.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET || "test-secret");

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test Land",
        ubication: "Test Ubication",
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Admin access required");
  });
});

describe("PATCH /lands/:id", () => {
  it("should return 200 with valid data", async () => {
    const land = await createTestLand({ name: "Original Land" });

    const response = await request(app)
      .patch(`/${land.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Land" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Land updated successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when land not found", async () => {
    const response = await request(app)
      .patch("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Land" });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for duplicate name", async () => {
    await createTestLand({ name: "Existing Land" });
    const land = await createTestLand({ name: "Original Land" });

    const response = await request(app)
      .patch(`/${land.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Existing Land" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("LAND_NAME_ALREADY_IN_USE");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app)
      .patch("/invalid-uuid")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Land" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});

describe("DELETE /lands/:id", () => {
  it("should return 200 when land is deleted", async () => {
    const land = await createTestLand({ name: "To Delete" });

    const response = await request(app)
      .delete(`/${land.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Land deleted successfully");
  });

  it("should return 404 when land not found", async () => {
    const response = await request(app)
      .delete("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app)
      .delete("/invalid-uuid")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});

describe("GET /lands/:id", () => {
  it("should return 200 when land is found", async () => {
    const land = await createTestLand({ name: "To Get" });

    const response = await request(app).get(`/${land.id}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Land retrieved successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when land not found", async () => {
    const response = await request(app)
      .get("/00000000-0000-0000-0000-000000000000");

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app).get("/invalid-uuid");

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});
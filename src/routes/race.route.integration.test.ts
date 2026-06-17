import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { raceRoutes } from "./race.route";
import { cleanDatabase, createTestRace, generateAdminToken } from "../tests/helpers";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

beforeAll(async () => {
  await cleanDatabase();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(raceRoutes(container.raceService, container.authService));
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
});

describe("POST /races", () => {
  it("should return 201 with valid data", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Angus" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Race created successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 400 when name is missing", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 for duplicate name", async () => {
    await createTestRace({ name: "Holstein" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Holstein" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("RACE_NAME_ALREADY_IN_USE");
  });
});

describe("PATCH /races/:id", () => {
  it("should return 200 with valid data", async () => {
    const race = await createTestRace({ name: "Brahman" });

    const response = await request(app)
      .patch(`/${race.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Nelore" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Race updated successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when race not found", async () => {
    const response = await request(app)
      .patch("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "New Name" });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for duplicate name", async () => {
    await createTestRace({ name: "Hereford" });
    const race = await createTestRace({ name: "Charolais" });

    const response = await request(app)
      .patch(`/${race.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Hereford" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("RACE_NAME_ALREADY_IN_USE");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app)
      .patch("/invalid-uuid")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "New Name" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});

describe("DELETE /races/:id", () => {
  it("should return 200 and status deleted when no cattle related", async () => {
    const race = await createTestRace({ name: "Pure Breed" });

    const response = await request(app)
      .delete(`/${race.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Race deleted successfully");
  });

  it("should return 404 when race not found", async () => {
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

describe("GET /races/:id", () => {
  it("should return 200 when race is found", async () => {
    const race = await createTestRace({ name: "Found Race" });

    const response = await request(app).get(`/${race.id}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Race retrieved successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when race not found", async () => {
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
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { cattleRoutes } from "./cattle.route";
import { cleanDatabase, createTestLand, createTestRace, createTestCattle, generateAdminToken } from "../tests/helpers";
import { prisma } from "../lib/prisma";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

beforeAll(async () => {
  await cleanDatabase();
  await prisma.cattleMovement.deleteMany();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(
    cattleRoutes(
      container.cattleService,
      container.cattleMovementService,
      container.authService,
    ),
  );
});

beforeEach(async () => {
  await cleanDatabase();
  await prisma.cattleMovement.deleteMany();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.cattleMovement.deleteMany();
});

describe("POST /cattles", () => {
  it("should return 201 with valid data", async () => {
    const land = await createTestLand({ name: "Land for Cattle Create" });
    const race = await createTestRace({ name: "Race for Cattle Create" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Bull 001",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Cattle created successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 400 when name is missing", async () => {
    const land = await createTestLand({ name: "Land for Cattle Create 2" });
    const race = await createTestRace({ name: "Race for Cattle Create 2" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when gender is invalid", async () => {
    const land = await createTestLand({ name: "Land for Cattle Create 3" });
    const race = await createTestRace({ name: "Race for Cattle Create 3" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Bull 002",
        gender: "INVALID",
        landId: land.id,
        raceId: race.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 404 when land not found", async () => {
    const race = await createTestRace({ name: "Race for Cattle Create 4" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Bull 003",
        gender: "MALE",
        landId: "00000000-0000-0000-0000-000000000000",
        raceId: race.id,
      });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("LAND_NOT_FOUND");
  });

  it("should return 404 when race not found", async () => {
    const land = await createTestLand({ name: "Land for Cattle Create 5" });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Bull 004",
        gender: "MALE",
        landId: land.id,
        raceId: "00000000-0000-0000-0000-000000000000",
      });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("RACE_NOT_FOUND");
  });

  it("should return 400 for duplicate name", async () => {
    const land = await createTestLand({ name: "Land for Cattle Create 6" });
    const race = await createTestRace({ name: "Race for Cattle Create 6" });

    await createTestCattle({
      name: "Duplicate Cattle",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Duplicate Cattle",
        gender: "FEMALE",
        landId: land.id,
        raceId: race.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("CATTLE_NAME_ALREADY_IN_USE");
  });
});

describe("PATCH /cattles/:id", () => {
  it("should return 200 with valid data", async () => {
    const land = await createTestLand({ name: "Land for Cattle Update" });
    const race = await createTestRace({ name: "Race for Cattle Update" });
    const cattle = await createTestCattle({
      name: "Cattle to Update",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .patch(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Cattle" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Cattle updated successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when cattle not found", async () => {
    const response = await request(app)
      .patch("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Name" });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for duplicate name", async () => {
    const land = await createTestLand({ name: "Land for Cattle Update 2" });
    const race = await createTestRace({ name: "Race for Cattle Update 2" });

    await createTestCattle({
      name: "Existing Cattle Name",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const cattle = await createTestCattle({
      name: "Another Cattle",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .patch(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Existing Cattle Name" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("CATTLE_NAME_ALREADY_IN_USE");
  });

  it("should return 400 when trying to update land via PATCH", async () => {
    const land = await createTestLand({ name: "Land for Cattle Update 3" });
    const race = await createTestRace({ name: "Race for Cattle Update 3" });
    const cattle = await createTestCattle({
      name: "Cattle to Update Land",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .patch(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ landId: "00000000-0000-0000-0000-000000000000" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 404 when updating with non-existent race", async () => {
    const land = await createTestLand({ name: "Land for Cattle Update 4" });
    const race = await createTestRace({ name: "Race for Cattle Update 4" });
    const cattle = await createTestCattle({
      name: "Cattle to Update Race",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .patch(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ raceId: "00000000-0000-0000-0000-000000000000" });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("RACE_NOT_FOUND");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app)
      .patch("/invalid-uuid")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Name" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});

describe("DELETE /cattles/:id", () => {
  it("should return 200 when cattle is deleted", async () => {
    const land = await createTestLand({ name: "Land for Cattle Delete" });
    const race = await createTestRace({ name: "Race for Cattle Delete" });
    const cattle = await createTestCattle({
      name: "Cattle to Delete",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .delete(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Cattle deleted successfully");
  });

  it("should return 404 when cattle not found", async () => {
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

describe("GET /cattles/:id", () => {
  it("should return 200 when cattle is found", async () => {
    const land = await createTestLand({ name: "Land for Cattle Get" });
    const race = await createTestRace({ name: "Race for Cattle Get" });
    const cattle = await createTestCattle({
      name: "Cattle to Get",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .get(`/${cattle.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Cattle retrieved successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 404 when cattle not found", async () => {
    const response = await request(app)
      .get("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("should return 400 for invalid UUID", async () => {
    const response = await request(app)
      .get("/invalid-uuid")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });
});
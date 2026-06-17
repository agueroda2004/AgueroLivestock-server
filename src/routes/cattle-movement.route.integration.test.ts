import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { cattleRoutes } from "./cattle.route";
import {
  cleanDatabase,
  createTestCattle,
  createTestLand,
  createTestRace,
  generateAdminToken,
} from "../tests/helpers";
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

describe("POST /cattles/:id/movements", () => {
  it("should return 201 when moving a cattle to a different land", async () => {
    const fromLand = await createTestLand({ name: "Route Move From" });
    const toLand = await createTestLand({ name: "Route Move To" });
    const race = await createTestRace({ name: "Route Move Race" });
    const cattle = await createTestCattle({
      name: "Route Move Cattle",
      gender: "MALE",
      landId: fromLand.id,
      raceId: race.id,
    });

    const response = await request(app)
      .post(`/${cattle.id}/movements`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "MOVED",
        fromLandId: fromLand.id,
        toLandId: toLand.id,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("id");

    const updated = await prisma.cattle.findUnique({
      where: { id: cattle.id },
    });
    expect(updated?.landId).toBe(toLand.id);
  });

  it("should return 201 when registering a SOLD movement and deactivate the cattle", async () => {
    const land = await createTestLand({ name: "Route Sold Land" });
    const race = await createTestRace({ name: "Route Sold Race" });
    const cattle = await createTestCattle({
      name: "Route Sold Cattle",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .post(`/${cattle.id}/movements`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "SOLD",
        fromLandId: land.id,
      });

    expect(response.status).toBe(201);
    const updated = await prisma.cattle.findUnique({
      where: { id: cattle.id },
    });
    expect(updated?.active).toBe(false);
  });

  it("should return 401 without a token", async () => {
    const land = await createTestLand({ name: "Route No Token Land" });
    const cattle = await createTestCattle({
      name: "Route No Token Cattle",
      gender: "MALE",
      landId: land.id,
      raceId: (await createTestRace({ name: "Route No Token Race" })).id,
    });

    const response = await request(app).post(`/${cattle.id}/movements`).send({
      type: "MOVED",
      fromLandId: land.id,
      toLandId: land.id,
    });

    expect(response.status).toBe(401);
  });

  it("should return 400 when MOVED is missing toLandId", async () => {
    const land = await createTestLand({ name: "Route Missing To" });
    const race = await createTestRace({ name: "Route Missing To Race" });
    const cattle = await createTestCattle({
      name: "Route Missing To Cattle",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const response = await request(app)
      .post(`/${cattle.id}/movements`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "MOVED",
        fromLandId: land.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when fromLandId does not match the cattle's current land", async () => {
    const landA = await createTestLand({ name: "Route Mismatch A" });
    const landB = await createTestLand({ name: "Route Mismatch B" });
    const race = await createTestRace({ name: "Route Mismatch Race" });
    const cattle = await createTestCattle({
      name: "Route Mismatch Cattle",
      gender: "MALE",
      landId: landA.id,
      raceId: race.id,
    });

    const response = await request(app)
      .post(`/${cattle.id}/movements`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "MOVED",
        fromLandId: landB.id,
        toLandId: landA.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("CATTLE_MOVEMENT_INVALID_FROM_LAND");
  });

  it("should return 404 when the cattle does not exist", async () => {
    const fromLand = await createTestLand({ name: "Route Ghost From" });
    const toLand = await createTestLand({ name: "Route Ghost To" });

    const response = await request(app)
      .post(`/00000000-0000-0000-0000-000000000000/movements`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "MOVED",
        fromLandId: fromLand.id,
        toLandId: toLand.id,
      });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });
});

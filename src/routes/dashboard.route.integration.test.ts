import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { dashboardRoutes } from "./dashboard.route";
import { cleanDatabase, createTestLand, createTestRace, generateAdminToken } from "../tests/helpers";
import { prisma } from "../lib/prisma";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

beforeAll(async () => {
  await cleanDatabase();
  await prisma.transaction.deleteMany();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(
    dashboardRoutes(container.dashboardService, container.authService),
  );
});

beforeEach(async () => {
  await cleanDatabase();
  await prisma.transaction.deleteMany();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.transaction.deleteMany();
});

describe("GET /dashboard/stats", () => {
  it("should return 200 with empty stats when no data exists", async () => {
    const response = await request(app)
      .get("/stats")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Dashboard stats retrieved successfully");
    expect(response.body.data.kpis).toEqual({
      totalCattle: 0,
      totalLands: 0,
      totalRaces: 0,
      totalIncome: 0,
      totalExpense: 0,
      netProfit: 0,
    });
  });

  it("should return 401 when no token is provided", async () => {
    const response = await request(app).get("/stats");

    expect(response.status).toBe(401);
  });

  it("should return 400 when dateFrom is not a valid date", async () => {
    const response = await request(app)
      .get("/stats?dateFrom=not-a-date")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when dateFrom is after dateTo", async () => {
    const response = await request(app)
      .get("/stats?dateFrom=2026-12-31&dateTo=2026-01-01")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when landId is not a valid UUID", async () => {
    const response = await request(app)
      .get("/stats?landId=not-a-uuid")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return aggregated data within the given range", async () => {
    const land = await createTestLand({ name: "Land Stats" });
    const race = await createTestRace({ name: "Race Stats" });
    await prisma.cattle.create({
      data: {
        name: "Cattle Stats 1",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
        active: true,
      },
    });

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    await prisma.transaction.createMany({
      data: [
        {
          type: "INCOME",
          category: "SALE",
          amount: 2000,
          date: new Date(`${year}-${month}-04T12:00:00Z`),
          description: "Sale in range",
        },
        {
          type: "EXPENSE",
          category: "PURCHASE",
          amount: 500,
          date: new Date(`${year}-${month}-06T12:00:00Z`),
          description: "Buy in range",
        },
        {
          type: "INCOME",
          category: "SALE",
          amount: 9000,
          date: new Date("2000-01-01T12:00:00Z"),
          description: "Old sale",
        },
      ],
    });

    const response = await request(app)
      .get(`/stats?dateFrom=${year}-${month}-01&dateTo=${year}-${month}-28`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.kpis.totalCattle).toBe(1);
    expect(response.body.data.kpis.totalIncome).toBe(2000);
    expect(response.body.data.kpis.totalExpense).toBe(500);
    expect(response.body.data.kpis.netProfit).toBe(1500);
  });
});

import { describe, it, expect, beforeEach } from "vitest";
import { DashboardService } from "./dashboard.service";
import { prisma } from "../lib/prisma";
import {
  cleanDatabase,
  createTestLand,
  createTestRace,
} from "../tests/helpers";

describe("DashboardService Integration", () => {
  let dashboardService: DashboardService;

  beforeEach(async () => {
    await cleanDatabase();
    await prisma.transaction.deleteMany();
    await prisma.cattleMovement.deleteMany();
    dashboardService = new DashboardService();
  });

  it("returns zeroed stats when there is no data", async () => {
    const stats = await dashboardService.getStats({});

    expect(stats.kpis.totalCattle).toBe(0);
    expect(stats.kpis.totalLands).toBe(0);
    expect(stats.kpis.totalRaces).toBe(0);
    expect(stats.kpis.totalIncome).toBe(0);
    expect(stats.kpis.totalExpense).toBe(0);
    expect(stats.kpis.netProfit).toBe(0);
    expect(stats.financial.monthly).toEqual([]);
    expect(stats.financial.expensesByCategory).toEqual([
      { category: "SALE", total: 0 },
      { category: "PURCHASE", total: 0 },
      { category: "SALARY", total: 0 },
      { category: "SUPPLY", total: 0 },
    ]);
    expect(stats.livestock.cattleByGender).toEqual([]);
    expect(stats.livestock.cattleByRace).toEqual([]);
    expect(stats.livestock.cattleByLand).toEqual([]);
    expect(stats.livestock.cattleOverTime).toEqual([]);
  });

  it("aggregates income, expense and net profit within the given range", async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const todayIso = `${year}-${month}-${day}`;

    await prisma.transaction.createMany({
      data: [
        {
          type: "INCOME",
          category: "SALE",
          amount: 1000,
          date: new Date(`${year}-${month}-01T12:00:00Z`),
          description: "Sale A",
        },
        {
          type: "INCOME",
          category: "SALE",
          amount: 500,
          date: new Date(`${year}-${month}-05T12:00:00Z`),
          description: "Sale B",
        },
        {
          type: "EXPENSE",
          category: "PURCHASE",
          amount: 300,
          date: new Date(`${year}-${month}-07T12:00:00Z`),
          description: "Buy A",
        },
        {
          type: "EXPENSE",
          category: "SALARY",
          amount: 200,
          date: new Date(`${year}-${month}-10T12:00:00Z`),
          description: "Salary A",
        },
      ],
    });

    const stats = await dashboardService.getStats({
      dateFrom: `${year}-${month}-01`,
      dateTo: todayIso,
    });

    expect(stats.kpis.totalIncome).toBe(1500);
    expect(stats.kpis.totalExpense).toBe(500);
    expect(stats.kpis.netProfit).toBe(1000);
  });

  it("ignores transactions outside the date range", async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    await prisma.transaction.create({
      data: {
        type: "INCOME",
        category: "SALE",
        amount: 9999,
        date: new Date(`${year}-${month}-15T12:00:00Z`),
        description: "Sale in range",
      },
    });
    await prisma.transaction.create({
      data: {
        type: "EXPENSE",
        category: "SUPPLY",
        amount: 8000,
        date: new Date("1999-01-01T12:00:00Z"),
        description: "Old expense",
      },
    });

    const stats = await dashboardService.getStats({
      dateFrom: `${year}-${month}-01`,
      dateTo: `${year}-${month}-28`,
    });

    expect(stats.kpis.totalIncome).toBe(9999);
    expect(stats.kpis.totalExpense).toBe(0);
  });

  it("returns monthly buckets ordered ascending", async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    await prisma.transaction.createMany({
      data: [
        {
          type: "INCOME",
          category: "SALE",
          amount: 100,
          date: new Date(`${year}-${month}-02T12:00:00Z`),
          description: "Sale current",
        },
        {
          type: "EXPENSE",
          category: "PURCHASE",
          amount: 50,
          date: new Date(`${year}-${month}-03T12:00:00Z`),
          description: "Purchase current",
        },
      ],
    });

    const stats = await dashboardService.getStats({
      dateFrom: `${year}-${month}-01`,
      dateTo: `${year}-${month}-28`,
    });

    expect(stats.financial.monthly).toHaveLength(1);
    const [bucket] = stats.financial.monthly;
    expect(bucket?.income).toBe(100);
    expect(bucket?.expense).toBe(50);
  });

  it("groups expenses by category including zero buckets", async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    await prisma.transaction.createMany({
      data: [
        {
          type: "EXPENSE",
          category: "PURCHASE",
          amount: 700,
          date: new Date(`${year}-${month}-05T12:00:00Z`),
          description: "Buy",
        },
        {
          type: "INCOME",
          category: "SALE",
          amount: 400,
          date: new Date(`${year}-${month}-06T12:00:00Z`),
          description: "Sale",
        },
      ],
    });

    const stats = await dashboardService.getStats({
      dateFrom: `${year}-${month}-01`,
      dateTo: `${year}-${month}-28`,
    });

    const byCat = stats.financial.expensesByCategory;
    expect(byCat.find((c) => c.category === "PURCHASE")?.total).toBe(700);
    expect(byCat.find((c) => c.category === "SALE")?.total).toBe(0);
    expect(byCat.find((c) => c.category === "SALARY")?.total).toBe(0);
    expect(byCat.find((c) => c.category === "SUPPLY")?.total).toBe(0);
  });

  it("counts active cattle by gender, race and land", async () => {
    const land1 = await createTestLand({ name: "Land 1" });
    const land2 = await createTestLand({ name: "Land 2" });
    const race1 = await createTestRace({ name: "Race 1" });
    const race2 = await createTestRace({ name: "Race 2" });

    await prisma.cattle.create({
      data: {
        name: "Cattle A",
        gender: "MALE",
        landId: land1.id,
        raceId: race1.id,
        active: true,
      },
    });
    await prisma.cattle.create({
      data: {
        name: "Cattle B",
        gender: "MALE",
        landId: land1.id,
        raceId: race1.id,
        active: true,
      },
    });
    await prisma.cattle.create({
      data: {
        name: "Cattle C",
        gender: "FEMALE",
        landId: land2.id,
        raceId: race2.id,
        active: true,
      },
    });
    await prisma.cattle.create({
      data: {
        name: "Cattle D",
        gender: "FEMALE",
        landId: land2.id,
        raceId: race2.id,
        active: false,
      },
    });

    const stats = await dashboardService.getStats({});

    expect(stats.kpis.totalCattle).toBe(3);
    expect(stats.livestock.cattleByGender).toEqual(
      expect.arrayContaining([
        { gender: "MALE", total: 2 },
        { gender: "FEMALE", total: 1 },
      ]),
    );
    expect(stats.livestock.cattleByRace).toEqual(
      expect.arrayContaining([
        { raceId: race1.id, raceName: "Race 1", total: 2 },
        { raceId: race2.id, raceName: "Race 2", total: 1 },
      ]),
    );
    expect(stats.livestock.cattleByLand).toEqual(
      expect.arrayContaining([
        { landId: land1.id, landName: "Land 1", total: 2 },
        { landId: land2.id, landName: "Land 2", total: 1 },
      ]),
    );
  });

  it("filters cattle KPIs and charts when landId is provided", async () => {
    const land1 = await createTestLand({ name: "Filter Land 1" });
    const land2 = await createTestLand({ name: "Filter Land 2" });
    const race1 = await createTestRace({ name: "Filter Race 1" });
    const race2 = await createTestRace({ name: "Filter Race 2" });

    await prisma.cattle.createMany({
      data: [
        {
          name: "Filter Cattle A",
          gender: "MALE",
          landId: land1.id,
          raceId: race1.id,
          active: true,
        },
        {
          name: "Filter Cattle B",
          gender: "FEMALE",
          landId: land1.id,
          raceId: race1.id,
          active: true,
        },
        {
          name: "Filter Cattle C",
          gender: "MALE",
          landId: land2.id,
          raceId: race2.id,
          active: true,
        },
      ],
    });

    const stats = await dashboardService.getStats({ landId: land1.id });

    expect(stats.kpis.totalCattle).toBe(2);
    expect(stats.kpis.totalLands).toBe(1);
    expect(stats.kpis.totalRaces).toBe(1);
    expect(stats.livestock.cattleByGender).toEqual(
      expect.arrayContaining([
        { gender: "MALE", total: 1 },
        { gender: "FEMALE", total: 1 },
      ]),
    );
    expect(stats.livestock.cattleByRace).toEqual([
      { raceId: race1.id, raceName: "Filter Race 1", total: 2 },
    ]);
    expect(stats.livestock.cattleByLand).toEqual([
      { landId: land1.id, landName: "Filter Land 1", total: 2 },
    ]);
  });

  it("does not affect financial KPIs and charts when landId is provided", async () => {
    const land = await createTestLand({ name: "Land Tx Filter" });
    const race = await createTestRace({ name: "Race Tx Filter" });
    await prisma.cattle.create({
      data: {
        name: "Cattle Tx Filter",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
        active: true,
      },
    });

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    await prisma.transaction.create({
      data: {
        type: "INCOME",
        category: "SALE",
        amount: 1000,
        date: new Date(`${year}-${month}-10T12:00:00Z`),
        description: "Unaffected by land filter",
      },
    });

    const stats = await dashboardService.getStats({
      dateFrom: `${year}-${month}-01`,
      dateTo: `${year}-${month}-28`,
      landId: land.id,
    });

    expect(stats.kpis.totalIncome).toBe(1000);
    expect(stats.financial.monthly).toHaveLength(1);
    expect(stats.financial.monthly[0]?.income).toBe(1000);
  });

  it("builds cattleOverTime as cumulative counts per land and month from movements", async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const land = await createTestLand({ name: "Over Time Land" });
    const race = await createTestRace({ name: "Over Time Race" });

    const cattleA = await prisma.cattle.create({
      data: {
        name: "OverTime A",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
        active: true,
      },
    });
    const cattleB = await prisma.cattle.create({
      data: {
        name: "OverTime B",
        gender: "FEMALE",
        landId: land.id,
        raceId: race.id,
        active: true,
      },
    });

    await prisma.cattleMovement.createMany({
      data: [
        {
          cattleId: cattleA.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: land.id,
          occurredAt: new Date(year, month, 5, 12, 0, 0, 0),
        },
        {
          cattleId: cattleB.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: land.id,
          occurredAt: new Date(year, month, 20, 12, 0, 0, 0),
        },
      ],
    });

    const dateFrom = new Date(year, month, 1, 0, 0, 0, 0);
    const dateTo = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const stats = await dashboardService.getStats({
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
    });

    expect(stats.livestock.cattleOverTime).toHaveLength(1);
    const only = stats.livestock.cattleOverTime[0];
    expect(only?.landId).toBe(land.id);
    expect(only?.landName).toBe("Over Time Land");
    expect(only?.count).toBe(2);
  });

  it("rebuilds cattleOverTime when a cattle is moved between lands", async () => {
    const landA = await createTestLand({ name: "Land A Move" });
    const landB = await createTestLand({ name: "Land B Move" });
    const race = await createTestRace({ name: "Race Move" });

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const jan = new Date(year, month, 1, 12, 0, 0, 0);
    const mar = new Date(year, month, 3, 12, 0, 0, 0);

    const cattle = await prisma.cattle.create({
      data: {
        name: "Mover",
        gender: "MALE",
        landId: landB.id,
        raceId: race.id,
        active: true,
      },
    });

    await prisma.cattleMovement.createMany({
      data: [
        {
          cattleId: cattle.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: landA.id,
          occurredAt: jan,
        },
        {
          cattleId: cattle.id,
          type: "MOVED",
          fromLandId: landA.id,
          toLandId: landB.id,
          occurredAt: mar,
        },
      ],
    });

    const dateFrom = new Date(year, month, 1, 0, 0, 0, 0);
    const dateTo = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const stats = await dashboardService.getStats({
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
    });

    const pointsByLand = new Map(
      stats.livestock.cattleOverTime.map((p) => [
        `${p.month}|${p.landId}`,
        p.count,
      ]),
    );
    const monthLabel = stats.livestock.cattleOverTime[0]?.month;

    expect(pointsByLand.get(`${monthLabel}|${landA.id}`)).toBe(0);
    expect(pointsByLand.get(`${monthLabel}|${landB.id}`)).toBe(1);
  });

  it("removes a cattle from cattleOverTime after it is sold", async () => {
    const land = await createTestLand({ name: "Land Sold" });
    const race = await createTestRace({ name: "Race Sold" });

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const jan = new Date(year, month, 1, 12, 0, 0, 0);
    const mar = new Date(year, month, 3, 12, 0, 0, 0);

    const cattle = await prisma.cattle.create({
      data: {
        name: "Sold One",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
        active: false,
      },
    });

    await prisma.cattleMovement.createMany({
      data: [
        {
          cattleId: cattle.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: land.id,
          occurredAt: jan,
        },
        {
          cattleId: cattle.id,
          type: "SOLD",
          fromLandId: land.id,
          toLandId: null,
          occurredAt: mar,
        },
      ],
    });

    const dateFrom = new Date(year, month, 1, 0, 0, 0, 0);
    const dateTo = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const stats = await dashboardService.getStats({
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
    });

    const only = stats.livestock.cattleOverTime[0];
    expect(only?.count).toBe(0);
  });

  it("ignores cattle with no movement record in cattleOverTime", async () => {
    const land = await createTestLand({ name: "Legacy Land" });
    const race = await createTestRace({ name: "Legacy Race" });

    await prisma.cattle.create({
      data: {
        name: "Legacy",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
        active: true,
      },
    });

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const dateFrom = `${year}-${month}-01`;
    const dateTo = `${year}-${month}-28`;

    const stats = await dashboardService.getStats({ dateFrom, dateTo });

    expect(stats.livestock.cattleOverTime.length).toBeGreaterThan(0);
    expect(stats.livestock.cattleOverTime.every((p) => p.count === 0)).toBe(
      true,
    );
  });
});

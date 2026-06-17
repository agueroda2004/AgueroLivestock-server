import { prisma } from "../lib/prisma";
import type { IDashboardService } from "./interfaces/dashboard.interface";
import type {
  DashboardCattleByGender,
  DashboardCattleByLand,
  DashboardCattleByRace,
  DashboardCattleOverTimePoint,
  DashboardExpenseByCategory,
  DashboardFilters,
  DashboardMonthlyBucket,
  DashboardStats,
} from "../types/dashboard";

const MONTH_LABELS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

function endOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );
}

function endOfMonth(year: number, monthIndex: number): Date {
  return new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
}

function resolveDateRange(filters: DashboardFilters): { from: Date; to: Date } {
  if (filters.dateFrom || filters.dateTo) {
    const from = filters.dateFrom
      ? new Date(filters.dateFrom)
      : startOfMonth(new Date());
    const to = filters.dateTo
      ? endOfDay(new Date(filters.dateTo))
      : endOfDay(new Date());
    return { from, to };
  }
  const now = new Date();
  return { from: startOfMonth(now), to: endOfDay(now) };
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabelFromKey(key: string): string {
  const [yearStr, monthStr] = key.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  return `${MONTH_LABELS[month - 1]} ${String(year).slice(-2)}`;
}

function buildMonthlyBuckets(
  transactions: Array<{
    type: "INCOME" | "EXPENSE";
    amount: number;
    date: Date;
  }>,
  from: Date,
  to: Date,
): DashboardMonthlyBucket[] {
  const fromKey = monthKey(from);
  const toKey = monthKey(to);

  const totals = new Map<string, { income: number; expense: number }>();
  for (const tx of transactions) {
    const key = monthKey(tx.date);
    if (key < fromKey || key > toKey) continue;
    const bucket = totals.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === "INCOME") bucket.income += tx.amount;
    else bucket.expense += tx.amount;
    totals.set(key, bucket);
  }

  const orderedKeys = Array.from(totals.keys()).sort();
  return orderedKeys.map((key) => ({
    month: monthLabelFromKey(key),
    income: totals.get(key)!.income,
    expense: totals.get(key)!.expense,
  }));
}

function listMonthsBetween(from: Date, to: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  const last = new Date(to.getFullYear(), to.getMonth(), 1);
  while (cursor <= last) {
    keys.push(monthKey(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return keys;
}

function buildCattleOverTime(
  movements: Array<{
    cattleId: string;
    toLandId: string | null;
    occurredAt: Date;
  }>,
  lands: Array<{ id: string; name: string }>,
  monthKeys: string[],
): DashboardCattleOverTimePoint[] {
  const movementsByCattle = new Map<
    string,
    Array<{ toLandId: string | null; occurredAt: Date }>
  >();
  for (const m of movements) {
    const list = movementsByCattle.get(m.cattleId) ?? [];
    list.push({ toLandId: m.toLandId, occurredAt: m.occurredAt });
    movementsByCattle.set(m.cattleId, list);
  }
  for (const list of movementsByCattle.values()) {
    list.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  }

  const landNameById = new Map(lands.map((l) => [l.id, l.name]));
  const sortedKeys = [...monthKeys].sort();
  const result: DashboardCattleOverTimePoint[] = [];

  for (const key of sortedKeys) {
    const [yearStr, monthStr] = key.split("-");
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const monthEnd = endOfMonth(year, monthIndex);

    for (const land of lands) {
      let count = 0;
      for (const list of movementsByCattle.values()) {
        let currentLand: string | null = null;
        for (const m of list) {
          if (m.occurredAt.getTime() <= monthEnd.getTime()) {
            currentLand = m.toLandId;
          } else {
            break;
          }
        }
        if (currentLand === land.id) count++;
      }

      result.push({
        month: monthLabelFromKey(key),
        landId: land.id,
        landName: landNameById.get(land.id) ?? "Desconocida",
        count,
      });
    }
  }

  return result;
}

export class DashboardService implements IDashboardService {
  async getStats(filters: DashboardFilters): Promise<DashboardStats> {
    const { from, to } = resolveDateRange(filters);

    const txDateWhere = { date: { gte: from, lte: to } };
    const cattleWhere = filters.landId
      ? { active: true, landId: filters.landId }
      : { active: true };
    const landWhere = filters.landId
      ? { id: filters.landId }
      : { active: true };

    const [
      totalCattle,
      totalLands,
      cattleRaceIds,
      incomeAgg,
      expenseAgg,
      expensesByCategoryRaw,
      monthlyTransactions,
      cattleByGenderRaw,
      cattleByRaceRaw,
      cattleByLandRaw,
      allMovements,
      allLands,
    ] = await Promise.all([
      prisma.cattle.count({ where: cattleWhere }),
      prisma.land.count({ where: landWhere }),
      prisma.cattle.findMany({
        where: cattleWhere,
        select: { raceId: true },
      }),
      prisma.transaction.aggregate({
        where: { type: "INCOME", ...txDateWhere },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { type: "EXPENSE", ...txDateWhere },
        _sum: { amount: true },
      }),
      prisma.transaction.groupBy({
        by: ["category"],
        where: { type: "EXPENSE", ...txDateWhere },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: txDateWhere,
        select: { type: true, amount: true, date: true },
      }),
      prisma.cattle.groupBy({
        by: ["gender"],
        where: cattleWhere,
        _count: { _all: true },
      }),
      prisma.cattle.groupBy({
        by: ["raceId"],
        where: cattleWhere,
        _count: { _all: true },
      }),
      prisma.cattle.groupBy({
        by: ["landId"],
        where: cattleWhere,
        _count: { _all: true },
      }),
      prisma.cattleMovement.findMany({
        select: { cattleId: true, toLandId: true, occurredAt: true },
      }),
      prisma.land.findMany({
        where: { active: true, ...(filters.landId && { id: filters.landId }) },
        select: { id: true, name: true },
      }),
    ]);

    const totalIncome = incomeAgg._sum.amount ?? 0;
    const totalExpense = expenseAgg._sum.amount ?? 0;

    const allExpenseCategories: Array<
      "SALE" | "PURCHASE" | "SALARY" | "SUPPLY"
    > = ["SALE", "PURCHASE", "SALARY", "SUPPLY"];

    const expensesByCategory: DashboardExpenseByCategory[] =
      allExpenseCategories.map((category) => {
        const found = expensesByCategoryRaw.find(
          (row) => row.category === category,
        );
        return { category, total: found?._sum.amount ?? 0 };
      });

    const totalRaces = new Set(cattleRaceIds.map((c) => c.raceId)).size;

    const raceIds = cattleByRaceRaw.map((row) => row.raceId);
    const landIds = cattleByLandRaw.map((row) => row.landId);

    const [races, lands] = await Promise.all([
      raceIds.length
        ? prisma.race.findMany({
            where: { id: { in: raceIds } },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
      landIds.length
        ? prisma.land.findMany({
            where: { id: { in: landIds } },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    const raceNameById = new Map(races.map((r) => [r.id, r.name]));
    const landNameById = new Map(lands.map((l) => [l.id, l.name]));

    const cattleByGender: DashboardCattleByGender[] = cattleByGenderRaw.map(
      (row) => ({
        gender: row.gender as "MALE" | "FEMALE",
        total: row._count._all,
      }),
    );

    const cattleByRace: DashboardCattleByRace[] = cattleByRaceRaw
      .map((row) => ({
        raceId: row.raceId,
        raceName: raceNameById.get(row.raceId) ?? "Desconocida",
        total: row._count._all,
      }))
      .sort((a, b) => b.total - a.total);

    const cattleByLand: DashboardCattleByLand[] = cattleByLandRaw
      .map((row) => ({
        landId: row.landId,
        landName: landNameById.get(row.landId) ?? "Desconocida",
        total: row._count._all,
      }))
      .sort((a, b) => b.total - a.total);

    const monthKeys = listMonthsBetween(from, to);
    const cattleOverTime = buildCattleOverTime(
      allMovements as Array<{
        cattleId: string;
        toLandId: string | null;
        occurredAt: Date;
      }>,
      allLands,
      monthKeys,
    );

    return {
      kpis: {
        totalCattle,
        totalLands,
        totalRaces,
        totalIncome,
        totalExpense,
        netProfit: totalIncome - totalExpense,
      },
      financial: {
        monthly: buildMonthlyBuckets(monthlyTransactions, from, to),
        expensesByCategory,
      },
      livestock: {
        cattleByGender,
        cattleByRace,
        cattleByLand,
        cattleOverTime,
      },
    };
  }
}

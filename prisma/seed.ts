import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import { randomUUID } from "crypto";
import * as bcrypt from "bcrypt";

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST!,
  user: process.env.DATABASE_USER!,
  password: process.env.DATABASE_PASSWORD!,
  database: process.env.DATABASE_NAME!,
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

function dateMonthsAgo(months: number, day = 15): Date {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth() - months,
    day,
    12,
    0,
    0,
    0,
  );
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function intBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
  console.log("Resetting database...");
  await prisma.cattleMovement.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.cattle.deleteMany();
  await prisma.user.deleteMany();
  await prisma.land.deleteMany();
  await prisma.race.deleteMany();

  console.log("Seeding admin user...");
  const hashedPassword = await bcrypt.hash("admin123", 10);
  await prisma.user.create({
    data: {
      name: "Admin",
      email: "admin@livestockpro.com",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  console.log("Seeding lands...");
  const lands = await Promise.all([
    prisma.land.create({
      data: {
        name: "La Esperanza",
        ubication: "Alajuela, Costa Rica",
        isRented: false,
        active: true,
      },
    }),
    prisma.land.create({
      data: {
        name: "El Carmen",
        ubication: "San José, Costa Rica",
        isRented: false,
        active: true,
      },
    }),
    prisma.land.create({
      data: {
        name: "San José",
        ubication: "Heredia, Costa Rica",
        isRented: false,
        active: true,
      },
    }),
    prisma.land.create({
      data: {
        name: "Buenos Aires",
        ubication: "Cartago, Costa Rica",
        isRented: true,
        active: true,
      },
    }),
    prisma.land.create({
      data: {
        name: "Las Brisas",
        ubication: "Guanacaste, Costa Rica",
        isRented: false,
        active: true,
      },
    }),
  ]);

  console.log("Seeding races...");
  const races = await Promise.all([
    prisma.race.create({ data: { name: "Holstein", active: true } }),
    prisma.race.create({ data: { name: "Jersey", active: true } }),
    prisma.race.create({ data: { name: "Angus", active: true } }),
    prisma.race.create({ data: { name: "Brahman", active: true } }),
  ]);

  console.log("Seeding cattle and movements...");

  const purchases: Array<{
    landId: string;
    monthsAgo: number;
    day?: number;
    count: number;
  }> = [
    { landId: lands[0]!.id, monthsAgo: 11, day: 5, count: 5 },
    { landId: lands[0]!.id, monthsAgo: 8, day: 12, count: 3 },
    { landId: lands[0]!.id, monthsAgo: 3, day: 20, count: 2 },

    { landId: lands[1]!.id, monthsAgo: 10, day: 8, count: 3 },
    { landId: lands[1]!.id, monthsAgo: 5, day: 15, count: 2 },

    { landId: lands[2]!.id, monthsAgo: 9, day: 18, count: 2 },
    { landId: lands[2]!.id, monthsAgo: 4, day: 10, count: 1 },

    { landId: lands[3]!.id, monthsAgo: 7, day: 22, count: 3 },

    { landId: lands[4]!.id, monthsAgo: 4, day: 25, count: 3 },
  ];

  const cattleCreated: Array<{
    id: string;
    name: string;
    landId: string;
    purchaseMonthsAgo: number;
  }> = [];

  let nameCounter = 1;
  for (const group of purchases) {
    for (let i = 0; i < group.count; i++) {
      const name = `A${String(nameCounter).padStart(3, "0")}`;
      nameCounter++;
      const occurredAt = dateMonthsAgo(group.monthsAgo, group.day);
      const gender = Math.random() < 0.55 ? "FEMALE" : "MALE";
      const race = pick(races);

      const cattle = await prisma.cattle.create({
        data: {
          name,
          gender,
          landId: group.landId,
          raceId: race.id,
          active: true,
          createdAt: occurredAt,
        },
      });

      await prisma.cattleMovement.create({
        data: {
          cattleId: cattle.id,
          type: "PURCHASED",
          fromLandId: null,
          toLandId: group.landId,
          occurredAt,
        },
      });

      cattleCreated.push({
        id: cattle.id,
        name,
        landId: group.landId,
        purchaseMonthsAgo: group.monthsAgo,
      });

      await prisma.transaction.create({
        data: {
          type: "EXPENSE",
          category: "PURCHASE",
          amount: intBetween(350000, 750000),
          date: occurredAt,
          description: `Compra de animal ${name}`,
        },
      });
    }
  }

  console.log("Seeding MOVED events...");

  const moves: Array<{
    cattleIndex: number;
    toLandIndex: number;
    monthsAgo: number;
    day: number;
  }> = [
    { cattleIndex: 5, toLandIndex: 1, monthsAgo: 6, day: 12 },
    { cattleIndex: 6, toLandIndex: 1, monthsAgo: 6, day: 12 },
    { cattleIndex: 7, toLandIndex: 1, monthsAgo: 6, day: 12 },
    { cattleIndex: 8, toLandIndex: 4, monthsAgo: 2, day: 18 },
    { cattleIndex: 14, toLandIndex: 0, monthsAgo: 4, day: 5 },
    { cattleIndex: 15, toLandIndex: 0, monthsAgo: 4, day: 5 },
  ];

  for (const move of moves) {
    const cattle = cattleCreated[move.cattleIndex];
    if (!cattle) continue;
    const newLand = lands[move.toLandIndex]!;
    const occurredAt = dateMonthsAgo(move.monthsAgo, move.day);

    const existingMovements = await prisma.cattleMovement.findMany({
      where: { cattleId: cattle.id, occurredAt: { lte: occurredAt } },
      orderBy: { occurredAt: "desc" },
      take: 1,
    });
    const fromLandId =
      existingMovements[0]?.toLandId ?? cattle.landId;

    if (fromLandId === newLand.id) continue;

    await prisma.$transaction(async (tx) => {
      await tx.cattleMovement.create({
        data: {
          cattleId: cattle.id,
          type: "MOVED",
          fromLandId,
          toLandId: newLand.id,
          occurredAt,
          notes: `Movido a ${newLand.name}`,
        },
      });
      await tx.cattle.update({
        where: { id: cattle.id },
        data: { landId: newLand.id },
      });
    });
  }

  console.log("Seeding SOLD and DIED events...");

  const exits: Array<{
    cattleIndex: number;
    type: "SOLD" | "DIED" | "TRANSFERRED";
    monthsAgo: number;
    day: number;
  }> = [
    { cattleIndex: 12, type: "SOLD", monthsAgo: 3, day: 8 },
    { cattleIndex: 18, type: "SOLD", monthsAgo: 1, day: 14 },
    { cattleIndex: 19, type: "SOLD", monthsAgo: 1, day: 14 },
    { cattleIndex: 4, type: "DIED", monthsAgo: 2, day: 22 },
  ];

  for (const exit of exits) {
    const cattle = cattleCreated[exit.cattleIndex];
    if (!cattle) continue;
    const occurredAt = dateMonthsAgo(exit.monthsAgo, exit.day);

    const existingMovements = await prisma.cattleMovement.findMany({
      where: { cattleId: cattle.id, occurredAt: { lte: occurredAt } },
      orderBy: { occurredAt: "desc" },
      take: 1,
    });
    const fromLandId =
      existingMovements[0]?.toLandId ?? cattle.landId;

    await prisma.$transaction(async (tx) => {
      await tx.cattleMovement.create({
        data: {
          cattleId: cattle.id,
          type: exit.type,
          fromLandId,
          toLandId: null,
          occurredAt,
          notes:
            exit.type === "SOLD"
              ? `Venta del animal ${cattle.name}`
              : exit.type === "DIED"
                ? `Fallecimiento del animal ${cattle.name}`
                : `Traslado del animal ${cattle.name}`,
        },
      });
      await tx.cattle.update({
        where: { id: cattle.id },
        data: { active: false },
      });
    });

    if (exit.type === "SOLD") {
      await prisma.transaction.create({
        data: {
          type: "INCOME",
          category: "SALE",
          amount: intBetween(450000, 900000),
          date: occurredAt,
          description: `Venta del animal ${cattle.name}`,
        },
      });
    }
  }

  console.log("Seeding monthly salary and supply expenses...");

  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
    const date = dateMonthsAgo(monthsAgo, 28);
    await prisma.transaction.create({
      data: {
        type: "EXPENSE",
        category: "SALARY",
        amount: intBetween(800000, 1200000),
        date,
        description: "Pago de salario mensual",
      },
    });
    await prisma.transaction.create({
      data: {
        type: "EXPENSE",
        category: "SUPPLY",
        amount: intBetween(150000, 400000),
        date,
        description: "Compra de alimento y suministros",
      },
    });
  }

  console.log("\nSeed complete!");
  console.log("-----------------------------------");
  console.log("Admin login: admin@livestockpro.com / admin123");
  console.log(`Lands: ${lands.length}`);
  console.log(`Races: ${races.length}`);
  console.log(`Cattle: ${cattleCreated.length}`);
  console.log(`Movements: ${cattleCreated.length + moves.length + exits.length}`);
  console.log(
    `Transactions: ${purchases.reduce((s, p) => s + p.count, 0) + 2 * 12 + exits.filter((e) => e.type === "SOLD").length}`,
  );
  console.log("-----------------------------------");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

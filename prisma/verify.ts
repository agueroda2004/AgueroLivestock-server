import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST!,
  user: process.env.DATABASE_USER!,
  password: process.env.DATABASE_PASSWORD!,
  database: process.env.DATABASE_NAME!,
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const [lands, races, cattle, movements, transactions, purchased, moved, sold, died] = await Promise.all([
    prisma.land.count(),
    prisma.race.count(),
    prisma.cattle.count(),
    prisma.cattleMovement.count(),
    prisma.transaction.count(),
    prisma.cattleMovement.count({ where: { type: "PURCHASED" } }),
    prisma.cattleMovement.count({ where: { type: "MOVED" } }),
    prisma.cattleMovement.count({ where: { type: "SOLD" } }),
    prisma.cattleMovement.count({ where: { type: "DIED" } }),
  ]);

  console.log("Database summary:");
  console.log(`  Lands: ${lands}`);
  console.log(`  Races: ${races}`);
  console.log(`  Cattle: ${cattle}`);
  console.log(`  Movements: ${movements}`);
  console.log(`    PURCHASED: ${purchased}`);
  console.log(`    MOVED: ${moved}`);
  console.log(`    SOLD: ${sold}`);
  console.log(`    DIED: ${died}`);
  console.log(`  Transactions: ${transactions}`);

  const sample = await prisma.cattleMovement.findMany({
    take: 8,
    orderBy: { occurredAt: "asc" },
    include: { cattle: { select: { name: true } } },
  });
  console.log("\nFirst 8 movements (chronological):");
  for (const m of sample) {
    console.log(
      `  ${m.occurredAt.toISOString().slice(0, 10)}  ${m.cattle.name}  ${m.type.padEnd(11)}  from=${m.fromLandId ?? "null"}  to=${m.toLandId ?? "null"}`,
    );
  }

  console.log("\nCattle by land (current):");
  const byLand = await prisma.cattle.groupBy({
    by: ["landId"],
    where: { active: true },
    _count: { _all: true },
  });
  for (const row of byLand) {
    const land = await prisma.land.findUnique({ where: { id: row.landId } });
    console.log(`  ${land?.name ?? row.landId}: ${row._count._all}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

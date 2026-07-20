import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

const sslEnabled = process.env.DATABASE_SSL === "true";

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST!,
  user: process.env.DATABASE_USER!,
  password: process.env.DATABASE_PASSWORD!,
  database: process.env.DATABASE_NAME!,
  port: process.env.DATABASE_PORT
    ? Number(process.env.DATABASE_PORT)
    : undefined,
  connectionLimit: 5,
  ...(sslEnabled && { ssl: { rejectUnauthorized: false } }),
});

const prisma = new PrismaClient({ adapter });

export { prisma };

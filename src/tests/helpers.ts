import { prisma } from "../lib/prisma";
import * as bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Role } from "../generated/prisma/enums";
import { randomUUID } from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "test-secret";

export async function cleanDatabase() {
  await prisma.cattle.deleteMany();
  await prisma.user.deleteMany();
  await prisma.land.deleteMany();
  await prisma.race.deleteMany();
  await prisma.transaction.deleteMany();
}

export async function createTestUser(overrides = {}) {
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const uniqueEmail = `test_${randomUUID().slice(0, 8)}@test.com`;
  return await prisma.user.create({
    data: {
      name: "Test User",
      email: uniqueEmail,
      password: hashedPassword,
      role: Role.USER,
      ...overrides,
    },
  });
}

export async function createTestAdminUser(overrides = {}) {
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const uniqueEmail = `admin_${randomUUID().slice(0, 8)}@test.com`;
  return await prisma.user.create({
    data: {
      name: "Admin User",
      email: uniqueEmail,
      password: hashedPassword,
      role: Role.ADMIN,
      ...overrides,
    },
  });
}

export async function generateAdminToken(): Promise<string> {
  const admin = await createTestAdminUser();
  return jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET!, {
    expiresIn: "1h",
  });
}

export async function createTestLand(overrides = {}) {
  const uniqueName = `Test Land ${randomUUID().slice(0, 8)}`;
  return await prisma.land.create({
    data: {
      name: uniqueName,
      ubication: "Test Ubication",
      isRented: false,
      active: true,
      ...overrides,
    },
  });
}

export async function createTestRace(overrides = {}) {
  const uniqueName = `Test Race ${randomUUID().slice(0, 8)}`;
  return await prisma.race.create({
    data: {
      name: uniqueName,
      active: true,
      ...overrides,
    },
  });
}

export async function createTestCattle(overrides = {}) {
  const land = await prisma.land.findFirst();
  const race = await prisma.race.findFirst();

  if (!land || !race) {
    throw new Error(
      "No land or race found - ensure createTestLand and createTestRace are called first",
    );
  }

  const uniqueName = `Test Cattle ${randomUUID().slice(0, 8)}`;
  return await prisma.cattle.create({
    data: {
      name: uniqueName,
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
      ...overrides,
    },
  });
}

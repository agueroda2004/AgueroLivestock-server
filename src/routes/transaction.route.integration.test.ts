import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createContainer } from "../container";
import { createTestApp } from "../tests/app.helper";
import { transactionRoutes } from "./transaction.route";
import { cleanDatabase, generateAdminToken } from "../tests/helpers";
import { TransactionService } from "../services/transaction.service";
import request from "supertest";
import jwt from "jsonwebtoken";
import { Role } from "../generated/prisma/enums";
import { randomUUID } from "crypto";
import * as bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";

let app: ReturnType<typeof createTestApp>;
let adminToken: string;

async function generateUserToken(): Promise<string> {
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const user = await prisma.user.create({
    data: {
      name: "Regular User",
      email: `user_${randomUUID().slice(0, 8)}@test.com`,
      password: hashedPassword,
      role: Role.USER,
    },
  });
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET || "test-secret",
    { expiresIn: "1h" },
  );
}

async function createTransaction(overrides: Record<string, unknown> = {}) {
  return await new TransactionService().createTransaction({
    type: "INCOME",
    category: "SALE",
    amount: "1,000",
    date: "2024-01-15",
    description: "Seed transaction",
    ...overrides,
  });
}

beforeAll(async () => {
  await cleanDatabase();
  const container = createContainer();
  adminToken = await generateAdminToken();
  app = createTestApp(
    transactionRoutes(container.transactionService, container.authService),
  );
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
});

describe("POST /transactions", () => {
  it("should return 201 with valid data and admin token", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "INCOME",
        category: "SALE",
        amount: "1,000",
        date: "2024-01-15",
        description: "Sale of cattle",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Transaction created successfully");
    expect(response.body.data).toHaveProperty("id");
  });

  it("should return 400 when type is invalid", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "INVALID",
        category: "SALE",
        amount: "1,000",
        date: "2024-01-15",
        description: "Sale of cattle",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when amount is not a positive number", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "INCOME",
        category: "SALE",
        amount: "0",
        date: "2024-01-15",
        description: "Sale of cattle",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 400 when date is in the future", async () => {
    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "INCOME",
        category: "SALE",
        amount: "1,000",
        date: "2999-01-15",
        description: "Future sale",
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 401 without token", async () => {
    const response = await request(app).post("/").send({
      type: "INCOME",
      category: "SALE",
      amount: "1,000",
      date: "2024-01-15",
      description: "Sale of cattle",
    });

    expect(response.status).toBe(401);
  });

  it("should return 403 with non-admin token", async () => {
    const userToken = await generateUserToken();

    const response = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        type: "INCOME",
        category: "SALE",
        amount: "1,000",
        date: "2024-01-15",
        description: "Sale of cattle",
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Admin access required");
  });
});

describe("PATCH /transactions/:id", () => {
  it("should return 200 with valid data and admin token", async () => {
    const transactionId = await createTransaction();

    const response = await request(app)
      .patch(`/${transactionId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ description: "Updated description" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Transaction updated successfully");
    expect(response.body.data.id).toBe(transactionId);
  });

  it("should return 400 for invalid uuid", async () => {
    const response = await request(app)
      .patch("/not-a-uuid")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ description: "Updated description" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 404 for non-existing transaction", async () => {
    const response = await request(app)
      .patch("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ description: "Updated description" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Transacción no encontrada");
  });

  it("should return 401 without token", async () => {
    const transactionId = await createTransaction();

    const response = await request(app)
      .patch(`/${transactionId}`)
      .send({ description: "Updated description" });

    expect(response.status).toBe(401);
  });

  it("should return 403 with non-admin token", async () => {
    const transactionId = await createTransaction();
    const userToken = await generateUserToken();

    const response = await request(app)
      .patch(`/${transactionId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ description: "Updated description" });

    expect(response.status).toBe(403);
  });
});

describe("DELETE /transactions/:id", () => {
  it("should return 200 with admin token", async () => {
    const transactionId = await createTransaction();

    const response = await request(app)
      .delete(`/${transactionId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Transaction deleted successfully");
    expect(response.body.data.id).toBe(transactionId);
  });

  it("should return 404 for non-existing transaction", async () => {
    const response = await request(app)
      .delete("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Transacción no encontrada");
  });

  it("should return 401 without token", async () => {
    const transactionId = await createTransaction();

    const response = await request(app).delete(`/${transactionId}`);

    expect(response.status).toBe(401);
  });

  it("should return 403 with non-admin token", async () => {
    const transactionId = await createTransaction();
    const userToken = await generateUserToken();

    const response = await request(app)
      .delete(`/${transactionId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });
});

describe("GET /transactions/:id", () => {
  it("should return 200 with auth token (no admin required)", async () => {
    const transactionId = await createTransaction();
    const userToken = await generateUserToken();

    const response = await request(app)
      .get(`/${transactionId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Transaction retrieved successfully");
    expect(response.body.data.id).toBe(transactionId);
  });

  it("should return 404 for non-existing transaction", async () => {
    const response = await request(app)
      .get("/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Transacción no encontrada");
  });

  it("should return 400 for invalid uuid", async () => {
    const response = await request(app)
      .get("/not-a-uuid")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ZOD_ERROR");
  });

  it("should return 401 without token", async () => {
    const transactionId = await createTransaction();

    const response = await request(app).get(`/${transactionId}`);

    expect(response.status).toBe(401);
  });
});

describe("GET /transactions", () => {
  it("should return 200 with paginated list", async () => {
    await createTransaction({ description: "Transaction A" });
    await createTransaction({
      type: "EXPENSE",
      category: "PURCHASE",
      description: "Transaction B",
    });

    const response = await request(app)
      .get("/")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Transactions retrieved successfully");
    expect(response.body.data.items).toHaveLength(2);
    expect(response.body.data.pagination.total).toBe(2);
  });

  it("should return 200 with auth token (no admin required)", async () => {
    const userToken = await generateUserToken();

    const response = await request(app)
      .get("/")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
  });

  it("should return 401 without token", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(401);
  });
});

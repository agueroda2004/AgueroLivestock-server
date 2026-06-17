import { describe, it, expect, beforeEach } from "vitest";
import { TransactionService } from "./transaction.service";
import { cleanDatabase } from "../tests/helpers";
import { prisma } from "../lib/prisma";

describe("TransactionService Integration", () => {
  let transactionService: TransactionService;

  beforeEach(async () => {
    await cleanDatabase();
    transactionService = new TransactionService();
  });

  it("should create a new transaction and return its ID", async () => {
    const transactionId = await transactionService.createTransaction({
      type: "INCOME",
      category: "SALE",
      amount: "1,000",
      date: "2024-01-15",
      description: "Sale of cattle",
    });

    expect(transactionId).toBeTypeOf("string");
  });

  it("should update an existing transaction and return its ID", async () => {
    const transactionId = await transactionService.createTransaction({
      type: "INCOME",
      category: "SALE",
      amount: "1,000",
      date: "2024-01-15",
      description: "Sale of cattle",
    });

    const updatedTransactionId = await transactionService.updateTransaction(
      transactionId,
      {
        description: "Sale of cattle - updated",
      },
    );

    expect(updatedTransactionId).toBe(transactionId);
  });

  it("should throw an error for updating a non-existing transaction", async () => {
    await expect(async () => {
      await transactionService.updateTransaction("non-existing-id", {
        description: "Non Existing Transaction",
      });
    }).rejects.toThrow("Transacción no encontrada");
  });

  it("should delete an existing transaction", async () => {
    const transactionId = await transactionService.createTransaction({
      type: "EXPENSE",
      category: "PURCHASE",
      amount: "500",
      date: "2024-01-15",
      description: "Purchase of supplies",
    });

    await transactionService.deleteTransaction(transactionId);

    const deleted = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    expect(deleted).toBeNull();
  });

  it("should throw an error for deleting a non-existing transaction", async () => {
    await expect(async () => {
      await transactionService.deleteTransaction("non-existing-id");
    }).rejects.toThrow("Transacción no encontrada");
  });

  it("should get an existing transaction and return its ID", async () => {
    const transactionId = await transactionService.createTransaction({
      type: "INCOME",
      category: "SALE",
      amount: "2,500",
      date: "2024-02-10",
      description: "Sale of cattle lot",
    });

    const fetchedTransactionId =
      await transactionService.getTransaction(transactionId);

    expect(fetchedTransactionId).toBe(transactionId);
  });

  it("should throw an error for getting a non-existing transaction", async () => {
    await expect(async () => {
      await transactionService.getTransaction("non-existing-id");
    }).rejects.toThrow("Transacción no encontrada");
  });

  it("should return paginated transactions", async () => {
    await transactionService.createTransaction({
      type: "INCOME",
      category: "SALE",
      amount: "1,000",
      date: "2024-01-15",
      description: "Sale 1",
    });

    await transactionService.createTransaction({
      type: "EXPENSE",
      category: "PURCHASE",
      amount: "500",
      date: "2024-01-20",
      description: "Purchase 1",
    });

    const result = await transactionService.getTransactions(1, 10, {});

    expect(result.items).toHaveLength(2);
    expect(result.pagination.total).toBe(2);
    expect(result.pagination.totalPages).toBe(1);
    expect(result.pagination.hasNextPage).toBe(false);
    expect(result.pagination.hasPrevPage).toBe(false);
  });
});

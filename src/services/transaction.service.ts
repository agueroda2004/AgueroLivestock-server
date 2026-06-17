import { prisma } from "../lib/prisma";
import type { ITransactionService } from "./interfaces/transaction.interface";
import type {
  Transaction,
  TransactionFilters,
  CreateTransactionDTO,
  UpdateTransactionDTO,
} from "../types/transaction";
import type { PaginatedResponse } from "../types/pagination";
import { throwNotFound } from "../errors/apiError.error";

export class TransactionService implements ITransactionService {
  async createTransaction(data: CreateTransactionDTO): Promise<string> {
    const formattedAmount = parseInt(data.amount.replace(/,/g, ""), 10);

    const transaction = await prisma.transaction.create({
      data: {
        type: data.type,
        category: data.category,
        amount: formattedAmount,
        date: new Date(data.date),
        description: data.description,
      },
      select: {
        id: true,
      },
    });

    return transaction.id;
  }

  async updateTransaction(
    id: string,
    data: UpdateTransactionDTO,
  ): Promise<string> {
    const existingTransaction = await prisma.transaction.findUnique({
      where: { id },
    });

    if (!existingTransaction) {
      throwNotFound("Transacción no encontrada");
    }

    const updatedTransaction = await prisma.transaction.update({
      where: { id },
      data: {
        ...(data.type !== undefined && { type: data.type }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.amount !== undefined && {
          amount: parseInt(data.amount.replace(/,/g, ""), 10),
        }),
        ...(data.date !== undefined && { date: new Date(data.date) }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
      },
      select: {
        id: true,
      },
    });

    return updatedTransaction.id;
  }

  async deleteTransaction(id: string): Promise<void> {
    const existingTransaction = await prisma.transaction.findUnique({
      where: { id },
    });

    if (!existingTransaction) {
      throwNotFound("Transacción no encontrada");
    }

    await prisma.transaction.delete({
      where: { id },
      select: {
        id: true,
      },
    });
  }

  async getTransaction(id: string): Promise<string> {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });

    if (!transaction) {
      throwNotFound("Transacción no encontrada");
    }

    return transaction!.id;
  }

  async getTransactions(
    page: number,
    limit: number,
    filters: TransactionFilters,
  ): Promise<PaginatedResponse<Transaction>> {
    const where: Record<string, unknown> = {};

    if (filters.type && filters.type !== "ALL") {
      where.type = filters.type;
    }

    if (filters.category && filters.category !== "ALL") {
      where.category = filters.category;
    }

    if (filters.search) {
      where.description = { contains: filters.search };
    }

    if (filters.dateFrom && filters.dateTo) {
      where.date = {
        gte: new Date(filters.dateFrom),
        lte: new Date(filters.dateTo),
      };
    } else if (filters.dateFrom) {
      where.date = {
        gte: new Date(filters.dateFrom),
      };
    } else if (filters.dateTo) {
      where.date = {
        lte: new Date(filters.dateTo),
      };
    }

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: {
          date: "desc",
        },
        select: {
          id: true,
          type: true,
          category: true,
          amount: true,
          date: true,
          description: true,
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: items as Transaction[],
      pagination: {
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }
}

import type { ITransactionService } from "../services/interfaces/transaction.interface";
import type { NextFunction, Request, Response } from "express";
import type {
  CreateTransactionDTO,
  UpdateTransactionDTO,
  GetTransactionDTO,
  TransactionTypes,
  TransactionCategories,
} from "../types/transaction";
import { successResponse } from "../lib/apiResponse";

export class TransactionController {
  constructor(private _transactionService: ITransactionService) {}

  createTransaction = async (
    req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const data: CreateTransactionDTO = req.body;

    const transactionId =
      await this._transactionService.createTransaction(data);

    successResponse(res, {
      message: "Transaction created successfully",
      data: { id: transactionId },
      statusCode: 201,
    });
  };

  updateTransaction = async (
    req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const { id } = req.params as unknown as GetTransactionDTO;
    const data: UpdateTransactionDTO = req.body;

    const transactionIdUpdated =
      await this._transactionService.updateTransaction(id, data);

    successResponse(res, {
      message: "Transaction updated successfully",
      data: { id: transactionIdUpdated },
    });
  };

  deleteTransaction = async (
    req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const { id } = req.params as GetTransactionDTO;

    await this._transactionService.deleteTransaction(id);

    successResponse(res, {
      message: "Transaction deleted successfully",
      data: { id },
    });
  };

  getTransaction = async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = req.params as unknown as GetTransactionDTO;

    const transactionId = await this._transactionService.getTransaction(id);

    successResponse(res, {
      message: "Transaction retrieved successfully",
      data: { id: transactionId },
    });
  };

  getTransactions = async (
    req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    const { page = 1, limit = 10 } = req.query as {
      page?: string;
      limit?: string;
      type?: string;
      category?: string;
      dateFrom?: string;
      dateTo?: string;
      search?: string;
    };

    const filters: {
      type?: TransactionTypes;
      category?: TransactionCategories;
      dateFrom?: string;
      dateTo?: string;
      search?: string;
    } = {};

    if (req.query.type) {
      filters.type = req.query.type as TransactionTypes;
    }
    if (req.query.category) {
      filters.category = req.query.category as TransactionCategories;
    }
    if (req.query.dateFrom) filters.dateFrom = String(req.query.dateFrom);
    if (req.query.dateTo) filters.dateTo = String(req.query.dateTo);
    if (req.query.search) filters.search = String(req.query.search);

    console.log("Received filters:", filters);

    const transactions = await this._transactionService.getTransactions(
      Number(page),
      Number(limit),
      filters,
    );

    successResponse(res, {
      message: "Transactions retrieved successfully",
      data: transactions,
    });
  };
}

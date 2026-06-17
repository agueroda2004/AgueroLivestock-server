import type {
  Transaction,
  TransactionFilters,
  CreateTransactionDTO,
  UpdateTransactionDTO,
} from "../../types/transaction";
import type { PaginatedResponse } from "../../types/pagination";

export interface ITransactionService {
  createTransaction(data: CreateTransactionDTO): Promise<string>;
  updateTransaction(id: string, data: UpdateTransactionDTO): Promise<string>;
  deleteTransaction(id: string): Promise<void>;
  getTransaction(id: string): Promise<string>;
  getTransactions(
    page: number,
    limit: number,
    filters: TransactionFilters,
  ): Promise<PaginatedResponse<Transaction>>;
}
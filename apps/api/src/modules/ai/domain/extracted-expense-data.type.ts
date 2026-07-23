import { ExpenseCategory } from '../../../generated/prisma';

export type ExtractedExpenseData = {
  amount: string;
  category: ExpenseCategory;
  confidenceScore: number;
  date: Date;
  taxAmount: string;
  vendor: string;
};

import { ExpenseCategory, ExpenseStatus } from '../../../generated/prisma';

export type ExpenseResponseDto = {
  aiConfidenceScore: number;
  amount: string;
  category: ExpenseCategory;
  createdAt: Date;
  date: Date;
  id: string;
  receiptImageUrl: string;
  status: ExpenseStatus;
  taxAmount: string;
  userId: string;
  vendor: string;
};

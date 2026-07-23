export type UserRole = "ADMIN" | "EMPLOYEE";

export type ExpenseCategory = "TRAVEL" | "MEALS" | "EQUIPMENT" | "OTHERS";

export type ExpenseStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AuthUser = {
  companyId: string;
  email: string;
  id: string;
  role: UserRole;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: "Bearer";
  user: AuthUser;
};

export type Expense = {
  aiConfidenceScore: number;
  amount: string;
  category: ExpenseCategory;
  createdAt: string;
  date: string;
  id: string;
  receiptImageUrl: string;
  status: ExpenseStatus;
  taxAmount: string;
  userEmail?: string;
  userId: string;
  vendor: string;
};

export type ExpenseFilters = {
  category?: ExpenseCategory | "ALL";
  search?: string;
  status?: ExpenseStatus | "ALL";
};

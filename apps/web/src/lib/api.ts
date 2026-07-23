import type {
  AuthResponse,
  Expense,
  ExpenseFilters,
  ExpenseStatus,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

type ApiErrorPayload = {
  error?: string;
  message?: string | string[];
  statusCode?: number;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function normalizeErrorMessage(payload: ApiErrorPayload): string {
  if (Array.isArray(payload.message)) {
    return payload.message.join(", ");
  }

  return payload.message ?? payload.error ?? "Unexpected API error";
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.token !== undefined) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError("No se pudo conectar con la API en localhost:3001");
  }

  if (!response.ok) {
    const payload = (await response
      .json()
      .catch(() => ({}))) as ApiErrorPayload;

    throw new ApiError(normalizeErrorMessage(payload), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    body: JSON.stringify({ email, password }),
    method: "POST",
  });
}

export function getCurrentUser(token: string): Promise<AuthResponse["user"]> {
  return apiRequest<AuthResponse["user"]>("/auth/me", {
    method: "GET",
    token,
  });
}

export function listExpenses(
  token: string,
  filters: ExpenseFilters,
): Promise<Expense[]> {
  const params = new URLSearchParams();

  if (filters.status !== undefined && filters.status !== "ALL") {
    params.set("status", filters.status);
  }

  if (filters.category !== undefined && filters.category !== "ALL") {
    params.set("category", filters.category);
  }

  if (filters.search !== undefined && filters.search.trim().length > 0) {
    params.set("search", filters.search.trim());
  }

  const queryString = params.toString();

  return apiRequest<Expense[]>(`/expenses${queryString ? `?${queryString}` : ""}`, {
    method: "GET",
    token,
  });
}

export function updateExpenseStatus(
  token: string,
  id: string,
  status: ExpenseStatus,
): Promise<Expense> {
  return apiRequest<Expense>(`/expenses/${id}/status`, {
    body: JSON.stringify({ status }),
    method: "PATCH",
    token,
  });
}

export function uploadReceipt(token: string, receipt: File): Promise<Expense> {
  const formData = new FormData();
  formData.set("receipt", receipt);

  return apiRequest<Expense>("/expenses/upload", {
    body: formData,
    method: "POST",
    token,
  });
}

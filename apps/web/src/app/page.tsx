"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Check,
  CircleDollarSign,
  Clock3,
  LogOut,
  Receipt,
  RefreshCcw,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ApiError,
  getCurrentUser,
  listExpenses,
  login,
  updateExpenseStatus,
  uploadReceipt,
} from "@/lib/api";
import type {
  AuthUser,
  Expense,
  ExpenseCategory,
  ExpenseFilters,
  ExpenseStatus,
} from "@/lib/types";

const statusLabels: Record<ExpenseStatus, string> = {
  APPROVED: "Aprobado",
  PENDING: "Pendiente",
  REJECTED: "Rechazado",
};

const categoryLabels: Record<ExpenseCategory, string> = {
  EQUIPMENT: "Equipo",
  MEALS: "Comidas",
  OTHERS: "Otros",
  TRAVEL: "Viajes",
};

const statusColors: Record<ExpenseStatus, string> = {
  APPROVED: "#059669",
  PENDING: "#d97706",
  REJECTED: "#e11d48",
};

const categoryColors: Record<ExpenseCategory, string> = {
  EQUIPMENT: "#0284c7",
  MEALS: "#059669",
  OTHERS: "#7c3aed",
  TRAVEL: "#f59e0b",
};

const moneyFormatter = new Intl.NumberFormat("es-ES", {
  currency: "EUR",
  style: "currency",
});

function formatMoney(value: string | number) {
  return moneyFormatter.format(Number(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function getStatusVariant(status: ExpenseStatus) {
  if (status === "APPROVED") {
    return "approved";
  }

  if (status === "REJECTED") {
    return "rejected";
  }

  return "pending";
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [email, setEmail] = useState("admin@empresa.com");
  const [password, setPassword] = useState("Password123456!");
  const [filters, setFilters] = useState<ExpenseFilters>({
    category: "ALL",
    search: "",
    status: "ALL",
  });
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isLoadingExpenses, setIsLoadingExpenses] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const storedToken = window.localStorage.getItem("appgastos.token");

    if (storedToken === null) {
      return;
    }

    let isActive = true;

    getCurrentUser(storedToken)
      .then((currentUser) => {
        if (!isActive) {
          return;
        }

        setAuthToken(storedToken);
        setUser(currentUser);
      })
      .catch(() => {
        window.localStorage.removeItem("appgastos.token");
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (authToken === null) {
      return;
    }

    let isActive = true;

    listExpenses(authToken, filters)
      .then((nextExpenses) => {
        if (isActive) {
          setExpenses(nextExpenses);
          setError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (isActive) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingExpenses(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [authToken, filters]);

  const metrics = useMemo(() => {
    const totalAmount = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount),
      0,
    );
    const pendingCount = expenses.filter(
      (expense) => expense.status === "PENDING",
    ).length;
    const approvedAmount = expenses
      .filter((expense) => expense.status === "APPROVED")
      .reduce((sum, expense) => sum + Number(expense.amount), 0);
    const averageConfidence =
      expenses.length === 0
        ? 0
        : expenses.reduce(
            (sum, expense) => sum + expense.aiConfidenceScore,
            0,
          ) / expenses.length;

    return {
      approvedAmount,
      averageConfidence,
      pendingCount,
      totalAmount,
    };
  }, [expenses]);

  const categoryChartData = useMemo(
    () =>
      (Object.keys(categoryLabels) as ExpenseCategory[]).map((category) => ({
        category: categoryLabels[category],
        fill: categoryColors[category],
        total: expenses
          .filter((expense) => expense.category === category)
          .reduce((sum, expense) => sum + Number(expense.amount), 0),
      })),
    [expenses],
  );

  const statusChartData = useMemo(
    () =>
      (Object.keys(statusLabels) as ExpenseStatus[]).map((status) => ({
        name: statusLabels[status],
        status,
        value: expenses.filter((expense) => expense.status === status).length,
      })),
    [expenses],
  );

  async function refreshExpenses(nextToken = authToken) {
    if (nextToken === null) {
      return;
    }

    setIsLoadingExpenses(true);

    try {
      setExpenses(await listExpenses(nextToken, filters));
      setError(null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoadingExpenses(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setIsAuthenticating(true);

    try {
      const response = await login(email, password);
      window.localStorage.setItem("appgastos.token", response.accessToken);
      setAuthToken(response.accessToken);
      setUser(response.user);
      setNotice("Sesion iniciada.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsAuthenticating(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem("appgastos.token");
    setAuthToken(null);
    setExpenses([]);
    setUser(null);
    setNotice(null);
  }

  async function handleReceiptSelected(fileList: FileList | null) {
    const receiptFile = fileList?.item(0);

    if (receiptFile === undefined || receiptFile === null || authToken === null) {
      return;
    }

    setError(null);
    setNotice(null);
    setIsUploading(true);

    try {
      await uploadReceipt(authToken, receiptFile);
      setNotice("Ticket procesado y guardado.");
      await refreshExpenses();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsUploading(false);

      if (fileInputRef.current !== null) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleStatusChange(id: string, status: ExpenseStatus) {
    if (authToken === null) {
      return;
    }

    setActionId(id);
    setError(null);
    setNotice(null);

    try {
      await updateExpenseStatus(authToken, id, status);
      setNotice(`Gasto ${statusLabels[status].toLowerCase()}.`);
      await refreshExpenses();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActionId(null);
    }
  }

  if (user === null || authToken === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <section className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:grid-cols-[1fr_420px]">
          <div className="flex min-h-[520px] flex-col justify-between bg-slate-950 p-8 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-500 text-slate-950">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-300">AppGastos</p>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Finanzas corporativas
                </h1>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-emerald-300">
                  Expense Ops
                </p>
                <p className="mt-4 max-w-md text-4xl font-semibold leading-tight">
                  Revision de gastos con extraccion asistida por IA.
                </p>
              </div>
              <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
                <span className="rounded-md border border-white/10 p-3">
                  JWT
                </span>
                <span className="rounded-md border border-white/10 p-3">
                  Prisma
                </span>
                <span className="rounded-md border border-white/10 p-3">
                  PostgreSQL
                </span>
              </div>
            </div>
          </div>

          <form className="flex flex-col justify-center p-8" onSubmit={handleLogin}>
            <div className="mb-8">
              <Badge variant="sky">Dashboard</Badge>
              <h2 className="mt-4 text-2xl font-semibold text-slate-950">
                Acceso financiero
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Usa las credenciales demo o cualquier usuario registrado en la API.
              </p>
            </div>

            <div className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Email
                <Input
                  autoComplete="email"
                  className="mt-2"
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  value={email}
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Password
                <Input
                  autoComplete="current-password"
                  className="mt-2"
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  value={password}
                />
              </label>
            </div>

            {error !== null ? (
              <p className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            ) : null}

            <Button className="mt-6 w-full" disabled={isAuthenticating} type="submit">
              <ShieldCheck className="h-4 w-4" />
              {isAuthenticating ? "Validando..." : "Entrar"}
            </Button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-950 text-white">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">AppGastos</p>
              <h1 className="text-xl font-semibold text-slate-950">
                Panel financiero
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={user.role === "ADMIN" ? "sky" : "default"}>
              {user.role}
            </Badge>
            <span className="text-sm text-slate-600">{user.email}</span>
            <Button onClick={handleLogout} size="sm" type="button" variant="outline">
              <LogOut className="h-4 w-4" />
              Salir
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px] lg:px-8">
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              icon={<CircleDollarSign className="h-5 w-5" />}
              label="Total revisado"
              value={formatMoney(metrics.totalAmount)}
            />
            <MetricCard
              icon={<Clock3 className="h-5 w-5" />}
              label="Pendientes"
              value={metrics.pendingCount.toString()}
            />
            <MetricCard
              icon={<Check className="h-5 w-5" />}
              label="Aprobado"
              value={formatMoney(metrics.approvedAmount)}
            />
            <MetricCard
              icon={<ShieldCheck className="h-5 w-5" />}
              label="Confianza IA"
              value={`${Math.round(metrics.averageConfidence * 100)}%`}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-950">
                  Gasto por categoria
                </h2>
                <Badge>EUR</Badge>
              </div>
              <div className="h-64">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      axisLine={false}
                      dataKey="category"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis axisLine={false} fontSize={12} tickLine={false} />
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value))}
                      labelStyle={{ color: "#0f172a" }}
                    />
                    <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                      {categoryChartData.map((entry) => (
                        <Cell fill={entry.fill} key={entry.category} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-950">
                  Estado de revision
                </h2>
                <Badge>{expenses.length} gastos</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                <div className="h-64">
                  <ResponsiveContainer height="100%" width="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        innerRadius={58}
                        nameKey="name"
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry) => (
                          <Cell
                            fill={statusColors[entry.status]}
                            key={entry.status}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col justify-center gap-3">
                  {statusChartData.map((entry) => (
                    <div
                      className="flex items-center justify-between text-sm"
                      key={entry.status}
                    >
                      <span className="flex items-center gap-2 text-slate-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: statusColors[entry.status] }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-semibold text-slate-950">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  Solicitudes de gasto
                </h2>
                <p className="text-sm text-slate-500">
                  {isLoadingExpenses ? "Actualizando..." : `${expenses.length} registros`}
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-[220px_150px_150px_auto]">
                <label className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    className="pl-9"
                    onChange={(event) =>
                      setFilters((currentFilters) => ({
                        ...currentFilters,
                        search: event.target.value,
                      }))
                    }
                    placeholder="Buscar proveedor"
                    value={filters.search ?? ""}
                  />
                </label>

                <select
                  className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  onChange={(event) =>
                    setFilters((currentFilters) => ({
                      ...currentFilters,
                      status: event.target.value as ExpenseFilters["status"],
                    }))
                  }
                  value={filters.status}
                >
                  <option value="ALL">Estados</option>
                  <option value="PENDING">Pendiente</option>
                  <option value="APPROVED">Aprobado</option>
                  <option value="REJECTED">Rechazado</option>
                </select>

                <select
                  className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  onChange={(event) =>
                    setFilters((currentFilters) => ({
                      ...currentFilters,
                      category: event.target.value as ExpenseFilters["category"],
                    }))
                  }
                  value={filters.category}
                >
                  <option value="ALL">Categorias</option>
                  <option value="TRAVEL">Viajes</option>
                  <option value="MEALS">Comidas</option>
                  <option value="EQUIPMENT">Equipo</option>
                  <option value="OTHERS">Otros</option>
                </select>

                <Button
                  aria-label="Actualizar gastos"
                  onClick={() => void refreshExpenses()}
                  type="button"
                  variant="outline"
                >
                  <RefreshCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Proveedor</th>
                    <th className="px-4 py-3 font-medium">Empleado</th>
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium">Categoria</th>
                    <th className="px-4 py-3 text-right font-medium">Importe</th>
                    <th className="px-4 py-3 text-right font-medium">IVA</th>
                    <th className="px-4 py-3 font-medium">IA</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((expense) => (
                    <tr className="hover:bg-slate-50" key={expense.id}>
                      <td className="px-4 py-3 font-medium text-slate-950">
                        {expense.vendor}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {expense.userEmail ?? expense.userId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatDate(expense.date)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="sky">
                          {categoryLabels[expense.category]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-950">
                        {formatMoney(expense.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatMoney(expense.taxAmount)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {Math.round(expense.aiConfidenceScore * 100)}%
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getStatusVariant(expense.status)}>
                          {statusLabels[expense.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            aria-label="Aprobar gasto"
                            disabled={
                              user.role !== "ADMIN" ||
                              actionId === expense.id ||
                              expense.status === "APPROVED"
                            }
                            onClick={() =>
                              void handleStatusChange(expense.id, "APPROVED")
                            }
                            size="icon"
                            title="Aprobar"
                            type="button"
                            variant="outline"
                          >
                            <Check className="h-4 w-4 text-emerald-600" />
                          </Button>
                          <Button
                            aria-label="Rechazar gasto"
                            disabled={
                              user.role !== "ADMIN" ||
                              actionId === expense.id ||
                              expense.status === "REJECTED"
                            }
                            onClick={() =>
                              void handleStatusChange(expense.id, "REJECTED")
                            }
                            size="icon"
                            title="Rechazar"
                            type="button"
                            variant="outline"
                          >
                            <X className="h-4 w-4 text-rose-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {expenses.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center border-t border-slate-100 text-sm text-slate-500">
                No hay gastos con estos filtros.
              </div>
            ) : null}
          </section>
        </section>

        <aside className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  Nuevo ticket
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Imagen en memoria, sin guardado local.
                </p>
              </div>
              <Badge variant="pending">OCR</Badge>
            </div>

            <input
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleReceiptSelected(event.target.files)}
              ref={fileInputRef}
              type="file"
            />

            <Button
              className="w-full"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              type="button"
            >
              <Upload className="h-4 w-4" />
              {isUploading ? "Procesando..." : "Subir recibo"}
            </Button>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Resumen</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <SummaryRow label="Pendientes" value={metrics.pendingCount} />
              <SummaryRow
                label="Confianza media"
                value={`${Math.round(metrics.averageConfidence * 100)}%`}
              />
              <SummaryRow label="Total" value={formatMoney(metrics.totalAmount)} />
            </dl>
          </section>

          {notice !== null ? (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </p>
          ) : null}

          {error !== null ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-700">
          {icon}
        </div>
        <p className="text-right text-2xl font-semibold text-slate-950">
          {value}
        </p>
      </div>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-950">{value}</dd>
    </div>
  );
}

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }

  return "Ha ocurrido un error inesperado.";
}

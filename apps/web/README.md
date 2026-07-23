# AppGastos Web

Next.js dashboard for finance teams reviewing corporate expenses.

## Commands

```bash
pnpm web:dev
pnpm web:build
pnpm web:lint
```

## Environment

```bash
cp apps/web/.env.example apps/web/.env.local
```

Default API URL:

```env
NEXT_PUBLIC_API_URL="http://localhost:3001/api"
```

## Demo Login

```text
admin@empresa.com / Password123456!
```

## Included Views

- Login against the NestJS API.
- KPI summary cards.
- Expense charts by category and status.
- Filterable expense table.
- Admin approve/reject actions.
- Receipt upload wired to the backend upload endpoint.

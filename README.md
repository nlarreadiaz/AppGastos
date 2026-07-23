# Expense SaaS - Corporate Expense Management

Full-stack SaaS B2B for corporate expense management and invoice automation. Employees can upload a receipt image, the API extracts structured expense data through an AI provider, and finance teams review expenses from a web dashboard.

Author: **Nestor Larrea Diaz**

Screenshots and product walkthrough: [docs/demo.md](./docs/demo.md)

## Status

Implemented:

- Monorepo foundation with `apps/api`, `apps/web`, `apps/mobile`, and `packages/shared`.
- PostgreSQL infrastructure with Docker Compose.
- Prisma schema with UUIDs, relational constraints, enums, and money fields using `Decimal(10, 2)`.
- NestJS API with strict TypeScript.
- JWT authentication, bcrypt password hashing, role guards, and DTO validation.
- Receipt upload endpoint protected by JWT.
- Admin expense review endpoints with filters and status updates.
- Gemini integration prepared through the official `@google/generative-ai` SDK.
- Local `mock` AI provider for free portfolio demos without paid Gemini credits.
- Finance dashboard with Next.js App Router, Tailwind CSS, shadcn/ui-style components, tables, filters, charts, login, and receipt upload.

Planned:

- Employee mobile app with Expo and native camera upload.
- Cypress E2E suite and production Dockerization.

## Tech Stack

- TypeScript
- NestJS
- PostgreSQL
- Prisma ORM
- JWT + Passport
- bcrypt
- Multer memory upload
- Google Gemini API
- Next.js App Router
- Tailwind CSS
- shadcn/ui component conventions
- Recharts
- Docker Compose
- Jest

## Architecture

```text
apps/
  api/
    src/
      common/          Shared guards, decorators and request types
      config/          Environment validation
      database/        Seed scripts
      modules/
        ai/            AI provider integration and structured extraction
        auth/          Login, register, JWT strategy
        expenses/      Receipt upload and expense persistence
        prisma/        Global Prisma module/service
        users/         User entity and repository abstraction
  web/                 Next.js finance dashboard
  mobile/              Reserved for Expo mobile app
packages/
  shared/              Reserved for shared types/utilities
prisma/
  schema.prisma
```

## Local Setup

Requirements:

- Node.js 24+
- pnpm
- Docker Desktop

Install dependencies:

```bash
pnpm install
```

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Create the API environment file:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

For a free local demo, keep:

```env
AI_PROVIDER="mock"
```

Generate Prisma Client and sync the database:

```bash
pnpm db:generate
pnpm db:push
pnpm db:seed
```

Start the API:

```bash
pnpm api:start
```

Start the dashboard in another terminal:

```bash
pnpm web:dev
```

Health check:

```bash
curl http://localhost:3001/api
```

Open the dashboard:

```text
http://localhost:3000
```

## Demo Credentials

```text
Employee: nestor@empresa.com / Password123456!
Admin:    admin@empresa.com / Password123456!
```

## Upload A Receipt

Log in:

```bash
curl -X POST http://localhost:3001/api/auth/login \
-H "Content-Type: application/json" \
-d '{"email": "nestor@empresa.com", "password": "Password123456!"}'
```

Upload any local receipt image:

```bash
curl -X POST http://localhost:3001/api/expenses/upload \
-H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
-F "receipt=@ticket.jpeg"
```

With `AI_PROVIDER="mock"`, the endpoint creates a realistic demo expense without calling Gemini. This keeps the project easy to run for GitHub reviewers and portfolio demos.

## Finance Dashboard

The web app in `apps/web` includes:

- Login against `POST /api/auth/login`.
- Session recovery through `GET /api/auth/me`.
- Expense table backed by `GET /api/expenses`.
- Filters by status, category, and vendor.
- KPI cards and Recharts visualizations.
- Admin approve/reject actions through `PATCH /api/expenses/:id/status`.
- Receipt upload through `POST /api/expenses/upload`.

## Gemini Mode

To use the real Gemini provider, set:

```env
AI_PROVIDER="gemini"
GEMINI_API_KEY="your-google-ai-studio-api-key"
GEMINI_MODEL="gemini-3.1-flash-lite"
```

Then restart the API:

```bash
pnpm api:start
```

If Google returns depleted credits or rate limits, switch back to:

```env
AI_PROVIDER="mock"
```

## Quality Commands

```bash
pnpm api:build
pnpm api:lint
pnpm web:build
pnpm web:lint
pnpm test
```

## Git Hygiene

The repository ignores:

- `.env` files
- `node_modules`
- generated Prisma client
- local pnpm store
- `.DS_Store`

Do not commit real API keys. Use `apps/api/.env.example` as a safe template.

## License

MIT.

import { existsSync, readFileSync } from 'fs';
import * as bcrypt from 'bcrypt';
import {
  ExpenseCategory,
  ExpenseStatus,
  PrismaClient,
  UserRole,
} from '../generated/prisma';

function loadLocalEnvironment(): void {
  if (!existsSync('.env')) {
    return;
  }

  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const trimmedLine = line.trim();

    if (
      trimmedLine.length === 0 ||
      trimmedLine.startsWith('#') ||
      !trimmedLine.includes('=')
    ) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf('=');
    const key = trimmedLine.slice(0, separatorIndex);
    const value = trimmedLine.slice(separatorIndex + 1).replace(/^"|"$/g, '');

    process.env[key] ??= value;
  }
}

loadLocalEnvironment();

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const company = await prisma.company.upsert({
    where: { taxId: 'B00000000' },
    update: {
      name: 'Empresa Demo',
    },
    create: {
      name: 'Empresa Demo',
      taxId: 'B00000000',
    },
  });

  const passwordHash = await bcrypt.hash('Password123456!', 12);

  const employee = await prisma.user.upsert({
    where: { email: 'nestor@empresa.com' },
    update: {
      companyId: company.id,
      passwordHash,
      role: UserRole.EMPLOYEE,
    },
    create: {
      companyId: company.id,
      email: 'nestor@empresa.com',
      passwordHash,
      role: UserRole.EMPLOYEE,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@empresa.com' },
    update: {
      companyId: company.id,
      passwordHash,
      role: UserRole.ADMIN,
    },
    create: {
      companyId: company.id,
      email: 'admin@empresa.com',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  const expenseCount = await prisma.expense.count({
    where: {
      userId: employee.id,
    },
  });

  if (expenseCount === 0) {
    await prisma.expense.createMany({
      data: [
        {
          aiConfidenceScore: 0.94,
          amount: '42.70',
          category: ExpenseCategory.MEALS,
          date: new Date('2026-07-21T13:30:00.000Z'),
          receiptImageUrl: 'memory://seed/meal-receipt',
          status: ExpenseStatus.PENDING,
          taxAmount: '2.79',
          userId: employee.id,
          vendor: 'Cafe Central',
        },
        {
          aiConfidenceScore: 0.88,
          amount: '186.40',
          category: ExpenseCategory.TRAVEL,
          date: new Date('2026-07-19T08:15:00.000Z'),
          receiptImageUrl: 'memory://seed/train-receipt',
          status: ExpenseStatus.APPROVED,
          taxAmount: '12.19',
          userId: employee.id,
          vendor: 'Renfe Empresas',
        },
        {
          aiConfidenceScore: 0.91,
          amount: '79.99',
          category: ExpenseCategory.EQUIPMENT,
          date: new Date('2026-07-16T17:45:00.000Z'),
          receiptImageUrl: 'memory://seed/equipment-receipt',
          status: ExpenseStatus.REJECTED,
          taxAmount: '13.88',
          userId: employee.id,
          vendor: 'Tech Supplies SL',
        },
        {
          aiConfidenceScore: 0.77,
          amount: '24.35',
          category: ExpenseCategory.OTHERS,
          date: new Date('2026-07-13T10:10:00.000Z'),
          receiptImageUrl: 'memory://seed/parking-receipt',
          status: ExpenseStatus.PENDING,
          taxAmount: '1.59',
          userId: employee.id,
          vendor: 'Parking Norte',
        },
      ],
    });
  }

  console.log('Demo data seeded.');
  console.log('Employee: nestor@empresa.com / Password123456!');
  console.log('Admin: admin@empresa.com / Password123456!');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

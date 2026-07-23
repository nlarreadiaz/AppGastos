import { existsSync, readFileSync } from 'fs';
import * as bcrypt from 'bcrypt';
import { PrismaClient, UserRole } from '../generated/prisma';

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

  await prisma.user.upsert({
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

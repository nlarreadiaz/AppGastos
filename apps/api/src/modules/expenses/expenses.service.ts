import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Expense, Prisma, UserRole } from '../../generated/prisma';
import { AuthUser } from '../users/domain/entities/user.entity';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExpenseResponseDto } from './dto/expense-response.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { UpdateExpenseStatusDto } from './dto/update-expense-status.dto';
import { UploadedReceipt } from './domain/uploaded-receipt.type';

type ExpenseWithUser = Expense & {
  user?: {
    email: string;
  };
};

@Injectable()
export class ExpensesService {
  constructor(
    private readonly aiService: AiService,
    private readonly prisma: PrismaService,
  ) {}

  async uploadReceipt(
    userId: string,
    receipt: UploadedReceipt,
  ): Promise<ExpenseResponseDto> {
    this.validateReceipt(receipt);

    const extractedExpense = await this.aiService.extractExpenseFromReceipt(
      receipt.buffer,
      receipt.mimetype,
    );
    const receiptImageUrl = `memory://receipts/${randomUUID()}`;
    const expense = await this.prisma.expense.create({
      data: {
        aiConfidenceScore: extractedExpense.confidenceScore,
        amount: extractedExpense.amount,
        category: extractedExpense.category,
        date: extractedExpense.date,
        receiptImageUrl,
        taxAmount: extractedExpense.taxAmount,
        userId,
        vendor: extractedExpense.vendor,
      },
    });

    return this.toResponseDto(expense);
  }

  async listExpenses(
    user: AuthUser,
    query: ListExpensesQueryDto,
  ): Promise<ExpenseResponseDto[]> {
    const where: Prisma.ExpenseWhereInput = {
      category: query.category,
      status: query.status,
      user:
        user.role === UserRole.ADMIN
          ? {
              companyId: user.companyId,
            }
          : {
              id: user.id,
            },
      vendor:
        query.search !== undefined && query.search.trim().length > 0
          ? {
              contains: query.search.trim(),
              mode: 'insensitive',
            }
          : undefined,
    };

    const expenses = await this.prisma.expense.findMany({
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      where,
    });

    return expenses.map((expense) => this.toResponseDto(expense));
  }

  async updateExpenseStatus(
    id: string,
    reviewer: AuthUser,
    updateExpenseStatusDto: UpdateExpenseStatusDto,
  ): Promise<ExpenseResponseDto> {
    const expense = await this.prisma.expense.findFirst({
      include: {
        user: {
          select: {
            companyId: true,
            email: true,
          },
        },
      },
      where: {
        id,
        user: {
          companyId: reviewer.companyId,
        },
      },
    });

    if (expense === null) {
      throw new NotFoundException('Expense not found');
    }

    const updatedExpense = await this.prisma.expense.update({
      data: {
        status: updateExpenseStatusDto.status,
      },
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
      where: {
        id,
      },
    });

    return this.toResponseDto(updatedExpense);
  }

  private validateReceipt(
    receipt: UploadedReceipt | undefined,
  ): asserts receipt {
    if (receipt === undefined) {
      throw new BadRequestException('receipt file is required');
    }

    if (!receipt.mimetype.startsWith('image/')) {
      throw new BadRequestException('receipt must be an image file');
    }

    if (receipt.size === 0) {
      throw new BadRequestException('receipt file cannot be empty');
    }
  }

  private toResponseDto(expense: ExpenseWithUser): ExpenseResponseDto {
    return {
      aiConfidenceScore: expense.aiConfidenceScore,
      amount: expense.amount.toFixed(2),
      category: expense.category,
      createdAt: expense.createdAt,
      date: expense.date,
      id: expense.id,
      receiptImageUrl: expense.receiptImageUrl,
      status: expense.status,
      taxAmount: expense.taxAmount.toFixed(2),
      userEmail: expense.user?.email,
      userId: expense.userId,
      vendor: expense.vendor,
    };
  }
}

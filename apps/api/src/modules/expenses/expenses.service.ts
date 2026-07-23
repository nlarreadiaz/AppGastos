import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Expense } from '../../generated/prisma';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExpenseResponseDto } from './dto/expense-response.dto';
import { UploadedReceipt } from './domain/uploaded-receipt.type';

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

  private toResponseDto(expense: Expense): ExpenseResponseDto {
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
      userId: expense.userId,
      vendor: expense.vendor,
    };
  }
}

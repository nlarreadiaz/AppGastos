import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ExpenseCategory } from '../../generated/prisma';
import { ExtractedExpenseData } from './domain/extracted-expense-data.type';

type RawAiExpensePayload = {
  amount?: unknown;
  category?: unknown;
  confidenceScore?: unknown;
  date?: unknown;
  taxAmount?: unknown;
  vendor?: unknown;
};

type ProviderError = {
  message?: unknown;
  status?: unknown;
  statusText?: unknown;
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly aiProvider: 'gemini' | 'mock';
  private readonly model;
  private readonly apiKey?: string;
  private readonly modelName: string;

  constructor(configService: ConfigService) {
    this.aiProvider = configService.get<'gemini' | 'mock'>(
      'AI_PROVIDER',
      'mock',
    );
    this.apiKey = configService.get<string>('GEMINI_API_KEY');
    this.modelName = configService.get<string>(
      'GEMINI_MODEL',
      'gemini-3.1-flash-lite',
    );

    if (this.aiProvider === 'gemini') {
      const genAi = new GoogleGenerativeAI(this.apiKey ?? '');

      this.model = genAi.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0,
        },
        systemInstruction: this.buildSystemPrompt(),
      });
    }
  }

  async extractExpenseFromReceipt(
    imageBuffer: Buffer,
    mimeType: string,
  ): Promise<ExtractedExpenseData> {
    if (this.aiProvider === 'mock') {
      return this.extractMockExpense(imageBuffer);
    }

    this.assertApiKeyLooksUsable();

    if (this.model === undefined) {
      throw new BadGatewayException({
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        message: 'Gemini model is not configured.',
      });
    }

    let text: string;

    try {
      const result = await this.model.generateContent([
        {
          inlineData: {
            data: imageBuffer.toString('base64'),
            mimeType,
          },
        },
        'Extract the expense data from this receipt image.',
      ]);

      text = result.response.text();
    } catch (error) {
      this.handleProviderError(error);
    }

    const payload = this.parseJsonPayload(text);

    return this.validatePayload(payload);
  }

  private extractMockExpense(imageBuffer: Buffer): ExtractedExpenseData {
    const today = new Date();
    const checksum = imageBuffer.reduce((sum, byte) => sum + byte, 0);
    const amount = 8 + (checksum % 4200) / 100;
    const taxAmount = amount * 0.07;

    return {
      amount: amount.toFixed(2),
      category: ExpenseCategory.MEALS,
      confidenceScore: 0.91,
      date: new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate(),
        ),
      ),
      taxAmount: taxAmount.toFixed(2),
      vendor: 'Demo Receipt Vendor',
    };
  }

  private buildSystemPrompt(): string {
    return [
      'You are a financial OCR extraction engine.',
      'Return only strict JSON. Do not include markdown, explanations, comments or surrounding text.',
      'The JSON must match exactly this shape:',
      '{"vendor":"string","date":"YYYY-MM-DD","amount":0.00,"taxAmount":0.00,"category":"TRAVEL|MEALS|EQUIPMENT|OTHERS","confidenceScore":0.0}',
      'Rules:',
      '- vendor is the merchant name.',
      '- date must be ISO date only, using the receipt purchase date.',
      '- amount and taxAmount must be numbers with two decimals when possible.',
      '- category must be one of TRAVEL, MEALS, EQUIPMENT, OTHERS.',
      '- confidenceScore must be a number between 0 and 1.',
      '- If a value is missing, infer conservatively and lower confidenceScore.',
    ].join('\n');
  }

  private parseJsonPayload(text: string): RawAiExpensePayload {
    const trimmedText = text.trim();
    const jsonCandidate =
      trimmedText.startsWith('{') && trimmedText.endsWith('}')
        ? trimmedText
        : this.extractFirstJsonObject(trimmedText);

    try {
      return JSON.parse(jsonCandidate) as RawAiExpensePayload;
    } catch {
      throw new UnprocessableEntityException({
        code: 'AI_INVALID_JSON',
        message: 'The AI response was not valid JSON.',
      });
    }
  }

  private assertApiKeyLooksUsable(): void {
    if (this.apiKey === undefined || this.apiKey.trim().length === 0) {
      throw new BadGatewayException({
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        message:
          'GEMINI_API_KEY must be configured before processing receipts with Gemini.',
      });
    }

    if (this.apiKey === 'replace-with-your-gemini-api-key') {
      throw new BadGatewayException({
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        message:
          'GEMINI_API_KEY must be configured before processing receipts.',
      });
    }

    if (this.apiKey.startsWith('ya29.') || this.apiKey.startsWith('eyJ')) {
      throw new BadGatewayException({
        code: 'AI_PROVIDER_INVALID_CREDENTIAL',
        message:
          'GEMINI_API_KEY must be a Google AI Studio API key, not an OAuth access token or JWT.',
      });
    }
  }

  private handleProviderError(error: unknown): never {
    const status = this.getProviderStatus(error);
    const message = this.getProviderMessage(error);

    this.logger.error(
      `Gemini request failed for model "${this.modelName}" with status ${status ?? 'unknown'}: ${message}`,
    );

    if (status === 401 || status === 403) {
      throw new BadGatewayException({
        code: 'AI_PROVIDER_AUTH_FAILED',
        message:
          'Gemini rejected the configured credentials. Check GEMINI_API_KEY in apps/api/.env.',
      });
    }

    if (status === 404) {
      throw new BadGatewayException({
        code: 'AI_MODEL_UNAVAILABLE',
        message: `Gemini model "${this.modelName}" is not available for this API key/version. Set GEMINI_MODEL in apps/api/.env to a supported model.`,
      });
    }

    if (status === 429) {
      if (message.toLowerCase().includes('prepayment credits are depleted')) {
        throw new HttpException(
          {
            code: 'AI_PROVIDER_CREDITS_DEPLETED',
            message:
              'Gemini prepayment credits are depleted. Add billing or credits in Google AI Studio.',
          },
          HttpStatus.PAYMENT_REQUIRED,
        );
      }

      throw new ServiceUnavailableException({
        code: 'AI_PROVIDER_RATE_LIMITED',
        message: `Gemini rate limit exceeded for model "${this.modelName}". Try again later or switch GEMINI_MODEL to a lighter supported model.`,
      });
    }

    if (typeof status === 'number' && status >= 500) {
      throw new ServiceUnavailableException({
        code: 'AI_PROVIDER_UNAVAILABLE',
        message: 'Gemini is temporarily unavailable. Try again later.',
      });
    }

    throw new BadGatewayException({
      code: 'AI_PROVIDER_ERROR',
      message: 'Gemini could not process the receipt image.',
    });
  }

  private getProviderStatus(error: unknown): number | undefined {
    const status = (error as ProviderError).status;

    return typeof status === 'number' ? status : undefined;
  }

  private getProviderMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    const message = (error as ProviderError).message;

    return typeof message === 'string' ? message : 'Unknown provider error';
  }

  private extractFirstJsonObject(text: string): string {
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');

    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      throw new UnprocessableEntityException({
        code: 'AI_INVALID_JSON',
        message: 'The AI response did not contain a JSON object.',
      });
    }

    return text.slice(firstBrace, lastBrace + 1);
  }

  private validatePayload(payload: RawAiExpensePayload): ExtractedExpenseData {
    const vendor = this.readString(payload.vendor, 'vendor');
    const date = this.readDate(payload.date);
    const amount = this.readMoney(payload.amount, 'amount');
    const taxAmount = this.readMoney(payload.taxAmount, 'taxAmount');
    const category = this.readCategory(payload.category);
    const confidenceScore = this.readConfidenceScore(payload.confidenceScore);

    return {
      amount,
      category,
      confidenceScore,
      date,
      taxAmount,
      vendor,
    };
  }

  private readString(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw this.invalidPayload(field);
    }

    return value.trim();
  }

  private readDate(value: unknown): Date {
    if (typeof value !== 'string') {
      throw this.invalidPayload('date');
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime())) {
      throw this.invalidPayload('date');
    }

    return date;
  }

  private readMoney(value: unknown, field: string): string {
    const numericValue =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : Number.NaN;

    if (!Number.isFinite(numericValue) || numericValue < 0) {
      throw this.invalidPayload(field);
    }

    return numericValue.toFixed(2);
  }

  private readCategory(value: unknown): ExpenseCategory {
    if (
      typeof value !== 'string' ||
      !Object.values(ExpenseCategory).includes(value as ExpenseCategory)
    ) {
      throw this.invalidPayload('category');
    }

    return value as ExpenseCategory;
  }

  private readConfidenceScore(value: unknown): number {
    const numericValue =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : Number.NaN;

    if (
      !Number.isFinite(numericValue) ||
      numericValue < 0 ||
      numericValue > 1
    ) {
      throw this.invalidPayload('confidenceScore');
    }

    return numericValue;
  }

  private invalidPayload(field: string): UnprocessableEntityException {
    return new UnprocessableEntityException({
      code: 'AI_INVALID_PAYLOAD',
      message: `The AI response contains an invalid ${field} field.`,
    });
  }
}

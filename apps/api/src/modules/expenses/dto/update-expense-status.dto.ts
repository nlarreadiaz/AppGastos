import { IsEnum } from 'class-validator';
import { ExpenseStatus } from '../../../generated/prisma';

export class UpdateExpenseStatusDto {
  @IsEnum(ExpenseStatus)
  status!: ExpenseStatus;
}

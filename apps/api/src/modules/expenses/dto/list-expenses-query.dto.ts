import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ExpenseCategory, ExpenseStatus } from '../../../generated/prisma';

export class ListExpensesQueryDto {
  @IsEnum(ExpenseCategory)
  @IsOptional()
  category?: ExpenseCategory;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  search?: string;

  @IsEnum(ExpenseStatus)
  @IsOptional()
  status?: ExpenseStatus;
}

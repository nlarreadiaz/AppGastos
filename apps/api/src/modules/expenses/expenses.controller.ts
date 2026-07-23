import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '../../generated/prisma';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request.type';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ExpenseResponseDto } from './dto/expense-response.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { UpdateExpenseStatusDto } from './dto/update-expense-status.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  listExpenses(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListExpensesQueryDto,
  ): Promise<ExpenseResponseDto[]> {
    return this.expensesService.listExpenses(request.user, query);
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('receipt', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
    }),
  )
  uploadReceipt(
    @Req() request: AuthenticatedRequest,
    @UploadedFile() receipt?: Express.Multer.File,
  ): Promise<ExpenseResponseDto> {
    if (receipt === undefined) {
      throw new BadRequestException('receipt file is required');
    }

    return this.expensesService.uploadReceipt(request.user.id, {
      buffer: receipt.buffer,
      mimetype: receipt.mimetype,
      originalname: receipt.originalname,
      size: receipt.size,
    });
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateExpenseStatus(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
    @Body() updateExpenseStatusDto: UpdateExpenseStatusDto,
  ): Promise<ExpenseResponseDto> {
    return this.expensesService.updateExpenseStatus(
      id,
      request.user,
      updateExpenseStatusDto,
    );
  }
}

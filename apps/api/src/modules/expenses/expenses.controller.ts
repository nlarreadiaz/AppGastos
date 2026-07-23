import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request.type';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ExpenseResponseDto } from './dto/expense-response.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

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
}

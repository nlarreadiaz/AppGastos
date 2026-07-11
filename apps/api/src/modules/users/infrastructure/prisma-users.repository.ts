import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserEntity } from '../domain/entities/user.entity';
import {
  CreateUserInput,
  UsersRepository,
} from '../domain/repositories/users.repository';

@Injectable()
export class PrismaUsersRepository implements UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async companyExists(companyId: string): Promise<boolean> {
    const company = await this.prisma.company.findUnique({
      select: { id: true },
      where: { id: companyId },
    });

    return company !== null;
  }

  async create(input: CreateUserInput): Promise<UserEntity> {
    const user = await this.prisma.user.create({
      data: input,
    });

    return UserEntity.fromPersistence(user);
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    return user === null ? null : UserEntity.fromPersistence(user);
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    return user === null ? null : UserEntity.fromPersistence(user);
  }
}

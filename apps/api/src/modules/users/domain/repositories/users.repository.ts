import { UserRole } from '../../../../generated/prisma';
import { UserEntity } from '../entities/user.entity';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export type CreateUserInput = {
  companyId: string;
  email: string;
  passwordHash: string;
  role: UserRole;
};

export interface UsersRepository {
  companyExists(companyId: string): Promise<boolean>;
  create(input: CreateUserInput): Promise<UserEntity>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
}

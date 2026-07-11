import { UserRole, type User } from '../../../../generated/prisma';

export type AuthUser = {
  companyId: string;
  email: string;
  id: string;
  role: UserRole;
};

export class UserEntity {
  private constructor(
    readonly id: string,
    readonly email: string,
    readonly passwordHash: string,
    readonly role: UserRole,
    readonly companyId: string,
    readonly createdAt: Date,
  ) {}

  static fromPersistence(user: User): UserEntity {
    return new UserEntity(
      user.id,
      user.email,
      user.passwordHash,
      user.role,
      user.companyId,
      user.createdAt,
    );
  }

  toAuthUser(): AuthUser {
    return {
      companyId: this.companyId,
      email: this.email,
      id: this.id,
      role: this.role,
    };
  }
}

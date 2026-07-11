import { UserRole } from '../../../generated/prisma';

export type JwtPayload = {
  companyId: string;
  email: string;
  role: UserRole;
  sub: string;
};

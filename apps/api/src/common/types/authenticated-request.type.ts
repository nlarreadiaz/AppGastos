import { Request } from 'express';
import { AuthUser } from '../../modules/users/domain/entities/user.entity';

export type AuthenticatedRequest = Request & {
  user: AuthUser;
};
